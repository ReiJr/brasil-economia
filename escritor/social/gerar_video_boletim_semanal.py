#!/usr/bin/env python3
"""
Motor de Vídeo Motion Graphics 2.0 (9:16 HD 1080x1920, 24fps, H.264 + AAC)
Boletim Semanal dos 5 Pilares — Movimento Brasil Conhece (MBC)

Diferenciais Motion Graphics 2.0 (custo R$ 0,00 · 100% precisão nos números):
- Voz Neural PT-BR natural (edge-tts · pt-BR-ThalitaMultilingualNeural) com WordBoundary real
- Gráficos de barras horizontais crescendo com easing cúbico sincronizados ao áudio
- Fundos com ondas geométricas e partículas sutis em movimento contínuo (zero slide estático)
- Barra de progresso segmentada por pilar (6 capítulos) no topo
- Legendas dinâmicas estilo Reels/TikTok destacando o bloco falado em dourado

Uso:
  python escritor/social/gerar_video_boletim_semanal.py
"""

from __future__ import annotations

import asyncio
import json
import math
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import edge_tts
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
BOLETIM_JSON = ROOT / "escritor" / "dados" / "boletim_semanal.json"
REELS_DIR = ROOT / "escritor" / "dados" / "reels"
POSTERS_WEB_DIR = ROOT / "portal_mbc" / "web" / "boletins" / "posters"

W, H = 1080, 1920
FPS = 24
VOICE = "pt-BR-ThalitaMultilingualNeural"
RATE = "+4%"

PALETAS = {
    "abertura": ((6, 36, 27), (14, 88, 65), (245, 184, 46)),
    "barras_eco": ((7, 42, 32), (16, 94, 68), (74, 222, 128)),
    "barras_emendas": ((10, 32, 58), (21, 83, 138), (126, 196, 255)),
    "lista_congresso": ((38, 26, 8), (105, 72, 14), (255, 216, 122)),
    "barras_ambiente": ((6, 40, 30), (22, 98, 72), (134, 239, 172)),
    "funil_pl": ((28, 19, 52), (76, 44, 134), (216, 180, 254)),
}


