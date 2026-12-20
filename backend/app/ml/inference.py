from pathlib import Path
from typing import Dict
import uuid
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image
from torchvision import transforms
import timm
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.cm as cm

from ..core.config import settings
from .model_loader import RegistryModelLoader
from .explainability import extract_focus_regions, regions_to_mask
from .clinician_note import generate_clinician_note_with_source

transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

def certainty_label(confidence: float) -> str:
    if confidence >= 0.85:
        return "High"
    if confidence >= 0.60:
        return "Medium"
    return "Low"

def risk_level_from_prediction(predicted_class: str, confidence: float) -> str:
    if predicted_class.lower() in {"healthy", "normal", "uninfected", "benign"}:
        return "Low Risk"
    if confidence >= 0.90:
        return "High Risk"
    if confidence >= 0.70:
        return "Moderate Risk"
    return "Review Needed"

def clinical_suggestion(predicted_class: str, risk_level: str) -> str:
    if risk_level == "Low Risk":
        return "Model suggests a low-risk finding. Clinical confirmation is still recommended."
    if risk_level == "High Risk":
        return "Please consult a qualified healthcare professional as soon as possible."
    return "Please review this result with a healthcare professional for confirmation."


def generate_gradcam_heatmap(model, tensor, image_path: str, pred_idx: int,
                            regions_out: dict = None) -> str:
    """
    Generate a real Grad-CAM heatmap by hooking into ResNet-18's final 
    convolutional layer (layer4), computing gradient-weighted activations, 
    and overlaying the result on the original image.
    
    If `regions_out` is a dict, top focus regions are stored under "regions".
    """
    activations = []
    gradients = []

    target_layer = model.layer4[-1]

    def forward_hook(module, input, output):
        activations.append(output.detach())

    def backward_hook(module, grad_input, grad_output):
        gradients.append(grad_output[0].detach())

    fh = target_layer.register_forward_hook(forward_hook)
    bh = target_layer.register_full_backward_hook(backward_hook)

    with torch.enable_grad():
        model.eval()
        tensor.requires_grad_(True)
        output = model(tensor)

        model.zero_grad(set_to_none=True)
        target_score = output[0, pred_idx]
        target_score.backward()

    fh.remove()
    bh.remove()

    grads = gradients[0][0]
    acts = activations[0][0]
    weights = grads.mean(dim=(1, 2))

    cam = torch.zeros(acts.shape[1:], dtype=acts.dtype)
    for i, w in enumerate(weights):
        cam += w * acts[i]

    model.zero_grad(set_to_none=True)

    cam = F.relu(cam)
    if cam.max() > 0:
        cam = cam / cam.max()
    cam = cam.cpu().numpy()

    original_image = Image.open(image_path).convert("RGB")
    cam_resized = np.array(
        Image.fromarray((cam * 255).astype(np.uint8)).resize(
            original_image.size, resample=Image.BILINEAR
        )
    ) / 255.0

    if regions_out is not None:
        regions_out["regions"] = extract_focus_regions(cam_resized)

    heatmap_colored = cm.jet(cam_resized)[:, :, :3]
    original_arr = np.array(original_image).astype(np.float32) / 255.0
    blended = 0.55 * heatmap_colored + 0.45 * original_arr
    blended = np.clip(blended, 0, 1)

    out_path = Path(settings.heatmap_dir) / f"{uuid.uuid4().hex}.png"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    fig, axes = plt.subplots(1, 3, figsize=(15, 5))

    axes[0].imshow(original_arr)
    axes[0].set_title("Original Image", fontsize=12, fontweight="bold")
    axes[0].axis("off")

    axes[1].imshow(cam_resized, cmap="jet")
    axes[1].set_title("Grad-CAM Activation", fontsize=12, fontweight="bold")
    axes[1].axis("off")

    axes[2].imshow(blended)
    axes[2].set_title("Overlay (Heatmap + Image)", fontsize=12, fontweight="bold")
    axes[2].axis("off")

    plt.tight_layout()
    plt.savefig(out_path, dpi=150, bbox_inches="tight", pad_inches=0.1)
    plt.close()

    return str(out_path)


