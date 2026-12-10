# -*- coding: utf-8 -*-
"""
BioLens & HemaFusion — Professional Capstone Defense Presentation Generator
Dark obsidian theme, diagram-rich, image-embedded, concise.
"""
from pathlib import Path
import pptx
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor

# ─── PATHS ────────────────────────────────────────────────────────────────────
BASE = Path(r"E:\capstone\updated\cap_software_2.0")
IMG = {
    "flowchart":   BASE / "docs/images/methodology_flowchart.png",
    "ensemble":    BASE / "docs/images/ensemble_architecture.jpeg",
    "system":      BASE / "docs/images/combined_architecture_diagram.jpg",
    "blood_diag":  BASE / "docs/images/concise_blood_diagram_1786647421176.jpg",
    "prediction":  BASE / "paper/prediction.jpeg",
    "dashboard":   BASE / "paper/dashboard.jpeg",
}
OUT = BASE / "BioLens_Professional_Presentation.pptx"

# ─── PALETTE ──────────────────────────────────────────────────────────────────
BG1     = RGBColor(0x0D, 0x1B, 0x2A)   # top bg
BG2     = RGBColor(0x0B, 0x11, 0x20)   # bottom bg
CARD    = RGBColor(0x1E, 0x29, 0x3B)   # card fill
CARD2   = RGBColor(0x15, 0x1F, 0x32)   # alt card
BORDER  = RGBColor(0x33, 0x41, 0x55)   # card border
BORDER2 = RGBColor(0x1E, 0x3A, 0x5F)   # table header border
WHITE   = RGBColor(0xFF, 0xFF, 0xFF)
SLATE   = RGBColor(0xCB, 0xD5, 0xE1)   # body text
MUTED   = RGBColor(0x64, 0x74, 0x8B)   # slide number
CYAN    = RGBColor(0x06, 0xB6, 0xD4)   # primary accent
INDIGO  = RGBColor(0x63, 0x66, 0xF1)   # secondary accent
EMERALD = RGBColor(0x10, 0xB9, 0x81)   # success / metric
ROSE    = RGBColor(0xF4, 0x3F, 0x5E)   # problem / alert
AMBER   = RGBColor(0xF5, 0x9E, 0x0B)   # warning / highlight
TBL_HDR = RGBColor(0x0F, 0x2A, 0x44)   # table header bg
TBL_ALT = RGBColor(0x12, 0x1D, 0x2E)   # table alt row

prs = Presentation()
prs.slide_width  = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]   # completely blank layout

W = prs.slide_width
H = prs.slide_height


# ─── HELPERS ──────────────────────────────────────────────────────────────────
def rgb(r, g, b): return RGBColor(r, g, b)

def slide_bg(slide):
    """Two-tone dark gradient background + left cyan stripe."""
    # top half
    s = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, W, H // 2)
    s.fill.solid(); s.fill.fore_color.rgb = BG1; s.line.fill.background()
    # bottom half
    s = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, H // 2, W, H - H // 2)
    s.fill.solid(); s.fill.fore_color.rgb = BG2; s.line.fill.background()
    # left accent stripe
    stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.12), H)
    stripe.fill.solid(); stripe.fill.fore_color.rgb = CYAN; stripe.line.fill.background()

def header_area(slide, badge_text, title_text, slide_num):
    """Category badge + title + divider line."""
    # Badge pill
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
                                   Inches(0.22), Inches(0.25), Inches(3.6), Inches(0.32))
    pill.fill.solid(); pill.fill.fore_color.rgb = rgb(0x06, 0x3A, 0x4A)
    pill.line.color.rgb = CYAN; pill.line.width = Pt(1)
    tf = pill.text_frame; tf.margin_left = tf.margin_right = Inches(0.1)
    tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    p.text = badge_text; p.font.size = Pt(8); p.font.bold = True
    p.font.color.rgb = CYAN; p.font.name = "Segoe UI"

    # Title
    tb = slide.shapes.add_textbox(Inches(0.22), Inches(0.60), Inches(11.8), Inches(0.65))
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.text = title_text
    p.font.size = Pt(22); p.font.bold = True
    p.font.color.rgb = WHITE; p.font.name = "Segoe UI"

    # Slide number (top-right)
    tb2 = slide.shapes.add_textbox(Inches(12.0), Inches(0.30), Inches(1.2), Inches(0.32))
    tf2 = tb2.text_frame; tf2.margin_left = tf2.margin_right = tf2.margin_top = tf2.margin_bottom = 0
    p2 = tf2.paragraphs[0]; p2.text = f"{slide_num:02d} / 14"
    p2.font.size = Pt(9); p2.font.color.rgb = MUTED; p2.font.name = "Segoe UI"
    p2.alignment = PP_ALIGN.RIGHT

    # Divider line
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,
                                   Inches(0.22), Inches(1.28), Inches(12.9), Inches(0.03))
    line.fill.solid(); line.fill.fore_color.rgb = INDIGO; line.line.fill.background()

def card(slide, l, t, w, h, border_color=BORDER, fill=CARD, radius=True):
    """Rounded rectangle card."""
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    s = slide.shapes.add_shape(shape_type, l, t, w, h)
    s.fill.solid(); s.fill.fore_color.rgb = fill
    s.line.color.rgb = border_color; s.line.width = Pt(0.8)
    return s

def txt(slide, text, l, t, w, h, size=11, bold=False, color=SLATE,
        align=PP_ALIGN.LEFT, wrap=True, italic=False, name="Segoe UI"):
    tb = slide.shapes.add_textbox(l, t, w, h)
    tf = tb.text_frame; tf.word_wrap = wrap
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.text = text; p.alignment = align
    p.font.size = Pt(size); p.font.bold = bold; p.font.color.rgb = color
    p.font.name = name; p.font.italic = italic
    return tb

def multi_line_txt(slide, lines, l, t, w, h, size=11, color=SLATE,
                   name="Segoe UI", line_space=1.2, space_after=6):
    """Multiple lines in one textbox."""
    tb = slide.shapes.add_textbox(l, t, w, h)
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0.0)
    tf.margin_top = tf.margin_bottom = 0
    for i, (text, bold, col) in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = text
        p.font.size = Pt(size); p.font.bold = bold
        p.font.color.rgb = col if col else color
        p.font.name = name
        p.line_spacing = line_space
        p.space_after = Pt(space_after)
    return tb

