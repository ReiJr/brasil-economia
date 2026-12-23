#!/usr/bin/env python3
"""
Gerador Determinístico de Carrossel Editorial (4 slides 1080x1350 JPEG) — MBC
Lê escritor/dados/artigos_diarios.json e gera 4 slides sRGB JPEG por artigo
na identidade visual oficial do Movimento Brasil Conhece (MBC), prontos para
Instagram Carrossel, Facebook e Open Graph (https://brasilconhece.com.br/artigos/cards/<id>/).

Uso:
  python escritor/social/gerar_cards_artigo.py
  python escritor/social/gerar_cards_artigo.py --ultimos=15
  python escritor/social/gerar_cards_artigo.py --artigo-id=artigo_2026-12-21_economia_bc_juros
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ARTIGOS_FILE = ROOT / "escritor" / "dados" / "artigos_diarios.json"
DEFAULT_OUT_DIR = ROOT / "escritor" / "dados" / "cards"

W, H = 1080, 1350

# Paleta oficial MBC
EMERALD_DARK = (7, 51, 38)       # #073326
EMERALD = (11, 79, 58)           # #0B4F3A
EMERALD_MID = (16, 102, 76)      # #10664C
EMERALD_SOFT = (228, 243, 236)   # #E4F3EC
GOLD = (212, 160, 23)            # #D4A017
GOLD_BRIGHT = (232, 185, 49)     # #E8B931
GOLD_SOFT = (253, 244, 223)      # #FDF4DF
GOLD_INK = (92, 59, 4)           # #5C3B04
CREAM = (248, 246, 240)          # #F8F6F0
WHITE = (255, 255, 255)
INK = (18, 32, 27)               # #12201B
INK_SOFT = (52, 72, 65)          # #344841
MUTED = (100, 118, 111)          # #64766F
BORDER = (215, 224, 219)         # #D7E0DB
CREAM_MUTED = (205, 224, 215)    # #CDE0D7

TRILHA_ACENTOS = {
    "economia": ("ECONOMIA & SEU BOLSO", GOLD_BRIGHT),
    "protecao": ("PROTEÇÃO FINANCEIRA", (79, 195, 161)),
    "cidadania": ("CIDADANIA ATIVA", (96, 165, 250)),
    "congresso": ("CONGRESSO & ORÇAMENTO", GOLD_BRIGHT),
    "data_civica": ("MEMÓRIA & REFLEXÃO CÍVICA", GOLD_BRIGHT),
}


def find_font_path(candidates: list[str]) -> str | None:
    for p in candidates:
        if os.path.isfile(p):
            return p
    return None


SANS_BOLD_PATH = find_font_path([
    # Linux / Ubuntu GitHub Actions
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
    # Windows
    "C:/Windows/Fonts/segoeuib.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "C:/Windows/Fonts/calibrib.ttf",
])

SANS_REG_PATH = find_font_path([
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
    "C:/Windows/Fonts/segoeui.ttf",
    "C:/Windows/Fonts/arial.ttf",
    "C:/Windows/Fonts/calibri.ttf",
])

SERIF_BOLD_PATH = find_font_path([
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf",
    "C:/Windows/Fonts/georgiab.ttf",
    "C:/Windows/Fonts/timesbd.ttf",
]) or SANS_BOLD_PATH


def font(kind: str, size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    path = {
        "serif_bold": SERIF_BOLD_PATH,
        "sans_bold": SANS_BOLD_PATH,
        "sans": SANS_REG_PATH,
    }.get(kind, SANS_REG_PATH)
    if path:
        return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def clean_text(text: str) -> str:
    """Remove emojis e caracteres fora do plano BMP para evitar quadrados vazios no render."""
    s = str(text or "")
    s = re.sub(r"[\U00010000-\U0010ffff]", "", s)
    s = s.replace("\u200d", "").replace("\ufe0f", "")
    s = re.sub(r"\s+", " ", s).strip()
    return s


def fmt_data_br(iso: str) -> str:
    if re.match(r"^\d{4}-\d{2}-\d{2}$", str(iso or "")):
        y, m, d = iso.split("-")
        return f"{d}/{m}/{y}"
    return str(iso or "")


def wrap_text(draw: ImageDraw.ImageDraw, text: str, fnt: Any, max_w: int) -> list[str]:
    words = clean_text(text).split(" ")
    if not words or words == [""]:
        return []
    lines: list[str] = []
    current = words[0]
    for w in words[1:]:
        candidate = f"{current} {w}"
        if draw.textlength(candidate, font=fnt) <= max_w:
            current = candidate
        else:
            lines.append(current)
            current = w
    lines.append(current)
    return lines


def fit_lines(
    draw: ImageDraw.ImageDraw,
    text: str,
    kind: str,
    max_size: int,
    min_size: int,
    max_w: int,
    max_lines: int,
) -> tuple[Any, list[str], int]:
    """Escolhe o maior tamanho de fonte que cabe em max_lines; trunca com reticências só em último caso."""
    for sz in range(max_size, min_size - 1, -2):
        fnt = font(kind, sz)
        lines = wrap_text(draw, text, fnt, max_w)
        if len(lines) <= max_lines:
            return fnt, lines, sz
    fnt = font(kind, min_size)
    lines = wrap_text(draw, text, fnt, max_w)
    if len(lines) > max_lines:
        trimmed = lines[:max_lines]
        last = trimmed[-1]
        while draw.textlength(last + "...", font=fnt) > max_w and len(last) > 8:
            last = last.rsplit(" ", 1)[0] if " " in last else last[:-1]
        trimmed[-1] = last.rstrip(".,;:") + "..."
        lines = trimmed
    return fnt, lines, min_size


def draw_lines(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    lines: list[str],
    fnt: Any,
    fill: tuple[int, int, int],
    line_height: int,
) -> int:
    cur_y = y
    for line in lines:
        draw.text((x, cur_y), line, font=fnt, fill=fill)
        cur_y += line_height
    return cur_y


def draw_vertical_gradient(img: Image.Image, top_rgb: tuple[int, int, int], bot_rgb: tuple[int, int, int]) -> None:
    draw = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        r = int(top_rgb[0] + (bot_rgb[0] - top_rgb[0]) * t)
        g = int(top_rgb[1] + (bot_rgb[1] - top_rgb[1]) * t)
        b = int(top_rgb[2] + (bot_rgb[2] - top_rgb[2]) * t)
        draw.line([(0, y), (W, y)], fill=(r, g, b))


def draw_subtle_grid(draw: ImageDraw.ImageDraw, color: tuple[int, int, int], step: int = 90) -> None:
    for x in range(0, W, step):
        draw.line([(x, 0), (x, H)], fill=color, width=1)
    for y in range(0, H, step):
        draw.line([(0, y), (W, y)], fill=color, width=1)


def draw_mbc_emblem(draw: ImageDraw.ImageDraw, cx: int, cy: int, radius: int = 44) -> None:
    """Desenha o emblema geométrico MBC (círculo esmeralda + losango dourado)."""
    draw.ellipse(
        [cx - radius, cy - radius, cx + radius, cy + radius],
        fill=EMERALD_DARK,
        outline=GOLD_BRIGHT,
        width=3,
    )
    d = int(radius * 0.68)
    diamond = [(cx, cy - d), (cx + d, cy), (cx, cy + d), (cx - d, cy)]
    draw.polygon(diamond, outline=GOLD_BRIGHT)
    f_mbc = font("serif_bold", int(radius * 0.46))
    bbox = draw.textbbox((0, 0), "MBC", font=f_mbc)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((cx - tw / 2, cy - th / 2 - 2), "MBC", font=f_mbc, fill=WHITE)


def draw_pill(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    text: str,
    bg: tuple[int, int, int],
    fg: tuple[int, int, int],
    fnt: Any,
    pad_x: int = 24,
    pad_y: int = 12,
) -> tuple[int, int]:
    t = clean_text(text)
    bbox = draw.textbbox((0, 0), t, font=fnt)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    bw, bh = int(tw + pad_x * 2), int(th + pad_y * 2)
    draw.rounded_rectangle([x, y, x + bw, y + bh], radius=bh // 2, fill=bg)
    draw.text((x + pad_x, y + pad_y - 2), t, font=fnt, fill=fg)
    return bw, bh


def draw_footer_dark(draw: ImageDraw.ImageDraw, slide_num: int, total: int = 4, right_label: str = "ARRASTE >") -> None:
    y_line = H - 125
    draw.line([(72, y_line), (W - 72, y_line)], fill=(25, 110, 82), width=2)
    f_foot = font("sans_bold", 22)
    f_sub = font("sans", 20)
    draw.text((72, y_line + 24), "MOVIMENTO BRASIL CONHECE", font=f_foot, fill=GOLD_BRIGHT)
    draw.text((72, y_line + 56), "brasilconhece.com.br  |  Dados oficiais, sem viés", font=f_sub, fill=CREAM_MUTED)
    lbl = f"{right_label}  {slide_num}/{total}"
    tw = draw.textlength(lbl, font=f_foot)
    draw.text((W - 72 - tw, y_line + 38), lbl, font=f_foot, fill=WHITE)


def draw_footer_light(draw: ImageDraw.ImageDraw, slide_num: int, total: int = 4, note: str = "Fontes oficiais: IBGE, BCB, Tesouro, CGU, Câmara e Senado") -> None:
    y_line = H - 120
    draw.line([(72, y_line), (W - 72, y_line)], fill=BORDER, width=2)
    f_brand = font("sans_bold", 21)
    f_note = font("sans", 19)
    draw.text((72, y_line + 22), "brasilconhece.com.br  |  Movimento Brasil Conhece", font=f_brand, fill=EMERALD)
    draw.text((72, y_line + 54), clean_text(note), font=f_note, fill=MUTED)
    lbl = f"ARRASTE >  {slide_num}/{total}"
    tw = draw.textlength(lbl, font=f_brand)
    draw.text((W - 72 - tw, y_line + 34), lbl, font=f_brand, fill=EMERALD_DARK)


def render_slide_1_capa(artigo: dict[str, Any]) -> Image.Image:
    img = Image.new("RGB", (W, H), EMERALD_DARK)
    draw_vertical_gradient(img, EMERALD, EMERALD_DARK)
    draw = ImageDraw.Draw(img)
    draw_subtle_grid(draw, (14, 88, 65), step=108)

    # Barra dourada superior
    draw.rectangle([0, 0, W, 14], fill=GOLD_BRIGHT)

    # Emblema MBC + Data + Pill Trilha
    draw_mbc_emblem(draw, 118, 128, radius=46)
    trilha_id = artigo.get("trilha", "economia")
    trilha_lbl, accent = TRILHA_ACENTOS.get(trilha_id, (artigo.get("trilha_label", "ARTIGO MBC").upper(), GOLD_BRIGHT))
    f_pill = font("sans_bold", 22)
    draw_pill(draw, 190, 96, trilha_lbl, accent, EMERALD_DARK, f_pill, pad_x=24, pad_y=12)

    f_date = font("sans", 22)
    data_txt = f"Artigo Cidadão  |  {fmt_data_br(artigo.get('data', ''))}"
    draw.text((192, 156), data_txt, font=f_date, fill=CREAM_MUTED)

    # Título principal
    titulo = clean_text(artigo.get("titulo", "Movimento Brasil Conhece"))
    f_tit, lines_tit, sz_tit = fit_lines(draw, titulo, "serif_bold", 68, 44, W - 144, 5)
    y_after_tit = draw_lines(draw, 72, 285, lines_tit, f_tit, WHITE, int(sz_tit * 1.24))

    # Divisor dourado
    y_bar = max(y_after_tit + 34, 650)
    draw.rounded_rectangle([72, y_bar, 240, y_bar + 10], radius=5, fill=GOLD_BRIGHT)

    # Subtítulo
    subtitulo = clean_text(artigo.get("subtitulo", ""))
    f_sub, lines_sub, sz_sub = fit_lines(draw, subtitulo, "sans", 34, 24, W - 144, 5)
    y_after_sub = draw_lines(draw, 72, y_bar + 42, lines_sub, f_sub, CREAM_MUTED, int(sz_sub * 1.42))

    # Selo editorial apartidário
    y_tag = min(max(y_after_sub + 44, 980), H - 230)
    draw.rounded_rectangle([72, y_tag, W - 72, y_tag + 78], radius=16, fill=(10, 66, 49), outline=(36, 130, 98), width=2)
    f_tag = font("sans_bold", 23)
    draw.text((102, y_tag + 24), "Baseado 100% em dados oficiais auditáveis  |  Sem viés partidário", font=f_tag, fill=GOLD_BRIGHT)

    draw_footer_dark(draw, 1, 4, "ARRASTE >")
    return img


def render_slide_2_fatos(artigo: dict[str, Any]) -> Image.Image:
    img = Image.new("RGB", (W, H), CREAM)
    draw = ImageDraw.Draw(img)

    # Cabeçalho esmeralda
    draw.rectangle([0, 0, W, 150], fill=EMERALD)
    draw.rectangle([0, 150, W, 158], fill=GOLD_BRIGHT)
    draw_mbc_emblem(draw, 112, 76, radius=36)
    f_head = font("sans_bold", 28)
    f_head_sub = font("sans", 21)
    draw.text((170, 44), "O FATO EM DADOS OFICIAIS", font=f_head, fill=WHITE)
    draw.text((170, 84), clean_text(artigo.get("trilha_label", "Artigo MBC")), font=f_head_sub, fill=GOLD_BRIGHT)
    f_num = font("sans_bold", 26)
    tw = draw.textlength("2 / 4", font=f_num)
    draw.text((W - 72 - tw, 58), "2 / 4", font=f_num, fill=CREAM_MUTED)

    secoes = artigo.get("secoes") or []
    s0 = secoes[0] if len(secoes) > 0 else {"subtitulo": "Contexto oficial", "paragrafos": [artigo.get("subtitulo", "")]}
    s1 = secoes[1] if len(secoes) > 1 else None

    # Bloco 1 (Card branco principal)
    box1_top = 198
    box1_bot = 685 if s1 else 1130
    draw.rounded_rectangle([64, box1_top, W - 64, box1_bot], radius=24, fill=WHITE, outline=BORDER, width=2)
    draw.rounded_rectangle([64, box1_top, 78, box1_bot], radius=6, fill=EMERALD)

    f_s0_tit, l_s0_tit, sz_s0_tit = fit_lines(draw, s0.get("subtitulo", "O retrato nos números"), "serif_bold", 34, 26, W - 196, 2)
    y_cur = draw_lines(draw, 108, box1_top + 32, l_s0_tit, f_s0_tit, EMERALD_DARK, int(sz_s0_tit * 1.25))

    p0_text = (s0.get("paragrafos") or [""])[0]
    max_lines_p0 = 8 if s1 else 14
    f_p0, l_p0, sz_p0 = fit_lines(draw, p0_text, "sans", 29, 22, W - 196, max_lines_p0)
    draw_lines(draw, 108, y_cur + 22, l_p0, f_p0, INK_SOFT, int(sz_p0 * 1.44))

    # Bloco 2 (Card destaque esmeralda suave)
    if s1:
        box2_top = 720
        box2_bot = 1185
        draw.rounded_rectangle([64, box2_top, W - 64, box2_bot], radius=24, fill=EMERALD_SOFT, outline=(170, 212, 194), width=2)
        draw.rounded_rectangle([64, box2_top, 78, box2_bot], radius=6, fill=GOLD)

        f_s1_tit, l_s1_tit, sz_s1_tit = fit_lines(draw, s1.get("subtitulo", "Na prática para você"), "serif_bold", 33, 25, W - 196, 2)
        y_cur2 = draw_lines(draw, 108, box2_top + 30, l_s1_tit, f_s1_tit, EMERALD_DARK, int(sz_s1_tit * 1.25))

        p1_text = (s1.get("paragrafos") or [""])[0]
        f_p1, l_p1, sz_p1 = fit_lines(draw, p1_text, "sans", 28, 22, W - 196, 8)
        draw_lines(draw, 108, y_cur2 + 20, l_p1, f_p1, INK, int(sz_p1 * 1.42))

    draw_footer_light(draw, 2, 4)
    return img


def render_slide_3_debate_ou_dica(artigo: dict[str, Any]) -> Image.Image:
    img = Image.new("RGB", (W, H), CREAM)
    draw = ImageDraw.Draw(img)

    debate = artigo.get("debate_economico")
    tem_debate = bool(debate and debate.get("visao_ortodoxa") and debate.get("visao_heterodoxa"))

    # Cabeçalho
    draw.rectangle([0, 0, W, 150], fill=EMERALD_DARK)
    draw.rectangle([0, 150, W, 158], fill=GOLD_BRIGHT)
    draw_mbc_emblem(draw, 112, 76, radius=36)
    f_head = font("sans_bold", 28)
    f_head_sub = font("sans", 21)
    if tem_debate:
        draw.text((170, 44), "OS DOIS LADOS DO DEBATE", font=f_head, fill=WHITE)
        draw.text((170, 84), "Simetria econômica  |  Sem torcida nem partido", font=f_head_sub, fill=GOLD_BRIGHT)
    else:
        draw.text((170, 44), "O QUE VOCÊ PODE FAZER HOJE", font=f_head, fill=WHITE)
        draw.text((170, 84), "Dica prática de cidadania e proteção", font=f_head_sub, fill=GOLD_BRIGHT)
    f_num = font("sans_bold", 26)
    tw = draw.textlength("3 / 4", font=f_num)
    draw.text((W - 72 - tw, 58), "3 / 4", font=f_num, fill=CREAM_MUTED)

    if tem_debate:
        # Card 1: Ortodoxa / Novo-Keynesiana
        draw.rounded_rectangle([64, 200, W - 64, 665], radius=24, fill=GOLD_SOFT, outline=(232, 205, 138), width=2)
        draw.rounded_rectangle([64, 200, 80, 665], radius=6, fill=GOLD)
        draw_pill(draw, 108, 232, "VISÃO ORTODOXA / NOVO-KEYNESIANA", GOLD, WHITE, font("sans_bold", 20), pad_x=20, pad_y=10)
        f_o, l_o, sz_o = fit_lines(draw, debate["visao_ortodoxa"], "sans", 29, 22, W - 196, 8)
        draw_lines(draw, 108, 308, l_o, f_o, GOLD_INK, int(sz_o * 1.44))

        # Card 2: Heterodoxa / Pós-Keynesiana
        draw.rounded_rectangle([64, 705, W - 64, 1175], radius=24, fill=EMERALD_SOFT, outline=(165, 209, 190), width=2)
        draw.rounded_rectangle([64, 705, 80, 1175], radius=6, fill=EMERALD)
        draw_pill(draw, 108, 737, "VISÃO HETERODOXA / PÓS-KEYNESIANA", EMERALD, WHITE, font("sans_bold", 20), pad_x=20, pad_y=10)
        f_h, l_h, sz_h = fit_lines(draw, debate["visao_heterodoxa"], "sans", 29, 22, W - 196, 8)
        draw_lines(draw, 108, 813, l_h, f_h, EMERALD_DARK, int(sz_h * 1.44))

        draw_footer_light(draw, 3, 4, note="Compare as duas escolas lado a lado no Simulador em brasilconhece.com.br")
    else:
        dica = artigo.get("dica_cidada") or {}
        dica_tit = clean_text(dica.get("titulo", "Passos práticos para exercer sua cidadania"))
        f_dt, l_dt, sz_dt = fit_lines(draw, dica_tit, "serif_bold", 38, 28, W - 144, 2)
        y_cur = draw_lines(draw, 72, 198, l_dt, f_dt, EMERALD_DARK, int(sz_dt * 1.26)) + 26

        passos = (dica.get("passos") or [])[:3]
        card_h = 265
        gap = 24
        for idx, passo in enumerate(passos, start=1):
            top = y_cur + (idx - 1) * (card_h + gap)
            bot = min(top + card_h, H - 145)
            draw.rounded_rectangle([64, top, W - 64, bot], radius=22, fill=WHITE, outline=BORDER, width=2)
            # Círculo numerado dourado
            cx, cy = 128, top + (bot - top) // 2
            draw.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=GOLD_BRIGHT)
            f_n = font("sans_bold", 32)
            nb = draw.textbbox((0, 0), str(idx), font=f_n)
            draw.text((cx - (nb[2] - nb[0]) / 2, cy - (nb[3] - nb[1]) / 2 - 4), str(idx), font=f_n, fill=EMERALD_DARK)

            f_p, l_p, sz_p = fit_lines(draw, passo, "sans", 28, 21, W - 280, 5)
            total_th = len(l_p) * int(sz_p * 1.38)
            start_y = top + max(24, ((bot - top) - total_th) // 2)
            draw_lines(draw, 192, start_y, l_p, f_p, INK, int(sz_p * 1.38))

        draw_footer_light(draw, 3, 4, note="Conteúdo educativo e consultivo  |  Sem recomendação de ativos ou acusações")

    return img


def render_slide_4_cta(artigo: dict[str, Any]) -> Image.Image:
    img = Image.new("RGB", (W, H), EMERALD_DARK)
    draw_vertical_gradient(img, EMERALD, EMERALD_DARK)
    draw = ImageDraw.Draw(img)
    draw_subtle_grid(draw, (14, 88, 65), step=108)
    draw.rectangle([0, 0, W, 14], fill=GOLD_BRIGHT)

    # Emblema + badge topo
    draw_mbc_emblem(draw, 118, 128, radius=46)
    draw_pill(draw, 190, 102, "REFLEXÃO CIDADÃ DO DIA", GOLD_BRIGHT, EMERALD_DARK, font("sans_bold", 22), pad_x=24, pad_y=12)

    # Card de pergunta de reflexão
    q_top, q_bot = 240, 745
    draw.rounded_rectangle([68, q_top, W - 68, q_bot], radius=28, fill=(9, 64, 47), outline=GOLD_BRIGHT, width=3)

    # Aspas decorativas
    f_quote_mark = font("serif_bold", 96)
    draw.text((104, q_top + 16), '"', font=f_quote_mark, fill=GOLD_BRIGHT)

    pergunta = clean_text(artigo.get("pergunta_reflexao", "Como podemos fortalecer a transparência e a educação econômica no Brasil?"))
    f_q, l_q, sz_q = fit_lines(draw, pergunta, "serif_bold", 44, 30, W - 216, 6)
    total_qh = len(l_q) * int(sz_q * 1.34)
    start_qy = q_top + max(96, (q_bot - q_top - total_qh) // 2)
    draw_lines(draw, 108, start_qy, l_q, f_q, WHITE, int(sz_q * 1.34))

    # CTA Box
    cta_y = 810
    f_cta_lbl = font("sans_bold", 28)
    cta_msg = "Comente sua visão abaixo e salve este post!"
    tw_m = draw.textlength(cta_msg, font=f_cta_lbl)
    draw.text(((W - tw_m) / 2, cta_y), cta_msg, font=f_cta_lbl, fill=CREAM_MUTED)

    # Botão dourado com domínio
    btn_w, btn_h = 680, 96
    btn_x = (W - btn_w) // 2
    btn_y = cta_y + 68
    draw.rounded_rectangle([btn_x, btn_y, btn_x + btn_w, btn_y + btn_h], radius=48, fill=GOLD_BRIGHT)
    f_url = font("sans_bold", 42)
    url_txt = "brasilconhece.com.br"
    ub = draw.textbbox((0, 0), url_txt, font=f_url)
    draw.text(((W - (ub[2] - ub[0])) / 2, btn_y + (btn_h - (ub[3] - ub[1])) / 2 - 4), url_txt, font=f_url, fill=EMERALD_DARK)

    # Subtexto CTA
    sub_cta = "Leia o artigo completo, consulte sua cidade e teste o Simulador 2036"
    f_sc = font("sans", 24)
    sc_lines = wrap_text(draw, sub_cta, f_sc, W - 160)
    y_sc = btn_y + btn_h + 32
    for line in sc_lines:
        lw = draw.textlength(line, font=f_sc)
        draw.text(((W - lw) / 2, y_sc), line, font=f_sc, fill=WHITE)
        y_sc += 34

    draw_footer_dark(draw, 4, 4, "LINK NA BIO  |")
    return img


def render_infografico_widescreen(artigo: dict[str, Any]) -> Image.Image:
    """Gera imagem editorial 1200x675 (16:9) com gráfico de dados reais + KPIs para ilustrar o artigo e Open Graph."""
    iw, ih = 1200, 675
    img = Image.new("RGB", (iw, ih), CREAM)
    draw = ImageDraw.Draw(img)

    # Cabeçalho institucional
    draw.rectangle([0, 0, iw, 96], fill=EMERALD_DARK)
    draw.rectangle([0, 96, iw, 102], fill=GOLD_BRIGHT)
    draw_mbc_emblem(draw, 58, 48, radius=26)
    trilha_lbl, _ = TRILHA_ACENTOS.get(artigo.get("trilha", "economia"), ("ARTIGO CIDADÃO", GOLD_BRIGHT))
    draw.text((100, 22), f"INFOGRÁFICO OFICIAL  |  {trilha_lbl}", font=font("sans_bold", 20), fill=GOLD_BRIGHT)
    draw.text((100, 52), "Movimento Brasil Conhece (MBC)  ·  brasilconhece.com.br", font=font("sans", 16), fill=CREAM_MUTED)
    data_br = fmt_data_br(artigo.get("data", ""))
    tw_d = draw.textlength(data_br, font=font("sans_bold", 18))
    draw.text((iw - 36 - tw_d, 36), data_br, font=font("sans_bold", 18), fill=WHITE)

    graf = artigo.get("grafico_principal") or {}
    dados = (graf.get("dados") or [])[:7]
    destaques = (artigo.get("destaques_numericos") or [])[:3]

    # Título do gráfico / artigo
    tit_g = clean_text(graf.get("titulo") or artigo.get("titulo", ""))
    f_t, l_t, sz_t = fit_lines(draw, tit_g, "serif_bold", 28, 22, iw - 72, 2)
    cy = draw_lines(draw, 36, 120, l_t, f_t, EMERALD_DARK, int(sz_t * 1.2))
    sub_g = clean_text(graf.get("subtitulo") or artigo.get("subtitulo", ""))
    f_s, l_s, _ = fit_lines(draw, sub_g, "sans", 18, 15, iw - 72, 1)
    cy = draw_lines(draw, 36, cy + 4, l_s, f_s, MUTED, 22)

    body_top = max(cy + 14, 196)
    body_bot = ih - 56
    has_kpis = len(destaques) >= 2
    chart_right = 805 if has_kpis else iw - 36

    # Área do gráfico de barras horizontais nítido
    draw.rounded_rectangle([36, body_top, chart_right, body_bot], radius=16, fill=WHITE, outline=BORDER, width=2)
    if dados:
        unidade = graf.get("unidade", "")
        vals = [abs(float(d.get("valor", 0))) for d in dados]
        max_v = max(vals) if vals and max(vals) > 0 else 1.0
        n = len(dados)
        inner_top = body_top + 22
        inner_h = (body_bot - 22) - inner_top
        row_h = inner_h // max(1, n)
        bar_h = min(34, max(18, int(row_h * 0.56)))
        bar_x = 236
        bar_max_w = chart_right - bar_x - 115
        for idx, d in enumerate(dados):
            val = float(d.get("valor", 0))
            ry = inner_top + idx * row_h + (row_h - bar_h) // 2
            is_hi = bool(d.get("destaque"))
            lbl = clean_text(str(d.get("label", "")))[:22]
            draw.text((54, ry + max(0, (bar_h - 19) // 2)), lbl, font=font("sans_bold", 16 if is_hi else 15), fill=EMERALD_DARK if is_hi else INK_SOFT)
            draw.rounded_rectangle([bar_x, ry, bar_x + bar_max_w, ry + bar_h], radius=7, fill=EMERALD_SOFT)
            cw = max(10, int(bar_max_w * (abs(val) / max_v)))
            col = GOLD if is_hi else (EMERALD if val >= 0 else (180, 62, 54))
            draw.rounded_rectangle([bar_x, ry, bar_x + cw, ry + bar_h], radius=7, fill=col)
            vt = f"{val:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
            if vt.endswith(",00"):
                vt = vt[:-3]
            draw.text((bar_x + cw + 8, ry + max(0, (bar_h - 19) // 2)), f"{vt}{unidade}", font=font("sans_bold", 15), fill=EMERALD_DARK if is_hi else INK)
    else:
        f_fb, l_fb, sz_fb = fit_lines(draw, artigo.get("subtitulo", ""), "sans", 24, 18, chart_right - 84, 6)
        draw_lines(draw, 60, body_top + 36, l_fb, f_fb, INK_SOFT, int(sz_fb * 1.45))

    # Coluna lateral de KPIs oficiais
    if has_kpis:
        kx1, kx2 = chart_right + 18, iw - 36
        n_k = len(destaques)
        gap_k = 12
        kh = ((body_bot - body_top) - gap_k * (n_k - 1)) // n_k
        for idx, d in enumerate(destaques):
            kt = body_top + idx * (kh + gap_k)
            kb = kt + kh
            draw.rounded_rectangle([kx1, kt, kx2, kb], radius=14, fill=EMERALD_DARK if idx == 0 else WHITE, outline=GOLD if idx == 0 else BORDER, width=2)
            draw.text((kx1 + 18, kt + 14), clean_text(d.get("valor", "")), font=font("serif_bold", 30), fill=GOLD_BRIGHT if idx == 0 else EMERALD)
            f_r, l_r, _ = fit_lines(draw, d.get("rotulo", ""), "sans_bold", 16, 13, kx2 - kx1 - 36, 2)
            ry = draw_lines(draw, kx1 + 18, kt + 54, l_r, f_r, WHITE if idx == 0 else INK, 20)
            draw.text((kx1 + 18, min(kb - 24, ry + 4)), clean_text(d.get("fonte", ""))[:32], font=font("sans", 13), fill=CREAM_MUTED if idx == 0 else MUTED)

    fonte = clean_text(graf.get("fonte") or "Fontes oficiais auditadas: BCB, IBGE, Tesouro Nacional, CGU, Câmara e Senado")
    draw.text((36, ih - 36), f"Fonte: {fonte[:108]}", font=font("sans", 14), fill=MUTED)
    return img


def gerar_cards_para_artigo(artigo: dict[str, Any], out_root: Path) -> dict[str, Any]:
    art_id = str(artigo["id"])
    art_dir = out_root / art_id
    art_dir.mkdir(parents=True, exist_ok=True)

    slides = [
        ("slide_01.jpg", render_slide_1_capa(artigo)),
        ("slide_02.jpg", render_slide_2_fatos(artigo)),
        ("slide_03.jpg", render_slide_3_debate_ou_dica(artigo)),
        ("slide_04.jpg", render_slide_4_cta(artigo)),
    ]

    arquivos = []
    for fname, img in slides:
        fpath = art_dir / fname
        img.convert("RGB").save(fpath, format="JPEG", quality=92, optimize=True, progressive=False)
        arquivos.append(fname)

    # Infográfico widescreen 1200x675 (artigo + Open Graph)
    info_img = render_infografico_widescreen(artigo)
    info_path = art_dir / "infografico.jpg"
    info_img.convert("RGB").save(info_path, format="JPEG", quality=92, optimize=True, progressive=False)

    manifest = {
        "artigo_id": art_id,
        "data": artigo.get("data"),
        "trilha": artigo.get("trilha"),
        "titulo": artigo.get("titulo"),
        "dimensoes": f"{W}x{H}",
        "slides": arquivos,
        "infografico": "infografico.jpg",
    }
    (art_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="Gera carrosséis JPEG 1080x1350 para os Artigos Diários do MBC.")
    parser.add_argument("--artigo-id", default=None, help="Gera apenas para um artigo_id específico.")
    parser.add_argument("--ultimos", type=int, default=15, help="Quantidade de artigos mais recentes a renderizar (padrão: 15).")
    parser.add_argument("--out-dir", default=str(DEFAULT_OUT_DIR), help="Diretório de saída dos cards.")
    args = parser.parse_args()

    if not ARTIGOS_FILE.is_file():
        print(f"ERRO: {ARTIGOS_FILE} não encontrado.", file=sys.stderr)
        return 1

    payload = json.loads(ARTIGOS_FILE.read_text(encoding="utf-8"))
    artigos = payload.get("artigos") or []
    if args.artigo_id:
        alvos = [a for a in artigos if a.get("id") == args.artigo_id]
        if not alvos:
            print(f"ERRO: artigo_id '{args.artigo_id}' não encontrado.", file=sys.stderr)
            return 1
    else:
        alvos = artigos[: max(1, args.ultimos)]

    out_root = Path(args.out_dir)
    out_root.mkdir(parents=True, exist_ok=True)

    gerados = []
    for a in alvos:
        m = gerar_cards_para_artigo(a, out_root)
        gerados.append(m)

    print(json.dumps({
        "status": "ok",
        "total_artigos_renderizados": len(gerados),
        "out_dir": str(out_root),
        "artigos": [g["artigo_id"] for g in gerados],
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