def load_font(size: int, bold: bool = False, serif: bool = False) -> ImageFont.FreeTypeFont:
    candidates = []
    if serif:
        candidates += [
            "C:/Windows/Fonts/georgiab.ttf" if bold else "C:/Windows/Fonts/georgia.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        ]
    candidates += [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def wrap_lines(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for w in words:
        test = f"{cur} {w}".strip()
        if draw.textlength(test, font=fnt) <= max_w or not cur:
            cur = test
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def medir_duracao_audio(ffmpeg: str, audio_path: Path) -> float:
    res = subprocess.run(
        [ffmpeg, "-i", str(audio_path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", res.stderr or "")
    if m:
        h, mn, s = int(m.group(1)), int(m.group(2)), float(m.group(3))
        return h * 3600.0 + mn * 60.0 + s
    return 0.0


async def sintetizar_cena(texto: str, out_mp3: Path, ffmpeg: str) -> tuple[float, list[tuple[float, float, str]]]:
    try:
        comm = edge_tts.Communicate(texto, VOICE, rate=RATE, boundary="WordBoundary")
    except TypeError:
        comm = edge_tts.Communicate(texto, VOICE, rate=RATE)
    words: list[tuple[float, float, str]] = []
    buf = bytearray()
    async for chunk in comm.stream():
        ct = chunk.get("type")
        if ct == "audio":
            buf.extend(chunk["data"])
        elif ct == "WordBoundary":
            ini = chunk["offset"] / 10_000_000.0
            dur = chunk["duration"] / 10_000_000.0
            words.append((ini, ini + dur, chunk.get("text", "")))
    out_mp3.write_bytes(bytes(buf))
    dur_real = medir_duracao_audio(ffmpeg, out_mp3)
    if dur_real <= 0.1:
        dur_real = (words[-1][1] + 0.35) if words else max(5.0, len(texto) / 14.5)
    return round(dur_real, 3), words


def agrupar_legendas(words: list[tuple[float, float, str]], texto_fallback: str, dur: float) -> list[tuple[float, float, list[tuple[float, float, str]]]]:
    if not words:
        tokens = [w for w in texto_fallback.split() if w.strip()]
        if not tokens:
            return [(0.0, dur, [(0.0, dur, texto_fallback)])]
        step = dur / len(tokens)
        words = [(i * step, (i + 1) * step, tok) for i, tok in enumerate(tokens)]
    grupos: list[tuple[float, float, list[tuple[float, float, str]]]] = []
    cur: list[tuple[float, float, str]] = []
    chars = 0
    for w in words:
        cur.append(w)
        chars += len(w[2]) + 1
        if len(cur) >= 5 or chars >= 30 or w[2].endswith((".", "!", "?", ":")):
            grupos.append((cur[0][0], cur[-1][1] + 0.12, cur))
            cur = []
            chars = 0
    if cur:
        grupos.append((cur[0][0], dur, cur))
    return grupos


def desenhar_fundo_animado(c1: tuple[int, int, int], c2: tuple[int, int, int], acento: tuple[int, int, int], t_global: float) -> Image.Image:
    # Gradiente vertical suave + ondas geométricas sutis em movimento
    img = Image.new("RGB", (W, H), c1)
    draw = ImageDraw.Draw(img, "RGBA")
    steps = 48
    step_h = H // steps + 1
    for i in range(steps):
        f = i / max(1, steps - 1)
        r = int(c1[0] + (c2[0] - c1[0]) * f)
        g = int(c1[1] + (c2[1] - c1[1]) * f)
        b = int(c1[2] + (c2[2] - c1[2]) * f)
        draw.rectangle([0, i * step_h, W, (i + 1) * step_h], fill=(r, g, b))

    # Círculos/ondas sutis em movimento (Motion Graphics 2.0)
    cx1 = int(880 + math.sin(t_global * 0.7) * 55)
    cy1 = int(320 + math.cos(t_global * 0.5) * 40)
    draw.ellipse([cx1 - 240, cy1 - 240, cx1 + 240, cy1 + 240], fill=(acento[0], acento[1], acento[2], 24))
    cx2 = int(170 + math.cos(t_global * 0.6) * 45)
    cy2 = int(1460 + math.sin(t_global * 0.8) * 35)
    draw.ellipse([cx2 - 200, cy2 - 200, cx2 + 200, cy2 + 200], fill=(acento[0], acento[1], acento[2], 18))

    # Grade técnica bem sutil
    for gx in range(0, W, 120):
        draw.line([(gx, 0), (gx, H)], fill=(255, 255, 255, 10), width=1)
    for gy in range(0, H, 120):
        draw.line([(0, gy), (W, gy)], fill=(255, 255, 255, 10), width=1)
    return img


def desenhar_frame(
    cena: dict[str, Any],
    idx_cena: int,
    total_cenas: int,
    t_local: float,
    dur_cena: float,
    t_global: float,
    grupos_leg: list[tuple[float, float, list[tuple[float, float, str]]]],
    semana_rotulo: str,
    fonts: dict[str, ImageFont.FreeTypeFont],
) -> Image.Image:
    tipo = cena.get("tipo_visual", "abertura")
    c1, c2, acento = PALETAS.get(tipo, PALETAS["abertura"])
    img = desenhar_fundo_animado(c1, c2, acento, t_global)
    draw = ImageDraw.Draw(img, "RGBA")

    # 1. Barra de progresso segmentada por capítulo no topo (6 segmentos)
    pad_x = 64
    gap = 12
    seg_w = (W - pad_x * 2 - gap * (total_cenas - 1)) / total_cenas
    prog_local = max(0.0, min(1.0, t_local / max(0.1, dur_cena)))
    for s in range(total_cenas):
        x0 = int(pad_x + s * (seg_w + gap))
        x1 = int(x0 + seg_w)
        draw.rounded_rectangle([x0, 74, x1, 86], radius=6, fill=(255, 255, 255, 55))
        if s < idx_cena:
            draw.rounded_rectangle([x0, 74, x1, 86], radius=6, fill=(acento[0], acento[1], acento[2], 240))
        elif s == idx_cena:
            xf = int(x0 + seg_w * prog_local)
            if xf > x0 + 6:
                draw.rounded_rectangle([x0, 74, xf, 86], radius=6, fill=(acento[0], acento[1], acento[2], 255))

    # 2. Cabeçalho institucional MBC
    draw.rounded_rectangle([64, 118, 174, 170], radius=12, fill=(245, 184, 46, 255))
    draw.text((84, 128), "MBC", font=fonts["brand"], fill=(16, 32, 41))
    draw.text((194, 120), "Movimento Brasil Conhece", font=fonts["brand_sub"], fill=(255, 255, 255))
    draw.text((194, 152), f"Boletim Semanal · {semana_rotulo} · Dados Oficiais", font=fonts["small"], fill=(210, 234, 224))

    # 3. Badge do Pilar com entrada animada
    anim_in = ease_out_cubic(t_local / 0.55)
    y_off = int((1.0 - anim_in) * 32)
    pilar_txt = cena.get("pilar", "RESUMO")
    badge_w = int(draw.textlength(pilar_txt, font=fonts["badge"]) + 52)
    draw.rounded_rectangle([64, 228 + y_off, 64 + badge_w, 282 + y_off], radius=27, fill=(acento[0], acento[1], acento[2], 42), outline=(acento[0], acento[1], acento[2], 210), width=2)
    draw.text((90, 240 + y_off), pilar_txt, font=fonts["badge"], fill=acento)

    # 4. Título e Subtítulo
    titulo_lines = wrap_lines(draw, cena.get("titulo_tela", ""), fonts["h1"], W - 128)
    y_cur = 316 + y_off
    for ln in titulo_lines[:3]:
        draw.text((64, y_cur), ln, font=fonts["h1"], fill=(255, 255, 255))
        y_cur += 78
    draw.text((64, y_cur + 8), cena.get("subtitulo_tela", ""), font=fonts["sub"], fill=(212, 232, 224))

    # 5. Cartão Central Dinâmico (Big Number + Gráfico Animado)
    card_y0 = y_cur + 72
    card_y1 = 1310
    draw.rounded_rectangle([64, card_y0, W - 64, card_y1], radius=28, fill=(0, 0, 0, 88), outline=(255, 255, 255, 42), width=2)

    # Big Number em destaque
    bn_anim = ease_out_cubic(max(0.0, (t_local - 0.12) / 0.65))
    bn_y = card_y0 + 44 + int((1.0 - bn_anim) * 24)
    draw.text((104, bn_y), str(cena.get("big_number", "")), font=fonts["big"], fill=acento)
    draw.text((104, bn_y + 114), str(cena.get("big_label", "")), font=fonts["body_b"], fill=(242, 250, 246))
    draw.line([(104, bn_y + 168), (W - 104, bn_y + 168)], fill=(255, 255, 255, 38), width=2)

    # Área visual animada específica da cena
    vis_y = bn_y + 204
    barras = cena.get("barras")
    itens = cena.get("itens")
    if barras:
        bar_max_w = W - 208
        for i, b in enumerate(barras[:3]):
            by = vis_y + i * 138
            delay = 0.25 + i * 0.22
            p_bar = ease_out_cubic(max(0.0, (t_local - delay) / 0.85))
            ratio = max(0.06, min(1.0, float(b["val"]) / max(1.0, float(b["max"]))))
            fill_w = int(bar_max_w * ratio * p_bar)
            draw.text((104, by), b["label"], font=fonts["body"], fill=(228, 242, 236))
            val_txt = b["txt"]
            tw = draw.textlength(val_txt, font=fonts["body_b"])
            draw.text((W - 104 - tw, by), val_txt, font=fonts["body_b"], fill=acento)
            draw.rounded_rectangle([104, by + 48, 104 + bar_max_w, by + 92], radius=22, fill=(255, 255, 255, 34))
            if fill_w > 22:
                cor_b = acento if i == 0 else (255, 255, 255) if i == 1 else (245, 184, 46)
                draw.rounded_rectangle([104, by + 48, 104 + fill_w, by + 92], radius=22, fill=(cor_b[0], cor_b[1], cor_b[2], 235))
    elif itens:
        for i, it in enumerate(itens[:3]):
            iy = vis_y + i * 124
            p_it = ease_out_cubic(max(0.0, (t_local - (0.2 + i * 0.22)) / 0.55))
            x_shift = int((1.0 - p_it) * 60)
            draw.rounded_rectangle([104 + x_shift, iy, W - 104 + x_shift, iy + 98], radius=16, fill=(255, 255, 255, 28), outline=(acento[0], acento[1], acento[2], 140), width=2)
            draw.text((134 + x_shift, iy + 30), it[:48], font=fonts["body_b"], fill=(255, 255, 255))
    else:
        # Cena de abertura: 5 pílulas dos pilares entrando em cascata
        nomes = ["1. Economia", "2. Emendas (27 UFs)", "3. Congresso", "4. Meio Ambiente", "5. Propor Lei"]
        for i, nm in enumerate(nomes):
            row = i // 2
            col = i % 2
            px = 104 + col * 440
            py = vis_y + row * 116
            p_it = ease_out_cubic(max(0.0, (t_local - (0.15 + i * 0.14)) / 0.45))
            if p_it > 0.05:
                dy = int((1.0 - p_it) * 24)
                draw.rounded_rectangle([px, py + dy, px + 412, py + 84 + dy], radius=16, fill=(255, 255, 255, 28), outline=(acento[0], acento[1], acento[2], 150), width=2)
                draw.text((px + 24, py + 24 + dy), nm, font=fonts["body_b"], fill=(255, 255, 255))

    # 6. Legenda Dinâmica Estilo Reels (palavra ativa destacada em dourado)
    leg_box_y0 = 1368
    leg_box_y1 = 1664
    draw.rounded_rectangle([64, leg_box_y0, W - 64, leg_box_y1], radius=24, fill=(6, 18, 15, 215), outline=(245, 184, 46, 160), width=2)
    grupo_ativo = grupos_leg[-1]
    for g in grupos_leg:
        if g[0] <= t_local <= g[1]:
            grupo_ativo = g
            break
    palavras = grupo_ativo[2]
    # Renderizar palavras com destaque na palavra atual
    line_y = leg_box_y0 + 56
    cur_x = 100
    max_x = W - 100
    for w_ini, w_fim, w_txt in palavras:
        eh_ativa = w_ini <= t_local <= (w_fim + 0.12)
        fnt = fonts["cap_b"] if eh_ativa else fonts["cap"]
        cor = (245, 184, 46) if eh_ativa else (246, 250, 248)
        ww = draw.textlength(w_txt + " ", font=fnt)
        if cur_x + ww > max_x:
            cur_x = 100
            line_y += 66
        draw.text((cur_x, line_y), w_txt, font=fnt, fill=cor)
        cur_x += ww

    # 7. Rodapé seguro (acima da barra do Instagram/TikTok)
    draw.text((64, 1732), "brasilconhece.com.br/boletins/", font=fonts["foot_b"], fill=(245, 184, 46))
    draw.text((64, 1782), "@brasilconhece · Apartidário · Dados oficiais com SHA-256", font=fonts["small"], fill=(208, 228, 220))
    return img


async def gerar_video() -> None:
    if not BOLETIM_JSON.exists():
        raise FileNotFoundError(f"Arquivo não encontrado: {BOLETIM_JSON}. Rode primeiro node escritor/gerar_boletim_semanal.mjs")

    dados = json.loads(BOLETIM_JSON.read_text(encoding="utf-8"))
    edicao = dados["edicoes"][0]
    cenas = edicao["video"]["cenas"]
    sem_rotulo = edicao["semana_rotulo"]

    REELS_DIR.mkdir(parents=True, exist_ok=True)
    POSTERS_WEB_DIR.mkdir(parents=True, exist_ok=True)
    out_mp4 = ROOT / edicao["video"]["arquivo_local"]
    out_poster = ROOT / edicao["video"]["poster_local"]

    fonts = {
        "brand": load_font(34, bold=True),
        "brand_sub": load_font(30, bold=True),
        "small": load_font(24, bold=False),
        "badge": load_font(28, bold=True),
        "h1": load_font(62, bold=True, serif=True),
        "sub": load_font(30, bold=False),
        "big": load_font(96, bold=True, serif=True),
        "body": load_font(32, bold=False),
        "body_b": load_font(34, bold=True),
        "cap": load_font(44, bold=False),
        "cap_b": load_font(46, bold=True),
        "foot_b": load_font(34, bold=True),
    }

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    tmp_dir = Path(tempfile.mkdtemp(prefix="mbc_boletim_vid_"))
    try:
        # 1. Sintetizar todas as 6 cenas em áudio neural PT-BR
        cenas_audio = []
        audio_list_txt = tmp_dir / "audio_concat.txt"
        concat_lines = []
        total_dur = 0.0
        for idx, c in enumerate(cenas, start=1):
            mp3_p = tmp_dir / f"cena_{idx:02d}.mp3"
            dur, words = await sintetizar_cena(c["narracao"], mp3_p, ffmpeg)
            grupos = agrupar_legendas(words, c["narracao"], dur)
            cenas_audio.append((c, dur, grupos, mp3_p))
            concat_lines.append(f"file '{mp3_p.as_posix()}'")
            total_dur += dur
            print(f"OK audio {c['id']}: {dur:.2f}s ({len(words)} palavras)")

        audio_list_txt.write_text("\n".join(concat_lines), encoding="utf-8")
        full_audio = tmp_dir / "trilha_completa.m4a"
        subprocess.run(
            [ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", str(audio_list_txt), "-c:a", "aac", "-b:a", "128k", str(full_audio)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        # 2. Stream de frames RGB direto para o FFmpeg (rápido e zero GB de PNGs em disco)
        ffmpeg_log = tmp_dir / "ffmpeg_err.log"
        cmd = [
            ffmpeg, "-y",
            "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
            "-i", str(full_audio),
            "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-pix_fmt", "yuv420p",
            "-c:a", "copy", "-movflags", "+faststart",
            str(out_mp4),
        ]
        with ffmpeg_log.open("wb") as err_f:
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=err_f)
            assert proc.stdin is not None

            t_global = 0.0
            poster_salvo = False
            for idx_c, (c, dur, grupos, _mp3) in enumerate(cenas_audio):
                n_frames = max(1, int(round(dur * FPS)))
                for f_i in range(n_frames):
                    t_local = f_i / FPS
                    frame = desenhar_frame(c, idx_c, len(cenas_audio), t_local, dur, t_global, grupos, sem_rotulo, fonts)
                    if idx_c == 0 and f_i == int(FPS * 1.2) and not poster_salvo:
                        frame.save(out_poster, "JPEG", quality=88, optimize=True)
                        poster_salvo = True
                    proc.stdin.write(frame.tobytes())
                    t_global += 1.0 / FPS

            proc.stdin.close()
            ret = proc.wait()
            if ret != 0:
                err_txt = ffmpeg_log.read_text(encoding="utf-8", errors="ignore")[-1200:]
                raise RuntimeError(f"FFmpeg encerrou com código {ret}:\n{err_txt}")

        # Atualizar duração real no boletim_semanal.json
        edicao["video"]["duracao_real_seg"] = round(total_dur, 1)
        BOLETIM_JSON.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nSUCESSO: {out_mp4} ({out_mp4.stat().st_size / 1024:.1f} KB · {total_dur:.1f}s) + poster {out_poster}")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    asyncio.run(gerar_video())