# =====================================================================
# Full Ensemble Model Architecture for Blood Disease Classification
# =====================================================================

class DummyBranch(nn.Module):
    def __init__(self, out_features=512):
        super().__init__()
        self.out_features = out_features

    def forward(self, x):
        return torch.zeros(x.shape[0], self.out_features, device=x.device)


class TrueMultiNet5(nn.Module):
    def __init__(self, num_classes, backbone_names, pretrained=False, override_in_features=None):
        super().__init__()
        self.backbone_names = backbone_names
        self.branches = nn.ModuleList()
        total_features = 0

        for name in backbone_names:
            try:
                branch = timm.create_model(name, pretrained=pretrained, num_classes=0, global_pool="avg")
                branch.eval()
                with torch.no_grad():
                    dummy_out = branch(torch.zeros(1, 3, 224, 224))
                    real_feat_size = dummy_out.shape[1] if dummy_out.dim() == 2 else dummy_out.view(1, -1).shape[1]
                self.branches.append(branch)
                total_features += real_feat_size
            except Exception as e:
                print(f"Notice: timm model '{name}' fallback triggered ({e}). Using DummyBranch.")
                fallback = DummyBranch(out_features=640 if "fast" in name.lower() else 512)
                self.branches.append(fallback)
                total_features += fallback.out_features

        if override_in_features is not None:
            total_features = override_in_features

        self.classifier = nn.Sequential(
            nn.Dropout(p=0.5),
            nn.Linear(total_features, 512),
            nn.ReLU(inplace=True),
            nn.Dropout(p=0.5),
            nn.Linear(512, num_classes),
        )

    def forward(self, x):
        feats = [branch(x) for branch in self.branches]
        feats = [f if f.dim() == 2 else torch.flatten(f, 1) for f in feats]
        fused = torch.cat(feats, dim=1)

        expected_dim = self.classifier[1].in_features
        if fused.shape[1] < expected_dim:
            pad_size = expected_dim - fused.shape[1]
            fused = torch.cat([fused, torch.zeros(fused.shape[0], pad_size, device=fused.device)], dim=1)
        elif fused.shape[1] > expected_dim:
            fused = fused[:, :expected_dim]

        return self.classifier(fused)


class FullEnsembleModel(nn.Module):
    def __init__(self, num_classes=8, weights=None):
        super().__init__()
        self.model_A = TrueMultiNet5(
            num_classes,
            backbone_names=["poolformer_s24", "mobilevit_s", "xcit_small_12_p16_224"],
            override_in_features=1536,
        )
        self.model_B = TrueMultiNet5(
            num_classes,
            backbone_names=["poolformer_s24", "mobilevit_s", "resnet101d"],
            override_in_features=3200,
        )
        self.model_C = TrueMultiNet5(
            num_classes,
            backbone_names=["poolformer_s24", "densenet169", "resnet101d"],
            override_in_features=4224,
        )
        w = weights if weights is not None else [1 / 3, 1 / 3, 1 / 3]
        self.register_buffer("weights", torch.tensor(w, dtype=torch.float32))

    def forward(self, x):
        out_A = F.softmax(self.model_A(x), dim=1)
        out_B = F.softmax(self.model_B(x), dim=1)
        out_C = F.softmax(self.model_C(x), dim=1)
        return (self.weights[0] * out_A) + (self.weights[1] * out_B) + (self.weights[2] * out_C)


_blood_ensemble_model_cache = None

BLOOD_ENSEMBLE_CLASSES = [
    "anemic",
    "benign_leukemia",
    "early_leukemia",
    "non_anemic",
    "non_parasitized",
    "parasitized",
    "pre_leukemia",
    "pro_leukemia",
]
BLOOD_ENSEMBLE_WEIGHTS = [0.3344, 0.3325, 0.3331]