def kpi_box(slide, l, t, w, h, value, label, val_color=CYAN, label_color=WHITE):
    """Large KPI stat card."""
    card(slide, l, t, w, h, border_color=BORDER, fill=CARD2)
    # value
    txt(slide, value, l, t + Inches(0.18), w, Inches(0.55),
        size=26, bold=True, color=val_color, align=PP_ALIGN.CENTER)
    # label
    txt(slide, label.upper(), l, t + Inches(0.72), w, Inches(0.32),
        size=9, bold=True, color=label_color, align=PP_ALIGN.CENTER)

def card_with_title(slide, l, t, w, h, title, title_color=CYAN,
                    fill=CARD, border=BORDER):
    """Card with colored title bar at top."""
    card(slide, l, t, w, h, border_color=border, fill=fill)
    # title stripe
    stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,
                                     l, t, w, Inches(0.38))
    stripe.fill.solid(); stripe.fill.fore_color.rgb = rgb(0x0C, 0x24, 0x3C)
    stripe.line.fill.background()
    # title text
    txt(slide, title, l + Inches(0.15), t + Inches(0.04), w - Inches(0.3), Inches(0.32),
        size=11.5, bold=True, color=title_color)

def add_image(slide, img_path, l, t, w, h):
    p = Path(img_path)
    if p.exists():
        slide.shapes.add_picture(str(p), l, t, w, h)
    else:
        ph = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, l, t, w, h)
        ph.fill.solid(); ph.fill.fore_color.rgb = CARD2
        ph.line.color.rgb = BORDER
        txt(slide, f"[Image: {p.name}]", l, t + h//2 - Inches(0.2), w, Inches(0.4),
            size=9, color=MUTED, align=PP_ALIGN.CENTER)

def speaker_notes(slide, notes_text):
    slide.notes_slide.notes_text_frame.text = notes_text.strip()

def bullet_lines(slide, items, l, t, w, h, size=11, dot_color=CYAN):
    """Items as bullet lines (dot + text)."""
    tb = slide.shapes.add_textbox(l, t, w, h)
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, (prefix, rest, bold_prefix) in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.line_spacing = 1.15; p.space_after = Pt(5)
        r1 = p.add_run()
        r1.text = prefix
        r1.font.size = Pt(size); r1.font.bold = bold_prefix
        r1.font.color.rgb = dot_color; r1.font.name = "Segoe UI"
        r2 = p.add_run()
        r2.text = rest
        r2.font.size = Pt(size); r2.font.bold = False
        r2.font.color.rgb = SLATE; r2.font.name = "Segoe UI"
    return tb

def table_style(tbl_shape, headers, rows, highlight_last=True,
                col_widths=None):
    tbl = tbl_shape.table
    if col_widths:
        for ci, cw in enumerate(col_widths):
            tbl.columns[ci].width = Inches(cw)
    # headers
    for ci, h in enumerate(headers):
        cell = tbl.cell(0, ci)
        cell.fill.solid(); cell.fill.fore_color.rgb = TBL_HDR
        tf = cell.text_frame
        tf.margin_left = tf.margin_right = Inches(0.08)
        tf.margin_top = tf.margin_bottom = Inches(0.05)
        p = tf.paragraphs[0]; p.text = h
        p.font.size = Pt(10); p.font.bold = True
        p.font.color.rgb = CYAN; p.font.name = "Segoe UI"
    # rows
    for ri, row in enumerate(rows):
        is_last = (ri == len(rows) - 1) and highlight_last
        fill_col = rgb(0x0A, 0x23, 0x2F) if is_last else (CARD if ri % 2 == 0 else TBL_ALT)
        for ci, val in enumerate(row):
            cell = tbl.cell(ri + 1, ci)
            cell.fill.solid(); cell.fill.fore_color.rgb = fill_col
            tf = cell.text_frame
            tf.margin_left = tf.margin_right = Inches(0.08)
            tf.margin_top = tf.margin_bottom = Inches(0.04)
            p = tf.paragraphs[0]
            p.text = str(val)
            p.font.size = Pt(9.5)
            p.font.name = "Segoe UI"
            p.font.bold = is_last
            p.font.color.rgb = EMERALD if (is_last and ci == 1) else WHITE


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 1 — TITLE
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)

# top glow bar
glow = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, W, Inches(0.07))
glow.fill.solid(); glow.fill.fore_color.rgb = CYAN; glow.line.fill.background()

# badge line
txt(s, "UNIVERSITY CAPSTONE DEFENSE  ·  DEPT. OF EDTE  ·  UFT BANGLADESH",
    Inches(1.0), Inches(0.35), Inches(11.3), Inches(0.28),
    size=9, bold=True, color=CYAN, align=PP_ALIGN.CENTER)

# "BioLens" mega title
txt(s, "BioLens", Inches(1.0), Inches(0.75), Inches(11.3), Inches(0.95),
    size=52, bold=True, color=WHITE, align=PP_ALIGN.CENTER, name="Segoe UI")

# subtitle
txt(s, "Intelligent Microscopic Blood Cell Diagnosis & Staging System",
    Inches(1.0), Inches(1.65), Inches(11.3), Inches(0.5),
    size=18, bold=False, color=CYAN, align=PP_ALIGN.CENTER)

# powered by line
txt(s, "Powered by HemaFusion  ·  Heterogeneous Multi-Backbone Feature Fusion & Soft-Voting Ensemble",
    Inches(1.0), Inches(2.15), Inches(11.3), Inches(0.4),
    size=11.5, bold=False, color=AMBER, align=PP_ALIGN.CENTER, italic=True)

# thin separator
sep = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(3.5), Inches(2.6), Inches(6.3), Inches(0.025))
sep.fill.solid(); sep.fill.fore_color.rgb = INDIGO; sep.line.fill.background()

# bottom info card
card(s, Inches(0.22), Inches(5.6), Inches(12.9), Inches(1.6), border_color=BORDER, fill=CARD)

