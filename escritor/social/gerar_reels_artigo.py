#!/usr/bin/env python3
"""
Agente 04 — Produtor de Vídeo Reels 9:16 (1080x1920 MP4 H.264 + AAC) com Voz Neural PT-BR (Azure AI Speech)
Gera vídeos jornalísticos verticais de ~32–44s a partir do roteiro_reels + grafico_principal de cada artigo v2.0.0.

Recursos:
  - Narração natural em Português do Brasil via Azure AI Speech (pt-BR-ThalitaMultilingualNeural / fallback FranciscaNeural)
  - Animação suave de gráficos reais auditados, cards práticos e etapas de cidadania (30 fps, easing cúbico)
  - Legendas sincronizadas posicionadas na zona segura do Instagram Reels / Facebook Reels
  - Capa 1080x1920 (reel_poster.jpg) + metadados/transcrição JSON para acessibilidade no Portal MBC
  - Zero arquivos de frame temporários (streaming direto em pipe para FFmpeg)

Uso:
  python escritor/social/gerar_reels_artigo.py --artigo-id=<id>
  python escritor/social/gerar_reels_artigo.py --ultimos=1
  python escritor/social/gerar_reels_artigo.py --artigo-id=<id> --sem-audio
"""

from __future__ import annotations

import argparse
import html
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ARTIGOS_FILE = ROOT / "escritor" / "dados" / "artigos_diarios.json"
DEFAULT_REELS_DIR = ROOT / "escritor" / "dados" / "reels"
DEFAULT_CARDS_DIR = ROOT / "escritor" / "dados" / "cards"

W, H = 1080, 1920
FPS = 24

# Paleta institucional MBC
EMERALD_DEEP = (6, 42, 31)
EMERALD_DARK = (7, 51, 38)
EMERALD = (11, 79, 58)
EMERALD_MID = (18, 110, 82)
EMERALD_SOFT = (228, 243, 236)
GOLD = (212, 160, 23)
GOLD_BRIGHT = (238, 192, 56)
GOLD_SOFT = (253, 244, 223)
CREAM = (248, 246, 240)
WHITE = (255, 255, 255)
INK = (16, 32, 41)
INK_SOFT = (51, 71, 82)
MUTED = (96, 114, 122)
BORDER = (214, 224, 219)
SUB_BG = (8, 24, 20)

TRILHA_ACENTOS = {
    "economia": ("ECONOMIA & SEU BOLSO", GOLD_BRIGHT),
    "protecao": ("PROTEÇÃO FINANCEIRA", (82, 210, 174)),
    "cidadania": ("CIDADANIA ATIVA", (110, 178, 255)),
    "congresso": ("CONGRESSO & ORÇAMENTO", GOLD_BRIGHT),
    "data_civica": ("HISTÓRIA & CIDADANIA", GOLD_BRIGHT),
}


def find_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception as exc:
        raise RuntimeError(
            "FFmpeg não encontrado no PATH nem via imageio-ffmpeg. Instale ffmpeg ou pip install imageio-ffmpeg."
        ) from exc


def find_font_path(candidates: list[str]) -> str | None:
    for p in candidates:
        if os.path.isfile(p):
            return p
    return None


SANS_BOLD_PATH = find_font_path([
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
    "C:/Windows/Fonts/segoeuib.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
])
SANS_REG_PATH = find_font_path([
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
    "C:/Windows/Fonts/segoeui.ttf",
    "C:/Windows/Fonts/arial.ttf",
])
SERIF_BOLD_PATH = find_font_path([
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf",
    "C:/Windows/Fonts/georgiab.ttf",
    "C:/Windows/Fonts/timesbd.ttf",
]) or SANS_BOLD_PATH

_FONT_CACHE: dict[tuple[str, int], Any] = {}


def font(kind: str, size: int) -> Any:
    key = (kind, size)
    if key in _FONT_CACHE:
        return _FONT_CACHE[key]
    p = {"serif_bold": SERIF_BOLD_PATH, "sans_bold": SANS_BOLD_PATH, "sans": SANS_REG_PATH}.get(kind, SANS_REG_PATH)
    f = ImageFont.truetype(p, size=size) if p else ImageFont.load_default()
    _FONT_CACHE[key] = f
    return f