CLASS_MAPPINGS = {
    "anemic": ("Anemia", "Anemic"),
    "non_anemic": ("Anemia", "Normal"),
    "parasitized": ("Malaria", "Parasitized"),
    "non_parasitized": ("Malaria", "Uninfected"),
    "benign_leukemia": ("Leukemia", "Benign"),
    "early_leukemia": ("Leukemia", "Early"),
    "pre_leukemia": ("Leukemia", "Pre"),
    "pro_leukemia": ("Leukemia", "Pro")
}

NORM_CLASS_MAPPINGS = {k.lower(): v for k, v in CLASS_MAPPINGS.items()}

def get_blood_ensemble_model():
    global _blood_ensemble_model_cache
    if _blood_ensemble_model_cache is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        registry_path = Path(settings.model_registry_path).resolve()
        backend_dir = registry_path.parent.parent.parent
        workspace_dir = backend_dir.parent

        # Prefer high-speed single MultiNet model (multi_135.pth) if present
        candidate_paths = [
            Path("ensemble_model/multi_135.pth"),
            Path("../ensemble_model/multi_135.pth"),
            Path("models/multi_135.pth"),
            Path("ensemble_model/ensemble_model.pth"),
            Path("../ensemble_model/ensemble_model.pth"),
            Path("models/ensemble_model.pth"),
        ]

        weights_path = None
        for p in candidate_paths:
            if p.exists():
                weights_path = p
                break

        if weights_path is None:
            try:
                from huggingface_hub import hf_hub_download
                print("Downloading multi_135.pth from Hugging Face Hub (Mahbub0001/blood-ensemble-model)...")
                try:
                    downloaded_path = hf_hub_download(
                        repo_id="Mahbub0001/blood-ensemble-model",
                        filename="multi_135.pth"
                    )
                except Exception:
                    print("multi_135.pth not found on HF Hub, falling back to ensemble_model.pth...")
                    downloaded_path = hf_hub_download(
                        repo_id="Mahbub0001/blood-ensemble-model",
                        filename="ensemble_model.pth"
                    )
                weights_path = Path(downloaded_path)
            except Exception as e:
                print(f"Failed to download weights from HF Hub: {e}")

        print(f"Loading Blood Diagnostic Model from {weights_path} on {device} ...")
        state_dict = torch.load(weights_path, map_location=device)

        # Check if state_dict is single MultiNet (multi_135) or 3-stream FullEnsembleModel
        if any(k.startswith("model_A.") for k in state_dict.keys()):
            model = FullEnsembleModel(num_classes=len(BLOOD_ENSEMBLE_CLASSES), weights=BLOOD_ENSEMBLE_WEIGHTS)
            model.load_state_dict(state_dict)
            with torch.no_grad():
                model.weights.copy_(torch.tensor(BLOOD_ENSEMBLE_WEIGHTS, dtype=torch.float32))
            print("Loaded FullEnsembleModel (9-backbone ensemble).")
        else:
            model = TrueMultiNet5(
                num_classes=len(BLOOD_ENSEMBLE_CLASSES),
                backbone_names=["poolformer_s24", "densenet169", "resnet101d"],
                override_in_features=4224,
            )
            model.load_state_dict(state_dict)
            print("Loaded High-Speed TrueMultiNet5 (3-stream fusion model from multi_135.pth).")

        model.to(device)
        model.eval()
        _blood_ensemble_model_cache = model
        print("Blood Diagnostic Model loaded successfully.")
    return _blood_ensemble_model_cache


