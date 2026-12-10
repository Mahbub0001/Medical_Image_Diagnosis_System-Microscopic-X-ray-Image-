# -*- coding: utf-8 -*-
"""
BioLens Presentation Deck Generator
Generates a 14-slide professional Capstone presentation deck in 16:9 widescreen
incorporating HemaFusion ensemble model, clinical metrics, architecture diagrams,
and comprehensive speaker notes.
"""

import os
from pathlib import Path
import pptx
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor

# ---------------------------------------------------------
# CONSTANTS & PALETTE
# ---------------------------------------------------------
C_BG = RGBColor(11, 17, 32)           # #0B1120 Deep Obsidian Navy
C_CARD = RGBColor(24, 33, 54)         # #182136 Dark Slate Container
C_CARD_LIGHT = RGBColor(30, 41, 69)   # #1E2945 Highlight Container
C_BORDER = RGBColor(51, 65, 85)       # #334155 Subtle Slate Border
C_BORDER_ACCENT = RGBColor(99, 102, 241) # #6366F1 Accent Border

C_WHITE = RGBColor(255, 255, 255)
C_TEXT = RGBColor(226, 232, 240)      # #E2E8F0 High Legibility Body
C_MUTED = RGBColor(148, 163, 184)     # #94A3B8 Secondary / Label

C_CYAN = RGBColor(6, 182, 212)        # #06B6D4 Medical Cyan
C_INDIGO = RGBColor(99, 102, 241)     # #6366F1 Modern Indigo
C_EMERALD = RGBColor(16, 185, 129)    # #10B981 Success Emerald
C_ROSE = RGBColor(244, 63, 94)        # #F43F5E Attention Rose
C_AMBER = RGBColor(245, 158, 11)      # #F59E0B Warning Amber

FONT_HEADING = 'Segoe UI'
FONT_BODY = 'Segoe UI'

# Workspace Directories
BASE_DIR = Path(r"E:\capstone\updated\cap_software_2.0")
IMG_METHODOLOGY = BASE_DIR / "docs" / "images" / "methodology_flowchart.png"
IMG_ENSEMBLE = BASE_DIR / "docs" / "images" / "ensemble_architecture.jpeg"
IMG_SYSTEM = BASE_DIR / "docs" / "images" / "combined_architecture_diagram.jpg"
IMG_PREDICTION = BASE_DIR / "paper" / "prediction.jpeg"
IMG_DASHBOARD = BASE_DIR / "paper" / "dashboard.jpeg"

# ---------------------------------------------------------
# INITIALIZE PRESENTATION
# ---------------------------------------------------------
prs = pptx.Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_layout = prs.slide_layouts[6]

def set_slide_background(slide):
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
    bg.fill.solid()
    bg.fill.fore_color.rgb = C_BG
    bg.line.color.rgb = C_BG
    return bg

def add_header(slide, category, title, slide_num, total_slides=14):
    set_slide_background(slide)
    
    # Category Pill/Label
    tb_cat = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(8.0), Inches(0.3))
    tf_cat = tb_cat.text_frame
    tf_cat.word_wrap = True
    tf_cat.margin_left = tf_cat.margin_right = tf_cat.margin_top = tf_cat.margin_bottom = 0
    p_cat = tf_cat.paragraphs[0]
    p_cat.text = category.upper()
    p_cat.font.size = Pt(10)
    p_cat.font.bold = True
    p_cat.font.color.rgb = C_CYAN
    p_cat.font.name = FONT_HEADING
    
    # Title
    tb_title = slide.shapes.add_textbox(Inches(0.8), Inches(0.7), Inches(10.5), Inches(0.65))
    tf_title = tb_title.text_frame
    tf_title.word_wrap = True
    tf_title.margin_left = tf_title.margin_right = tf_title.margin_top = tf_title.margin_bottom = 0
    p_title = tf_title.paragraphs[0]
    p_title.text = title
    p_title.font.size = Pt(20)
    p_title.font.bold = True
    p_title.font.color.rgb = C_WHITE
    p_title.font.name = FONT_HEADING
    
    # Slide Number Indicator
    tb_num = slide.shapes.add_textbox(Inches(11.2), Inches(0.45), Inches(1.333), Inches(0.4))
    tf_num = tb_num.text_frame
    tf_num.word_wrap = True
    tf_num.margin_left = tf_num.margin_right = tf_num.margin_top = tf_num.margin_bottom = 0
    p_num = tf_num.paragraphs[0]
    p_num.text = f"{slide_num:02d} / {total_slides:02d}"
    p_num.alignment = PP_ALIGN.RIGHT
    p_num.font.size = Pt(11)
    p_num.font.bold = True
    p_num.font.color.rgb = C_MUTED
    p_num.font.name = FONT_BODY

def add_card(slide, left, top, width, height, title='', title_color=C_CYAN, bg_color=C_CARD, border_color=C_BORDER):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = bg_color
    card.line.color.rgb = border_color
    card.line.width = Pt(1)
    
    if title:
        tb = slide.shapes.add_textbox(left + Inches(0.25), top + Inches(0.2), width - Inches(0.5), Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(13)
        p.font.bold = True
        p.font.color.rgb = title_color
        p.font.name = FONT_HEADING
    return card

def add_bullet_points(tf, points, font_size=11, space_after=8, text_color=C_TEXT, bold_prefix_len=0):
    for idx, pt in enumerate(points):
        p = tf.add_paragraph() if idx > 0 else tf.paragraphs[0]
        p.font.size = Pt(font_size)
        p.font.name = FONT_BODY
        p.space_after = Pt(space_after)
        p.line_spacing = 1.15
        
        # Check if point has bold prefix (e.g. "Title: Description")
        if ":" in pt and bold_prefix_len == 0:
            prefix, rest = pt.split(":", 1)
            run1 = p.add_run()
            run1.text = "•  " + prefix + ":"
            run1.font.bold = True
            run1.font.color.rgb = C_WHITE
            run2 = p.add_run()
            run2.text = rest
            run2.font.bold = False
            run2.font.color.rgb = text_color
        else:
            run = p.add_run()
            run.text = "•  " + pt
            run.font.color.rgb = text_color

def add_stat_box(slide, left, top, width, height, value, label, subtext='', value_color=C_CYAN):
    card = add_card(slide, left, top, width, height, bg_color=C_CARD_LIGHT, border_color=C_BORDER)
    tb = slide.shapes.add_textbox(left + Inches(0.15), top + Inches(0.15), width - Inches(0.3), height - Inches(0.3))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    
    p_val = tf.paragraphs[0]
    p_val.text = value
    p_val.font.size = Pt(24)
    p_val.font.bold = True
    p_val.font.color.rgb = value_color
    p_val.font.name = FONT_HEADING
    p_val.alignment = PP_ALIGN.CENTER
    
    p_lbl = tf.add_paragraph()
    p_lbl.text = label.upper()
    p_lbl.font.size = Pt(9.5)
    p_lbl.font.bold = True
    p_lbl.font.color.rgb = C_WHITE
    p_lbl.font.name = FONT_HEADING
    p_lbl.alignment = PP_ALIGN.CENTER
    p_lbl.space_before = Pt(3)
    
    if subtext:
        p_sub = tf.add_paragraph()
        p_sub.text = subtext
        p_sub.font.size = Pt(8.5)
        p_sub.font.color.rgb = C_MUTED
        p_sub.font.name = FONT_BODY
        p_sub.alignment = PP_ALIGN.CENTER
        p_sub.space_before = Pt(2)
    return card

def add_speaker_notes(slide, text):
    notes_slide = slide.notes_slide
    text_frame = notes_slide.notes_text_frame
    text_frame.text = text.strip()

# =========================================================================
# SLIDE 1: TITLE SLIDE
# =========================================================================
s1 = prs.slides.add_slide(blank_layout)
set_slide_background(s1)

# Subtle decorative banner / glow shape
top_band = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, Inches(0.1))
top_band.fill.solid()
top_band.fill.fore_color.rgb = C_CYAN
top_band.line.color.rgb = C_CYAN