def clean_text(text: str) -> str:
    s = str(text or "")
    s = re.sub(r"[\U00010000-\U0010ffff]", "", s)
    s = s.replace("\u200d", "").replace("\ufe0f", "")
    return re.sub(r"\s+", " ", s).strip()


def fmt_data_br(iso: str) -> str:
    if re.match(r"^\d{4}-\d{2}-\d{2}$", str(iso or "")):
        y, m, d = iso.split("-")
        return f"{d}/{m}/{y}"
    return str(iso or "")


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def wrap_text(draw: ImageDraw.ImageDraw, text: str, fnt: Any, max_w: int) -> list[str]:
    words = clean_text(text).split(" ")
    if not words or words == [""]:
        return []
    lines: list[str] = []
    cur = words[0]
    for w in words[1:]:
        cand = f"{cur} {w}"
        if draw.textlength(cand, font=fnt) <= max_w:
            cur = cand
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def fit_lines(draw: ImageDraw.ImageDraw, text: str, kind: str, max_sz: int, min_sz: int, max_w: int, max_lines: int):
    for sz in range(max_sz, min_sz - 1, -2):
        fnt = font(kind, sz)
        lines = wrap_text(draw, text, fnt, max_w)
        if len(lines) <= max_lines:
            return fnt, lines, sz
    fnt = font(kind, min_sz)
    lines = wrap_text(draw, text, fnt, max_w)[:max_lines]
    if lines:
        last = lines[-1]
        while draw.textlength(last + "...", font=fnt) > max_w and len(last) > 8:
            last = last.rsplit(" ", 1)[0] if " " in last else last[:-1]
        lines[-1] = last.rstrip(".,;:") + "..."
    return fnt, lines, min_sz


def make_gradient(top_rgb: tuple[int, int, int], bot_rgb: tuple[int, int, int]) -> Image.Image:
    # Cria gradiente vertical de 1px de largura e redimensiona — instantâneo!
    strip = Image.new("RGB", (1, H))
    px = strip.load()
    for y in range(H):
        t = y / max(1, H - 1)
        px[0, y] = (
            int(top_rgb[0] + (bot_rgb[0] - top_rgb[0]) * t),
            int(top_rgb[1] + (bot_rgb[1] - top_rgb[1]) * t),
            int(top_rgb[2] + (bot_rgb[2] - top_rgb[2]) * t),
        )
    return strip.resize((W, H), Image.Resampling.BILINEAR)