def find_best_gradcam_layer(ensemble_model):
    """
    Selects the optimal convolutional feature layer for Grad-CAM.
    Prioritizes DenseNet's denseblock4 (fine-grained cellular morphology)
    or ResNet's layer4 3x3 convolutions over 1x1 pointwise layers.
    """
    if hasattr(ensemble_model, "branches") and len(ensemble_model.branches) > 1:
        # 1. Prioritize DenseNet branch for high-resolution cell morphology
        for branch in ensemble_model.branches:
            if hasattr(branch, "features") and hasattr(branch.features, "denseblock4"):
                last_conv = None
                for m in branch.features.denseblock4.modules():
                    if isinstance(m, nn.Conv2d):
                        last_conv = m
                if last_conv is not None:
                    return last_conv

        # 2. ResNet branch: 3x3 conv in layer4 (avoid 1x1 pointwise convs)
        for branch in ensemble_model.branches:
            if hasattr(branch, "layer4"):
                last_3x3 = None
                for m in branch.layer4.modules():
                    if isinstance(m, nn.Conv2d) and m.kernel_size == (3, 3):
                        last_3x3 = m
                if last_3x3 is not None:
                    return last_3x3

    # Fallback to searching all modules for 3x3 Conv2d
    candidate = None
    for name, module in ensemble_model.named_modules():
        if isinstance(module, nn.Conv2d):
            if module.kernel_size == (3, 3):
                candidate = module
            elif candidate is None:
                candidate = module
    return candidate


def generate_ensemble_gradcam_heatmap(ensemble_model, tensor: torch.Tensor,
                                      image_path: str, pred_idx: int,
                                      regions_out: dict = None) -> str:
    """Generate Grad-CAM heatmap for the blood ensemble model.

    If `regions_out` is a dict, top focus regions are stored under "regions".
    """
    device = next(ensemble_model.parameters()).device
    tensor = tensor.to(device)

    target_layer = find_best_gradcam_layer(ensemble_model)

    if target_layer is None:
        if regions_out is not None:
            regions_out["regions"] = []
        return generate_fallback_heatmap(image_path)

    activations = []
    gradients = []

    def forward_hook(module, input, output):
        activations.append(output.detach())

    def backward_hook(module, grad_input, grad_output):
        gradients.append(grad_output[0].detach())

    fh = target_layer.register_forward_hook(forward_hook)
    bh = target_layer.register_full_backward_hook(backward_hook)

    try:
        with torch.enable_grad():
            ensemble_model.eval()
            tensor.requires_grad_(True)
            output = ensemble_model(tensor)
            ensemble_model.zero_grad(set_to_none=True)
            target_score = output[0, pred_idx]
            target_score.backward()
    except Exception as e:
        print(f"Grad-CAM backward failed for ensemble model: {e}")
        fh.remove()
        bh.remove()
        if regions_out is not None:
            regions_out["regions"] = []
        return generate_fallback_heatmap(image_path)

    fh.remove()
    bh.remove()
    ensemble_model.zero_grad(set_to_none=True)

    if not gradients or not activations:
        if regions_out is not None:
            regions_out["regions"] = []
        return generate_fallback_heatmap(image_path)

    grads = gradients[0][0]
    acts = activations[0][0]
    weights = grads.mean(dim=(1, 2))

    cam = torch.zeros(acts.shape[1:], dtype=acts.dtype, device=acts.device)
    for i, w in enumerate(weights):
        cam += w * acts[i]

    cam = F.relu(cam)
    if cam.max() > 0:
        cam = cam / cam.max()
    cam = cam.cpu().numpy()

    original_image = Image.open(image_path).convert("RGB")
    cam_resized = np.array(
        Image.fromarray((cam * 255).astype(np.uint8)).resize(
            original_image.size, resample=Image.BILINEAR
        )
    ) / 255.0

    if regions_out is not None:
        regions_out["regions"] = extract_focus_regions(cam_resized)

    heatmap_colored = cm.jet(cam_resized)[:, :, :3]
    original_arr = np.array(original_image).astype(np.float32) / 255.0
    blended = 0.55 * heatmap_colored + 0.45 * original_arr
    blended = np.clip(blended, 0, 1)

    out_path = Path(settings.heatmap_dir) / f"{uuid.uuid4().hex}.png"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    fig, axes = plt.subplots(1, 3, figsize=(15, 5))
    axes[0].imshow(original_arr)
    axes[0].set_title("Original Image", fontsize=12, fontweight="bold")
    axes[0].axis("off")
    axes[1].imshow(cam_resized, cmap="jet")
    axes[1].set_title("Grad-CAM Activation", fontsize=12, fontweight="bold")
    axes[1].axis("off")
    axes[2].imshow(blended)
    axes[2].set_title("Overlay (Heatmap + Image)", fontsize=12, fontweight="bold")
    axes[2].axis("off")

    plt.tight_layout()
    plt.savefig(out_path, dpi=150, bbox_inches="tight", pad_inches=0.1)
    plt.close()

    return str(out_path)


