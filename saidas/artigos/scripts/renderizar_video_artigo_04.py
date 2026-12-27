#!/usr/bin/env python3
"""
Renderiza o vídeo animado HD 9:16 (1080x1920, H.264 + AAC, 24 fps) do Artigo 04:
"A China Não Emite Dívida Porque Poupa 45%? Checagem China × Brasil"

100% offline/sandboxed: consome cenas_manifest.json + audio/*.mp3 gerados por gerar_audio_video_artigo_04.py
(ou cria silêncio temporizado caso --sem-audio seja passado), renderiza quadros animados em Pillow
com identidade visual MBC, gráficos reais com animação suave (easing cúbico), carimbos de checagem
e legendas sincronizadas, e gera MP4 (+faststart), capa JPG e arquivo SRT.
"""
from __future__ import annotations

import json
import math
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
VID_DIR = ROOT / "saidas" / "artigos" / "videos_artigo_04"
MANIFEST = VID_DIR / "cenas_manifest.json"
OUT_MP4 = VID_DIR / "video_artigo_04_china_poupanca_investimento_9x16.mp4"
OUT_POSTER = VID_DIR / "poster_artigo_04.jpg"
OUT_SRT = VID_DIR / "roteiro_e_legendas_artigo_04.srt"

W, H = 1080, 1920
FPS = 24

# Paleta MBC (alto contraste)
EMERALD_DEEP = (6, 42, 31)
EMERALD_DARK = (9, 58, 43)
EMERALD = (11, 86, 65)
TEAL = (11, 93, 86)
TEAL_BRIGHT = (45, 212, 191)
GOLD = (212, 160, 23)
GOLD_BRIGHT = (242, 196, 64)
CORAL = (204, 72, 48)
CORAL_BRIGHT = (248, 113, 113)
RED_BADGE = (185, 28, 28)
AMBER_BADGE = (180, 83, 9)
BLUE_BADGE = (29, 78, 216)
CREAM = (250, 248, 242)
WHITE = (255, 255, 255)
INK = (15, 23, 42)
SLATE = (71, 85, 105)
MUTED = (100, 116, 139)
BORDER = (214, 224, 219)
SUB_BG = (8, 22, 18)


def find_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def find_font(cands: list[str]) -> str | None:
    for p in cands:
        if os.path.isfile(p):
            return p
    return None


FONT_BOLD = find_font(["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"])
FONT_REG = find_font(["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"])
FONT_SERIF = find_font(["C:/Windows/Fonts/georgiab.ttf", "C:/Windows/Fonts/timesbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"]) or FONT_BOLD

_FCACHE: dict[tuple[str, int], Any] = {}


def fnt(kind: str, size: int) -> Any:
    k = (kind, size)
    if k not in _FCACHE:
        path = {"bold": FONT_BOLD, "reg": FONT_REG, "serif": FONT_SERIF}.get(kind, FONT_REG)
        _FCACHE[k] = ImageFont.truetype(path, size) if path else ImageFont.load_default()
    return _FCACHE[k]


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font_obj: Any, max_w: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for w in words:
        cand = f"{cur} {w}".strip()
        if draw.textlength(cand, font=font_obj) <= max_w:
            cur = cand
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def make_gradient(top_rgb: tuple[int, int, int], bot_rgb: tuple[int, int, int]) -> Image.Image:
    strip = Image.new("RGB", (1, H))
    px = strip.load()
    for y in range(H):
        t = y / (H - 1)
        px[0, y] = (
            int(top_rgb[0] + (bot_rgb[0] - top_rgb[0]) * t),
            int(top_rgb[1] + (bot_rgb[1] - top_rgb[1]) * t),
            int(top_rgb[2] + (bot_rgb[2] - top_rgb[2]) * t),
        )
    return strip.resize((W, H), Image.Resampling.BILINEAR)


def medir_duracao(ffmpeg_exe: str, path: Path) -> float:
    p = subprocess.run([ffmpeg_exe, "-i", str(path)], capture_output=True, text=True)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", p.stderr)
    return (int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))) if m else 8.0


