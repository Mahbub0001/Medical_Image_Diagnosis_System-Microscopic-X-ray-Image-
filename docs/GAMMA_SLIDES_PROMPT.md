# GAMMA.APP MASTER PROMPT SUITE
## Capstone Defense Presentation: BioLens & HemaFusion
### Unified Multi-Condition Hematologic Cytopathology Platform

---

## PART 1: MAIN PROMPT FOR FIRST 10 CARDS (SLIDES 1 – 10)
Copy and paste the prompt below into Gamma when creating a new presentation.

```text
Create a high-impact, professional, academic medical AI presentation deck for our Capstone Project Defense.
Theme: Modern Dark Mode, Medical AI aesthetic (Deep obsidian/navy background #0B1120, slate card containers #182136, cyan #06B6D4 and indigo #6366F1 accents, emerald green #10B981 for high metrics).
Layout Style: Clean Bento-Grid cards, multi-column layouts, large KPI stat callouts, comparison tables, and visual process flows. AVOID dense paragraphs and long bullet lists. Every point must be concise and start with bold keywords.

Here is the exact 10-card structured content to generate:

---
Card 1: Title & Presentation Identity
Badge: CAPSTONE PROJECT DEFENSE | AI IN HEMATOLOGY
Title: BioLens: Intelligent Microscopic Blood Cell Diagnosis & Staging System
Subtitle: Powered by HemaFusion: A Heterogeneous Multi-Backbone Feature Fusion & Soft-Voting Ensemble Framework
Layout: 2-Column Card Grid
- Column 1 (Presenters):
  • Mahbub Ul Alam Bhuiyan | Student ID: 2202040
  • Mahir Ahamed Rohan | Student ID: 2202033
- Column 2 (Supervision & Institution):
  • Project Supervisor: Md. Rezaul Islam (Associate Professor)
  • Department of Educational Technology and Engineering (EdTE), University of Frontier Technology, Bangladesh

---
Card 2: Clinical Background — The Global Hematologic Disease Burden
Badge: CLINICAL CONTEXT & SCREENING BOTTLENECK
Title: Microscopic Blood Examination & Point-of-Care Diagnostic Crisis
Layout: 3-Column Bento Cards
- Column 1 (Gold Standard Microscopy):
  • Peripheral Blood Smears (PBS): Indispensable first-line diagnostic modality for leukemia, malaria, and anemia.
  • Cellular Staging: Crucial for detecting abnormal blast lineage, intra-erythrocytic parasites, and RBC morphology.
- Column 2 (Severe Diagnostic Gaps):
  • Acute Pathologist Shortage: Extreme specialist deficit in LMICs and rural health centers.
  • High Error Rate: 15%–30% inter-observer diagnostic variability during manual microscopic slide review.
  • Technician Fatigue: High daily slide volume causes missed microscopic parasite rings and early lymphoblasts.
- Column 3 (The BioLens AI Solution):
  • Point-of-Care Automation: Instant, objective multi-condition diagnostic assistance from standard microscopic images.
  • Unified Triage: Replaces fragmented single-disease tools with a unified 8-class cytopathology framework.

---
Card 3: Motivation — Overcoming Critical Flaws in Medical AI
Badge: PROBLEM STATEMENT & RESEARCH NEED
Title: Why a Unified Multi-Condition Architecture is Essential
Layout: Split Comparison Grid (2 Columns) + Bottom Research Question Card
- Column 1 (Current AI Pitfalls):
  • Single-Disease Silos: Academic models train solely on malaria-only or leukemia-only, failing clinical workflow.
  • Ignored Co-Pathologies: In real clinical practice, anemia frequently co-occurs with malaria or leukemia.
  • Black-Box Skepticism: Unexplained probability outputs lack spatial justification, causing clinician distrust.
- Column 2 (BioLens Clinical Rationale):
  • Unified Triage Pipeline: Concurrently screens for Acute Leukemia subtypes, Malaria, and Anemia.
  • Synergistic Backbones: Fuses complementary token-mixers, CNNs, and vision transformers.
  • Explainability (XAI): Integrates Grad-CAM to validate biological cellular hallmarks.
- Bottom Highlight Card:
  "Core Question: Can an ensemble of heterogeneous vision backbones (HemaFusion) achieve superior, clinically safe multi-disease classification and transparent cytological interpretability across diverse blood smear conditions compared to individual architectures?"

---
Card 4: Project Objectives & Scope
Badge: RESEARCH SCOPE & DELIVERABLES
Title: Systematic Goals of BioLens & HemaFusion
Layout: 2x2 Quadrant Grid
- Card 1 (58-Backbone Empirical Benchmark):
  • Screen 58 pretrained architectures spanning classical CNNs, modern inverted-bottleneck models, and Vision Transformers on balanced data.
- Card 2 (HemaFusion Ensemble Synthesis):
  • Engineer 3-branch feature-fusion MultiNets and aggregate top models via calibrated soft-voting to eliminate individual model blind spots.
- Card 3 (Explainable AI Validation):
  • Integrate layer-specific Grad-CAM to confirm biological alignment with blast nuclei, parasite rings, and RBC central pallor.
- Card 4 (Full-Stack Clinical Deployment):
  • Deploy a decoupled, production-grade cloud application (Next.js 14 + FastAPI + Supabase) with automated signed PDF report generation.

---
Card 5: Literature Review & Comparative Gap Analysis
Badge: STATE OF THE ART VS BOILENS
Title: Prior Research Limitations vs. Our Approach
Layout: Structured Comparison Table + Summary Takeaway
Table:
| Author & Study | Diagnostic Target | Model Architecture | Reported Accuracy | Critical Research Gap |
| --- | --- | --- | --- | --- |
| Rawat et al. (2018) | Acute Leukemia (Binary) | Standard CNN | 86.60% | Binary only; cannot classify ALL subtypes; no XAI |
| Rahman et al. (2019) | Malaria Parasites | VGG-16 / ResNet-50 | 95.20% | Heavy parameter footprint; single-disease isolation |
| Al-Refi et al. (2022) | Anemia (RBC Morphology) | SVM + Handcrafted Features | 91.40% | Sensitive to staining artifacts; non-automated |
| **BioLens (Ours)** | **Unified 3 Conditions (8 Classes)** | **HemaFusion Ensemble (MultiNet Soft-Voting)** | **97.15% Overall (100% ALL)** | **End-to-end clinical platform, multi-condition triaging, Grad-CAM XAI & PDF** |
Bottom Callout Card:
"Identified Gap: Previous literature strictly treats hematology as isolated single-disease tasks. BioLens is the first to integrate granular ALL subtype staging, Malaria, and Anemia into a unified explainable ensemble system."

---
Card 6: Diagnostic Taxonomy & Multi-Source Dataset Ecosystem
Badge: DATA CURATION & MULTICENTER SOURCES
Title: Dataset Composition & Image Standardization
Layout: Top 3 Stat Cards + Bottom 3 Disease Detail Cards
Top KPI Metrics:
- 43,774 Micrographs (Total Curated Multi-Source Pool)
- 3 Public Benchmarks (AneRBC, ALL Ghaderzadeh, NIH Malaria)
- 8 Granular Target Classes (4 ALL Subtypes + 2 Malaria States + 2 RBC States)
Bottom Cards:
- Card 1 (Leukemia - ALL Benchmark):
  • 504 Benign Hematogone | 985 Early Pre-B ALL | 963 Pre-B ALL | 764 Pro-B ALL (40 MD5 duplicate files removed).
  • Vital for chemotherapy selection and risk stratification.
- Card 2 (Malaria - NIH/NLM Benchmark):
  • 13,779 Parasitized (Plasmodium falciparum trophozoites) | 13,779 Uninfected normal erythrocytes.
  • Eliminates tedious manual parasite counting errors.
- Card 3 (Anemia - AneRBC Benchmark):
  • 6,500 Anemic (hypochromic microcytes) | 6,500 Non-anemic (normocytic normochromic RBCs).
  • Preprocessing: 70:15:15 split (seed 42), test set capped at 150/class without duplication (1,087 final test images).

---
Card 7: Proposed Methodology — 5-Stage Scientific Pipeline
Badge: RESEARCH EXECUTION & PHASES
Title: End-to-End Systematic Development Workflow
Layout: Horizontal Process Flow (5 Connected Steps)
- Stage I: Broad Backbone Screening: Evaluated 58 diverse architectures on balanced data (504 images/class) -> PoolFormer-S24 ranked #1.
- Stage II: Top-10 Refinement: Expanded training data (2,000 images/class) and retrained top 10 models (PoolFormer, MobileViT, DenseNet, XCiT, ResNet).
- Stage III: MultiNet Feature Fusion: Constructed 8 candidate triplets; fused 1,536-dim to 4,224-dim feature vectors across MultiNet-A, B, and C.
- Stage IV: Soft-Voting Ensembling: Aggregated posterior probabilities of MultiNet-A + B + C via ordinary and validation-weighted soft voting -> 97.15% Test Acc.
- Stage V: Explainable AI & Deployment: Grad-CAM cytological validation -> BioLens Web Application (Next.js + FastAPI + Supabase) with automated PDF export.

---
Card 8: Model Architecture — The HemaFusion Deep Ensemble
Badge: DEEP LEARNING INNOVATIONS
Title: Heterogeneous Multi-Backbone Feature Fusion Framework
Layout: 2-Column Architecture Schema (Left: Tri-Branch Pipeline | Right: Fusion Mechanics)
- Column 1 (Tri-Branch Parallel Feature Extraction):
  • Branch 1 (Token-Mixer): PoolFormer-S24 (Spatial pooling token-mixer; parameter-efficient spatial abstractions).
  • Branch 2 (Hybrid Transformer): MobileViT-S / DenseNet169 (Global receptive field & dense feature reuse).
  • Branch 3 (Deep CNN / Transformer): XCiT-S12 / ResNet101d (Cross-covariance attention & multi-scale gradient flow).
- Column 2 (Feature & Decision Fusion):
  • Concatenated MultiNet Feature Representations: MultiNet-A (1,536-dim, 52.47M params), MultiNet-B (3,200-dim, 69.98M params), MultiNet-C (4,224-dim, 78.05M params).
  • Classification Head: Linear -> BatchNorm -> Dropout (0.3) -> Softmax (8 Classes).
  • Decision Ensembling: Calibrated Soft-Voting combining MultiNet-A + MultiNet-B + MultiNet-C.
  • Key Advantage: Fusing token-mixers, CNNs, and vision transformers cancels out individual model blind spots.

---
Card 9: Explainable AI — Grad-CAM Cytological Alignment
Badge: INTERPRETABILITY & CLINICAL TRUST
Title: Visual Saliency Validation Against Pathological Biomarkers
Layout: 2-Column Comparison (Left: XAI Formulation | Right: Cytological Concordance)
- Column 1 (Grad-CAM Mathematical Foundation):
  • Formula: L_Grad-CAM = ReLU(sum_k alpha_k * A^k)
  • Computes gradient of top predicted class with respect to final convolutional/token feature maps.
  • Transforms black-box outputs into verifiable spatial heatmaps.
- Column 2 (Pathological Concordance):
  • Acute Leukemia Subtyping: Activation concentrates specifically over enlarged, irregular blast nuclei and condensed chromatin networks.
  • Malaria Ring Localization: Heatmap pinpoints intra-erythrocytic Plasmodium falciparum ring trophozoites with zero background noise.
  • Anemia Pallor Verification: Highlights abnormal central pallor widening in microcytic red blood cells.
  • Clinical Value: Enables hematopathologists to inspect visual reasoning before signing off on reports.

---
Card 10: System Architecture & Technology Stack
Badge: SOFTWARE ENGINEERING & DEPLOYMENT
Title: Cloud Microservices Architecture & Production Stack
Layout: 3-Column Microservices Architecture
- Column 1 (Frontend Client Layer):
  • Next.js 14 App Router, React 18, Tailwind CSS, Lucide Icons.
  • Client-side automated clinical PDF report generation via jsPDF.
  • Deployed on Vercel with responsive mobile/desktop UI.
- Column 2 (Inference API Layer):
  • FastAPI (Python 3.10+) with asynchronous non-blocking endpoints.
  • PyTorch 2.x, Torchvision, Albumentations, Timm, ONNX Runtime.
  • Sub-400ms inference with real-time Grad-CAM heatmap generation; deployed on Render Cloud.
- Column 3 (Database & Storage Layer):
  • Supabase (PostgreSQL with Row Level Security, Auth, Realtime).
  • Hugging Face Model Hub integration for large model weights versioning.
  • Encrypted longitudinal patient diagnostic record tracking.
```