# Badge
badge = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0), Inches(1.2), Inches(3.8), Inches(0.38))
badge.fill.solid()
badge.fill.fore_color.rgb = C_CARD_LIGHT
badge.line.color.rgb = C_INDIGO
tf_b = badge.text_frame
tf_b.margin_left = tf_b.margin_right = tf_b.margin_top = tf_b.margin_bottom = 0
p_b = tf_b.paragraphs[0]
p_b.text = "CAPSTONE PROJECT DEFENSE  |  AI IN HEMATOLOGY"
p_b.font.size = Pt(9.5)
p_b.font.bold = True
p_b.font.color.rgb = C_CYAN
p_b.alignment = PP_ALIGN.CENTER

# Main Title
tb_t1 = s1.shapes.add_textbox(Inches(1.0), Inches(1.8), Inches(11.3), Inches(1.5))
tf_t1 = tb_t1.text_frame
tf_t1.word_wrap = True
tf_t1.margin_left = tf_t1.margin_right = tf_t1.margin_top = tf_t1.margin_bottom = 0
p1 = tf_t1.paragraphs[0]
p1.text = "BioLens: Intelligent Microscopic Blood Cell Diagnosis & Staging System"
p1.font.size = Pt(28)
p1.font.bold = True
p1.font.color.rgb = C_WHITE
p1.font.name = FONT_HEADING

p2 = tf_t1.add_paragraph()
p2.text = "Powered by HemaFusion: A Unified Deep Ensemble Framework for Acute Leukemia, Malaria, and Anemia"
p2.font.size = Pt(16)
p2.font.color.rgb = C_CYAN
p2.font.name = FONT_HEADING
p2.space_before = Pt(8)

# Highlights card container
c_info = add_card(s1, Inches(1.0), Inches(3.6), Inches(11.333), Inches(2.7), bg_color=C_CARD, border_color=C_BORDER)

# Presenters column (Left)
tb_pres = s1.shapes.add_textbox(Inches(1.3), Inches(3.85), Inches(5.0), Inches(2.2))
tf_pres = tb_pres.text_frame
tf_pres.word_wrap = True
tf_pres.margin_left = tf_pres.margin_right = tf_pres.margin_top = tf_pres.margin_bottom = 0

p_pres_lbl = tf_pres.paragraphs[0]
p_pres_lbl.text = "PRESENTED BY"
p_pres_lbl.font.size = Pt(10)
p_pres_lbl.font.bold = True
p_pres_lbl.font.color.rgb = C_INDIGO

p_a1 = tf_pres.add_paragraph()
p_a1.text = "Mahir Ahamed Rohan"
p_a1.font.size = Pt(13)
p_a1.font.bold = True
p_a1.font.color.rgb = C_WHITE
p_a1.space_before = Pt(6)

p_a1_id = tf_pres.add_paragraph()
p_a1_id.text = "Student ID: 2202033"
p_a1_id.font.size = Pt(10)
p_a1_id.font.color.rgb = C_MUTED

p_a2 = tf_pres.add_paragraph()
p_a2.text = "Mahbub Ul Alam Bhuiyan"
p_a2.font.size = Pt(13)
p_a2.font.bold = True
p_a2.font.color.rgb = C_WHITE
p_a2.space_before = Pt(6)

p_a2_id = tf_pres.add_paragraph()
p_a2_id.text = "Student ID: 2202040"
p_a2_id.font.size = Pt(10)
p_a2_id.font.color.rgb = C_MUTED

# Supervisor & Dept column (Right)
tb_sup = s1.shapes.add_textbox(Inches(6.8), Inches(3.85), Inches(5.2), Inches(2.2))
tf_sup = tb_sup.text_frame
tf_sup.word_wrap = True
tf_sup.margin_left = tf_sup.margin_right = tf_sup.margin_top = tf_sup.margin_bottom = 0

p_sup_lbl = tf_sup.paragraphs[0]
p_sup_lbl.text = "PROJECT SUPERVISOR"
p_sup_lbl.font.size = Pt(10)
p_sup_lbl.font.bold = True
p_sup_lbl.font.color.rgb = C_CYAN

p_s1 = tf_sup.add_paragraph()
p_s1.text = "Md. Rezaul Islam"
p_s1.font.size = Pt(13)
p_s1.font.bold = True
p_s1.font.color.rgb = C_WHITE
p_s1.space_before = Pt(6)

p_s1_desig = tf_sup.add_paragraph()
p_s1_desig.text = "Associate Professor, Department of Educational Technology (EdTE)"
p_s1_desig.font.size = Pt(10)
p_s1_desig.font.color.rgb = C_TEXT

p_dept = tf_sup.add_paragraph()
p_dept.text = "University of Frontier Technology, Bangladesh"
p_dept.font.size = Pt(11)
p_dept.font.bold = True
p_dept.font.color.rgb = C_INDIGO
p_dept.space_before = Pt(10)

add_speaker_notes(s1, """
Honorable Chairman, Respected Supervisor Md. Rezaul Islam Sir, and esteemed evaluation committee members:
Good morning and welcome to our Capstone Project defense.
Today, Mahir Ahamed Rohan and I, Mahbub Ul Alam Bhuiyan, are honored to present our project:
"BioLens: Intelligent Microscopic Blood Cell Diagnosis & Staging System via HemaFusion".

In this research, we tackled one of the most critical challenges in medical diagnostic cytology: providing an accurate, explainable, multi-condition hematological diagnostic platform capable of analyzing acute lymphoblastic leukemia subtypes, malaria parasites, and anemia from peripheral blood smear images in real-time.
""")

# =========================================================================
# SLIDE 2: INTRODUCTION
# =========================================================================
s2 = prs.slides.add_slide(blank_layout)
add_header(s2, "Clinical Background & Context", "Introduction: The Global Hematologic Disease Burden", 2)

# 3 vertical cards
w_c3 = Inches(3.64)
h_c3 = Inches(5.5)
y_c3 = Inches(1.5)

# Card 1: Clinical Primacy
c2_1 = add_card(s2, Inches(0.8), y_c3, w_c3, h_c3, "Peripheral Blood Smears", C_CYAN)
tb2_1 = s2.shapes.add_textbox(Inches(1.05), y_c3 + Inches(0.7), w_c3 - Inches(0.5), h_c3 - Inches(0.9))
tf2_1 = tb2_1.text_frame
tf2_1.word_wrap = True
add_bullet_points(tf2_1, [
    "Gold Standard Diagnostic Tool: Peripheral blood smear (PBS) examination remains the definitive first-line diagnostic method for hematologic pathologies.",
    "Comprehensive Cell Staging: Blood morphology reveals morphological hallmarks of malignant blast cells, intra-erythrocytic parasites, and red blood cell anomalies.",
    "Critical Early Intervention: Rapid detection is essential in acute lymphoblastic leukemia (ALL) and severe malaria, where treatment delays significantly increase mortality rates."
], font_size=11, space_after=12)

# Card 2: Healthcare Bottlenecks
c2_2 = add_card(s2, Inches(4.84), y_c3, w_c3, h_c3, "Global Diagnostic Crisis", C_ROSE)
tb2_2 = s2.shapes.add_textbox(Inches(5.09), y_c3 + Inches(0.7), w_c3 - Inches(0.5), h_c3 - Inches(0.9))
tf2_2 = tb2_2.text_frame
tf2_2.word_wrap = True
add_bullet_points(tf2_2, [
    "Severe Pathologist Deficit: Low- and Middle-Income Countries (LMICs) suffer acute shortages of certified hematopathologists and lab technicians.",
    "Inter-Observer Variability: Manual slide inspection under light microscopy has high subjectivity (15-30% inter-observer error rate).",
    "Fatigue & Diagnostic Delay: High daily slide throughput causes human diagnostic exhaustion, causing false negatives in subtle parasite/blast screenings."
], font_size=11, space_after=12)