def fmt_srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def split_subtitle_chunks(text: str, max_chars: int = 62) -> list[str]:
    words = text.split()
    chunks, cur = [], ""
    for w in words:
        cand = f"{cur} {w}".strip()
        if len(cand) <= max_chars:
            cur = cand
        else:
            if cur:
                chunks.append(cur)
            cur = w
    if cur:
        chunks.append(cur)
    return chunks or [""]


def draw_header(draw: ImageDraw.ImageDraw, badge_text: str, badge_bg: tuple[int, int, int], dark: bool, global_prog: float) -> int:
    # Barra de progresso no topo
    draw.rectangle((0, 0, W, 12), fill=(25, 60, 48) if dark else (225, 232, 228))
    draw.rectangle((0, 0, int(W * global_prog), 12), fill=GOLD_BRIGHT if dark else TEAL)

    # Marca MBC
    draw.text((70, 62), "MOVIMENTO BRASIL CONHECE · ECONOMIA", font=fnt("bold", 24), fill=GOLD_BRIGHT if dark else TEAL)
    # Pill badge
    bw = int(draw.textlength(badge_text, font=fnt("bold", 24))) + 44
    draw.rounded_rectangle((70, 114, 70 + bw, 168), radius=24, fill=badge_bg)
    draw.text((92, 127), badge_text, font=fnt("bold", 24), fill=WHITE)
    return 202


def draw_subtitles_and_footer(draw: ImageDraw.ImageDraw, subtitle: str, dark: bool) -> None:
    if subtitle:
        f_sub = fnt("bold", 34)
        lines = wrap_text(draw, subtitle, f_sub, W - 160)[:2]
        box_h = len(lines) * 48 + 38
        y0 = 1525
        draw.rounded_rectangle((56, y0, W - 56, y0 + box_h), radius=22, fill=SUB_BG, outline=GOLD if dark else TEAL, width=2)
        cy = y0 + 19
        for ln in lines:
            tw = draw.textlength(ln, font=f_sub)
            draw.text(((W - tw) / 2, cy), ln, font=f_sub, fill=WHITE)
            cy += 48

    # Rodapé institucional na zona segura
    draw.line((70, 1735, W - 70, 1735), fill=(35, 90, 72) if dark else BORDER, width=2)
    draw.text((70, 1756), "Fontes: FMI WEO/Art. IV · World Bank WDI · SAFE · BCB · Fitch/S&P", font=fnt("reg", 22), fill=(195, 224, 212) if dark else MUTED)
    draw.text((70, 1794), "brasilconhece.com.br  ·  100% Dados Oficiais Auditados", font=fnt("bold", 24), fill=GOLD_BRIGHT if dark else TEAL)


def draw_title_block(draw: ImageDraw.ImageDraw, y: int, titulo: str, subtitulo: str, dark: bool, anim: float) -> int:
    dy = int((1.0 - anim) * 32)
    f_t = fnt("serif", 56)
    lines = wrap_text(draw, titulo, f_t, W - 140)
    cy = y + dy
    for ln in lines:
        draw.text((70, cy), ln, font=f_t, fill=WHITE if dark else INK)
        cy += 68
    cy += 16
    f_s = fnt("reg", 30)
    slines = wrap_text(draw, subtitulo, f_s, W - 140)
    for ln in slines:
        draw.text((70, cy), ln, font=f_s, fill=(210, 232, 224) if dark else SLATE)
        cy += 42
    return cy + 28