# left: presenters
txt(s, "PRESENTED BY", Inches(0.5), Inches(5.75), Inches(5.5), Inches(0.3),
    size=8, bold=True, color=INDIGO)
txt(s, "Mahbub Ul Alam Bhuiyan",
    Inches(0.5), Inches(6.05), Inches(5.5), Inches(0.35),
    size=13, bold=True, color=WHITE)
txt(s, "Student ID: 2202040",
    Inches(0.5), Inches(6.38), Inches(5.5), Inches(0.28),
    size=10, bold=False, color=SLATE)
txt(s, "Mahir Ahamed Rohan",
    Inches(0.5), Inches(6.65), Inches(5.5), Inches(0.35),
    size=13, bold=True, color=WHITE)
txt(s, "Student ID: 2202033",
    Inches(0.5), Inches(6.98), Inches(5.5), Inches(0.28),
    size=10, bold=False, color=SLATE)

# vertical divider
vdiv = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(6.9), Inches(5.75), Inches(0.025), Inches(1.35))
vdiv.fill.solid(); vdiv.fill.fore_color.rgb = BORDER; vdiv.line.fill.background()

# right: supervisor
txt(s, "PROJECT SUPERVISOR", Inches(7.1), Inches(5.75), Inches(5.8), Inches(0.3),
    size=8, bold=True, color=CYAN)
txt(s, "Md. Rezaul Islam",
    Inches(7.1), Inches(6.05), Inches(5.8), Inches(0.35),
    size=13, bold=True, color=WHITE)
txt(s, "Associate Professor",
    Inches(7.1), Inches(6.38), Inches(5.8), Inches(0.28),
    size=10, bold=False, color=SLATE)
txt(s, "Dept. of EdTE  ·  University of Frontier Technology, Bangladesh",
    Inches(7.1), Inches(6.65), Inches(5.8), Inches(0.45),
    size=10, bold=False, color=SLATE)

speaker_notes(s, "Good morning. We are honored to present BioLens, our Capstone project on automated hematologic diagnosis using HemaFusion — a heterogeneous multi-backbone ensemble framework.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 2 — INTRODUCTION
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "CLINICAL BACKGROUND", "The Global Hematologic Disease Burden", 2)

CW = Inches(4.1); CH = Inches(5.5); CT = Inches(1.42)

# Card 1 — PBS
card_with_title(s, Inches(0.22), CT, CW, CH, "🔬  Peripheral Blood Smears", CYAN)
bullet_lines(s, [
    ("Gold Standard  ", "— Indispensable first-line diagnostic modality for Leukemia, Malaria & Anemia.", True),
    ("Morphological Staging  ", "— Reveals blast lineage, intra-erythrocytic parasites, and RBC anomalies.", True),
    ("Clinical Criticality  ", "— Early detection is life-saving in ALL and severe malaria.", True),
], Inches(0.38), CT + Inches(0.5), CW - Inches(0.32), CH - Inches(0.6), size=10.5)

# Card 2 — Diagnostic Crisis
card_with_title(s, Inches(4.58), CT, CW, CH, "⚠️  Diagnostic Crisis", ROSE)
bullet_lines(s, [
    ("Pathologist Shortage  ", "— Severe specialist deficit in LMICs & rural settings.", True),
    ("15–30% Error Rate  ", "— High inter-observer variability in manual slide review.", True),
    ("Diagnostic Fatigue  ", "— Misses subtle malaria ring forms and early lymphoblasts.", True),
    ("Delayed Reports  ", "— High daily slide volume causes critical triaging backlogs.", True),
], Inches(4.74), CT + Inches(0.5), CW - Inches(0.32), CH - Inches(0.6), size=10.5)

# Card 3 — Solution
card_with_title(s, Inches(8.93), CT, CW, CH, "💡  The BioLens Solution", EMERALD)
bullet_lines(s, [
    ("AI-Augmented Triage  ", "— Instant, objective multi-condition cytopathology assistant.", True),
    ("Unified 8-Class Engine  ", "— Replaces isolated single-disease tools with one platform.", True),
    ("Explainable Output  ", "— Grad-CAM heatmaps validate every AI prediction.", True),
    ("Clinical-Grade Speed  ", "— Sub-second inference with automated PDF reports.", True),
], Inches(9.09), CT + Inches(0.5), CW - Inches(0.32), CH - Inches(0.6), size=10.5)

# 3 bottom pills
for i, (val, lbl, col) in enumerate([
    ("3 Diseases", "Leukemia · Malaria · Anemia", CYAN),
    ("8 Classes", "Granular Diagnostic Taxonomy", INDIGO),
    ("15–30%", "Human Inter-Observer Error", ROSE),
]):
    px = Inches(0.22) + i * Inches(4.36)
    card(s, px, Inches(6.98), Inches(4.1), Inches(0.4), border_color=col, fill=CARD2)
    txt(s, f"{val}  ·  {lbl}", px, Inches(6.99), Inches(4.1), Inches(0.38),
        size=10, bold=True, color=col, align=PP_ALIGN.CENTER)

speaker_notes(s, "Peripheral blood smear microscopy is the cornerstone of hematologic diagnosis. However, in developing nations like Bangladesh, the shortage of trained pathologists and high error rates in manual inspection create life-threatening diagnostic bottlenecks. BioLens directly addresses this crisis.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 3 — MOTIVATION
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "PROBLEM STATEMENT", "Why Unified Multi-Condition AI?", 3)

HH = Inches(4.5); TT = Inches(1.42); LW = Inches(6.0)

# Left: Pitfalls
card_with_title(s, Inches(0.22), TT, LW, HH, "❌  Current AI Pitfalls", ROSE)
bullet_lines(s, [
    ("Single-Disease Silos  ", "— Academic models train on malaria-only or leukemia-only. No real-world multi-condition triage.", True),
    ("Ignored Co-Pathologies  ", "— Anemia frequently co-occurs with malaria or secondary to leukemia; single-task models fail.", True),
    ("Black-Box Skepticism  ", "— Raw probability outputs without spatial justification breed clinical distrust.", True),
    ("Zero Deployability  ", "— State-of-the-art models remain trapped in Jupyter Notebooks with no clinical interface.", True),
], Inches(0.38), TT + Inches(0.5), LW - Inches(0.32), HH - Inches(0.6), size=10.5)