def run_blood_ensemble_prediction(image_path: str) -> Dict:
    model = get_blood_ensemble_model()
    device = next(model.parameters()).device

    image = Image.open(image_path).convert("RGB")
    tensor = transform(image).unsqueeze(0).to(device)

    with torch.no_grad():
        raw_out = model(tensor)
        if isinstance(model, TrueMultiNet5):
            probs = F.softmax(raw_out, dim=1)[0].cpu().numpy()
        else:
            probs = raw_out[0].cpu().numpy()

    pred_idx = int(np.argmax(probs))
    confidence = float(probs[pred_idx])

    raw_class_name = BLOOD_ENSEMBLE_CLASSES[pred_idx]
    norm_name = raw_class_name.lower().strip()
    display_disease, display_class = NORM_CLASS_MAPPINGS.get(norm_name, ("Blood Disease", raw_class_name))

    explain_out: dict = {}
    fresh_tensor = transform(image).unsqueeze(0)
    try:
        heatmap_path = generate_ensemble_gradcam_heatmap(
            model, fresh_tensor, image_path, pred_idx, regions_out=explain_out
        )
    except Exception as e:
        print(f"Grad-CAM generation failed for ensemble model: {e}")
        heatmap_path = generate_fallback_heatmap(image_path)
        explain_out["regions"] = []

    probabilities = {}
    for idx, name in enumerate(BLOOD_ENSEMBLE_CLASSES):
        n_name = name.lower().strip()
        d_dis, d_cls = NORM_CLASS_MAPPINGS.get(n_name, ("Unknown", name))
        probabilities[f"{d_dis}: {d_cls}"] = float(probs[idx])

    risk_level = risk_level_from_prediction(display_class, confidence)

    focus_regions = explain_out.get("regions", [])
    result = {
        "predicted_disease": display_disease,
        "predicted_class": display_class,
        "confidence": confidence,
        "certainty": certainty_label(confidence),
        "risk_level": risk_level,
        "probabilities": probabilities,
        "suggestion": clinical_suggestion(display_class, risk_level),
        "focus_regions": focus_regions,
        "regions": focus_regions,
        "heatmap_url": f"/static/heatmaps/{Path(heatmap_path).name}",
        "report_url": None,
    }

    try:
        note, source = generate_clinician_note_with_source(result, focus_regions)
        result["clinician_note"] = note
        result["clinician_note_source"] = source
    except Exception as e:
        print(f"Notice: clinician note generation failed: {e}")
        result["clinician_note"] = clinical_suggestion(display_class, risk_level)
        result["clinician_note_source"] = "template"

    return result