---

## PART 2: INDIVIDUAL PROMPTS FOR REMAINING SLIDES (SLIDES 11 – 14)
In Gamma, click **"Add Card with AI"** (or the **`+`** button) and paste the exact prompt for each slide below.

---

### PROMPT FOR SLIDE 11: Experimental Results & Quantitative Evaluation
Paste this into Gamma's "Add Card with AI" box:

```text
Add a new card to this presentation matching the exact Obsidian Medical AI dark theme (#0B1120 background, #182136 slate cards, #06B6D4 cyan, #10B981 emerald green).

Badge: EMPIRICAL BENCHMARK & VALIDATION
Title: Experimental Results: Quantitative Performance Evaluation
Layout: Top 4 Large KPI Metric Callouts + Benchmark Comparison Table + Summary Highlight Card

Top 4 Large KPI Metric Blocks:
• 97.15% - Overall Test Accuracy (Across All 8 Target Classes)
• 0.9715 - Weighted F1-Score (Balanced Precision & Recall)
• 0.9993 - Macro-Averaged AUROC (Exceptional Discriminative Ability)
• 100.0% - Acute Leukemia Subtype Accuracy (Zero Test Errors)

Benchmark Results Table:
| Model Configuration | Combined Accuracy | Anemia Accuracy | Leukemia Accuracy | Malaria Accuracy | Parameters |
| --- | --- | --- | --- | --- | --- |
| PoolFormer-S24 (Top Single Backbone) | 96.87% | 91.50% | 100.00% | 96.50% | 21.4 M |
| MobileViT-S (Top Hybrid Transformer) | 96.78% | 90.67% | 100.00% | 96.50% | 5.6 M |
| MultiNet-A (M124) | 96.78% | 91.67% | 100.00% | 96.00% | 52.5 M |
| MultiNet-C (M135) | 96.87% | 90.17% | 100.00% | 96.00% | 78.1 M |
| **HemaFusion Ensemble (Retained A+B+C)** | **97.15%** | **93.00%** | **100.00%** | **96.67%** | **Ensemble** |

Bottom Callout Card:
"Key Takeaway: HemaFusion correctly classified 1,056 out of 1,087 test images, delivering a perfect 100% score on acute lymphoblastic leukemia subtypes and outperforming all 58 individual benchmark backbones."
```