# Right: BioLens approach
RW = Inches(6.7)
card_with_title(s, Inches(6.42), TT, RW, HH, "✅  The HemaFusion Approach", CYAN)
bullet_lines(s, [
    ("Unified Triage Pipeline  ", "— Concurrently screens Acute Leukemia subtypes, Malaria & Anemia.", True),
    ("Synergistic Backbones  ", "— Fuses token-mixers, CNNs & Vision Transformers for complementary features.", True),
    ("Built-in XAI  ", "— Grad-CAM heatmaps confirm pathological biomarker alignment.", True),
    ("Production Platform  ", "— BioLens: Next.js 14 + FastAPI + Supabase + automated PDF reports.", True),
], Inches(6.58), TT + Inches(0.5), RW - Inches(0.32), HH - Inches(0.6), size=10.5)

# Bottom callout
card(s, Inches(0.22), Inches(6.02), Inches(12.9), Inches(1.2), border_color=INDIGO, fill=rgb(0x0F, 0x18, 0x33))
# left indigo glow
ig = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.22), Inches(6.02), Inches(0.06), Inches(1.2))
ig.fill.solid(); ig.fill.fore_color.rgb = INDIGO; ig.line.fill.background()
txt(s, "Core Research Question:",
    Inches(0.42), Inches(6.08), Inches(12.5), Inches(0.28),
    size=9.5, bold=True, color=INDIGO)
txt(s, '"Can an ensemble of heterogeneous vision backbones (HemaFusion) achieve superior multi-disease '
       'classification and transparent cytological interpretability across diverse blood smear conditions?"',
    Inches(0.42), Inches(6.32), Inches(12.5), Inches(0.75),
    size=11.5, bold=False, color=WHITE, italic=True)

speaker_notes(s, "Single-disease AI models cannot serve real clinical environments. When a patient presents with fatigue and fever, the differential could be leukemia, malaria, or anemia — often co-existing. HemaFusion unifies all three under one explainable platform.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 4 — OBJECTIVES
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "RESEARCH SCOPE", "Project Objectives", 4)

GW = Inches(6.1); GH = Inches(2.7); GT = Inches(1.42)

obj_data = [
    ("01", "58-Backbone Empirical Benchmark",
     "Screen 58 pretrained architectures — classical CNNs, modern inverted-bottleneck models & Vision Transformers — to identify the strongest candidates.",
     CYAN, Inches(0.22), GT),
    ("02", "HemaFusion Ensemble Synthesis",
     "Engineer 3-branch MultiNet feature-fusion models. Aggregate top configurations via calibrated soft-voting to eliminate individual backbone blind spots.",
     INDIGO, Inches(6.52), GT),
    ("03", "Explainable AI (Grad-CAM) Validation",
     "Integrate layer-specific Grad-CAM to confirm biological alignment with blast nuclei, malaria parasite ring forms & RBC central pallor widening.",
     EMERALD, Inches(0.22), GT + Inches(2.9)),
    ("04", "Full-Stack Clinical Deployment",
     "Build and deploy BioLens — a cloud web app (Next.js 14 + FastAPI + Supabase) with condition-gated uploads & automated signed clinical PDF reports.",
     AMBER, Inches(6.52), GT + Inches(2.9)),
]

for num, title, body, col, ox, oy in obj_data:
    card(s, ox, oy, GW, GH, border_color=col, fill=CARD)
    # number badge
    nb = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, ox + Inches(0.15), oy + Inches(0.14),
                             Inches(0.48), Inches(0.48))
    nb.fill.solid(); nb.fill.fore_color.rgb = col; nb.line.fill.background()
    txt(s, num, ox + Inches(0.15), oy + Inches(0.14), Inches(0.48), Inches(0.48),
        size=13, bold=True, color=rgb(0x0B, 0x11, 0x20), align=PP_ALIGN.CENTER)
    txt(s, title, ox + Inches(0.75), oy + Inches(0.15), GW - Inches(0.9), Inches(0.48),
        size=12.5, bold=True, color=col)
    txt(s, body, ox + Inches(0.2), oy + Inches(0.7), GW - Inches(0.4), GH - Inches(0.8),
        size=10.5, bold=False, color=SLATE, wrap=True)

speaker_notes(s, "Our four research objectives were: (1) exhaustive backbone screening, (2) HemaFusion ensemble engineering, (3) Grad-CAM explainability validation, and (4) a fully deployed production clinical software platform.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 5 — LITERATURE REVIEW
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "STATE OF THE ART", "Literature Review & Research Gap", 5)

headers = ["Author & Year", "Diagnostic Target", "Architecture", "Best Accuracy", "Key Limitation"]
rows = [
    ("Rawat et al. (2018)", "Acute Leukemia (Binary)", "Standard CNN", "86.60%", "Binary only · no subtype · no XAI"),
    ("Rahman et al. (2019)", "Malaria Parasites", "VGG-16 / ResNet-50", "95.20%", "Single-disease isolation · heavy params"),
    ("Al-Refi et al. (2022)", "Anemia (RBC Morph.)", "SVM + Handcrafted", "91.40%", "Staining artifact sensitive · non-automated"),
    ("BioLens / HemaFusion (Ours)", "3 Diseases · 8 Classes", "HemaFusion Ensemble", "97.15%  (100% ALL)", "First unified end-to-end + Grad-CAM + PDF"),
]
col_widths = [2.3, 2.2, 2.2, 1.7, 4.3]

tbl_shape = s.shapes.add_table(5, 5,
    Inches(0.22), Inches(1.45),
    Inches(12.9), Inches(3.8))
table_style(tbl_shape, headers, rows, highlight_last=True, col_widths=col_widths)

# Bottom gap card
card(s, Inches(0.22), Inches(5.45), Inches(12.9), Inches(1.75), border_color=INDIGO, fill=rgb(0x0F, 0x18, 0x33))
ig2 = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.22), Inches(5.45), Inches(0.06), Inches(1.75))
ig2.fill.solid(); ig2.fill.fore_color.rgb = INDIGO; ig2.line.fill.background()
txt(s, "Identified Research Gap:",
    Inches(0.42), Inches(5.52), Inches(12.5), Inches(0.28),
    size=9.5, bold=True, color=INDIGO)
