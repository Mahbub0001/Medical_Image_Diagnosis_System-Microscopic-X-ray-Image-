# -*- coding: utf-8 -*-
import pptx
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor
from pathlib import Path

prs = pptx.Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_layout = prs.slide_layouts[6]

# Theme Colors
C_BG = RGBColor(11, 17, 32)          # #0B1120 Deep Navy
C_CARD = RGBColor(24, 33, 54)        # #182136 Card Fill
C_CARD_BORDER = RGBColor(51, 65, 85) # #334155 Slate Border
C_PRIMARY = RGBColor(99, 102, 241)   # #6366F1 Indigo
C_CYAN = RGBColor(6, 182, 212)       # #06B6D4 Cyan
C_GREEN = RGBColor(16, 185, 129)     # #10B981 Emerald
C_ROSE = RGBColor(244, 63, 94)       # #F43F5E Rose
C_WHITE = RGBColor(255, 255, 255)
C_TEXT = RGBColor(226, 232, 240)     # #E2E8F0 Off-white
C_MUTED = RGBColor(148, 163, 184)    # #94A3B8 Slate Muted

def set_slide_bg(slide):
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
    bg.fill.solid()
    bg.fill.fore_color.rgb = C_BG
    bg.line.color.rgb = C_BG
    return bg

def add_header(slide, title, category, slide_num):
    set_slide_bg(slide)
    
    tb_cat = slide.shapes.add_textbox(Inches(0.8), Inches(0.35), Inches(10), Inches(0.3))
    p_cat = tb_cat.text_frame.paragraphs[0]
    p_cat.text = category.upper()
    p_cat.font.size = Pt(10)
    p_cat.font.bold = True
    p_cat.font.color.rgb = C_CYAN
    p_cat.font.name = 'Segoe UI'
    
    tb_title = slide.shapes.add_textbox(Inches(0.8), Inches(0.65), Inches(10.5), Inches(0.65))
    p_title = tb_title.text_frame.paragraphs[0]
    p_title.text = title
    p_title.font.size = Pt(21)
    p_title.font.bold = True
    p_title.font.color.rgb = C_WHITE
    p_title.font.name = 'Segoe UI'

    tb_num = slide.shapes.add_textbox(Inches(11.2), Inches(0.45), Inches(1.3), Inches(0.4))
    p_num = tb_num.text_frame.paragraphs[0]
    p_num.text = f'{slide_num:02d} / 14'
    p_num.alignment = PP_ALIGN.RIGHT
    p_num.font.size = Pt(11)
    p_num.font.bold = True
    p_num.font.color.rgb = C_MUTED
    p_num.font.name = 'Segoe UI'

def add_card(slide, left, top, width, height, title='', title_color=C_CYAN):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = C_CARD
    card.line.color.rgb = C_CARD_BORDER
    card.line.width = Pt(1)
    
    if title:
        tb = slide.shapes.add_textbox(left + Inches(0.2), top + Inches(0.15), width - Inches(0.4), Inches(0.4))
        p = tb.text_frame.paragraphs[0]
        p.text = title
        p.font.size = Pt(13)
        p.font.bold = True
        p.font.color.rgb = title_color
        p.font.name = 'Segoe UI'
    return card

def add_speaker_notes(slide, text):
    notes = slide.notes_slide
    notes.notes_text_frame.text = text

print('Base builder ready.')