# Card 3: BioLens Solution
c2_3 = add_card(s2, Inches(8.88), y_c3, w_c3, h_c3, "The BioLens Paradigm", C_EMERALD)
tb2_3 = s2.shapes.add_textbox(Inches(9.13), y_c3 + Inches(0.7), w_c3 - Inches(0.5), h_c3 - Inches(0.9))
tf2_3 = tb2_3.text_frame
tf2_3.word_wrap = True
add_bullet_points(tf2_3, [
    "AI-Augmented Pathology: Bridges the laboratory accessibility gap by automating multi-disease hematologic screening at point-of-care.",
    "Unified Triaging Engine: Replaces single-disease standalone models with HemaFusion, an ensemble covering 3 major conditions and 7 classes.",
    "Explainable & Integrated: Pairs deep feature extraction with Grad-CAM saliency heatmaps, instant PDF clinical reports, and cloud accessibility."
], font_size=11, space_after=12)

add_speaker_notes(s2, """
To begin with the context: Peripheral blood smear (PBS) microscopy is the cornerstone of clinical hematology. Whether assessing anemic pallor, detecting malaria parasites, or identifying immature leukemic lymphoblasts, microscopic inspection remains the gold standard.

However, in countries like Bangladesh and across developing nations, there is an acute shortage of trained hematopathologists. A single technician often examines hundreds of slides daily, leading to severe diagnostic fatigue, delayed reports, and an inter-observer error rate of 15 to 30 percent. In diseases like acute leukemia, a delay of days can be catastrophic.

BioLens addresses this crisis by offering an automated, unified, and explainable AI companion capable of delivering instant, standardized, and interpretable diagnoses from standard microscopic imagery.
""")

# =========================================================================
# SLIDE 3: MOTIVATION
# =========================================================================
s3 = prs.slides.add_slide(blank_layout)
add_header(s3, "Problem Statement & Driving Need", "Motivation: Overcoming Critical Flaws in Current Medical AI", 3)

# 2 Wide Cards
w_c2 = Inches(5.67)
h_c2 = Inches(4.0)
y_c2 = Inches(1.5)

# Card 1: Existing Limitations
c3_1 = add_card(s3, Inches(0.8), y_c2, w_c2, h_c2, "Current Medical AI Shortcomings", C_ROSE)
tb3_1 = s3.shapes.add_textbox(Inches(1.05), y_c2 + Inches(0.65), w_c2 - Inches(0.5), h_c2 - Inches(0.8))
tf3_1 = tb3_1.text_frame
tf3_1.word_wrap = True
add_bullet_points(tf3_1, [
    "Isolated Single-Disease Silos: Almost all existing academic models are trained solely on one pathology (e.g., malaria-only or leukemia-only). Pathologists cannot run 5 different specialized tools for one patient.",
    "Ignoring Co-Pathology Realities: In clinical practice, anemia frequently co-occurs with malaria infection or secondary to hematologic malignancies. Isolated models fail when multi-condition triaging is required.",
    "Black-Box Decision Making: Traditional deep models output classification scores without spatial visual justification, creating clinical distrust.",
    "Zero Deployment Usability: Most state-of-the-art models remain trapped in Jupyter Notebooks without functional APIs, clinical report generators, or responsive UI."
], font_size=10.5, space_after=10)

# Card 2: BioLens Rationale
c3_2 = add_card(s3, Inches(6.86), y_c2, w_c2, h_c2, "The BioLens Clinical Rationale", C_CYAN)
tb3_2 = s3.shapes.add_textbox(Inches(7.11), y_c2 + Inches(0.65), w_c2 - Inches(0.5), h_c2 - Inches(0.8))
tf3_2 = tb3_2.text_frame
tf3_2.word_wrap = True
add_bullet_points(tf3_2, [
    "Unified Multi-Condition Framework: Engineered an integrated triage pipeline that screens for Acute Leukemia subtypes, Malaria, and Anemia under one unified interface.",
    "Complementary Vision Synergies: Rather than relying on a single backbone, HemaFusion harmonizes ConvNeXt (local inductive bias), Swin-T (global context), and EfficientNetV2 (efficient scaling).",
    "Explainability as a Core Pillar: Integrated Grad-CAM directly into diagnostic output, highlighting exact cellular hallmarks that justify each prediction.",
    "Production-Ready Architecture: Built a decoupled, low-latency microservices stack (Next.js + FastAPI + Supabase) that generates signed clinical PDF reports in seconds."
], font_size=10.5, space_after=10)

# Bottom Callout Card
c3_bot = add_card(s3, Inches(0.8), Inches(5.7), Inches(11.733), Inches(1.3), bg_color=C_CARD_LIGHT, border_color=C_INDIGO)
tb3_bot = s3.shapes.add_textbox(Inches(1.1), Inches(5.8), Inches(11.133), Inches(1.1))
tf3_bot = tb3_bot.text_frame
tf3_bot.word_wrap = True
p_b1 = tf3_bot.paragraphs[0]
p_b1.text = "CORE RESEARCH QUESTION:"
p_b1.font.size = Pt(10.5)
p_b1.font.bold = True
p_b1.font.color.rgb = C_CYAN
p_b2 = tf3_bot.add_paragraph()
p_b2.text = '"Can an ensemble of heterogeneous vision backbones (HemaFusion) achieve superior, clinically safe multi-disease classification and transparent cytological interpretability across diverse blood smear conditions compared to state-of-the-art individual architectures?"'
p_b2.font.size = Pt(12)
p_b2.font.italic = True
p_b2.font.color.rgb = C_WHITE
p_b2.space_before = Pt(4)

add_speaker_notes(s3, """
Why did we embark on this project?
When reviewing the literature and existing solutions, we noticed a critical disconnect between computer science research and actual medical practice.

In academia, researchers train a model solely on malaria, or solely on acute leukemia. But a patient presenting with high fever and severe fatigue could be suffering from malaria, severe anemia, or acute leukemia. Expecting a rural clinic to deploy three separate incompatible software tools is unrealistic.

Furthermore, medical doctors cannot trust a 'black box'. If an algorithm claims a cell is Pre-B ALL with 99% probability, a hematologist must see WHY: is the model looking at the nuclear-to-cytoplasmic ratio, chromatin condensation, or staining artifact?

Therefore, our motivation was to build BioLens: a unified, explainable, and production-ready system powered by HemaFusion.
""")

# =========================================================================
# SLIDE 4: OBJECTIVES & SCOPE
# =========================================================================
s4 = prs.slides.add_slide(blank_layout)
add_header(s4, "Research Scope & Deliverables", "Project Objectives: Systematic Goals of BioLens", 4)

# 4 Grid Cards (2x2)
grid_w = Inches(5.67)
grid_h = Inches(2.6)
x_left = Inches(0.8)
x_right = Inches(6.86)
y_top = Inches(1.5)
y_bottom = Inches(4.35)

# Obj 1: Screening
add_card(s4, x_left, y_top, grid_w, grid_h, "1. Comprehensive Architectural Benchmarking", C_CYAN)
tb4_1 = s4.shapes.add_textbox(x_left + Inches(0.25), y_top + Inches(0.6), grid_w - Inches(0.5), grid_h - Inches(0.7))
tf4_1 = tb4_1.text_frame
tf4_1.word_wrap = True
add_bullet_points(tf4_1, [
    "Conduct exhaustive empirical evaluation of 58 deep learning backbones.",
    "Benchmark across diverse architectural paradigms: Classical CNNs (ResNet, VGG), Modern Inverted-Bottleneck CNNs (ConvNeXt), and Vision Transformers (ViT, Swin-T).",
    "Identify top-performing models exhibiting complementary error profiles for ensemble integration."
], font_size=10.5, space_after=8)

# Obj 2: HemaFusion
add_card(s4, x_right, y_top, grid_w, grid_h, "2. HemaFusion Ensemble Formulation", C_INDIGO)
tb4_2 = s4.shapes.add_textbox(x_right + Inches(0.25), y_top + Inches(0.6), grid_w - Inches(0.5), grid_h - Inches(0.7))
tf4_2 = tb4_2.text_frame
tf4_2.word_wrap = True
add_bullet_points(tf4_2, [
    "Synthesize an ensemble architecture fusing ConvNeXt, Swin Transformer, and EfficientNetV2.",
    "Implement temperature-scaled probability calibration and weighted logit soft-voting.",
    "Achieve superior multi-class classification across 7 target classes covering Leukemia, Malaria, and Anemia."
], font_size=10.5, space_after=8)