txt(s, "No prior work integrates granular ALL subtype staging, Malaria detection, and Anemia classification into a single explainable "
       "unified ensemble system. BioLens is the first to achieve this with a production-ready clinical platform.",
    Inches(0.42), Inches(5.78), Inches(12.5), Inches(1.2),
    size=11, bold=False, color=WHITE)

speaker_notes(s, "Previous literature exclusively treats hematology as isolated tasks. BioLens closes this gap by unifying Leukemia subtypes, Malaria, and Anemia into one explainable platform with 97.15% accuracy.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 6 — DATASET
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "DATA ECOSYSTEM", "Multi-Source Dataset & Diagnostic Taxonomy", 6)

# Top 3 KPI boxes
KW = Inches(4.1); KH = Inches(1.15); KT = Inches(1.42)
kpi_box(s, Inches(0.22), KT, KW, KH, "43,774", "Total Image Pool", CYAN)
kpi_box(s, Inches(4.57), KT, KW, KH, "3", "Public Benchmarks", INDIGO)
kpi_box(s, Inches(8.93), KT, KW, KH, "8", "Target Classes", EMERALD)

# 3 disease cards
DH = Inches(4.55); DT = Inches(2.72)
DW = Inches(4.1)

# Leukemia
card_with_title(s, Inches(0.22), DT, DW, DH, "🩺  Leukemia  ·  ALL Benchmark", ROSE)
bullet_lines(s, [
    ("504  ", "Benign Hematogone", True),
    ("985  ", "Early Pre-B ALL", True),
    ("963  ", "Pre-B ALL", True),
    ("764  ", "Pro-B ALL  (40 MD5 duplicates removed)", True),
    ("Source: ", "Ghaderzadeh et al. ALL dataset", False),
    ("Clinical Use: ", "Subtype staging → targeted chemotherapy", False),
], Inches(0.38), DT + Inches(0.48), DW - Inches(0.32), DH - Inches(0.55), size=10.5, dot_color=ROSE)

# Malaria
card_with_title(s, Inches(4.57), DT, DW, DH, "🦟  Malaria  ·  NIH/NLM Benchmark", AMBER)
bullet_lines(s, [
    ("13,779  ", "Parasitized  (Plasmodium falciparum)", True),
    ("13,779  ", "Uninfected (normal erythrocytes)", True),
    ("Source: ", "Rajaraman et al. NIH/NLM dataset", False),
    ("Stain: ", "Giemsa-stained thin blood smear crops", False),
    ("Value: ", "Eliminates manual parasite counting errors", False),
], Inches(4.73), DT + Inches(0.48), DW - Inches(0.32), DH - Inches(0.55), size=10.5, dot_color=AMBER)

# Anemia
card_with_title(s, Inches(8.93), DT, DW, DH, "🔴  Anemia  ·  AneRBC Benchmark", EMERALD)
bullet_lines(s, [
    ("6,500  ", "Anemic  (hypochromic microcytes)", True),
    ("6,500  ", "Non-anemic  (normocytic normochromic)", True),
    ("Source: ", "AneRBC-I & AneRBC-II (RGB-segmented)", False),
    ("Split: ", "70:15:15 (seed 42) · 1,087 final test images", False),
    ("Cap: ", "Validation & test at 150/class, no leakage", False),
], Inches(9.09), DT + Inches(0.48), DW - Inches(0.32), DH - Inches(0.55), size=10.5, dot_color=EMERALD)

speaker_notes(s, "Our dataset comprises 43,774 peripheral blood smear images from three curated public benchmarks. Rigorous MD5 deduplication, 70:15:15 splitting, and class-capped test sets ensure unbiased evaluation.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 7 — METHODOLOGY
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "RESEARCH METHODOLOGY", "5-Stage Systematic Development Pipeline", 7)

# Left: embed flowchart image
IW = Inches(6.9); IH = Inches(5.7); IT = Inches(1.38)
card(s, Inches(0.22), IT, IW, IH, border_color=CYAN, fill=CARD)
add_image(s, IMG["flowchart"], Inches(0.32), IT + Inches(0.08), IW - Inches(0.2), IH - Inches(0.16))

# Right: 5 stage pills
RX = Inches(7.3); RW2 = Inches(5.8); SH = Inches(0.95)
stages = [
    ("I", "Broad Backbone Screening", "58 architectures · 504 img/class · PoolFormer-S24 = #1", CYAN),
    ("II", "Top-10 Retraining", "2,000 img/class expanded data · Refined benchmark candidates", INDIGO),
    ("III", "MultiNet Feature Fusion", "8 triplet candidates · 1,536–4,224-dim concatenated vectors", AMBER),
    ("IV", "Soft-Voting Ensemble", "Posterior aggregation of MultiNet-A + B + C  →  97.15% acc", EMERALD),
    ("V", "XAI + Deployment", "Grad-CAM validation · BioLens web app (Next.js + FastAPI + Supabase)", ROSE),
]
for i, (num, title, body, col) in enumerate(stages):
    SY = IT + i * Inches(1.08)
    card(s, RX, SY, RW2, SH, border_color=col, fill=CARD)
    # number badge
    nb = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, RX + Inches(0.1), SY + Inches(0.12),
                             Inches(0.42), Inches(0.42))
    nb.fill.solid(); nb.fill.fore_color.rgb = col; nb.line.fill.background()
    txt(s, num, RX + Inches(0.1), SY + Inches(0.12), Inches(0.42), Inches(0.42),
        size=11, bold=True, color=BG1, align=PP_ALIGN.CENTER)
    txt(s, title, RX + Inches(0.65), SY + Inches(0.08), RW2 - Inches(0.8), Inches(0.35),
        size=11.5, bold=True, color=col)
    txt(s, body, RX + Inches(0.65), SY + Inches(0.43), RW2 - Inches(0.8), Inches(0.42),
        size=10, bold=False, color=SLATE)

speaker_notes(s, "Our five-stage methodology progresses from broad architecture screening, through top-10 refinement, MultiNet feature fusion, probability-level soft-voting ensembling, to XAI validation and production deployment.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 8 — HEMAFUSION ARCHITECTURE
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "HEMAFUSION ARCHITECTURE", "Heterogeneous Multi-Backbone Feature Fusion Framework", 8)

