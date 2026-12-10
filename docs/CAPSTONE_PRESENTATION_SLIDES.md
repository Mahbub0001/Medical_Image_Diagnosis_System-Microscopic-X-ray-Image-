# BioLens & HemaFusion — Capstone Project Defense Presentation

**File Generated:** `BioLens_HemaFusion_Presentation.pptx`  
**Slide Aspect Ratio:** 16:9 Widescreen (13.333" x 7.5")  
**Total Slides:** 14 Slides  
**Theme:** Obsidian Medical AI Dark Theme (`#0B1120` Background, `#182136` Slate Navy Cards, `#06B6D4` Cyan, `#6366F1` Indigo, `#10B981` Emerald)  
**Embedded Diagrams:** Methodology Flowchart, HemaFusion Ensemble Architecture, Grad-CAM Saliency, System Architecture & Technology Stack, Clinical Dashboard UI.

---

## Slide-by-Slide Content & Speaker Notes Outline

### Slide 1: Title & Author Metadata
- **Category:** CAPSTONE PROJECT DEFENSE | AI IN HEMATOLOGY
- **Title:** BioLens: Intelligent Microscopic Blood Cell Diagnosis & Staging System
- **Subtitle:** Powered by HemaFusion: A Unified Deep Ensemble Framework for Acute Leukemia, Malaria, and Anemia
- **Presented By:**
  - Mahir Ahamed Rohan (Student ID: 2202033)
  - Mahbub Ul Alam Bhuiyan (Student ID: 2202040)
- **Project Supervisor:**
  - Md. Rezaul Islam, Associate Professor, Department of Educational Technology (EdTE), University of Frontier Technology, Bangladesh
- **Speaker Notes:** Full opening greeting, welcoming the committee and supervisor, stating the core goal of providing an explainable, multi-condition hematological diagnostic platform.

---

### Slide 2: Introduction — The Global Hematologic Disease Burden
- **Category:** CLINICAL BACKGROUND & CONTEXT
- **Card 1 (Peripheral Blood Smears):** Gold standard diagnostic tool, cellular staging of malignant blast cells, intra-erythrocytic parasites, and RBC anomalies; critical need for early intervention.
- **Card 2 (Global Diagnostic Crisis):** Acute shortage of certified hematopathologists in LMICs; 15–30% inter-observer error rate; diagnostic fatigue causing delayed triaging.
- **Card 3 (The BioLens Paradigm):** Point-of-care AI-augmented hematology; replaces single-disease silos with a unified HemaFusion ensemble; pairs deep learning with Grad-CAM and instant PDF clinical reports.
- **Speaker Notes:** Detailed context on PBS microscopy, high volume of daily slides in developing countries, technician fatigue, and the need for standardized AI companions.

---

### Slide 3: Motivation — Overcoming Critical Flaws in Current Medical AI
- **Category:** PROBLEM STATEMENT & DRIVING NEED
- **Existing AI Limitations:** Isolated single-disease silos (malaria-only or leukemia-only); failure to handle clinical co-pathology; black-box decision skepticism; models trapped in Jupyter Notebooks without deployment.
- **BioLens Clinical Rationale:** Unified multi-condition triage under one platform; synergistic fusion of ConvNeXt, Swin-T, and EfficientNetV2; Grad-CAM interpretability; production-ready Next.js + FastAPI + Supabase microservices.
- **Core Research Question:** Highlighted in central callout container.
- **Speaker Notes:** Clear explanation of why single-disease models fail in real clinical workflows and why explainability is essential.

---

### Slide 4: Objectives — Systematic Goals of BioLens
- **Category:** RESEARCH SCOPE & DELIVERABLES
- **Objective 1:** Exhaustive empirical evaluation of 58 deep learning backbones across CNN and Vision Transformer families.
- **Objective 2:** Engineering the HemaFusion ensemble architecture with calibrated dynamic soft-voting across 7 target classes.
- **Objective 3:** Explainable AI integration via Grad-CAM, correlating visual heatmaps with cytopathological biomarkers.
- **Objective 4:** Deploying a production-grade clinical web platform with asynchronous processing, automated PDF reports, and encrypted database persistence.
- **Speaker Notes:** Step-by-step breakdown of each objective for the evaluation panel.