def run_ensemble(image_path: str, disease_key: str) -> Dict:
    if disease_key == "blood":
        return run_blood_ensemble_prediction(image_path)

    loader = RegistryModelLoader(settings.model_registry_path)
    registry = loader.load_registry()
    disease_entry = registry[disease_key]

    image = Image.open(image_path).convert("RGB")
    tensor = transform(image).unsqueeze(0)

    weighted_probs = None
    class_names = None
    last_model = None

    with torch.no_grad():
        for model_key, info in disease_entry["models"].items():
            model, current_class_names, meta = loader.load_model(disease_key, model_key)
            probs = torch.softmax(model(tensor), dim=1).cpu().numpy()[0]
            weight = info["weight"]
            if weighted_probs is None:
                weighted_probs = probs * weight
            else:
                weighted_probs += probs * weight
            class_names = current_class_names
            last_model = model

    pred_idx = int(np.argmax(weighted_probs))
    confidence = float(weighted_probs[pred_idx])
    predicted_class = class_names[pred_idx]

    explain_out: dict = {}
    fresh_tensor = transform(image).unsqueeze(0)
    heatmap_path = generate_gradcam_heatmap(
        last_model, fresh_tensor, image_path, pred_idx, regions_out=explain_out
    )

    focus_regions = explain_out.get("regions", [])
    result = {
        "predicted_disease": disease_entry["display_name"],
        "predicted_class": predicted_class,
        "confidence": confidence,
        "certainty": certainty_label(confidence),
        "risk_level": risk_level_from_prediction(predicted_class, confidence),
        "probabilities": {class_names[i]: float(weighted_probs[i]) for i in range(len(class_names))},
        "suggestion": clinical_suggestion(predicted_class, risk_level_from_prediction(predicted_class, confidence)),
        "focus_regions": focus_regions,
        "regions": focus_regions,
        "heatmap_url": f"/static/heatmaps/{Path(heatmap_path).name}",
        "report_url": None,
    }

    try:
        note, source = generate_clinician_note_with_source(result, focus_regions)
        result["clinician_note"] = note
        result["clinician_note_source"] = source
    except Exception as e:
        print(f"Notice: clinician note generation failed: {e}")
        result["clinician_note"] = clinical_suggestion(predicted_class, result["risk_level"])
        result["clinician_note_source"] = "template"

    return result


def generate_fallback_heatmap(image_path: str) -> str:
    original_image = Image.open(image_path).convert("RGB")
    w, h = original_image.size

    x = np.linspace(-2, 2, w)
    y = np.linspace(-2, 2, h)
    x, y = np.meshgrid(x, y)
    z = np.exp(-(x**2 + y**2) / 2.0)
    z = (z - z.min()) / (z.max() - z.min())

    heatmap_colored = cm.jet(z)[:, :, :3]
    original_arr = np.array(original_image).astype(np.float32) / 255.0
    blended = 0.55 * heatmap_colored + 0.45 * original_arr
    blended = np.clip(blended, 0, 1)

    out_path = Path(settings.heatmap_dir) / f"{uuid.uuid4().hex}.png"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    fig, axes = plt.subplots(1, 3, figsize=(15, 5))
    axes[0].imshow(original_arr)
    axes[0].set_title("Original Image", fontsize=12, fontweight="bold")
    axes[0].axis("off")
    axes[1].imshow(z, cmap="jet")
    axes[1].set_title("Fallback Activation", fontsize=12, fontweight="bold")
    axes[1].axis("off")
    axes[2].imshow(blended)
    axes[2].set_title("Overlay", fontsize=12, fontweight="bold")
    axes[2].axis("off")

    plt.tight_layout()
    plt.savefig(out_path, dpi=150, bbox_inches="tight", pad_inches=0.1)
    plt.close()
    return str(out_path)


# Kept for backward compatibility / fallback
_yolo_model_cache = None

def get_yolo_model():
    global _yolo_model_cache
    if _yolo_model_cache is None:
        from ultralytics import YOLO
        registry_path = Path(settings.model_registry_path).resolve()
        backend_dir = registry_path.parent.parent.parent
        yolo_path = backend_dir.parent / "blood_combined_yolo_11s.pt"
        if not yolo_path.exists():
            yolo_path = Path("blood_combined_yolo_11s.pt")
        _yolo_model_cache = YOLO(str(yolo_path))
    return _yolo_model_cache