# Left: architecture image
IW = Inches(8.4); IH = Inches(5.7); IT = Inches(1.38)
card(s, Inches(0.22), IT, IW, IH, border_color=CYAN, fill=CARD)
add_image(s, IMG["ensemble"], Inches(0.32), IT + Inches(0.08), IW - Inches(0.2), IH - Inches(0.16))

# Right: facts
RX = Inches(8.8); RW2 = Inches(4.3)
card(s, RX, IT, RW2, IH, border_color=INDIGO, fill=CARD)

txt(s, "Tri-Branch Extraction", RX + Inches(0.15), IT + Inches(0.08), RW2 - Inches(0.3), Inches(0.32),
    size=11, bold=True, color=CYAN)

specs = [
    ("Branch 1", "PoolFormer-S24", "Token-Mixer · spatial pooling", CYAN),
    ("Branch 2", "MobileViT-S / DenseNet169", "Hybrid Transformer · dense reuse", INDIGO),
    ("Branch 3", "XCiT-S12 / ResNet101d", "CNN/Transformer · multi-scale", AMBER),
]
for i, (b, name, desc, col) in enumerate(specs):
    BY = IT + Inches(0.45) + i * Inches(0.8)
    pill = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, RX + Inches(0.15), BY,
                               Inches(0.65), Inches(0.28))
    pill.fill.solid(); pill.fill.fore_color.rgb = col; pill.line.fill.background()
    txt(s, b, RX + Inches(0.15), BY, Inches(0.65), Inches(0.28),
        size=8, bold=True, color=BG1, align=PP_ALIGN.CENTER)
    txt(s, name, RX + Inches(0.9), BY, RW2 - Inches(1.05), Inches(0.28),
        size=10, bold=True, color=WHITE)
    txt(s, desc, RX + Inches(0.9), BY + Inches(0.28), RW2 - Inches(1.05), Inches(0.28),
        size=9, bold=False, color=SLATE)

# Divider
div = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, RX + Inches(0.15), IT + Inches(2.88),
                          RW2 - Inches(0.3), Inches(0.025))
div.fill.solid(); div.fill.fore_color.rgb = BORDER; div.line.fill.background()

txt(s, "Feature Dimensions (Concatenated)", RX + Inches(0.15), IT + Inches(2.95),
    RW2 - Inches(0.3), Inches(0.28), size=10, bold=True, color=INDIGO)

multinet_data = [
    ("MultiNet-A", "1,536-dim  ·  52.47M params", CYAN),
    ("MultiNet-B", "3,200-dim  ·  69.98M params", INDIGO),
    ("MultiNet-C", "4,224-dim  ·  78.05M params", AMBER),
]
for i, (name, dim, col) in enumerate(multinet_data):
    MY = IT + Inches(3.28) + i * Inches(0.42)
    txt(s, f"● {name}", RX + Inches(0.15), MY, Inches(1.45), Inches(0.35), size=10, bold=True, color=col)
    txt(s, dim, RX + Inches(1.65), MY, RW2 - Inches(1.8), Inches(0.35), size=10, bold=False, color=SLATE)

div2 = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, RX + Inches(0.15), IT + Inches(4.6),
                           RW2 - Inches(0.3), Inches(0.025))
div2.fill.solid(); div2.fill.fore_color.rgb = BORDER; div2.line.fill.background()

txt(s, "Soft-Voting Fusion  (A + B + C)  →  8-Class Softmax",
    RX + Inches(0.15), IT + Inches(4.68), RW2 - Inches(0.3), Inches(0.55),
    size=10.5, bold=True, color=EMERALD)

speaker_notes(s, "HemaFusion fuses three complementary MultiNets. Each MultiNet concatenates globally pooled features from three heterogeneous backbones. The final probability vectors are aggregated via soft-voting, yielding 97.15% accuracy.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 9 — GRAD-CAM XAI
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "EXPLAINABLE AI", "Grad-CAM: Cytological Saliency Validation", 9)

# Left: Grad-CAM image
IW = Inches(6.9); IH = Inches(5.7); IT = Inches(1.38)
card(s, Inches(0.22), IT, IW, IH, border_color=CYAN, fill=CARD)
add_image(s, IMG["prediction"], Inches(0.32), IT + Inches(0.08), IW - Inches(0.2), IH - Inches(0.16))

# Right: 3 finding cards + formula
RX = Inches(7.3); RW2 = Inches(5.8)

# Formula card
card(s, RX, IT, RW2, Inches(1.1), border_color=INDIGO, fill=CARD2)
txt(s, "L_Grad-CAM = ReLU( Σₖ αₖᶜ · Aᵏ )",
    RX + Inches(0.2), IT + Inches(0.08), RW2 - Inches(0.4), Inches(0.45),
    size=13, bold=True, color=INDIGO, align=PP_ALIGN.CENTER)
txt(s, "Gradient of class score w.r.t. final feature maps  →  spatial importance heatmap",
    RX + Inches(0.2), IT + Inches(0.55), RW2 - Inches(0.4), Inches(0.45),
    size=9.5, bold=False, color=SLATE, align=PP_ALIGN.CENTER)

findings = [
    ("🩸  Leukemia", "Activation targets enlarged blast nuclei & condensed chromatin networks — matching hematologist criteria.", ROSE),
    ("🦟  Malaria", "Pinpoints intra-erythrocytic Plasmodium falciparum ring trophozoites with zero background activation.", AMBER),
    ("🔴  Anemia", "Highlights abnormal central pallor widening in microcytic red blood cells with precise erythrocyte focus.", EMERALD),
]
for i, (title, body, col) in enumerate(findings):
    FY = IT + Inches(1.2) + i * Inches(1.42)
    card_with_title(s, RX, FY, RW2, Inches(1.3), title, col)
    txt(s, body, RX + Inches(0.18), FY + Inches(0.48), RW2 - Inches(0.35), Inches(0.75),
        size=10.5, bold=False, color=SLATE)