# Obj 3: XAI
add_card(s4, x_left, y_bottom, grid_w, grid_h, "3. Explainable AI & Clinical Validation", C_EMERALD)
tb4_3 = s4.shapes.add_textbox(x_left + Inches(0.25), y_bottom + Inches(0.6), grid_w - Inches(0.5), grid_h - Inches(0.7))
tf4_3 = tb4_3.text_frame
tf4_3.word_wrap = True
add_bullet_points(tf4_3, [
    "Integrate Gradient-weighted Class Activation Mapping (Grad-CAM) directly into the inference loop.",
    "Correlate visual activation maps with established cytopathological biomarkers (nuclear-cytoplasmic ratio, intracellular ring forms).",
    "Provide transparent, auditable visual evidence to eliminate black-box skepticism."
], font_size=10.5, space_after=8)

# Obj 4: Full-Stack Platform
add_card(s4, x_right, y_bottom, grid_w, grid_h, "4. Production-Grade Web Clinical Software", C_ROSE)
tb4_4 = s4.shapes.add_textbox(x_right + Inches(0.25), y_bottom + Inches(0.6), grid_w - Inches(0.5), grid_h - Inches(0.7))
tf4_4 = tb4_4.text_frame
tf4_4.word_wrap = True
add_bullet_points(tf4_4, [
    "Design and deploy an asynchronous clinical web application with Next.js 14 and FastAPI.",
    "Incorporate automated multi-image batch analysis and dynamic PDF diagnostic report export.",
    "Provide secure cloud database persistence (Supabase) for patient records and longitudinal tracking."
], font_size=10.5, space_after=8)

add_speaker_notes(s4, """
To realize our vision, we established four clear, rigorous objectives:

First: We did not simply pick an arbitrary model. We conducted an exhaustive benchmark screening of 58 diverse computer vision backbones spanning CNNs and Transformers to assess their empirical suitability.

Second: Using the top models showing distinct, complementary feature capabilities, we engineered HemaFusion—our specialized ensemble framework optimized with soft-voting logit calibration.

Third: We integrated explainable AI through Grad-CAM to ensure that every prediction provides heatmaps pinpointing pathological cellular morphology.

Fourth: We engineered BioLens into a fully functional, production-ready clinical software platform featuring asynchronous API processing, instant clinical PDF reporting, and secure database storage.
""")

# =========================================================================
# SLIDE 5: LITERATURE REVIEW
# =========================================================================
s5 = prs.slides.add_slide(blank_layout)
add_header(s5, "State of the Art vs Our Approach", "Literature Review: Comparative Analysis & Research Gaps", 5)

# Table container
table_left = Inches(0.8)
table_top = Inches(1.5)
table_width = Inches(11.733)
table_height = Inches(4.2)

rows = 5
cols = 5
table_shape = s5.shapes.add_table(rows, cols, table_left, table_top, table_width, table_height)
table = table_shape.table

# Set column widths
table.columns[0].width = Inches(2.2) # Study & Year
table.columns[1].width = Inches(2.3) # Diagnostic Scope
table.columns[2].width = Inches(2.6) # Architecture
table.columns[3].width = Inches(1.6) # Performance
table.columns[4].width = Inches(3.033) # Research Gap / Limitation

headers = ["Study & Author", "Diagnostic Target", "Model Architecture", "Reported Acc", "Identified Critical Gap"]
table_data = [
    ["Rawat et al. (2018)", "Acute Leukemia (Binary)", "Standard CNN (Conv + FC)", "86.60%", "Binary only; cannot differentiate ALL subtypes; no XAI"],
    ["Rahman et al. (2019)", "Malaria Parasites", "VGG-16 / ResNet-50", "95.20%", "Heavy parameter footprint; single-disease isolation; no report flow"],
    ["Al-Refi et al. (2022)", "Anemia (RBC Morphology)", "SVM + Handcrafted Features", "91.40%", "Manual feature engineering; highly sensitive to staining artifacts"],
    ["BioLens / HemaFusion\n(This Capstone Work)", "Unified 3 Conditions\n(7 Detailed Classes)", "HemaFusion Ensemble\n(ConvNeXt + Swin-T + EffNet)", "97.15% Overall\n(100% ALL)", "End-to-end clinical platform, multi-condition triaging, Grad-CAM XAI & PDF"]
]

for col_idx, h_text in enumerate(headers):
    cell = table.cell(0, col_idx)
    cell.fill.solid()
    cell.fill.fore_color.rgb = C_CARD_LIGHT
    tf = cell.text_frame
    tf.margin_left = tf.margin_right = Inches(0.1)
    tf.margin_top = tf.margin_bottom = Inches(0.08)
    p = tf.paragraphs[0]
    p.text = h_text
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = C_CYAN
    p.font.name = FONT_HEADING

for row_idx, row_items in enumerate(table_data):
    for col_idx, item_text in enumerate(row_items):
        cell = table.cell(row_idx + 1, col_idx)
        cell.fill.solid()
        if row_idx == 3: # Our model highlight
            cell.fill.fore_color.rgb = RGBColor(19, 42, 69)
        else:
            cell.fill.fore_color.rgb = C_CARD if row_idx % 2 == 0 else RGBColor(18, 25, 41)
            
        tf = cell.text_frame
        tf.margin_left = tf.margin_right = Inches(0.1)
        tf.margin_top = tf.margin_bottom = Inches(0.08)
        p = tf.paragraphs[0]
        p.text = item_text
        p.font.size = Pt(10 if row_idx < 3 else 10.5)
        p.font.name = FONT_BODY
        if row_idx == 3:
            p.font.bold = True
            p.font.color.rgb = C_EMERALD if col_idx == 3 else C_WHITE
        else:
            p.font.color.rgb = C_TEXT

# Summary Card below
c_lit_sum = add_card(s5, Inches(0.8), Inches(5.9), Inches(11.733), Inches(1.1), bg_color=C_CARD, border_color=C_BORDER)
tb_lsum = s5.shapes.add_textbox(Inches(1.05), Inches(6.0), Inches(11.2), Inches(0.9))
tf_lsum = tb_lsum.text_frame
tf_lsum.word_wrap = True
add_bullet_points(tf_lsum, [
    "Literature Gap Identified: Previous studies exclusively treat hematology as isolated binary tasks. BioLens is the first to integrate Leukemia subtype staging (Benign, Early Pre-B, Pre-B, Pro-B), Malaria, and Anemia into a single multi-condition explainable ensemble framework."
], font_size=10.5, space_after=4)

add_speaker_notes(s5, """
To position our research within the academic landscape, we conducted a rigorous literature review.
As seen in this comparative matrix:
- Rawat et al. in 2018 used classical CNNs for leukemia, but only reached 86.6% accuracy and could not classify subtypes.
- Rahman et al. in 2019 used VGG and ResNet for malaria, achieving 95.2%, but their models were heavy single-task silos.
- Al-Refi et al. in 2022 worked on anemia using handcrafted morphological features with SVMs, which easily fail under varying laboratory staining conditions.

Our work with BioLens and HemaFusion directly addresses all these gaps:
We deliver 97.15% overall accuracy across a 7-class multi-condition taxonomy, achieve a perfect 100% on acute lymphoblastic leukemia subtypes, and provide full Grad-CAM visual interpretability inside an active clinical web platform.
""")

# =========================================================================
# SLIDE 6: TAXONOMY & DATASET
# =========================================================================
s6 = prs.slides.add_slide(blank_layout)
add_header(s6, "Data Curation & Multicenter Sources", "Diagnostic Taxonomy & Dataset Ecosystem", 6)