def draw_bar_pair(draw: ImageDraw.ImageDraw, x0: int, y0: int, width: int, label: str,
                  v_chn: float, v_bra: float, vmax: float, fmt_s: str, anim: float, dark: bool = False) -> int:
    draw.text((x0, y0), label, font=fnt("bold", 26), fill=WHITE if dark else INK)
    y_c = y0 + 38
    bar_max = width - 250

    # Barra China
    w_c = max(12, int(bar_max * min(1.0, (v_chn / vmax)) * anim))
    draw.text((x0, y_c + 7), "CHINA", font=fnt("bold", 23), fill=TEAL_BRIGHT if dark else TEAL)
    draw.rounded_rectangle((x0 + 112, y_c, x0 + 112 + w_c, y_c + 40), radius=10, fill=TEAL_BRIGHT if dark else TEAL)
    draw.text((x0 + 126 + w_c, y_c + 6), fmt_s.format(v_chn * anim), font=fnt("bold", 25), fill=TEAL_BRIGHT if dark else TEAL)

    # Barra Brasil
    y_b = y_c + 50
    w_b = max(12, int(bar_max * min(1.0, (v_bra / vmax)) * anim))
    draw.text((x0, y_b + 7), "BRASIL", font=fnt("bold", 23), fill=CORAL_BRIGHT if dark else CORAL)
    draw.rounded_rectangle((x0 + 112, y_b, x0 + 112 + w_b, y_b + 40), radius=10, fill=CORAL_BRIGHT if dark else CORAL)
    draw.text((x0 + 126 + w_b, y_b + 6), fmt_s.format(v_bra * anim), font=fnt("bold", 25), fill=CORAL_BRIGHT if dark else CORAL)

    return y_b + 58