# Bottom callout
card(s, Inches(0.22), Inches(7.08), Inches(12.9), Inches(0.32), border_color=EMERALD, fill=CARD2)
txt(s, "Clinical Value: Eliminates black-box distrust — every HemaFusion prediction ships with auditable visual cytological evidence.",
    Inches(0.38), Inches(7.1), Inches(12.6), Inches(0.28),
    size=10, bold=True, color=EMERALD)

speaker_notes(s, "Grad-CAM proves HemaFusion is learning genuine pathological morphology — not dataset artifacts. Blast nuclei, parasite ring forms, and RBC pallor are precisely highlighted, enabling clinicians to trust and verify every prediction.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 10 — SYSTEM ARCHITECTURE
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "SYSTEM ARCHITECTURE", "BioLens: Full-Stack Cloud Architecture", 10)

# Left: system diagram image
IW = Inches(7.7); IH = Inches(5.7); IT = Inches(1.38)
card(s, Inches(0.22), IT, IW, IH, border_color=CYAN, fill=CARD)
add_image(s, IMG["system"], Inches(0.32), IT + Inches(0.08), IW - Inches(0.2), IH - Inches(0.16))

# Right: 3 tier cards
RX = Inches(8.1); RW2 = Inches(5.0)
tiers = [
    ("FRONTEND  ·  Client Layer", "Next.js 14, React 18, Tailwind CSS, jsPDF\nDeployed on Vercel", CYAN),
    ("API ENGINE  ·  Inference Layer", "FastAPI (Python 3.10+), PyTorch 2.x, Albumentations, Timm\nSub-400ms inference  ·  Deployed on Render Cloud", INDIGO),
    ("DATABASE  ·  Persistence Layer", "Supabase PostgreSQL (Row Level Security, Auth, Realtime)\nHugging Face Model Hub for weight versioning", EMERALD),
]
for i, (title, body, col) in enumerate(tiers):
    TY = IT + i * Inches(1.82)
    card_with_title(s, RX, TY, RW2, Inches(1.7), title, col)
    txt(s, body, RX + Inches(0.18), TY + Inches(0.48), RW2 - Inches(0.35), Inches(1.1),
        size=10.5, bold=False, color=SLATE)

speaker_notes(s, "BioLens is a fully decoupled microservices platform. The Next.js frontend delivers instant clinical PDF reports. FastAPI serves sub-400ms AI inference. Supabase provides secure, encrypted longitudinal patient record storage.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 11 — RESULTS
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "EXPERIMENTAL RESULTS", "Quantitative Performance Evaluation", 11)

# Top 4 KPI boxes
KW = Inches(3.05); KH = Inches(1.18); KT = Inches(1.42)
kpi_box(s, Inches(0.22), KT, KW, KH, "97.15%", "Overall Test Accuracy", EMERALD)
kpi_box(s, Inches(3.47), KT, KW, KH, "0.9993", "Macro-Averaged AUROC", CYAN)
kpi_box(s, Inches(6.72), KT, KW, KH, "100.0%", "Leukemia Accuracy (4 Subtypes)", INDIGO)
kpi_box(s, Inches(9.97), KT, KW, KH, "96.67%", "Malaria Accuracy", AMBER)

# Table
headers = ["Model", "Combined Acc", "Anemia Acc", "Leukemia Acc", "Malaria Acc", "Params"]
rows = [
    ("PoolFormer-S24  (Best Single)", "96.87%", "91.50%", "100.00%", "96.50%", "21.4M"),
    ("MobileViT-S  (Best Hybrid)", "96.78%", "90.67%", "100.00%", "96.50%", "5.6M"),
    ("MultiNet-A  (M124)", "96.78%", "91.67%", "100.00%", "96.00%", "52.5M"),
    ("MultiNet-C  (M135)", "96.87%", "90.17%", "100.00%", "96.00%", "78.1M"),
    ("HemaFusion Ensemble  (A+B+C) ★", "97.15%", "93.00%", "100.00%", "96.67%", "Ensemble"),
]
col_widths = [3.5, 1.75, 1.75, 1.75, 1.75, 1.65]

tbl_shape = s.shapes.add_table(6, 6,
    Inches(0.22), Inches(2.78),
    Inches(12.9), Inches(3.55))
table_style(tbl_shape, headers, rows, highlight_last=True, col_widths=col_widths)

# Bottom callout
card(s, Inches(0.22), Inches(6.48), Inches(12.9), Inches(0.85), border_color=EMERALD, fill=CARD2)
txt(s, "1,056 correct classifications out of 1,087 test images  ·  Zero leukemia subtype misclassifications across Benign, Early Pre-B, Pre-B & Pro-B ALL",
    Inches(0.45), Inches(6.52), Inches(12.5), Inches(0.75),
    size=11, bold=True, color=EMERALD)

speaker_notes(s, "HemaFusion achieved 97.15% overall accuracy — the highest of all 58+3 backbones and all MultiNet configurations tested. Most remarkably, zero leukemia misclassifications across all four subtype test samples.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 12 — CLINICAL PLATFORM
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "CLINICAL PLATFORM", "BioLens Clinical Web Application", 12)

# Left: dashboard image
IW = Inches(7.5); IH = Inches(5.7); IT = Inches(1.38)
card(s, Inches(0.22), IT, IW, IH, border_color=CYAN, fill=CARD)
add_image(s, IMG["dashboard"], Inches(0.32), IT + Inches(0.08), IW - Inches(0.2), IH - Inches(0.16))

# Right: 4 workflow steps
RX = Inches(7.9); RW2 = Inches(5.2)
steps = [
    ("01  Upload", "Condition-gated drag-and-drop blood smear micrograph with automatic format validation.", CYAN),
    ("02  Inference", "Sub-second HemaFusion classification — multi-class probability distribution displayed.", INDIGO),
    ("03  Visualize", "Interactive Grad-CAM heatmap overlay: raw smear side-by-side with saliency map.", AMBER),
    ("04  Report", "One-click signed clinical PDF export + encrypted Supabase cloud archival.", EMERALD),
]
for i, (title, body, col) in enumerate(steps):
    SY = IT + i * Inches(1.38)
    card(s, RX, SY, RW2, Inches(1.28), border_color=col, fill=CARD)
    txt(s, title, RX + Inches(0.18), SY + Inches(0.1), RW2 - Inches(0.35), Inches(0.38),
        size=12.5, bold=True, color=col)
    txt(s, body, RX + Inches(0.18), SY + Inches(0.48), RW2 - Inches(0.35), Inches(0.7),
        size=10.5, bold=False, color=SLATE)