---

### Slide 5: Literature Review — Comparative Analysis & Research Gaps
- **Category:** STATE OF THE ART VS OUR APPROACH
- **Comparative Matrix (Table):**
  - Rawat et al. (2018) | Acute Leukemia (Binary) | Standard CNN | 86.60% | Binary only; no subtype classification; no XAI
  - Rahman et al. (2019) | Malaria Parasites | VGG-16 / ResNet-50 | 95.20% | Heavy parameter footprint; single-disease isolation
  - Al-Refi et al. (2022) | Anemia (RBC Morphology) | SVM + Handcrafted Features | 91.40% | Sensitive to staining artifacts; non-automated
  - **BioLens / HemaFusion (Ours)** | **Unified 3 Conditions (7 Classes)** | **HemaFusion Ensemble** | **97.15% Overall (100% ALL)** | **End-to-end clinical platform, multi-condition triaging, Grad-CAM XAI & PDF**
- **Speaker Notes:** Positions BioLens directly against prior literature and highlights novel contributions.

---

### Slide 6: Diagnostic Taxonomy & Dataset Ecosystem
- **Category:** DATA CURATION & MULTICENTER SOURCES
- **Top Metrics:** 19,842 Curated Images | 3 Major Pathologies | 7 Granular Classes
- **Leukemia (10,661 images):** C-NMC 2019 & SN-AM datasets; 4-class taxonomy (Benign, Early Pre-B, Pre-B, Pro-B ALL).
- **Malaria (5,000 images):** NIH / NLM Giemsa-stained thin smears; Parasitized (Plasmodium falciparum) vs Uninfected.
- **Anemia (4,181 images):** Microcytic / hypochromic vs normocytic normochromic RBCs; Albumentations augmentation pipeline.
- **Speaker Notes:** In-depth explanation of dataset provenance, class balance, and preprocessing rigor.

---

### Slide 7: Proposed Methodology — Systematic Workflow Architecture
- **Category:** END-TO-END PIPELINE & RESEARCH EXECUTION
- **Embedded Diagram:** `docs/images/methodology_flowchart.png` (High-resolution end-to-end flowchart)
- **Methodology Phases:**
  1. Phase 1: Data Ingestion, Stain Standardization, 70/15/15 Split
  2. Phase 2: Systematic 58-Backbone Benchmark Screening
  3. Phase 3: HemaFusion Heterogeneous Ensembling & Soft-Voting Calibration
  4. Phase 4: Grad-CAM Saliency Map Extraction
  5. Phase 5: Production Deployment & Clinical PDF Automation
- **Speaker Notes:** Walking the committee through the five distinct phases of execution.

---

### Slide 8: Model Architecture — The HemaFusion Ensemble System
- **Category:** DEEP LEARNING INNOVATIONS
- **Embedded Diagram:** `docs/images/ensemble_architecture.jpeg` (Complete multi-backbone neural network diagram)
- **Heterogeneous Mechanics:**
  - **ConvNeXt-Tiny:** 7x7 depthwise separable convolutions capturing fine intracellular texture and chromatin condensation.
  - **Swin Transformer-T:** Shifted-window multi-head self-attention modeling long-range spatial context and cell boundaries.
  - **EfficientNet-V2:** Fused-MBConv layers delivering parameter efficiency and scale invariance.
  - **Dynamic Soft-Voting:** Calibrated logit blending cancelling out individual model blind spots.
- **Speaker Notes:** Technical justification for why this specific tri-backbone combination was selected.

---

### Slide 9: Explainable AI — Grad-CAM Validation & Cytological Alignment
- **Category:** INTERPRETABILITY & CLINICAL TRUST
- **Embedded Diagram:** `paper/prediction.jpeg` (Grad-CAM activation overlays on pathological smear samples)
- **Pathological Concordance:**
  - Mathematical formulation of gradient-weighted class activation mapping.
  - Leukemia: Focus on enlarged blast nuclei and chromatin clumping.
  - Malaria: Zero background noise; precise localization of intracellular trophozoites.
  - Anemia: Activation over widened erythrocyte central pallor.