def render_frame(bg_dark: Image.Image, bg_light: Image.Image, cena: dict[str, Any],
                 local_t: float, global_prog: float, subtitle: str) -> Image.Image:
    tipo = cena["tipo"]
    dark = tipo in ("gancho", "juros", "cta")
    img = (bg_dark if dark else bg_light).copy()
    draw = ImageDraw.Draw(img)

    anim_in = ease_out_cubic(min(1.0, local_t / 0.22))
    anim_chart = ease_out_cubic(max(0.0, min(1.0, (local_t - 0.10) / 0.45)))

    badge_colors = {
        "gancho": GOLD,
        "divida": RED_BADGE,
        "juros": GOLD,
        "poupanca": AMBER_BADGE,
        "reservas_rating": BLUE_BADGE,
        "cta": EMERALD,
    }
    cy = draw_header(draw, cena["badge"], badge_colors.get(tipo, TEAL), dark, global_prog)
    cy = draw_title_block(draw, cy, cena["titulo"], cena["subtitulo"], dark, anim_in)

    # Conteúdo visual específico por cena
    if tipo == "gancho":
        # Card simulando a tese viral com 4 itens e carimbos
        box_y = cy + 16
        draw.rounded_rectangle((70, box_y, W - 70, box_y + 620), radius=28, fill=(10, 56, 42), outline=GOLD_BRIGHT, width=3)
        draw.text((108, box_y + 34), "O QUE O POST VIRAL AFIRMOU (26/12/2026):", font=fnt("bold", 25), fill=GOLD_BRIGHT)
        items = [
            ("1. “China não emite dívida de forma recorrente”", "CHECAR →", RED_BADGE),
            ("2. “Porque tem 45% de poupança (Brasil 14%)”", "CHECAR →", AMBER_BADGE),
            ("3. “US$ 3,4 tri de reservas vs. US$ 400 bi”", "CHECAR →", BLUE_BADGE),
            ("4. “Rating chinês é A vs. BB do Brasil”", "CHECAR →", TEAL),
        ]
        iy = box_y + 100
        for idx, (txt, tag, col) in enumerate(items):
            a_i = ease_out_cubic(max(0.0, min(1.0, (local_t - 0.12 - idx * 0.12) / 0.22)))
            if a_i <= 0.02:
                continue
            ox = int((1.0 - a_i) * 40)
            draw.rounded_rectangle((106 + ox, iy, W - 106, iy + 106), radius=18, fill=(16, 74, 56), outline=(55, 130, 105), width=2)
            lines = wrap_text(draw, txt, fnt("bold", 28), W - 380)
            ty = iy + (36 if len(lines) == 1 else 20)
            for ln in lines:
                draw.text((134 + ox, ty), ln, font=fnt("bold", 28), fill=WHITE)
                ty += 36
            draw.rounded_rectangle((W - 262, iy + 30, W - 122, iy + 76), radius=14, fill=col)
            draw.text((W - 246, iy + 40), tag, font=fnt("bold", 21), fill=WHITE)
            iy += 126

    elif tipo == "divida":
        card_y = min(cy + 4, 690)
        card_bot = min(1495, card_y + 735)
        draw.rounded_rectangle((70, card_y, W - 70, card_bot), radius=28, fill=WHITE, outline=BORDER, width=2)
        draw.text((106, card_y + 28), "DÍVIDA PÚBLICA BRUTA — MESMA RÉGUA FMI (% PIB)", font=fnt("bold", 24), fill=TEAL)
        by = card_y + 78
        by = draw_bar_pair(draw, 106, by, W - 212, "Dívida Bruta Governo Geral (2025 · FMI WEO)", 96.3, 92.0, 135.0, "{:.1f}%", anim_chart)
        by = draw_bar_pair(draw, 106, by + 6, W - 212, "Projeção Dívida Bruta (2026* · FMI WEO)", 102.3, 96.0, 135.0, "{:.1f}%", anim_chart)
        by = draw_bar_pair(draw, 106, by + 6, W - 212, "Dívida Ampliada (China c/ LGFVs · Brasil DBGG BCB)", 125.0, 83.7, 135.0, "{:.1f}%", anim_chart)

        box_top = by + 12
        box_bot = max(box_top + 128, card_bot - 24)
        draw.rounded_rectangle((106, box_top, W - 106, box_bot), radius=18, fill=(254, 242, 242), outline=RED_BADGE, width=2)
        draw.text((132, box_top + 16), "EMISSÕES REAIS DE PEQUIM (2024–2026):", font=fnt("bold", 23), fill=RED_BADGE)
        draw.text((132, box_top + 52), "• ¥1,0–1,3 tri/ano em títulos ultra-longos (20–50 anos)", font=fnt("reg", 23), fill=INK)
        draw.text((132, box_top + 86), "• ¥3,9–4,4 tri/ano em bônus locais + ¥10 tri de swap", font=fnt("reg", 23), fill=INK)

    elif tipo == "juros":
        card_y = min(cy + 4, 690)
        card_bot = min(1495, card_y + 735)
        draw.rounded_rectangle((70, card_y, W - 70, card_bot), radius=28, fill=(10, 56, 42), outline=GOLD_BRIGHT, width=2)
        draw.text((106, card_y + 28), "POR QUE A CHINA CRESCE COM A MESMA DÍVIDA?", font=fnt("bold", 24), fill=GOLD_BRIGHT)
        by = card_y + 78
        by = draw_bar_pair(draw, 106, by, W - 212, "Déficit Nominal do Governo (2025 · FMI)", 8.57, 8.52, 16.0, "{:.2f}% PIB", anim_chart, dark=True)
        by = draw_bar_pair(draw, 106, by + 6, W - 212, "Conta de Juros da Dívida Pública (FMI / BCB)", 0.95, 8.99, 16.0, "{:.2f}% PIB", anim_chart, dark=True)
        by = draw_bar_pair(draw, 106, by + 6, W - 212, "Juro do Título Soberano de 10 Anos (fim 2026)", 1.54, 14.50, 16.0, "{:.2f}% a.a.", anim_chart, dark=True)

        box_top = by + 12
        box_bot = max(box_top + 114, card_bot - 24)
        draw.rounded_rectangle((106, box_top, W - 106, box_bot), radius=18, fill=(18, 80, 61), outline=TEAL_BRIGHT, width=2)
        draw.text((132, box_top + 22), "Na China, déficit vira obra e indústria (~1% PIB de juros).", font=fnt("bold", 24), fill=WHITE)
        draw.text((132, box_top + 60), "No Brasil, 8,99% PIB vão para juros da dívida pública.", font=fnt("bold", 24), fill=GOLD_BRIGHT)

    elif tipo == "poupanca":
        card_y = min(cy + 4, 690)
        card_bot = min(1495, card_y + 735)
        draw.rounded_rectangle((70, card_y, W - 70, card_bot), radius=28, fill=WHITE, outline=BORDER, width=2)
        draw.text((106, card_y + 28), "O ESPELHO CONTÁBIL (WORLD BANK WDI · 2024–2025)", font=fnt("bold", 24), fill=TEAL)
        by = card_y + 78
        by = draw_bar_pair(draw, 106, by, W - 212, "Poupança Bruta (% PIB · 2025)", 42.64, 14.60, 75.0, "{:.1f}%", anim_chart)
        by = draw_bar_pair(draw, 106, by + 6, W - 212, "Consumo das Famílias (% PIB · 2025)", 40.03, 63.44, 75.0, "{:.1f}%", anim_chart)
        by = draw_bar_pair(draw, 106, by + 6, W - 212, "Crédito Privado (% PIB · 2024 · 2,6x maior!)", 194.3, 75.6, 220.0, "{:.1f}%", anim_chart)

        box_top = by + 12
        box_bot = max(box_top + 128, card_bot - 24)
        draw.rounded_rectangle((106, box_top, W - 106, box_bot), radius=18, fill=(255, 251, 235), outline=AMBER_BADGE, width=2)
        draw.text((132, box_top + 16), "CORRELAÇÃO POUPANÇA × CONSUMO: r = -0,95!", font=fnt("bold", 24), fill=AMBER_BADGE)
        draw.text((132, box_top + 52), "Alta poupança chinesa hoje gera subconsumo, deflação e", font=fnt("reg", 23), fill=INK)
        draw.text((132, box_top + 84), "obriga Pequim a emitir dívida para estimular a economia.", font=fnt("reg", 23), fill=INK)

    elif tipo == "reservas_rating":
        card_y = min(cy + 4, 690)
        card_bot = min(1495, card_y + 735)
        draw.rounded_rectangle((70, card_y, W - 70, card_bot), radius=28, fill=WHITE, outline=BORDER, width=2)
        draw.text((106, card_y + 28), "RESERVAS NORMALIZADAS & RATING SOBERANO (2025–26)", font=fnt("bold", 24), fill=BLUE_BADGE)
        by = card_y + 78
        by = draw_bar_pair(draw, 106, by, W - 212, "Reservas em % do PIB (diferença real: só 2,6 p.p.!)", 19.49, 16.86, 28.0, "{:.1f}% PIB", anim_chart)
        by = draw_bar_pair(draw, 106, by + 8, W - 212, "Indústria de Transformação (% PIB · vantagem real)", 24.73, 11.77, 28.0, "{:.1f}% PIB", anim_chart)

        ry = by + 16
        rbot = max(ry + 225, card_bot - 24)
        draw.rounded_rectangle((106, ry, W - 106, rbot), radius=20, fill=(239, 246, 255), outline=BLUE_BADGE, width=2)
        draw.text((132, ry + 22), "RATING: China A / A+ / A1  vs.  Brasil BB / Ba1", font=fnt("bold", 26), fill=BLUE_BADGE)
        draw.text((132, ry + 64), "A IRONIA FATAL (Abril/2025):", font=fnt("bold", 23), fill=RED_BADGE)
        draw.text((132, ry + 98), "A Fitch rebaixou a China de A+ para A justamente", font=fnt("reg", 24), fill=INK)
        draw.text((132, ry + 130), "pelos déficits (~8,5% PIB) e emissão acelerada de dívida!", font=fnt("reg", 24), fill=INK)
        draw.text((132, ry + 170), "Mas ela retém nota A por juro baixo e superávit (+3,8%).", font=fnt("bold", 23), fill=TEAL)

    elif tipo == "cta":
        card_y = cy + 16
        draw.rounded_rectangle((70, card_y, W - 70, card_y + 610), radius=28, fill=(10, 56, 42), outline=GOLD_BRIGHT, width=3)
        draw.text((108, card_y + 36), "3 CONCLUSÕES SEM TORCIDA NEM DOGMA:", font=fnt("bold", 26), fill=GOLD_BRIGHT)
        pts = [
            "1. A China emite trilhões em dívida — o segredo é pagar 1,5% de juro, não 14,5%.",
            "2. Poupança de 43% não é 'cofrinho mágico': custou comprimir o consumo das famílias.",
            "3. Para o Brasil: derrubar juro real + spread e reconstruir indústria com âncora crível.",
        ]
        py = card_y + 102
        for idx, pt in enumerate(pts):
            a_i = ease_out_cubic(max(0.0, min(1.0, (local_t - 0.08 - idx * 0.14) / 0.25)))
            if a_i <= 0.02:
                continue
            lines = wrap_text(draw, pt, fnt("bold", 29), W - 220)
            for ln in lines:
                draw.text((108, py), ln, font=fnt("bold", 29), fill=WHITE)
                py += 40
            py += 26

        draw.rounded_rectangle((108, card_y + 465, W - 108, card_y + 575), radius=20, fill=GOLD_BRIGHT)
        draw.text((146, card_y + 492), "Leia o Artigo 04 + Gráficos + Estudo 09", font=fnt("bold", 29), fill=EMERALD_DEEP)
        draw.text((146, card_y + 530), "brasilconhece.com.br  ·  @brasilconhece", font=fnt("bold", 25), fill=EMERALD_DARK)

    draw_subtitles_and_footer(draw, subtitle, dark)
    return img