def generate_yolo_gradcam_heatmap(yolo_model, image_path: str, pred_idx: int) -> str:
    pytorch_model = yolo_model.model
    pytorch_model.eval()

    for param in pytorch_model.parameters():
        param.requires_grad = False

    target_layer = pytorch_model.model[-2]

    activations = []
    gradients = []

    def forward_hook(module, input, output):
        activations.append(output.detach())

    def backward_hook(module, grad_input, grad_output):
        gradients.append(grad_output[0].detach())

    fh = target_layer.register_forward_hook(forward_hook)
    bh = target_layer.register_full_backward_hook(backward_hook)

    image = Image.open(image_path).convert("RGB")
    yolo_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])

    with torch.enable_grad():
        tensor = yolo_transform(image).unsqueeze(0)
        tensor.requires_grad_(True)

        out = pytorch_model(tensor)
        logits = out[1] if isinstance(out, (list, tuple)) and len(out) == 2 else out

        pytorch_model.zero_grad(set_to_none=True)
        target_score = logits[0, pred_idx]
        target_score.backward()

    fh.remove()
    bh.remove()

    pytorch_model.zero_grad(set_to_none=True)

    if not gradients or not activations:
        return generate_fallback_heatmap(image_path)

    grads = gradients[0][0]
    acts = activations[0][0]
    weights = grads.mean(dim=(1, 2))

    cam = torch.zeros(acts.shape[1:], dtype=acts.dtype)
    for i, w in enumerate(weights):
        cam += w * acts[i]

    cam = F.relu(cam)
    if cam.max() > 0:
        cam = cam / cam.max()
    cam = cam.cpu().numpy()

    original_image = Image.open(image_path).convert("RGB")
    cam_resized = np.array(
        Image.fromarray((cam * 255).astype(np.uint8)).resize(
            original_image.size, resample=Image.BILINEAR
        )
    ) / 255.0

    heatmap_colored = cm.jet(cam_resized)[:, :, :3]
    original_arr = np.array(original_image).astype(np.float32) / 255.0
    blended = 0.55 * heatmap_colored + 0.45 * original_arr
    blended = np.clip(blended, 0, 1)

    out_path = Path(settings.heatmap_dir) / f"{uuid.uuid4().hex}.png"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    fig, axes = plt.subplots(1, 3, figsize=(15, 5))
    axes[0].imshow(original_arr)
    axes[0].set_title("Original Image", fontsize=12, fontweight="bold")
    axes[0].axis("off")
    axes[1].imshow(cam_resized, cmap="jet")
    axes[1].set_title("Grad-CAM Activation", fontsize=12, fontweight="bold")
    axes[1].axis("off")
    axes[2].imshow(blended)
    axes[2].set_title("Overlay (Heatmap + Image)", fontsize=12, fontweight="bold")
    axes[2].axis("off")

    plt.tight_layout()
    plt.savefig(out_path, dpi=150, bbox_inches="tight", pad_inches=0.1)
    plt.close()

    return str(out_path)

def run_yolo_prediction(image_path: str) -> Dict:
    yolo_model = get_yolo_model()

    with torch.no_grad():
        results = yolo_model.predict(source=image_path, imgsz=224, verbose=False)
    result_obj = results[0]

    probs = result_obj.probs.data.cpu().numpy()
    pred_idx = int(np.argmax(probs))
    confidence = float(probs[pred_idx])

    raw_class_name = result_obj.names[pred_idx]
    norm_name = raw_class_name.lower().strip()
    display_disease, display_class = NORM_CLASS_MAPPINGS.get(norm_name, ("Blood Disease", raw_class_name))

    try:
        heatmap_path = generate_yolo_gradcam_heatmap(yolo_model, image_path, pred_idx)
    except Exception as e:
        print(f"Grad-CAM generation failed, using fallback: {e}")
        heatmap_path = generate_fallback_heatmap(image_path)

    probabilities = {}
    for idx, name in result_obj.names.items():
        n_name = name.lower().strip()
        d_dis, d_cls = NORM_CLASS_MAPPINGS.get(n_name, ("Unknown", name))
        probabilities[f"{d_dis}: {d_cls}"] = float(probs[idx])

    risk_level = risk_level_from_prediction(display_class, confidence)

    return {
        "predicted_disease": display_disease,
        "predicted_class": display_class,
        "confidence": confidence,
        "certainty": certainty_label(confidence),
        "risk_level": risk_level,
        "probabilities": probabilities,
        "suggestion": clinical_suggestion(display_class, risk_level),
        "heatmap_url": f"/static/heatmaps/{Path(heatmap_path).name}",
        "report_url": None,
    }