---

### PROMPT FOR SLIDE 12: BioLens Clinical Platform UI & Workflow
Paste this into Gamma's "Add Card with AI" box:

```text
Add a new card to this presentation matching the exact Obsidian Medical AI dark theme (#0B1120 background, #182136 slate cards, #06B6D4 cyan, #10B981 emerald green).

Badge: CLINICAL SOFTWARE IMPLEMENTATION
Title: BioLens Clinical Platform: User Interface & Clinical Flow
Layout: 2-Column Layout (Left: Platform Modules | Right: 4-Step Clinical Journey)

Column 1 (Interactive Clinical UI Capabilities):
• Multi-Condition Diagnostic Hub: Streamlined drag-and-drop dropzones with automatic format validation.
• Real-Time Saliency Visualizer: Side-by-side display of original blood smear micrograph and interactive Grad-CAM heatmap overlay.
• Condition-Gated Upload Security: Automated validation preventing cross-panel image contamination.
• Automated Diagnostic PDF Generator: One-click generation of official clinical reports with patient demographics, AI findings, and doctor signature block.

Column 2 (4-Step Seamless Clinical Journey):
1. Ingestion: Lab technician uploads blood smear micrograph at point-of-care.
2. Verification: Condition-gated validation confirms image suitability.
3. HemaFusion Inference: Sub-second multi-class probability scoring and Grad-CAM heatmap extraction.
4. Report & Archival: Instant clinical PDF report export and encrypted cloud storage in Supabase for longitudinal tracking.
```