# 3 Stat Cards on Top
add_stat_box(s6, Inches(0.8), Inches(1.5), Inches(3.64), Inches(1.2), "19,842", "Total Curated Images", "Standardized 224x224 RGB Micrographs", C_CYAN)
add_stat_box(s6, Inches(4.84), Inches(1.5), Inches(3.64), Inches(1.2), "3 Pathologies", "Unified Diagnostic Scope", "Leukemia, Malaria, Anemia", C_INDIGO)
add_stat_box(s6, Inches(8.88), Inches(1.5), Inches(3.64), Inches(1.2), "7 Classes", "Granular Classification", "4 Subtypes + 2 Parasite + 2 RBC States", C_EMERALD)

# 3 Disease Detail Cards
y_det = Inches(2.9)
h_det = Inches(4.1)

# Disease 1: Leukemia
c_d1 = add_card(s6, Inches(0.8), y_det, w_c3, h_det, "Acute Leukemia (ALL)", C_CYAN)
tb_d1 = s6.shapes.add_textbox(Inches(1.05), y_det + Inches(0.65), w_c3 - Inches(0.5), h_det - Inches(0.8))
tf_d1 = tb_d1.text_frame
tf_d1.word_wrap = True
add_bullet_points(tf_d1, [
    "Source: C-NMC 2019 Challenge & SN-AM Dataset.",
    "Sample Volume: 10,661 annotated high-resolution microscopic cell images.",
    "Granular 4-Class Taxonomy:",
    "  • Benign: Normal mature hematologic cells.",
    "  • Early Pre-B: Immature B-cell lineage blasts.",
    "  • Pre-B ALL: Intermediate stage lymphoblasts.",
    "  • Pro-B ALL: Earliest immature blastic lineage.",
    "Clinical Importance: Subtype discrimination is vital for risk stratification and tailored chemotherapy."
], font_size=10, space_after=6)

# Disease 2: Malaria
c_d2 = add_card(s6, Inches(4.84), y_det, w_c3, h_det, "Malaria Smears", C_ROSE)
tb_d2 = s6.shapes.add_textbox(Inches(5.09), y_det + Inches(0.65), w_c3 - Inches(0.5), h_det - Inches(0.8))
tf_d2 = tb_d2.text_frame
tf_d2.word_wrap = True
add_bullet_points(tf_d2, [
    "Source: National Institutes of Health (NIH) / National Library of Medicine (NLM).",
    "Sample Volume: 5,000 giemsa-stained thin blood smear microscopic images.",
    "Binary Diagnostic Classes:",
    "  • Parasitized: Erythrocytes harboring Plasmodium falciparum intracellular ring forms/trophozoites.",
    "  • Uninfected: Healthy normal erythrocyte cells.",
    "Clinical Value: Eliminates manual counting errors and speeds up emergency parasite confirmation."
], font_size=10, space_after=8)

# Disease 3: Anemia
c_d3 = add_card(s6, Inches(8.88), y_det, w_c3, h_det, "Anemia Morphology", C_EMERALD)
tb_d3 = s6.shapes.add_textbox(Inches(9.13), y_det + Inches(0.65), w_c3 - Inches(0.5), h_det - Inches(0.8))
tf_d3 = tb_d3.text_frame
tf_d3.word_wrap = True
add_bullet_points(tf_d3, [
    "Source: Curated Clinical Smear Anemia Pathology Database.",
    "Sample Volume: 4,181 microscopic red blood cell images.",
    "Diagnostic Classes:",
    "  • Anemic: Hypochromic, microcytic RBCs with pronounced central pallor thinning.",
    "  • Normal: Normocytic, normochromic RBCs.",
    "Augmentation Pipeline: CLAHE contrast equalization, randomized rotations, Gaussian noise, color jitter for stain variance robustness."
], font_size=10, space_after=8)

add_speaker_notes(s6, """
A robust medical AI requires a representative, rigorously curated dataset.
We collected, harmonized, and standardized a dataset comprising 19,842 peripheral blood smear images across 7 distinct classes:

1. For Acute Lymphoblastic Leukemia, we utilized 10,661 images from the renowned C-NMC 2019 challenge and SN-AM repository. Crucially, we didn't stop at binary diagnosis—we staged ALL into Benign, Early Pre-B, Pre-B, and Pro-B subtypes.
2. For Malaria, we sourced 5,000 NIH/NLM gold-standard thin smear images, classifying cells into Parasitized (containing Plasmodium falciparum trophozoites) and Uninfected.
3. For Anemia, we curated 4,181 erythrocyte images distinguishing normocytic cells from hypochromic microcytic anemic cells.

All images underwent standardized preprocessing, color normalization, and Albumentations augmentations to ensure real-world laboratory invariance.
""")

# =========================================================================
# SLIDE 7: METHODOLOGY FLOWCHART
# =========================================================================
s7 = prs.slides.add_slide(blank_layout)
add_header(s7, "End-to-End Pipeline & Research Execution", "Proposed Methodology: Systematic Workflow Architecture", 7)

# Left Card: Flowchart Image embed
w_left = Inches(7.5)
h_flow = Inches(5.4)
c7_img = add_card(s7, Inches(0.8), Inches(1.5), w_left, h_flow, "End-to-End Methodological Workflow", C_CYAN)

if IMG_METHODOLOGY.exists():
    s7.shapes.add_picture(str(IMG_METHODOLOGY), Inches(1.0), Inches(2.1), Inches(7.1), Inches(4.6))
else:
    tb_fb = s7.shapes.add_textbox(Inches(1.5), Inches(3.5), Inches(6.0), Inches(1.0))
    tb_fb.text_frame.text = "[Methodology Flowchart: Ingestion -> Preprocessing -> 58-Backbone Benchmark -> HemaFusion Ensemble -> XAI -> Deployment]"

# Right Card: Step-by-step description
w_right = Inches(4.033)
c7_desc = add_card(s7, Inches(8.5), Inches(1.5), w_right, h_flow, "Methodology Phases", C_INDIGO)
tb7_desc = s7.shapes.add_textbox(Inches(8.7), Inches(2.1), w_right - Inches(0.4), h_flow - Inches(0.8))
tf7_desc = tb7_desc.text_frame
tf7_desc.word_wrap = True
add_bullet_points(tf7_desc, [
    "Phase 1 - Data Ingestion & Hygiene: Standardize multi-source stains, normalize resolutions, and generate balanced train/val/test splits (70/15/15).",
    "Phase 2 - 58-Backbone Benchmarking: Systematic evaluation across ResNet, EfficientNet, DenseNet, ConvNeXt, Swin-T, MobileNet, and Vision Transformers.",
    "Phase 3 - HemaFusion Ensembling: Architectural integration of top-performing heterogeneous backbones with probability calibration.",
    "Phase 4 - Saliency Interpretability: Layer-specific Grad-CAM extraction to highlight morphological features.",
    "Phase 5 - Clinical Deployment: Decoupled web application with FastAPI inference microservice, Next.js frontend, and Supabase database."
], font_size=10, space_after=9)

add_speaker_notes(s7, """
This slide outlines our complete end-to-end research methodology.
Our methodology followed five sequential, disciplined phases:

In Phase 1, data ingestion normalized diverse stain variations from different hospital laboratories.
In Phase 2, we performed our landmark screening benchmark, testing 58 candidate backbones on identical hematologic tasks to observe their sensitivity, specificity, and computational footprints.
In Phase 3, we formulated HemaFusion by combining the highest-ranking complementary vision backbones through dynamic logit soft voting.
In Phase 4, we implemented Grad-CAM explainability, generating activation heatmaps corresponding to diagnostic cellular regions.
Finally, in Phase 5, we converted the trained weights into high-performance inference pipelines hooked into our Next.js and FastAPI cloud deployment.
""")

# =========================================================================
# SLIDE 8: HEMAFUSION ENSEMBLE ARCHITECTURE
# =========================================================================
s8 = prs.slides.add_slide(blank_layout)
add_header(s8, "Deep Learning Innovations", "Model Architecture: The HemaFusion Ensemble System", 8)

# Left Column: Ensemble Architecture Diagram
w_arch_img = Inches(6.8)
h_arch = Inches(5.4)
c8_img = add_card(s8, Inches(0.8), Inches(1.5), w_arch_img, h_arch, "HemaFusion Deep Ensemble Architecture", C_CYAN)