speaker_notes(s, "BioLens translates HemaFusion into a production clinical platform. Clinicians upload micrographs, receive instant AI-powered diagnoses with Grad-CAM heatmaps, and export signed PDF reports — all in one workflow.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 13 — CONCLUSION & FUTURE WORKS
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "CONCLUSION & FUTURE", "Conclusion & Future Works", 13)

HH2 = Inches(5.5); TT2 = Inches(1.42); LW2 = Inches(6.0); RW3 = Inches(6.7)

# Left: Achievements
card_with_title(s, Inches(0.22), TT2, LW2, HH2, "What We Achieved", EMERALD)
bullet_lines(s, [
    ("✅  ", "First unified framework: Leukemia, Malaria & Anemia in a single platform.", True),
    ("✅  ", "97.15% overall accuracy · 100% on all 4 ALL subtypes · 0.9993 macro-AUROC.", True),
    ("✅  ", "Clinically grounded Grad-CAM XAI validates every prediction biologically.", True),
    ("✅  ", "Production-deployed cloud platform: Vercel + Render + Supabase in active use.", True),
    ("✅  ", "HemaFusion outperformed all 58 individual screened backbone architectures.", True),
], Inches(0.38), TT2 + Inches(0.5), LW2 - Inches(0.32), HH2 - Inches(0.6), size=11, dot_color=EMERALD)

# Right: Future Works
card_with_title(s, Inches(6.42), TT2, RW3, HH2, "Future Directions", INDIGO)
bullet_lines(s, [
    ("🔲  ", "Edge Deployment: INT8/FP16 quantization for smartphone-mounted rural microscopes.", True),
    ("🔲  ", "Whole Slide Imaging (WSI): Gigapixel slide scanning via hierarchical patch transformers.", True),
    ("🔲  ", "Expanded Scope: Sickle Cell Disease, Thalassemia & Chronic Lymphocytic Leukemia (CLL).", True),
    ("🔲  ", "Multi-Center Clinical Trials: Prospective validation in Bangladeshi regional hospitals.", True),
    ("🔲  ", "Federated Learning: Privacy-preserving distributed training across hospital networks.", True),
], Inches(6.58), TT2 + Inches(0.5), RW3 - Inches(0.32), HH2 - Inches(0.6), size=11, dot_color=INDIGO)

speaker_notes(s, "BioLens successfully bridges academic research and real-world clinical practice. Our future roadmap includes mobile edge deployment, whole slide imaging, expanded pathology scope, and multi-center clinical validation.")


# ═══════════════════════════════════════════════════════════════════════════════
# SLIDE 14 — REFERENCES
# ═══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(BLANK)
slide_bg(s)
header_area(s, "REFERENCES", "Key References & Acknowledgments", 14)

# 2-column reference cards
LW_r = Inches(6.1)
card(s, Inches(0.22), Inches(1.42), LW_r, Inches(5.3), border_color=BORDER, fill=CARD)
refs_left = [
    ("[1] Rawat & Wang (2018).", "Deep CNNs for acute leukemia classification. IEEE TNNLS, 29(9), 4210–4221."),
    ("[2] Rahman et al. (2019).", "Malaria detection via deep CNNs. Computers in Biology & Medicine, 114."),
    ("[3] Ghaderzadeh et al. (2021).", "Deep learning for ALL & its subtypes. Scientific Reports, 11, 1–14."),
]
for i, (ref, body) in enumerate(refs_left):
    ry = Inches(1.55) + i * Inches(1.6)
    txt(s, ref, Inches(0.38), ry, LW_r - Inches(0.32), Inches(0.3),
        size=10, bold=True, color=CYAN)
    txt(s, body, Inches(0.38), ry + Inches(0.3), LW_r - Inches(0.32), Inches(1.1),
        size=10, bold=False, color=SLATE)

card(s, Inches(6.52), Inches(1.42), LW_r, Inches(5.3), border_color=BORDER, fill=CARD)
refs_right = [
    ("[4] Rajaraman et al. (2018).", "Pre-trained CNNs for malaria parasite detection. PeerJ, 6, e4568."),
    ("[5] Yu et al. (2022).", "MetaFormer / PoolFormer for vision. IEEE/CVF CVPR, 10809–10819."),
    ("[6] Selvaraju et al. (2017).", "Grad-CAM: Visual explanations from deep networks. IEEE/CVF ICCV, 618–626."),
]
for i, (ref, body) in enumerate(refs_right):
    ry = Inches(1.55) + i * Inches(1.6)
    txt(s, ref, Inches(6.68), ry, LW_r - Inches(0.32), Inches(0.3),
        size=10, bold=True, color=CYAN)
    txt(s, body, Inches(6.68), ry + Inches(0.3), LW_r - Inches(0.32), Inches(1.1),
        size=10, bold=False, color=SLATE)

# Thank you banner
card(s, Inches(0.22), Inches(6.88), Inches(12.9), Inches(0.5), border_color=CYAN, fill=rgb(0x06, 0x2A, 0x35))
ig_th = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.22), Inches(6.88), Inches(0.08), Inches(0.5))
ig_th.fill.solid(); ig_th.fill.fore_color.rgb = CYAN; ig_th.line.fill.background()
txt(s, "Thank you  ·  We welcome questions from our respected supervisor Md. Rezaul Islam Sir and the defense examination committee",
    Inches(0.45), Inches(6.92), Inches(12.5), Inches(0.42),
    size=11, bold=True, color=WHITE, align=PP_ALIGN.CENTER)

speaker_notes(s, "We deeply thank our supervisor Md. Rezaul Islam Sir, the department, and the committee. We now open the floor for your questions.")


# ─── SAVE ─────────────────────────────────────────────────────────────────────
prs.save(str(OUT))
print(f"SUCCESS: {OUT}")
print(f"Slides: {len(prs.slides)}")
print(f"Size: {OUT.stat().st_size:,} bytes")