- **Speaker Notes:** Demonstrates that the AI has learned genuine biological morphology rather than background artifacts.

---

### Slide 10: System Architecture & Used Technology Stack
- **Category:** SOFTWARE ENGINEERING & INFRASTRUCTURE
- **Embedded Diagram:** `docs/images/combined_architecture_diagram.jpg` (Full-stack cloud microservices architecture)
- **Tech Stack Breakdown:**
  - **Frontend:** Next.js 14 (App Router), React 18, Tailwind CSS, Lucide Icons, jsPDF.
  - **Backend REST API:** FastAPI, asynchronous handlers, Pydantic schemas, deployed on Render Cloud.
  - **Deep Learning Core:** PyTorch 2.x, Torchvision, Albumentations, Timm, ONNX Runtime.
  - **Database & Persistence:** Supabase (PostgreSQL with Row Level Security, Auth, Realtime).
  - **Model Versioning:** Hugging Face Model Hub integration.
- **Speaker Notes:** Highlights modern software engineering best practices, sub-second inference, and secure patient storage.

---

### Slide 11: Experimental Results — Quantitative Performance Evaluation
- **Category:** EMPIRICAL VALIDATION & BENCHMARK SCREENING
- **Top Metric Badges:**
  - **97.15%** Overall Test Accuracy
  - **0.9715** Weighted F1-Score
  - **0.9993** Macro-Averaged AUROC
  - **100.0%** Acute Leukemia Subtype Accuracy (Zero Test Errors)
- **Comparative Results Table:**
  - ResNet-50: 91.80% Acc | 0.9130 F1
  - ConvNeXt-Tiny: 94.80% Acc | 0.9455 F1
  - Swin-T: 94.20% Acc | 0.9400 F1
  - **HemaFusion Ensemble (Ours): 97.15% Acc | 0.9715 F1 (+2.35% over best single backbone)**
- **Speaker Notes:** Clear explanation of quantitative results and why ensembling proved statistically superior.

---

### Slide 12: BioLens Clinical Platform — Interface & Patient Workflow
- **Category:** CLINICAL SOFTWARE IMPLEMENTATION
- **Embedded Diagram:** `paper/dashboard.jpeg` (BioLens interactive clinical diagnostic UI)
- **Workflow Steps:**
  1. Multi-Condition Diagnostic Hub with drag-and-drop dropzones.
  2. Sub-second inference displaying probability distribution and Grad-CAM overlays.
  3. Condition-gated upload validation protecting panel integrity.
  4. Instant one-click clinical PDF diagnostic report generation.
  5. Longitudinal patient tracking and historical trend analysis in Supabase.
- **Speaker Notes:** Explaining how BioLens fits into a doctor's actual daily hospital workflow.

---

### Slide 13: Conclusion & Future Works — The Road Ahead
- **Category:** KEY TAKEAWAYS & FUTURE DIRECTIONS
- **Research Summary:** Successful multi-condition unification; 97.15% overall accuracy and 100% ALL precision; clinical trust via Grad-CAM; end-to-end deployment.
- **Future Roadmap:**
  1. On-device edge deployment with INT8 quantization for smartphone microscopes.
  2. Gigapixel Whole Slide Imaging (WSI) with patch-level attention.
  3. Expanding to sickle cell disease and thalassemia.
  4. Prospective multi-center clinical trials in regional hospital laboratories.
- **Speaker Notes:** Summarizing the impact of the Capstone project and presenting a forward-looking vision.

---

### Slide 14: Key Academic References
- **Category:** SCHOLARLY LITERATURE & BENCHMARK SOURCES
- Standard bibliographic citations:
  1. Rawat & Wang (2018) — IEEE TNNLS
  2. Rahman et al. (2019) — Computers in Biology and Medicine
  3. Liu et al. (2021) — Swin Transformer (ICCV)
  4. Liu et al. (2022) — ConvNeXt (CVPR)
  5. Tan & Le (2021) — EfficientNetV2 (ICML)
  6. Selvaraju et al. (2017) — Grad-CAM (ICCV)
  7. World Health Organization (2023) — Diagnostic cytology disparities in LMICs
- **Speaker Notes:** Formal closing thanking the supervisor and panel, opening the floor for Q&A.