def main() -> None:
    ffmpeg_exe = find_ffmpeg()
    print(f"[1/4] FFmpeg: {ffmpeg_exe}", flush=True)
    cenas = json.loads(MANIFEST.read_text(encoding="utf-8"))

    bg_dark = make_gradient(EMERALD_DEEP, EMERALD)
    bg_light = make_gradient(CREAM, (236, 243, 239))

    with tempfile.TemporaryDirectory(prefix="art04_vid_") as tmp:
        tmp_p = Path(tmp)
        inputs_cmd: list[str] = []
        for c in cenas:
            inputs_cmd += ["-i", str(Path(c["audio_file"]))]

        # 1 única chamada FFmpeg para medir durações dos 6 MP3s
        probe = subprocess.run([ffmpeg_exe, *inputs_cmd], capture_output=True, text=True)
        raw_durs = [
            int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
            for m in re.finditer(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", probe.stderr)
        ]
        if len(raw_durs) != len(cenas):
            raw_durs = [max(5.0, len(c["narracao"].split()) / 2.7) for c in cenas]
        pads = [0.45 if i < len(cenas) - 1 else 0.90 for i in range(len(cenas))]
        durations = [d + p for d, p in zip(raw_durs, pads)]
        print(f"[2/4] Duracoes medidas ({sum(durations):.1f}s total): {[round(d,1) for d in durations]}", flush=True)

        # 1 única chamada FFmpeg para aplicar padding + concatenar em AAC
        fc_parts = [f"[{i}:a]apad=pad_dur={pads[i]:.2f}[a{i}]" for i in range(len(cenas))]
        fc_concat = "".join(f"[a{i}]" for i in range(len(cenas))) + f"concat=n={len(cenas)}:v=0:a=1[outa]"
        full_audio = tmp_p / "full_audio.m4a"
        subprocess.run(
            [ffmpeg_exe, "-y", *inputs_cmd, "-filter_complex", ";".join(fc_parts) + ";" + fc_concat,
             "-map", "[outa]", "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2", str(full_audio)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )

        # Gera SRT sincronizado
        total_dur = sum(durations)
        srt_lines = []
        srt_idx = 1
        t_acc = 0.0
        scene_sub_sched = []
        for c, dur in zip(cenas, durations):
            chunks = split_subtitle_chunks(c["narracao"], max_chars=58)
            speech_dur = max(1.0, dur - 0.45)
            per_chunk = speech_dur / len(chunks)
            sched = []
            for j, ch in enumerate(chunks):
                s0 = t_acc + j * per_chunk
                s1 = t_acc + (j + 1) * per_chunk
                srt_lines.append(f"{srt_idx}\n{fmt_srt_time(s0)} --> {fmt_srt_time(s1)}\n{ch}\n")
                srt_idx += 1
                sched.append((j * per_chunk, (j + 1) * per_chunk, ch))
            scene_sub_sched.append(sched)
            t_acc += dur
        OUT_SRT.write_text("\n".join(srt_lines), encoding="utf-8")

        # Pre-flight: testa 1 frame estável de cada uma das 6 cenas antes de abrir o FFmpeg
        for idx_chk, c_chk in enumerate(cenas):
            _ = render_frame(bg_dark, bg_light, c_chk, 0.95, (idx_chk + 0.5) / len(cenas), "Teste de legenda")

        # Salva capa (poster) nítida
        poster = render_frame(bg_dark, bg_light, cenas[0], 0.90, 0.08, "")
        poster.save(OUT_POSTER, format="JPEG", quality=92, optimize=True)
        print(f"[3/4] Pre-flight 6/6 OK, Poster e SRT salvos. Iniciando streaming RGB24 ({int(round(total_dur*FPS))} frames)...", flush=True)

        # Stream RGB24 direto pro FFmpeg
        cmd = [
            ffmpeg_exe, "-y",
            "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
            "-i", str(full_audio),
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
            "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1",
            "-c:a", "copy", "-shortest", "-movflags", "+faststart",
            str(OUT_MP4),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        assert proc.stdin is not None

        try:
            elapsed = 0.0
            for s_i, (c, dur, sched) in enumerate(zip(cenas, durations, scene_sub_sched)):
                n_frames = max(1, int(round(dur * FPS)))
                static_base = None
                last_sub_key = None
                cached_bytes = None
                for f_i in range(n_frames):
                    t_sec = f_i / FPS
                    local_t = t_sec / max(0.01, dur)
                    g_prog = (elapsed + t_sec) / max(0.01, total_dur)
                    sub = ""
                    for s0, s1, ch in sched:
                        if s0 <= t_sec <= s1 + 0.15:
                            sub = ch
                            break
                    # Anima apenas nos primeiros 65% da cena; depois reusa frame base + legenda + barra topo (3x mais rápido!)
                    if local_t < 0.65:
                        frame = render_frame(bg_dark, bg_light, c, local_t, g_prog, sub)
                        proc.stdin.write(frame.tobytes())
                    else:
                        prog_bucket = int(g_prog * 200)
                        sub_key = (sub, prog_bucket)
                        if sub_key != last_sub_key or cached_bytes is None:
                            if static_base is None:
                                static_base = render_frame(bg_dark, bg_light, c, 1.0, g_prog, "")
                            frame = static_base.copy()
                            d = ImageDraw.Draw(frame)
                            dark = c["tipo"] in ("gancho", "juros", "cta")
                            d.rectangle((0, 0, int(W * g_prog), 12), fill=GOLD_BRIGHT if dark else TEAL)
                            draw_subtitles_and_footer(d, sub, dark)
                            cached_bytes = frame.tobytes()
                            last_sub_key = sub_key
                        proc.stdin.write(cached_bytes)
                elapsed += dur
                print(f"   Cena {s_i+1}/{len(cenas)} renderizada ({n_frames} frames)", flush=True)
        finally:
            if proc.stdin and not proc.stdin.closed:
                proc.stdin.close()
            stderr = proc.stderr.read().decode("utf-8", "ignore") if proc.stderr else ""
            rc = proc.wait()
        if rc != 0:
            raise RuntimeError(f"FFmpeg falhou (rc={rc}): {stderr[-500:]}")

    print(f"[4/4] OK! Video gerado: {OUT_MP4} ({OUT_MP4.stat().st_size / (1024*1024):.2f} MB, {total_dur:.1f}s)", flush=True)
    print(f"OK! Capa: {OUT_POSTER} | Legendas SRT: {OUT_SRT}", flush=True)


if __name__ == "__main__":
    main()