def sintetizar_voz_azure(texto: str, out_mp3: Path, voz: str, api_key: str, region: str) -> bool:
    """Chama Azure AI Speech REST API (SSML) e grava MP3 de estúdio em PT-BR."""
    vozes_tentar = [voz, "pt-BR-FranciscaNeural"]
    texto_esc = html.escape(clean_text(texto))
    for v in vozes_tentar:
        ssml = (
            f"<speak version='1.0' xml:lang='pt-BR'>"
            f"<voice name='{v}'>"
            f"<prosody rate='+4%' pitch='0%'>{texto_esc}</prosody>"
            f"</voice></speak>"
        ).encode("utf-8")
        url = f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1"
        req = urllib.request.Request(
            url,
            data=ssml,
            headers={
                "Ocp-Apim-Subscription-Key": api_key,
                "Content-Type": "application/ssml+xml",
                "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
                "User-Agent": "MBC-Agente-04-Reels",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = resp.read()
                if len(data) > 1000:
                    out_mp3.write_bytes(data)
                    return True
        except urllib.error.HTTPError as e:
            print(f"AVISO Azure Speech ({v}) HTTP {e.code}: {e.read().decode('utf-8', 'ignore')[:160]}", file=sys.stderr)
        except Exception as e:
            print(f"AVISO Azure Speech ({v}) falhou: {e}", file=sys.stderr)
    return False


def medir_duracao_audio(ffmpeg_exe: str, audio_path: Path) -> float:
    """Extrai duração em segundos via stderr do ffmpeg (funciona sem ffprobe)."""
    proc = subprocess.run(
        [ffmpeg_exe, "-i", str(audio_path)],
        capture_output=True,
        text=True,
    )
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", proc.stderr)
    if not m:
        return 6.0
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


def criar_silencio_mp3(ffmpeg_exe: str, duracao_seg: float, out_mp3: Path) -> None:
    subprocess.run(
        [
            ffmpeg_exe,
            "-y",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=24000:cl=mono",
            "-t",
            f"{duracao_seg:.2f}",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "96k",
            str(out_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def aplicar_pausa_audio(ffmpeg_exe: str, src_mp3: Path, pad_seg: float, dst_mp3: Path) -> None:
    subprocess.run(
        [
            ffmpeg_exe,
            "-y",
            "-i",
            str(src_mp3),
            "-af",
            f"apad=pad_dur={pad_seg:.2f}",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "96k",
            str(dst_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def fatiar_legendas(narracao: str, max_palavras: int = 7) -> list[str]:
    palavras = clean_text(narracao).split(" ")
    if not palavras or palavras == [""]:
        return []
    chunks = []
    cur: list[str] = []
    for p in palavras:
        cur.append(p)
        terminou_frase = p.endswith((".", "?", "!", ":", ";"))
        if len(cur) >= max_palavras or (terminou_frase and len(cur) >= 3):
            chunks.append(" ".join(cur))
            cur = []
    if cur:
        if chunks and len(cur) <= 2:
            chunks[-1] = chunks[-1] + " " + " ".join(cur)
        else:
            chunks.append(" ".join(cur))
    return chunks


def draw_header_bar(
    draw: ImageDraw.ImageDraw,
    trilha_lbl: str,
    accent: tuple[int, int, int],
    data_br: str,
    global_progress: float,
    dark_mode: bool,
) -> None:
    # Barra de progresso global no topo (zona segura superior abaixo do notch)
    bar_y = 92
    draw.rounded_rectangle((72, bar_y, W - 72, bar_y + 10), radius=5, fill=(35, 85, 68) if dark_mode else BORDER)
    fill_w = int((W - 144) * max(0.02, min(1.0, global_progress)))
    draw.rounded_rectangle((72, bar_y, 72 + fill_w, bar_y + 10), radius=5, fill=GOLD_BRIGHT if dark_mode else EMERALD)

    # Emblema MBC + Trilha
    y0 = 132
    draw.rounded_rectangle((72, y0, 148, y0 + 54), radius=12, fill=EMERALD_MID if dark_mode else EMERALD, outline=GOLD_BRIGHT, width=2)
    draw.text((84, y0 + 13), "MBC", font=font("serif_bold", 26), fill=GOLD_BRIGHT)
    draw.text((168, y0 + 4), "MOVIMENTO BRASIL CONHECE", font=font("sans_bold", 22), fill=WHITE if dark_mode else EMERALD_DARK)
    draw.text((168, y0 + 32), f"{trilha_lbl} · {data_br}", font=font("sans", 20), fill=accent if dark_mode else MUTED)


def draw_subtitle_box(draw: ImageDraw.ImageDraw, text: str) -> None:
    """Desenha legenda sincronizada na zona segura do Instagram Reels (y=1470..1690, margem dir 130px)."""
    if not text:
        return
    max_w = W - 72 - 140  # espaço à direita para botões de like/comentar do Reels
    fnt, lines, sz = fit_lines(draw, text, "sans_bold", 38, 28, max_w - 44, 3)
    lh = int(sz * 1.32)
    box_h = len(lines) * lh + 34
    y_top = 1520
    draw.rounded_rectangle((72, y_top, W - 128, y_top + box_h), radius=18, fill=SUB_BG, outline=GOLD_BRIGHT, width=2)
    cy = y_top + 18
    for ln in lines:
        draw.text((94, cy), ln, font=fnt, fill=WHITE)
        cy += lh


def draw_footer_safe(draw: ImageDraw.ImageDraw, dark_mode: bool) -> None:
    y = 1756
    fg = (195, 220, 210) if dark_mode else MUTED
    draw.text((72, y), "brasilconhece.com.br · @brasilconhece · Dados Oficiais Auditados", font=font("sans_bold", 22), fill=fg)


def render_scene_frame(
    bg_dark: Image.Image,
    bg_light: Image.Image,
    artigo: dict[str, Any],
    cena: dict[str, Any],
    scene_t: float,
    global_t: float,
    subtitle_text: str,
) -> Image.Image:
    visual = cena.get("visual", "capa")
    trilha = artigo.get("trilha", "economia")
    trilha_lbl, accent = TRILHA_ACENTOS.get(trilha, ("ARTIGO CIDADÃO", GOLD_BRIGHT))
    data_br = fmt_data_br(artigo.get("data", ""))
    dark_mode = visual in ("capa", "cta")
    img = (bg_dark if dark_mode else bg_light).copy()
    draw = ImageDraw.Draw(img)
    p = ease_out_cubic(min(1.0, scene_t * 2.2))

    draw_header_bar(draw, trilha_lbl, accent, data_br, global_t, dark_mode)

    safe_right = W - 135  # zona segura para overlay do Reels

    if visual == "capa":
        # Pílula de destaque
        y_off = int((1.0 - p) * 34)
        draw.rounded_rectangle((72, 290 + y_off, 480, 344 + y_off), radius=27, fill=EMERALD_MID, outline=GOLD_BRIGHT, width=2)
        draw.text((98, 303 + y_off), "ANÁLISE OFICIAL EM 35 SEGUNDOS", font=font("sans_bold", 21), fill=GOLD_BRIGHT)

        # Título principal
        f_tit, l_tit, sz_tit = fit_lines(draw, cena.get("titulo_tela") or artigo.get("titulo", ""), "serif_bold", 78, 52, safe_right - 72, 4)
        cy = 395 + y_off
        for ln in l_tit:
            draw.text((72, cy), ln, font=f_tit, fill=WHITE)
            cy += int(sz_tit * 1.18)

        # Linha dourada animada
        line_w = int(280 * p)
        draw.rounded_rectangle((72, cy + 20, 72 + max(24, line_w), cy + 30), radius=5, fill=GOLD_BRIGHT)

        # Subtexto gancho
        f_sub, l_sub, sz_sub = fit_lines(draw, cena.get("texto_tela") or artigo.get("subtitulo", ""), "sans", 38, 28, safe_right - 72, 4)
        cy += 64
        for ln in l_sub:
            draw.text((72, cy), ln, font=f_sub, fill=(225, 240, 234))
            cy += int(sz_sub * 1.36)

        # 2 KPIs rápidos se houver
        destaques = (artigo.get("destaques_numericos") or [])[:2]
        if destaques:
            card_y = max(cy + 40, 1080)
            card_w = (safe_right - 72 - 20) // 2
            for i, d in enumerate(destaques):
                cx = 72 + i * (card_w + 20)
                draw.rounded_rectangle((cx, card_y, cx + card_w, card_y + 195), radius=20, fill=(9, 66, 48), outline=(56, 130, 104), width=2)
                f_v, l_v, _ = fit_lines(draw, d.get("valor", ""), "serif_bold", 44, 26, card_w - 44, 1)
                draw.text((cx + 22, card_y + 24), l_v[0] if l_v else "", font=f_v, fill=GOLD_BRIGHT)
                f_r, l_r, _ = fit_lines(draw, d.get("rotulo", ""), "sans_bold", 24, 18, card_w - 44, 2)
                ry = card_y + 94
                for ln in l_r:
                    draw.text((cx + 22, ry), ln, font=f_r, fill=WHITE)
                    ry += 28
                draw.text((cx + 22, card_y + 154), clean_text(d.get("fonte", ""))[:26], font=font("sans", 18), fill=(170, 206, 192))

    elif visual == "grafico":
        graf = artigo.get("grafico_principal") or {}
        f_t, l_t, sz_t = fit_lines(draw, cena.get("titulo_tela") or graf.get("titulo", "Dados Oficiais"), "serif_bold", 54, 38, safe_right - 72, 3)
        cy = 248
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=EMERALD_DARK)
            cy += int(sz_t * 1.18)

        f_s, l_s, sz_s = fit_lines(draw, graf.get("subtitulo") or cena.get("texto_tela", ""), "sans", 28, 22, safe_right - 72, 2)
        cy += 10
        for ln in l_s:
            draw.text((72, cy), ln, font=f_s, fill=INK_SOFT)
            cy += int(sz_s * 1.32)

        # Card do gráfico animado
        box_top = cy + 28
        box_bot = 1435
        draw.rounded_rectangle((72, box_top, safe_right, box_bot), radius=24, fill=WHITE, outline=BORDER, width=2)

        dados = (graf.get("dados") or [])[:7]
        unidade = graf.get("unidade", "")
        if dados:
            vals = [abs(float(d.get("valor", 0))) for d in dados]
            max_v = max(vals) if vals and max(vals) > 0 else 1.0
            n = len(dados)
            area_top = box_top + 40
            area_h = (box_bot - 95) - area_top
            row_h = area_h // max(1, n)
            bar_h = min(56, max(28, int(row_h * 0.56)))
            bar_x = 328
            bar_max_w = safe_right - bar_x - 155
            anim_p = ease_out_cubic(min(1.0, scene_t * 1.45))

            for idx, d in enumerate(dados):
                val = float(d.get("valor", 0))
                ry = area_top + idx * row_h
                lbl = clean_text(str(d.get("label", "")))[:22]
                is_hi = bool(d.get("destaque"))
                draw.text((100, ry + (bar_h - 26) // 2), lbl, font=font("sans_bold", 25 if is_hi else 23), fill=EMERALD_DARK if is_hi else INK_SOFT)
                # Trilho
                draw.rounded_rectangle((bar_x, ry, bar_x + bar_max_w, ry + bar_h), radius=12, fill=EMERALD_SOFT)
                # Barra crescendo suavemente
                frac = abs(val) / max_v
                cur_w = max(14, int(bar_max_w * frac * anim_p))
                bar_col = GOLD if is_hi else (EMERALD if val >= 0 else (180, 62, 54))
                draw.rounded_rectangle((bar_x, ry, bar_x + cur_w, ry + bar_h), radius=12, fill=bar_col)
                val_txt = f"{val:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
                if val_txt.endswith(",00"):
                    val_txt = val_txt[:-3]
                val_txt = f"{val_txt}{unidade}"
                draw.text((bar_x + cur_w + 14, ry + (bar_h - 26) // 2), val_txt, font=font("sans_bold", 24), fill=EMERALD_DARK if is_hi else INK)

        fonte = clean_text(graf.get("fonte", "Fontes oficiais auditadas (MBC)"))
        draw.text((100, box_bot - 52), f"Fonte: {fonte[:66]}", font=font("sans", 20), fill=MUTED)

    elif visual == "exemplo":
        f_t, l_t, sz_t = fit_lines(draw, cena.get("titulo_tela", "Na prática"), "serif_bold", 56, 40, safe_right - 72, 3)
        cy = 250
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=EMERALD_DARK)
            cy += int(sz_t * 1.18)

        ex = artigo.get("exemplo_pratico") or {}
        passos = (ex.get("passos_calculo") or [])[:3]
        if not passos:
            passos = [cena.get("texto_tela", "")]

        cy += 24
        for idx, passo in enumerate(passos):
            # Cada card entra progressivamente conforme o tempo da cena
            aparece = ease_out_cubic(min(1.0, max(0.0, (scene_t - idx * 0.16) * 2.5)))
            if aparece <= 0.02:
                continue
            slide_x = int((1.0 - aparece) * 60)
            card_top = cy
            f_p, l_p, sz_p = fit_lines(draw, passo, "sans", 31, 24, safe_right - 72 - 110, 5)
            card_h = max(170, len(l_p) * int(sz_p * 1.35) + 54)
            draw.rounded_rectangle(
                (72 + slide_x, card_top, safe_right + slide_x, card_top + card_h),
                radius=22,
                fill=WHITE,
                outline=GOLD if idx == 0 else BORDER,
                width=3 if idx == 0 else 2,
            )
            # Círculo numerado
            draw.ellipse((98 + slide_x, card_top + 28, 152 + slide_x, card_top + 82), fill=EMERALD)
            draw.text((117 + slide_x, card_top + 38), str(idx + 1), font=font("sans_bold", 28), fill=GOLD_BRIGHT)
            ty = card_top + 28
            for ln in l_p:
                draw.text((174 + slide_x, ty), ln, font=f_p, fill=INK)
                ty += int(sz_p * 1.34)
            cy += card_h + 24

    elif visual == "fluxo":
        f_t, l_t, sz_t = fit_lines(draw, cena.get("titulo_tela", "O que fazer no Portal MBC"), "serif_bold", 54, 38, safe_right - 72, 3)
        cy = 248
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=EMERALD_DARK)
            cy += int(sz_t * 1.18)

        etapas = (artigo.get("infografico_fluxo") or {}).get("etapas") or []
        cy += 22
        for idx, et in enumerate(etapas[:4]):
            ativo = scene_t >= idx * 0.18
            bg_c = EMERALD_SOFT if ativo else WHITE
            bd_c = EMERALD if ativo else BORDER
            card_h = 225
            draw.rounded_rectangle((72, cy, safe_right, cy + card_h), radius=22, fill=bg_c, outline=bd_c, width=3 if ativo else 2)
            # Badge do pilar
            draw.rounded_rectangle((96, cy + 24, 355, cy + 68), radius=18, fill=EMERALD if ativo else MUTED)
            pilar_txt = f"{et.get('passo', idx + 1)}. {clean_text(et.get('pilar', ''))}"
            draw.text((116, cy + 33), pilar_txt[:22], font=font("sans_bold", 22), fill=GOLD_BRIGHT if ativo else WHITE)
            draw.text((374, cy + 31), clean_text(et.get("titulo", ""))[:28], font=font("sans_bold", 28), fill=EMERALD_DARK)
            f_d, l_d, sz_d = fit_lines(draw, et.get("descricao", ""), "sans", 27, 22, safe_right - 72 - 52, 3)
            dy = cy + 88
            for ln in l_d:
                draw.text((96, dy), ln, font=f_d, fill=INK_SOFT)
                dy += int(sz_d * 1.34)
            cy += card_h + 20

    else:  # cta
        y_off = int((1.0 - p) * 28)
        draw.rounded_rectangle((360, 420 + y_off, 720, 560 + y_off), radius=28, fill=EMERALD_MID, outline=GOLD_BRIGHT, width=4)
        draw.text((438, 448 + y_off), "MBC", font=font("serif_bold", 78), fill=GOLD_BRIGHT)

        f_u, l_u, _ = fit_lines(draw, "brasilconhece.com.br", "serif_bold", 64, 48, safe_right - 72, 2)
        cy = 630 + y_off
        for ln in l_u:
            draw.text((72, cy), ln, font=f_u, fill=GOLD_BRIGHT)
            cy += 78

        f_t, l_t, sz_t = fit_lines(
            draw,
            cena.get("texto_tela") or "Leia o artigo completo com gráficos interativos, fontes oficiais e simulador gratuito.",
            "sans",
            36,
            28,
            safe_right - 72,
            4,
        )
        cy += 24
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=WHITE)
            cy += int(sz_t * 1.38)

        draw.rounded_rectangle((72, cy + 44, safe_right, cy + 160), radius=20, fill=(9, 66, 48), outline=GOLD_BRIGHT, width=2)
        draw.text((106, cy + 72), "Siga @brasilconhece · Seg, Qua e Sex às 08h", font=font("sans_bold", 28), fill=WHITE)
        draw.text((106, cy + 114), "100% Dados Oficiais · Sem Viés · Auditável", font=font("sans", 22), fill=(195, 224, 212))

    draw_subtitle_box(draw, subtitle_text)
    draw_footer_safe(draw, dark_mode)
    return img


def gerar_reel_para_artigo(
    artigo: dict[str, Any],
    reels_dir: Path,
    cards_dir: Path,
    sem_audio: bool = False,
) -> dict[str, Any]:
    artigo_id = artigo["id"]
    roteiro = artigo.get("roteiro_reels")
    if not roteiro or not roteiro.get("cenas"):
        # Sintetiza roteiro mínimo retrocompatível para artigos v1
        roteiro = {
            "voz": "pt-BR-ThalitaMultilingualNeural",
            "cenas": [
                {"id": "gancho", "visual": "capa", "titulo_tela": artigo["titulo"], "texto_tela": artigo["subtitulo"], "narracao": artigo["titulo"] + ". " + artigo["subtitulo"]},
                {"id": "fato", "visual": "exemplo", "titulo_tela": "O que dizem os dados", "texto_tela": (artigo.get("secoes") or [{}])[0].get("paragrafos", [""])[0], "narracao": (artigo.get("secoes") or [{}])[0].get("paragrafos", [""])[0][:220]},
                {"id": "cta", "visual": "cta", "titulo_tela": "brasilconhece.com.br", "texto_tela": "Leia o artigo completo e confira as fontes oficiais.", "narracao": "Leia o artigo completo em brasil conhece ponto com ponto br."},
            ],
        }

    cenas = roteiro["cenas"]
    voz = roteiro.get("voz") or os.environ.get("MBC_REELS_VOICE") or "pt-BR-ThalitaMultilingualNeural"
    speech_key = os.environ.get("AZURE_SPEECH_KEY") or os.environ.get("AZURE_AI_API_KEY") or ""
    speech_region = os.environ.get("AZURE_SPEECH_REGION") or "brazilsouth"
    ffmpeg_exe = find_ffmpeg()

    reels_dir.mkdir(parents=True, exist_ok=True)
    art_cards_dir = cards_dir / artigo_id
    art_cards_dir.mkdir(parents=True, exist_ok=True)

    bg_dark = make_gradient(EMERALD_DEEP, EMERALD)
    bg_light = make_gradient(CREAM, (238, 244, 240))

    with tempfile.TemporaryDirectory(prefix="mbc_reel_") as tmp:
        tmp_path = Path(tmp)
        audio_parts: list[Path] = []
        scene_durations: list[float] = []
        tts_usado = False

        for idx, cena in enumerate(cenas):
            narr = clean_text(cena.get("narracao") or cena.get("texto_tela") or "")
            raw_mp3 = tmp_path / f"scene_{idx:02d}_raw.mp3"
            pad_mp3 = tmp_path / f"scene_{idx:02d}.mp3"
            gerou_tts = False
            if not sem_audio and speech_key and narr:
                gerou_tts = sintetizar_voz_azure(narr, raw_mp3, voz, speech_key, speech_region)
            if gerou_tts:
                tts_usado = True
                pad = 0.45 if idx < len(cenas) - 1 else 0.75
                aplicar_pausa_audio(ffmpeg_exe, raw_mp3, pad, pad_mp3)
                dur = medir_duracao_audio(ffmpeg_exe, pad_mp3)
            else:
                est = max(4.2, min(11.0, len(narr.split()) / 2.6 + 1.0))
                criar_silencio_mp3(ffmpeg_exe, est, pad_mp3)
                dur = est
            audio_parts.append(pad_mp3)
            scene_durations.append(dur)

        # Concatenar faixas de áudio das 5 cenas
        concat_txt = tmp_path / "audio_list.txt"
        concat_txt.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in audio_parts),
            encoding="utf-8",
        )
        full_audio = tmp_path / "full_audio.m4a"
        subprocess.run(
            [
                ffmpeg_exe,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_txt),
                "-c:a",
                "aac",
                "-b:a",
                "128k",
                "-ar",
                "44100",
                "-ac",
                "2",
                str(full_audio),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        total_dur = sum(scene_durations)
        out_mp4 = reels_dir / f"{artigo_id}.mp4"
        poster_path = art_cards_dir / "reel_poster.jpg"

        # Gera e salva a capa nítida (frame estável da Cena 1)
        poster_img = render_scene_frame(bg_dark, bg_light, artigo, cenas[0], 0.85, 0.08, "")
        poster_img.save(poster_path, format="JPEG", quality=92, optimize=True)

        # Streaming direto dos frames RGB24 para o FFmpeg (zero arquivos intermediários)
        cmd = [
            ffmpeg_exe,
            "-y",
            "-f",
            "rawvideo",
            "-vcodec",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            f"{W}x{H}",
            "-r",
            str(FPS),
            "-i",
            "-",
            "-i",
            str(full_audio),
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "24",
            "-pix_fmt",
            "yuv420p",
            "-profile:v",
            "high",
            "-level",
            "4.1",
            "-c:a",
            "copy",
            "-shortest",
            "-movflags",
            "+faststart",
            str(out_mp4),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        assert proc.stdin is not None

        elapsed = 0.0
        for idx, (cena, dur) in enumerate(zip(cenas, scene_durations)):
            n_frames = max(1, int(round(dur * FPS)))
            chunks = fatiar_legendas(cena.get("narracao") or "")
            n_chunks = max(1, len(chunks))
            for f_idx in range(n_frames):
                scene_t = f_idx / max(1, n_frames - 1)
                global_t = (elapsed + f_idx / FPS) / max(0.1, total_dur)
                sub_txt = chunks[min(n_chunks - 1, int(scene_t * n_chunks))] if chunks else ""
                frame = render_scene_frame(bg_dark, bg_light, artigo, cena, scene_t, global_t, sub_txt)
                proc.stdin.write(frame.tobytes())
            elapsed += dur

        proc.stdin.close()
        stderr_out = proc.stderr.read().decode("utf-8", "ignore") if proc.stderr else ""
        ret = proc.wait()
        if ret != 0:
            raise RuntimeError(f"FFmpeg falhou (code={ret}): {stderr_out[-400:]}")

    size_mb = round(out_mp4.stat().st_size / (1024 * 1024), 2)
    meta = {
        "artigo_id": artigo_id,
        "arquivo_mp4": str(out_mp4.relative_to(ROOT)).replace("\\", "/"),
        "poster_jpg": str(poster_path.relative_to(ROOT)).replace("\\", "/"),
        "resolucao": f"{W}x{H}",
        "fps": FPS,
        "duracao_seg": round(total_dur, 1),
        "tamanho_mb": size_mb,
        "tts_azure_ativo": tts_usado,
        "voz": voz if tts_usado else "silencio_fallback",
        "transcricao": [
            {"cena": c.get("id", f"cena_{i+1}"), "titulo": c.get("titulo_tela", ""), "texto": clean_text(c.get("narracao", ""))}
            for i, c in enumerate(cenas)
        ],
    }
    (reels_dir / f"{artigo_id}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return meta


def main() -> None:
    parser = argparse.ArgumentParser(description="Agente 04 — Gerador de Reels 9:16 com Voz Neural PT-BR (MBC)")
    parser.add_argument("--artigo-id", default=None, help="Gera Reel apenas para este artigo ID")
    parser.add_argument("--ultimos", type=int, default=1, help="Quantidade de artigos mais recentes (padrão: 1)")
    parser.add_argument("--reels-dir", default=str(DEFAULT_REELS_DIR), help="Diretório de saída dos MP4")
    parser.add_argument("--cards-dir", default=str(DEFAULT_CARDS_DIR), help="Diretório de cards (para poster)")
    parser.add_argument("--sem-audio", action="store_true", help="Não chama Azure Speech (gera trilha silenciosa)")
    args = parser.parse_args()

    if not ARTIGOS_FILE.exists():
        print(f"ERRO: arquivo não encontrado: {ARTIGOS_FILE}", file=sys.stderr)
        sys.exit(1)

    payload = json.loads(ARTIGOS_FILE.read_text(encoding="utf-8"))
    artigos = payload.get("artigos", [])
    if args.artigo_id:
        alvos = [a for a in artigos if a.get("id") == args.artigo_id]
        if not alvos:
            print(f"ERRO: artigo '{args.artigo_id}' não encontrado.", file=sys.stderr)
            sys.exit(1)
    else:
        alvos = artigos[: max(1, args.ultimos)]

    reels_dir = Path(args.reels_dir)
    cards_dir = Path(args.cards_dir)

    resultados = []
    for art in alvos:
        meta = gerar_reel_para_artigo(art, reels_dir, cards_dir, sem_audio=args.sem_audio)
        resultados.append(meta)
        print(
            f"REEL OK : {meta['artigo_id']} -> {meta['duracao_seg']}s | {meta['tamanho_mb']} MB | "
            f"TTS={meta['tts_azure_ativo']} ({meta['voz']})"
        )

    print(f"Total de Reels gerados: {len(resultados)}")


if __name__ == "__main__":
    main()