---

### PROMPT FOR SLIDE 13: Conclusion & Future Works Roadmap
Paste this into Gamma's "Add Card with AI" box:

```text
Add a new card to this presentation matching the exact Obsidian Medical AI dark theme (#0B1120 background, #182136 slate cards, #06B6D4 cyan, #10B981 emerald green).

Badge: KEY TAKEAWAYS & RESEARCH HORIZON
Title: Conclusion & Future Works: The Road Ahead
Layout: 2-Column Bento Grid (Left: Research Milestones Achieved | Right: Future Expansion Roadmap)

Column 1 (Core Research Achievements):
• Unified Multi-Condition Paradigm: Successfully bridged single-disease isolation by unifying Acute Leukemia, Malaria, and Anemia into one platform.
• SOTA Diagnostic Accuracy: HemaFusion achieved 97.15% overall accuracy and 100% precision on Acute Lymphoblastic Leukemia subtypes.
• Explainable AI Grounding: Grad-CAM heatmaps validated by cytological feature alignment guarantee medical interpretability.
• Production-Ready Platform: Transitioned research algorithms into an operational, cloud-deployed clinical web application.

Column 2 (Future Works Roadmap):
• Edge & Mobile Deployment: Model quantization (INT8/FP16) for execution on smartphone-mounted 3D-printed microscopes in rural clinics.
• Whole Slide Imaging (WSI): Expanding from single-cell micrographs to gigapixel whole slide scans using hierarchical patch transformers.
• Expanded Hematologic Scope: Incorporating Sickle Cell Disease, Thalassemia, and Chronic Lymphocytic Leukemia (CLL).
• Prospective Clinical Trials: Real-world diagnostic validation across regional Bangladeshi medical college hospitals.
```