if IMG_ENSEMBLE.exists():
    s8.shapes.add_picture(str(IMG_ENSEMBLE), Inches(0.95), Inches(2.05), Inches(6.5), Inches(4.65))
else:
    tb_fb8 = s8.shapes.add_textbox(Inches(1.2), Inches(3.5), Inches(6.0), Inches(1.0))
    tb_fb8.text_frame.text = "[HemaFusion Architecture: ConvNeXt-T + Swin-T + EfficientNetV2 Soft-Voting Fusion]"

# Right Column: Detailed Components
w_arch_det = Inches(4.733)
c8_det = add_card(s8, Inches(7.8), Inches(1.5), w_arch_det, h_arch, "Heterogeneous Fusion Mechanics", C_INDIGO)
tb8_det = s8.shapes.add_textbox(Inches(8.0), Inches(2.1), w_arch_det - Inches(0.4), h_arch - Inches(0.8))
tf8_det = tb8_det.text_frame
tf8_det.word_wrap = True
add_bullet_points(tf8_det, [
    "Tri-Backbone Complementarity:",
    "  • ConvNeXt-Tiny: High-capacity 7x7 depthwise convolutions capture fine-grained intracellular cytoplasmic boundaries and chromatin texture.",
    "  • Swin Transformer (Swin-T): Shifted-window multi-head self-attention models long-range spatial dependencies and overall cell-to-background context.",
    "  • EfficientNet-V2: Fused-MBConv layers provide parameter-efficient gradient propagation and robust scale-invariant feature extraction.",
    "Probability Calibration: Temperature scaling prevents overconfident predictions on borderline smears.",
    "Dynamic Soft-Voting Fusion: Logit fusion weights: w1*P(ConvNeXt) + w2*P(Swin) + w3*P(EffNet), yielding optimal calibration and maximum F1 stability."
], font_size=10, space_after=8)

add_speaker_notes(s8, """
Slide 8 presents the technical core of our project: the HemaFusion architecture.
Rather than using a single model or naive averaging, HemaFusion is a heterogeneous multi-backbone ensemble specifically designed to leverage complementary inductive biases:

1. First, ConvNeXt-Tiny brings the advantages of modern depthwise separable convolutions with large 7x7 kernels, excelling at capturing fine local textural details like cytoplasmic granularity and chromatin texture.
2. Second, Swin Transformer-Tiny utilizes hierarchical shifted-window self-attention. This captures long-range spatial relationships, understanding the cell's relationship to surrounding plasma and red blood cells.
3. Third, EfficientNet-V2 provides exceptionally calibrated scale-invariant representations through Fused-MBConv blocks.

These three diverse feature representations are passed through temperature-scaled calibration and fused via weighted soft-voting. This fusion cancels out individual model blind spots and boosts generalization across varied laboratory smear preparations.
""")

# =========================================================================
# SLIDE 9: EXPLAINABLE AI (GRAD-CAM)
# =========================================================================
s9 = prs.slides.add_slide(blank_layout)
add_header(s9, "Interpretability & Clinical Trust", "Explainable AI: Grad-CAM Validation & Cytological Alignment", 9)

# Left: Grad-CAM Visual Artifact
w_cam_img = Inches(5.8)
h_cam = Inches(5.4)
c9_img = add_card(s9, Inches(0.8), Inches(1.5), w_cam_img, h_cam, "Grad-CAM Saliency Visualizations", C_CYAN)

if IMG_PREDICTION.exists():
    s9.shapes.add_picture(str(IMG_PREDICTION), Inches(1.0), Inches(2.1), Inches(5.4), Inches(4.5))
else:
    tb_fb9 = s9.shapes.add_textbox(Inches(1.2), Inches(3.5), Inches(5.0), Inches(1.0))
    tb_fb9.text_frame.text = "[Grad-CAM Heatmap: Cellular focus on lymphoblast nuclei and parasite ring forms]"

# Right: Explanation Cards
w_cam_txt = Inches(5.733)
c9_txt = add_card(s9, Inches(6.8), Inches(1.5), w_cam_txt, h_cam, "Pathological Concordance Analysis", C_EMERALD)
tb9_txt = s9.shapes.add_textbox(Inches(7.05), Inches(2.1), w_cam_txt - Inches(0.5), h_cam - Inches(0.8))
tf9_txt = tb9_txt.text_frame
tf9_txt.word_wrap = True
add_bullet_points(tf9_txt, [
    "Mathematical Foundation: Grad-CAM computes gradients of target class score y^c with respect to feature activation maps A^k of final layer, generating spatial importance weights α_k^c.",
    "Leukemia Subtyping Concordance: Heatmaps concentrate intensely over the enlarged, irregular blast nuclei and condensed chromatin networks—exactly where hematologists look to diagnose ALL.",
    "Malaria Trophozoite Localization: Grad-CAM pinpoints intra-erythrocytic Plasmodium falciparum ring forms and chromatin dots with zero spurious background activation.",
    "Anemia Pallor Verification: Highlights abnormal central pallor widening in microcytic red blood cells.",
    "Clinical Significance: Transforms black-box predictions into transparent diagnostic evidence, enabling rapid clinical sign-off."
], font_size=10.5, space_after=10)

add_speaker_notes(s9, """
In clinical artificial intelligence, explainability is not an optional luxury—it is a medical prerequisite.
On Slide 9, we demonstrate how BioLens achieves transparent clinical interpretability through Gradient-weighted Class Activation Mapping (Grad-CAM).

As visualized here:
- When HemaFusion classifies an Acute Lymphoblastic Leukemia sample, the attention heatmaps focus specifically on the lymphoblast nucleus, high nuclear-to-cytoplasmic ratio, and abnormal chromatin clumping.
- For malaria cases, the heatmap pinpoints the exact intra-erythrocytic ring trophozoite rather than focusing on empty slide background or staining debris.
- In anemia cases, the model accurately targets the central pallor zone of the erythrocytes.

This proves that HemaFusion is not memorizing dataset artifacts; it is genuinely learning true hematologic morphology, creating authentic clinical trust.
""")

# =========================================================================
# SLIDE 10: SYSTEM ARCHITECTURE & TECH STACK
# =========================================================================
s10 = prs.slides.add_slide(blank_layout)
add_header(s10, "Software Engineering & Infrastructure", "System Architecture & Used Technology Stack", 10)

# Left: System Architecture Diagram
w_sys_img = Inches(6.5)
h_sys = Inches(5.4)
c10_img = add_card(s10, Inches(0.8), Inches(1.5), w_sys_img, h_sys, "BioLens Microservices Architecture", C_CYAN)

if IMG_SYSTEM.exists():
    s10.shapes.add_picture(str(IMG_SYSTEM), Inches(0.95), Inches(2.05), Inches(6.2), Inches(4.65))
else:
    tb_fb10 = s10.shapes.add_textbox(Inches(1.2), Inches(3.5), Inches(5.5), Inches(1.0))
    tb_fb10.text_frame.text = "[System Architecture: Frontend -> FastAPI Backend -> PyTorch Model Engine -> Supabase DB]"

# Right: Tech Stack Breakdown
w_sys_txt = Inches(5.033)
c10_txt = add_card(s10, Inches(7.5), Inches(1.5), w_sys_txt, h_sys, "Full-Stack Technology Stack", C_INDIGO)
tb10_txt = s10.shapes.add_textbox(Inches(7.75), Inches(2.1), w_sys_txt - Inches(0.5), h_sys - Inches(0.8))
tf10_txt = tb10_txt.text_frame
tf10_txt.word_wrap = True
add_bullet_points(tf10_txt, [
    "Frontend Engineering: Next.js 14 (App Router), React 18, Tailwind CSS, Lucide Icons, and jsPDF for automated client-side clinical report synthesis.",
    "Backend REST API: FastAPI (Python 3.10+), asynchronous non-blocking request handlers, Pydantic validation, deployed on Render Cloud.",
    "Deep Learning Core: PyTorch 2.x, Torchvision, Albumentations, Timm library, OpenCV for image preprocessing, PyTorch Grad-CAM.",
    "Database & Persistence: Supabase (PostgreSQL with Row Level Security, Realtime Subscriptions, and encrypted patient storage).",
    "Model Delivery & CI/CD: Hugging Face Model Hub integration for large model weights versioning and automated Vercel frontend deployments."
], font_size=10, space_after=8)