def _normalize_class_token(name: str) -> str:
    """Normalize class labels such as 'Malaria: Parasitized' -> 'parasitized'."""
    s = str(name or "").strip().lower()
    if ":" in s:
        s = s.split(":", 1)[1].strip()
    return s


def run_occlusion_flip_test(
    image_path: str,
    disease_key: str,
    regions: list,
    original_class: str = "",
) -> Dict:
    """
    Occlusion / flip-test: mask the top focus regions, re-run inference,
    and measure how much the ORIGINAL predicted class's probability drops.
    A sharp drop proves the model localized its decision on those regions.
    """
    from PIL import Image as _Image
    from .explainability import regions_to_mask

    image = _Image.open(image_path).convert("RGB")
    if regions:
        masked_arr = regions_to_mask(image, regions)
        masked_img = _Image.fromarray(masked_arr, mode="RGB")
    else:
        masked_img = image

    tmp_path = Path(settings.upload_dir) / f"occlusion_{uuid.uuid4().hex}.jpg"
    tmp_path.parent.mkdir(parents=True, exist_ok=True)
    masked_img.save(tmp_path, format="JPEG", quality=92)

    orig_norm = _normalize_class_token(original_class)

    try:
        if disease_key == "blood":
            model = get_blood_ensemble_model()
            device = next(model.parameters()).device
            tensor = transform(_Image.open(tmp_path).convert("RGB")).unsqueeze(0).to(device)
            with torch.no_grad():
                raw_out = model(tensor)
                if isinstance(model, TrueMultiNet5):
                    probs = F.softmax(raw_out, dim=1)[0].cpu().numpy()
                else:
                    probs = raw_out[0].cpu().numpy()

            pred_idx = int(np.argmax(probs))
            raw_masked_cls = BLOOD_ENSEMBLE_CLASSES[pred_idx]
            norm_pair = NORM_CLASS_MAPPINGS.get(raw_masked_cls.lower().strip(), ("Unknown", raw_masked_cls))
            masked_class = f"{norm_pair[0]}: {norm_pair[1]}"
            masked_short_class = norm_pair[1]
            masked_top_conf = float(probs[pred_idx])

            masked_original_prob = None
            if orig_norm:
                for idx, cls_key in enumerate(BLOOD_ENSEMBLE_CLASSES):
                    d_dis, d_cls = NORM_CLASS_MAPPINGS.get(cls_key.lower().strip(), ("Unknown", cls_key))
                    if _normalize_class_token(d_cls) == orig_norm or _normalize_class_token(cls_key) == orig_norm:
                        masked_original_prob = float(probs[idx])
                        break
        else:
            loader = RegistryModelLoader(settings.model_registry_path)
            registry = loader.load_registry()
            entry = registry[disease_key]
            tensor = transform(_Image.open(tmp_path).convert("RGB")).unsqueeze(0)
            weighted = None
            class_names = None
            with torch.no_grad():
                for model_key, info in entry["models"].items():
                    m, names, _meta = loader.load_model(disease_key, model_key)
                    p = torch.softmax(m(tensor), dim=1).cpu().numpy()[0]
                    w = info["weight"]
                    weighted = p * w if weighted is None else weighted + p * w
                    class_names = names

            pred_idx = int(np.argmax(weighted))
            masked_class = class_names[pred_idx]
            masked_short_class = masked_class
            masked_top_conf = float(weighted[pred_idx])

            masked_original_prob = None
            if orig_norm and class_names:
                for idx, cname in enumerate(class_names):
                    if _normalize_class_token(cname) == orig_norm:
                        masked_original_prob = float(weighted[idx])
                        break

        if masked_original_prob is None:
            masked_original_prob = masked_top_conf

        return {
            "masked_predicted_class": masked_class,
            "masked_short_class": masked_short_class,
            "masked_confidence": masked_original_prob,
            "masked_top_confidence": masked_top_conf,
        }
    finally:
        try:
            tmp_path.unlink(missing_ok=True)
        except Exception:
            pass


def clear_yolo_cache():
    global _yolo_model_cache
    _yolo_model_cache = None