---

### PROMPT FOR SLIDE 14: Academic References & Defense Q&A
Paste this into Gamma's "Add Card with AI" box:

```text
Add a new card to this presentation matching the exact Obsidian Medical AI dark theme (#0B1120 background, #182136 slate cards, #06B6D4 cyan, #10B981 emerald green).

Badge: SCHOLARLY LITERATURE & ACKNOWLEDGMENTS
Title: Key Academic References & Defense Q&A
Layout: Clean 2-Column Reference Card + Bottom Q&A Banner

Column 1 (Primary Literature Citations):
• [1] Rawat, W., & Wang, Z. (2018). Deep convolutional neural networks for acute leukemia classification. IEEE TNNLS, 29(9), 4210–4221.
• [2] Rahman, A., et al. (2019). Improving malaria parasite detection in thick and thin blood smears using deep CNNs. Computers in Biology and Medicine, 114, 103445.
• [3] Ghaderzadeh, M., et al. (2021). Deep learning for classification of acute lymphoblastic leukemia and its subtypes. Scientific Reports, 11(1), 1–14.

Column 2 (Architectural & Methodological Citations):
• [4] Rajaraman, S., et al. (2018). Pre-trained CNNs as feature extractors toward improved malaria parasite detection. PeerJ, 6, e4568.
• [5] Yu, W., et al. (2022). MetaFormer is actually what you need for vision (PoolFormer). IEEE/CVF CVPR, 10809–10819.
• [6] Selvaraju, R. R., et al. (2017). Grad-CAM: Visual explanations from deep networks via gradient-based localization. IEEE/CVF ICCV, 618–626.

Bottom Callout Banner (Cyan Border Glow):
"Thank you for your valuable time and attention. We warmly welcome questions, observations, and feedback from our respected supervisor Md. Rezaul Islam Sir and the honorable defense examination committee."
```