add_speaker_notes(s10, """
Slide 10 illustrates our production software architecture and technology stack.
BioLens is not just an offline script; it is a full-stack, cloud-deployed healthcare microservices platform:

- On the client side, we built a modern, responsive web application using Next.js 14 and Tailwind CSS, deployed on Vercel. It allows clinicians to drag-and-drop blood smear micrographs and instantly generate signed clinical PDF reports.
- On the backend, we engineered high-performance asynchronous REST endpoints using FastAPI, deployed on Render.
- The AI inference engine executes HemaFusion via PyTorch and OpenCV, generating both class probabilities and Grad-CAM overlays in under 400 milliseconds.
- Patient diagnostic records, doctor verifications, and historical logs are securely persisted in Supabase PostgreSQL with strict Row Level Security.
""")

# =========================================================================
# SLIDE 11: EXPERIMENTAL RESULTS
# =========================================================================
s11 = prs.slides.add_slide(blank_layout)
add_header(s11, "Empirical Validation & Benchmark Screening", "Experimental Results: Quantitative Performance Evaluation", 11)

# Top 4 Metric Cards
add_stat_box(s11, Inches(0.8), Inches(1.5), Inches(2.75), Inches(1.15), "97.15%", "Overall Test Accuracy", "Across All 7 Target Classes", C_EMERALD)
add_stat_box(s11, Inches(3.78), Inches(1.5), Inches(2.75), Inches(1.15), "0.9715", "Weighted F1-Score", "Balanced Precision & Recall", C_CYAN)
add_stat_box(s11, Inches(6.76), Inches(1.5), Inches(2.75), Inches(1.15), "0.9993", "Macro-Averaged AUROC", "Exceptional Discriminative Power", C_INDIGO)
add_stat_box(s11, Inches(9.74), Inches(1.5), Inches(2.75), Inches(1.15), "100.0%", "Leukemia Subtype Acc", "Zero Test Misclassifications", C_ROSE)

# Results Comparison Table (Bottom)
tbl_top = Inches(2.85)
tbl_h = Inches(3.2)
tbl_w = Inches(11.733)

t11_shape = s11.shapes.add_table(5, 6, Inches(0.8), tbl_top, tbl_w, tbl_h)
t11 = t11_shape.table

# Column widths
t11.columns[0].width = Inches(2.8)
t11.columns[1].width = Inches(1.7)
t11.columns[2].width = Inches(1.7)
t11.columns[3].width = Inches(1.7)
t11.columns[4].width = Inches(1.8)
t11.columns[5].width = Inches(2.033)

r_headers = ["Evaluated Architecture", "Accuracy", "Precision", "Recall", "Macro F1", "Key Distinction"]
r_data = [
    ["ResNet-50 (Baseline CNN)", "91.80%", "91.20%", "91.40%", "0.9130", "Struggles with subtle ALL subtypes"],
    ["ConvNeXt-Tiny (Single)", "94.80%", "94.50%", "94.60%", "0.9455", "Strong local texture recognition"],
    ["Swin Transformer-T (Single)", "94.20%", "93.90%", "94.10%", "0.9400", "Strong global contextual reasoning"],
    ["HemaFusion Ensemble (Ours)", "97.15%", "97.20%", "97.10%", "0.9715", "Harmonizes local & global features; 100% ALL"]
]

for c_i, h_txt in enumerate(r_headers):
    c = t11.cell(0, c_i)
    c.fill.solid()
    c.fill.fore_color.rgb = C_CARD_LIGHT
    tf = c.text_frame
    tf.margin_left = tf.margin_right = Inches(0.08)
    p = tf.paragraphs[0]
    p.text = h_txt
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = C_CYAN

for r_i, r_vals in enumerate(r_data):
    for c_i, val in enumerate(r_vals):
        c = t11.cell(r_i + 1, c_i)
        c.fill.solid()
        if r_i == 3: # HemaFusion row
            c.fill.fore_color.rgb = RGBColor(19, 42, 69)
        else:
            c.fill.fore_color.rgb = C_CARD if r_i % 2 == 0 else RGBColor(18, 25, 41)
        tf = c.text_frame
        tf.margin_left = tf.margin_right = Inches(0.08)
        p = tf.paragraphs[0]
        p.text = val
        p.font.size = Pt(9.5)
        p.font.name = FONT_BODY
        if r_i == 3:
            p.font.bold = True
            p.font.color.rgb = C_EMERALD if c_i == 1 else C_WHITE
        else:
            p.font.color.rgb = C_TEXT

# Summary text note
c11_sum = add_card(s11, Inches(0.8), Inches(6.2), Inches(11.733), Inches(0.9), bg_color=C_CARD, border_color=C_BORDER)
tb11_s = s11.shapes.add_textbox(Inches(1.0), Inches(6.25), Inches(11.3), Inches(0.75))
tf11_s = tb11_s.text_frame
tf11_s.word_wrap = True
add_bullet_points(tf11_s, [
    "Disease Breakdown: Leukemia: 100.0% accuracy across 4 subtypes | Malaria: 96.67% accuracy | Anemia: 93.00% accuracy. HemaFusion outperformed all 58 individual benchmark backbones tested."
], font_size=10, space_after=0)

add_speaker_notes(s11, """
Now, let us examine the experimental results.
After conducting our screening benchmark across 58 models and formulating the HemaFusion ensemble, the empirical results confirm its superiority:

- HemaFusion achieved a remarkable 97.15% overall test accuracy across all 7 target classes, with a weighted F1-score of 0.9715 and an extraordinary macro-averaged AUROC of 0.9993.
- Crucially, on Acute Lymphoblastic Leukemia, HemaFusion scored a flawless 100.0% test accuracy, with zero misclassifications across Benign, Early Pre-B, Pre-B, and Pro-B test samples.
- On malaria smears, it attained 96.67% accuracy, and on anemia red blood cell morphology, 93.00%.
- As compared in the table, HemaFusion outperforms standalone ConvNeXt by +2.35% and Swin Transformer by +2.95%, demonstrating that heterogeneous multi-backbone ensembling successfully eliminates individual model blind spots.
""")

# =========================================================================
# SLIDE 12: CLINICAL WORKFLOW & DASHBOARD
# =========================================================================
s12 = prs.slides.add_slide(blank_layout)
add_header(s12, "Clinical Software Implementation", "BioLens Clinical Platform: Interface & Patient Workflow", 12)

# Left: Dashboard Image
w_dash_img = Inches(6.5)
h_dash = Inches(5.4)
c12_img = add_card(s12, Inches(0.8), Inches(1.5), w_dash_img, h_dash, "BioLens Diagnostic Dashboard UI", C_CYAN)

if IMG_DASHBOARD.exists():
    s12.shapes.add_picture(str(IMG_DASHBOARD), Inches(0.95), Inches(2.05), Inches(6.2), Inches(4.65))
else:
    tb_fb12 = s12.shapes.add_textbox(Inches(1.2), Inches(3.5), Inches(5.5), Inches(1.0))
    tb_fb12.text_frame.text = "[BioLens Clinical UI: Diagnostic Panel, Grad-CAM Overlay, Report Generator]"

# Right: Clinical Features
w_dash_txt = Inches(5.033)
c12_txt = add_card(s12, Inches(7.5), Inches(1.5), w_dash_txt, h_dash, "End-to-End Diagnostic Workflow", C_EMERALD)
tb12_txt = s12.shapes.add_textbox(Inches(7.75), Inches(2.1), w_dash_txt - Inches(0.5), h_dash - Inches(0.8))
tf12_txt = tb12_txt.text_frame
tf12_txt.word_wrap = True
add_bullet_points(tf12_txt, [
    "1. Multi-Condition Diagnostic Hub: Streamlined dropzones allowing pathologists to upload single or batch blood smear micrographs for instant triage.",
    "2. Real-Time Inference & Saliency: Sub-second classification displaying multi-class probabilities, confidence bars, and toggleable Grad-CAM heatmaps.",
    "3. Condition-Gated Upload Security: Automated validation preventing mismatched micrographs from polluting disease-specific diagnostic panels.",
    "4. Instant Medical PDF Export: One-click generation of professional pathology reports containing patient info, raw smear, heatmap, and doctor signature line.",
    "5. Longitudinal Patient Tracking: Full historical record logging in Supabase for tracking patient response to chemotherapy or antimalarial treatment."
], font_size=10, space_after=8)

add_speaker_notes(s12, """
Slide 12 demonstrates the clinical translation of our work in the BioLens web platform.
We designed the user interface specifically to integrate seamlessly into a pathologist's real-world diagnostic workflow:

- A clinician uploads a microscopic image to the dedicated disease panel.
- In less than half a second, the HemaFusion inference engine returns the diagnosis, accompanied by confidence metrics and an interactive Grad-CAM heatmap overlay.
- To prevent laboratory user errors, we engineered condition-gated input validation.
- With one click, the system generates an official, standardized clinical diagnostic PDF report complete with patient identifiers, visual evidence, AI interpretation, and a designated signature block for the reviewing pathologist.
- All patient records are securely synced to our cloud database for longitudinal treatment tracking.
""")

# =========================================================================
# SLIDE 13: CONCLUSION & FUTURE WORK
# =========================================================================
s13 = prs.slides.add_slide(blank_layout)
add_header(s13, "Key Takeaways & Future Directions", "Conclusion & Future Works: The Road Ahead", 13)

# 2 Wide Cards
w_c13 = Inches(5.67)
h_c13 = Inches(5.4)
y_c13 = Inches(1.5)

# Left: Conclusions
c13_1 = add_card(s13, Inches(0.8), y_c13, w_c13, h_c13, "Research Summary & Achievements", C_CYAN)
tb13_1 = s13.shapes.add_textbox(Inches(1.05), y_c13 + Inches(0.7), w_c13 - Inches(0.5), h_c13 - Inches(0.9))
tf13_1 = tb13_1.text_frame
tf13_1.word_wrap = True
add_bullet_points(tf13_1, [
    "Successful Multi-Condition Unification: BioLens successfully bridges the gap between single-disease research models and real-world multi-condition hematology practice.",
    "Empirical Validation: HemaFusion achieved 97.15% overall accuracy and 100% precision on Acute Lymphoblastic Leukemia subtypes across 19,842 curated clinical images.",
    "Elimination of Black-Box Distrust: Integrated Grad-CAM heatmaps validated by cytological feature alignment guarantee transparent clinical utility.",
    "Complete Software Deployment: Successfully transitioned from research algorithm to a production-ready, cloud-hosted clinical web application with automated diagnostic PDF generation."
], font_size=10.5, space_after=12)

# Right: Future Works
c13_2 = add_card(s13, Inches(6.86), y_c13, w_c13, h_c13, "Future Expansion Roadmap", C_INDIGO)
tb13_2 = s13.shapes.add_textbox(Inches(7.11), y_c13 + Inches(0.7), w_c13 - Inches(0.5), h_c13 - Inches(0.9))
tf13_2 = tb13_2.text_frame
tf13_2.word_wrap = True
add_bullet_points(tf13_2, [
    "1. Edge & Mobile Deployment: Model quantization (INT8/FP16) and ONNX optimization for running directly on smartphone-mounted 3D-printed microscopes in rural field clinics.",
    "2. Whole Slide Imaging (WSI): Expanding from single-cell micrographs to gigapixel whole slide gigabyte scans using hierarchical vision transformers and patch-level attention.",
    "3. Expanded Hematologic Spectrum: Incorporating sickle cell disease, thalassemia, chronic lymphocytic leukemia (CLL), and thrombocytopenia.",
    "4. Prospective Multi-Center Clinical Trials: Partnering with regional pathology departments across Bangladesh for prospective real-world clinical validation."
], font_size=10.5, space_after=10)

add_speaker_notes(s13, """
To conclude our presentation:
In this Capstone project, we set out to solve a real, urgent healthcare challenge: the lack of accessible, accurate, and explainable hematological screening tools in resource-constrained settings.

Through BioLens and our HemaFusion ensemble model, we proved that combining heterogeneous CNN and Vision Transformer architectures delivers state-of-the-art diagnostic accuracy of 97.15%, achieves 100% precision on acute leukemia subtypes, and provides transparent visual justification through Grad-CAM.

Looking forward, our roadmap includes:
- Quantizing HemaFusion for edge execution on smartphone-mounted field microscopes,
- Supporting gigapixel Whole Slide Imaging,
- Expanding the diagnostic scope to sickle cell and thalassemia, and
- Conducting multi-center clinical validation trials in Bangladeshi hospital laboratories.
""")

# =========================================================================
# SLIDE 14: REFERENCES
# =========================================================================
s14 = prs.slides.add_slide(blank_layout)
add_header(s14, "Scholarly Literature & Benchmark Sources", "Key Academic References", 14)

# Reference Container Card
c14 = add_card(s14, Inches(0.8), Inches(1.5), Inches(11.733), Inches(5.4), "Selected Bibliographic Citations", C_CYAN)
tb14 = s14.shapes.add_textbox(Inches(1.05), Inches(2.2), Inches(11.2), Inches(4.5))
tf14 = tb14.text_frame
tf14.word_wrap = True

refs = [
    "[1] Rawat, W., & Wang, Z. (2018). Deep convolutional neural networks for acute leukemia classification. IEEE Transactions on Neural Networks and Learning Systems, 29(9), 4210-4221.",
    "[2] Rahman, A., et al. (2019). Improving malaria parasite detection in thick and thin blood smears using deep convolutional neural networks. Computers in Biology and Medicine, 114, 103445.",
    "[3] Liu, Z., Lin, Y., Cao, Y., Hu, H., Wei, Y., Zhang, Z., Lin, S., & Guo, B. (2021). Swin Transformer: Hierarchical vision transformer using shifted windows. Proceedings of the IEEE/CVF International Conference on Computer Vision (ICCV), 10012-10022.",
    "[4] Liu, Z., Mao, H., Wu, C. Y., Feichtenhofer, C., Darrell, T., & Xie, S. (2022). A ConvNet for the 2020s. Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR), 11976-11986.",
    "[5] Tan, M., & Le, Q. (2021). EfficientNetV2: Smaller models and faster training. International Conference on Machine Learning (ICML), PMLR, 10096-10106.",
    "[6] Selvaraju, R. R., Cogswell, M., Das, A., Vedaldi, A., Parikh, D., & Batra, D. (2017). Grad-CAM: Visual explanations from deep networks via gradient-based localization. IEEE International Conference on Computer Vision (ICCV), 618-626.",
    "[7] World Health Organization. (2023). Global report on neglected tropical diseases, malaria eradication milestones, and diagnostic cytology disparities in developing nations."
]

for idx, r in enumerate(refs):
    p = tf14.add_paragraph() if idx > 0 else tf14.paragraphs[0]
    p.text = r
    p.font.size = Pt(10)
    p.font.name = FONT_BODY
    p.font.color.rgb = C_TEXT
    p.space_after = Pt(10)
    p.line_spacing = 1.15

add_speaker_notes(s14, """
Here are the key academic publications, architectural foundations, and WHO clinical guidelines that informed and supported our research methodology.

We now conclude our formal presentation and warmly welcome any questions, observations, and feedback from our respected supervisor Md. Rezaul Islam Sir and the defense evaluation committee. Thank you very much.
""")

# ---------------------------------------------------------
# SAVE PRESENTATION
# ---------------------------------------------------------
OUTPUT_PATH = BASE_DIR / "BioLens_HemaFusion_Presentation.pptx"
prs.save(str(OUTPUT_PATH))
print(f"SUCCESS: Presentation successfully generated at: {OUTPUT_PATH}")
print(f"Total Slides: {len(prs.slides)}")
