#!/usr/bin/env python3
"""
Gerador de Vídeos MP4 Explicativos Animados (9:16) — Pilar Meio Ambiente (MBC)

Renderiza os 3 vídeos oficiais com narração neural humana PT-BR (pt-BR-ThalitaMultilingualNeural),
ilustrações animadas quadro a quadro e capa JPG 1080x1920:
  1. el_nino_explicativo_ptbr.mp4        (+ _poster.jpg)
  2. plantio_sp_explicativo_ptbr.mp4     (+ _poster.jpg)
  3. boletim_cobrar_plantio_sp_ptbr.mp4  (+ _poster.jpg)

Reaproveita os áudios neurais já sintetizados em saidas/meio_ambiente_web/video/audio/<vid_id>/
(gerados por gerar_audios_neurais.py via edge-tts).
"""

from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "escritor" / "social"))

from gerar_reels_artigo import (  # noqa: E402
    EMERALD,
    EMERALD_DARK,
    EMERALD_DEEP,
    FPS,
    GOLD_BRIGHT,
    H,
    W,
    WHITE,
    aplicar_pausa_audio,
    criar_silencio_mp3,
    draw_footer_safe,
    draw_header_bar,
    draw_subtitle_box,
    fatiar_legendas,
    find_ffmpeg,
    fit_lines,
    font,
    make_gradient,
    medir_duracao_audio,
)

CONTEUDO_JSON = ROOT / "meio_ambiente" / "dados" / "processed" / "conteudo_ambiental.json"
AUDIO_ROOT = ROOT / "saidas" / "meio_ambiente_web" / "video" / "audio"
OUT_DIR = ROOT / "meio_ambiente" / "videos" / "render"

ORANGE_WARM = (217, 107, 39)
RUST_DARK = (160, 52, 24)
RED_CARD = (112, 32, 26)
RED_BORDER = (242, 139, 130)
BLUE_CARD = (19, 69, 107)
BLUE_BORDER = (138, 198, 255)
GREEN_BRIGHT = (52, 211, 153)
MINT_SOFT = (214, 244, 232)
SAND_SOFT = (255, 224, 158)


def clamp01(v: float) -> float:
    return max(0.0, min(1.0, v))


def ease_out(v: float) -> float:
    v = clamp01(v)
    return 1.0 - (1.0 - v) ** 3


def desenhar_ilustracao_animada(draw: ImageDraw.ImageDraw, visual: str, t: float, dur: float, top_y: int) -> None:
    """Desenha um gráfico/ilustração vivo e animado em 940x420 no centro do Reels."""
    x0, y0, bw, bh = 70, top_y, W - 140, 420
    x1, y1 = x0 + bw, y0 + bh
    p = clamp01(t / max(0.8, min(2.4, dur * 0.45)))

    if visual == "oceano":
        draw.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=(7, 42, 54), outline=(42, 118, 138), width=2)
        # Sol pulsante
        r_sun = int(46 + 6 * math.sin(t * 2.5))
        cx_sun, cy_sun = x1 - 115, y0 + 96
        draw.ellipse((cx_sun - r_sun - 20, cy_sun - r_sun - 20, cx_sun + r_sun + 20, cy_sun + r_sun + 20), fill=(95, 76, 30))
        draw.ellipse((cx_sun - r_sun, cy_sun - r_sun, cx_sun + r_sun, cy_sun + r_sun), fill=GOLD_BRIGHT)
        # Label topo
        draw.rounded_rectangle((x0 + 28, y0 + 26, x0 + 660, y0 + 82), radius=14, fill=(4, 28, 36), outline=GOLD_BRIGHT, width=2)
        draw.text((x0 + 46, y0 + 40), "PACÍFICO EQUATORIAL: +1,5°C a +2,5°C", font=font("sans_bold", 26), fill=GOLD_BRIGHT)
        # Vento tracejado animado
        for i in range(9):
            shift = (t * 95) % 72
            px = x0 + 60 + i * 72 + shift
            if px < x1 - 165:
                py = y0 + 162 - int(32 * math.sin(((px - x0) / bw) * math.pi))
                draw.rounded_rectangle((px, py, px + 36, py + 8), radius=4, fill=SAND_SOFT)
        # Duas camadas de ondas senoidais
        pts1 = [(x0 + 8, y1 - 14)]
        pts2 = [(x0 + 8, y1 - 14)]
        for px in range(x0 + 8, x1 - 6, 18):
            wy1 = y0 + 250 + int(16 * math.sin((px * 0.018) + t * 2.2))
            wy2 = y0 + 302 + int(12 * math.sin((px * 0.022) - t * 3.0))
            pts1.append((px, wy1))
            pts2.append((px, wy2))
        pts1.append((x1 - 8, y1 - 14))
        pts2.append((x1 - 8, y1 - 14))
        draw.polygon(pts1, fill=RUST_DARK)
        draw.polygon(pts2, fill=ORANGE_WARM)
        draw.text((x0 + 32, y1 - 62), "Águas quentes → mudam ventos → alteram chuvas no Brasil", font=font("sans_bold", 25), fill=WHITE)
        return

    if visual == "mapa_regioes":
        draw.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=(9, 41, 33), outline=(42, 118, 92), width=2)
        blocos = [
            ("NORTE & NORDESTE", "SECA SEVERA · Rios baixos e queimadas", (96, 42, 16), GOLD_BRIGHT, 0.88),
            ("SUDESTE & CENTRO-OESTE", "ONDAS DE CALOR · Recordes térmicos", RED_CARD, RED_BORDER, 0.94),
            ("REGIÃO SUL", "CHUVAS EXTREMAS · Enchentes e cheias", BLUE_CARD, BLUE_BORDER, 0.91),
        ]
        for i, (reg, desc, bg, bdr, ratio) in enumerate(blocos):
            ev = ease_out((t - i * 0.35) / 0.85)
            by = y0 + 26 + i * 126
            offset_x = int((1.0 - ev) * 50)
            draw.rounded_rectangle((x0 + 26 + offset_x, by, x1 - 26, by + 108), radius=18, fill=bg, outline=bdr, width=2)
            draw.text((x0 + 48 + offset_x, by + 14), reg, font=font("sans_bold", 23), fill=bdr)
            draw.text((x0 + 48 + offset_x, by + 46), desc, font=font("sans_bold", 26), fill=WHITE)
            bar_w = int((bw - 120) * ratio * ev)
            draw.rounded_rectangle((x0 + 48 + offset_x, by + 84, x0 + 48 + offset_x + max(24, bar_w), by + 95), radius=5, fill=bdr)
        return

    if visual == "termometro":
        draw.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=(32, 20, 24), outline=RED_BORDER, width=2)
        draw.text((x0 + 34, y0 + 28), "CICLO NATURAL + BASE MAIS QUENTE", font=font("sans_bold", 25), fill=GOLD_BRIGHT)
        # Gráfico de tendência subindo com o tempo
        pts = []
        n_pts = max(2, int(24 * ease_out(t / 2.2)))
        for k in range(n_pts):
            frac = k / 23.0
            px = x0 + 44 + int(frac * (bw - 240))
            py = y1 - 80 - int(frac * 185 + 24 * math.sin(frac * 10.5))
            pts.append((px, py))
        if len(pts) >= 2:
            draw.line(pts, fill=(255, 138, 101), width=7)
        # Termômetro animado à direita
        tx = x1 - 110
        draw.rounded_rectangle((tx - 16, y0 + 82, tx + 16, y1 - 92), radius=16, fill=(58, 22, 20), outline=WHITE, width=3)
        fill_h = int(190 * (0.45 + 0.50 * ease_out(t / 2.4)))
        draw.rounded_rectangle((tx - 9, y1 - 96 - fill_h, tx + 9, y1 - 92), radius=8, fill=(255, 92, 64))
        draw.ellipse((tx - 30, y1 - 116, tx + 30, y1 - 56), fill=(255, 92, 64), outline=WHITE, width=3)
        draw.text((x0 + 34, y1 - 54), "Cada novo El Niño parte de um patamar térmico mais alto", font=font("sans_bold", 24), fill=WHITE)
        return

    if visual in ("ilhas_calor", "cidade_calor"):
        draw.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=(14, 30, 38), outline=(56, 98, 114), width=2)
        half = (bw - 66) // 2
        ev1 = ease_out(t / 0.9)
        ev2 = ease_out((t - 0.35) / 0.9)
        # Card vermelho: 33,65% Zona Urbana
        draw.rounded_rectangle((x0 + 22, y0 + 24, x0 + 22 + half, y1 - 24), radius=20, fill=RED_CARD, outline=RED_BORDER, width=2)
        draw.text((x0 + 42, y0 + 46), "ZONA URBANA SEM ÁRVORES", font=font("sans_bold", 21), fill=RED_BORDER)
        val_u = 33.65 * ev1
        draw.text((x0 + 42, y0 + 88), f"{val_u:.2f}%".replace(".", ","), font=font("serif_bold", 62), fill=WHITE)
        draw.text((x0 + 42, y0 + 166), "cobertura vegetal real", font=font("sans_bold", 23), fill=(255, 222, 218))
        # Barra de progresso 33,65%
        draw.rounded_rectangle((x0 + 42, y0 + 216, x0 + half - 4, y0 + 236), radius=10, fill=(72, 18, 14))
        draw.rounded_rectangle((x0 + 42, y0 + 216, x0 + 42 + int((half - 46) * 0.3365 * ev1), y0 + 236), radius=10, fill=RED_BORDER)
        draw.text((x0 + 42, y0 + 266), "• Asfalto retém calor", font=font("sans", 23), fill=WHITE)
        draw.text((x0 + 42, y0 + 306), "• Conta de luz maior", font=font("sans", 23), fill=WHITE)
        draw.text((x0 + 42, y0 + 346), "• Enxurradas rápidas", font=font("sans", 23), fill=WHITE)

        # Card verde: Bairro Arborizado
        gx0 = x0 + 44 + half
        draw.rounded_rectangle((gx0, y0 + 24, gx0 + half, y1 - 24), radius=20, fill=EMERALD, outline=GREEN_BRIGHT, width=2)
        draw.text((gx0 + 22, y0 + 46), "BAIRRO ARBORIZADO", font=font("sans_bold", 21), fill=MINT_SOFT)
        draw.text((gx0 + 22, y0 + 96), "Sombra +", font=font("serif_bold", 48), fill=WHITE)
        draw.text((gx0 + 22, y0 + 150), "Drenagem", font=font("serif_bold", 48), fill=GOLD_BRIGHT)
        # Árvore balançando sutilmente
        sway = int(5 * math.sin(t * 2.8))
        ax, ay = gx0 + half - 68, y0 + 116
        draw.rounded_rectangle((ax - 6, ay + 16, ax + 6, ay + 58), radius=3, fill=(217, 160, 91))
        draw.ellipse((ax - 32 + sway, ay - 26, ax + 32 + sway, ay + 34), fill=GREEN_BRIGHT)
        draw.rounded_rectangle((gx0 + 22, y0 + 216, gx0 + half - 22, y0 + 236), radius=10, fill=(6, 52, 38))
        draw.rounded_rectangle((gx0 + 22, y0 + 216, gx0 + 22 + int((half - 44) * 0.85 * ev2), y0 + 236), radius=10, fill=GREEN_BRIGHT)
        draw.text((gx0 + 22, y0 + 266), "• Menos calor na rua", font=font("sans", 23), fill=WHITE)
        draw.text((gx0 + 22, y0 + 306), "• Solo absorve chuva", font=font("sans", 23), fill=WHITE)
        draw.text((gx0 + 22, y0 + 346), "• Proteção climática", font=font("sans", 23), fill=WHITE)
        return

    if visual == "leis_sp":
        draw.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=(7, 44, 34), outline=GREEN_BRIGHT, width=2)
        draw.text((x0 + 30, y0 + 24), "A LEI JÁ EXISTE EM SÃO PAULO — NÃO FALTA PAPEL", font=font("sans_bold", 25), fill=GOLD_BRIGHT)
        itens = [
            ("✓ PMAU", "Plano de Arborização · foco em periferias"),
            ("✓ Lei 17.794/2022", "Manejo técnico, TCAs e espécies nativas"),
            ("✓ PlanClima SP", "Metas 2020–2050 · bosques e jardins de chuva"),
            ("✓ GeoSampa", "Mapa oficial aberto da cobertura por bairro"),
        ]
        for i, (tit, sub) in enumerate(itens):
            ev = ease_out((t - i * 0.3) / 0.7)
            ry = y0 + 74 + i * 82
            ox = int((1.0 - ev) * 40)
            draw.rounded_rectangle((x0 + 28 + ox, ry, x1 - 28, ry + 68), radius=14, fill=EMERALD, outline=(82, 185, 146), width=2)
            draw.text((x0 + 48 + ox, ry + 18), tit, font=font("sans_bold", 26), fill=GOLD_BRIGHT)
            draw.text((x0 + 310 + ox, ry + 20), sub, font=font("sans", 23), fill=WHITE)
        return

    if visual == "o_que_falta":
        draw.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=(36, 16, 18), outline=RED_BORDER, width=2)
        draw.text((x0 + 30, y0 + 24), "ONDE A EXECUÇÃO TRAVA HOJE NA PRÁTICA", font=font("sans_bold", 25), fill=RED_BORDER)
        gargalos = [
            ("1. Saldo Líquido Aberto", "Plantadas × cortadas × sobrevivência em 24 meses"),
            ("2. Plantio Só Reativo", "Atender só SP156 deixa periferias quentes atrás"),
            ("3. Transparência de TCAs", "Painel mensal por Subprefeitura com custo e prazo"),
        ]
        for i, (tit, sub) in enumerate(gargalos):
            ev = ease_out((t - i * 0.35) / 0.75)
            ry = y0 + 76 + i * 108
            ox = int((1.0 - ev) * 45)
            draw.rounded_rectangle((x0 + 28 + ox, ry, x1 - 28, ry + 92), radius=16, fill=RED_CARD, outline=RED_BORDER, width=2)
            draw.text((x0 + 48 + ox, ry + 14), tit, font=font("sans_bold", 27), fill=GOLD_BRIGHT)
            draw.text((x0 + 48 + ox, ry + 50), sub, font=font("sans", 23), fill=WHITE)
        return

    if visual in ("tres_esferas", "controle_social"):
        draw.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=(9, 41, 32), outline=GOLD_BRIGHT, width=2)
        esferas = [
            ("1. CIDADE (SP)", "Calçadas, praças, SP156, e-SIC e TCM-SP", EMERALD, GOLD_BRIGHT),
            ("2. ESTADO (SP)", "SEMIL, Refloresta-SP, mananciais e SIC.SP", BLUE_CARD, BLUE_BORDER),
            ("3. UNIÃO (BRASIL)", "PLANAVEG (12 mi ha), Fundo Clima e Fala.BR", (36, 56, 72), GOLD_BRIGHT),
        ]
        for i, (tit, desc, bg, bdr) in enumerate(esferas):
            ev = ease_out((t - i * 0.35) / 0.8)
            ry = y0 + 26 + i * 126
            ox = int((1.0 - ev) * 44)
            draw.rounded_rectangle((x0 + 26 + ox, ry, x1 - 26, ry + 108), radius=18, fill=bg, outline=bdr, width=2)
            draw.text((x0 + 48 + ox, ry + 18), tit, font=font("sans_bold", 27), fill=bdr)
            draw.text((x0 + 48 + ox, ry + 56), desc, font=font("sans", 24), fill=WHITE)
        return

    # Roteiro de ação em 4 passos (sp156, lai_copiar, abertura_boletim, compartilhar, acao)
    draw.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=(8, 46, 36), outline=GOLD_BRIGHT, width=2)
    draw.text((x0 + 30, y0 + 24), "DIREITO CIDADÃO NA PRÁTICA · ART. 225 CF/88", font=font("sans_bold", 24), fill=GOLD_BRIGHT)
    passos = [
        ("1", "GeoSampa", "Veja a cobertura real do seu bairro"),
        ("2", "SP156", "Protocole o pedido de plantio na rua"),
        ("3", "Minutas LAI", "Copie grátis no Portal MBC (20 dias de prazo)"),
        ("4", "Compartilhe", "Mobilize seu bairro, escola e conselho"),
    ]
    ativo_idx = min(3, int((t / max(1.0, dur)) * 4))
    for i, (num, tit, desc) in enumerate(passos):
        ry = y0 + 72 + i * 82
        destaque = i == ativo_idx
        bg = (16, 102, 74) if destaque else (11, 64, 48)
        bdr = GOLD_BRIGHT if destaque else (56, 132, 104)
        draw.rounded_rectangle((x0 + 28, ry, x1 - 28, ry + 68), radius=14, fill=bg, outline=bdr, width=3 if destaque else 1)
        draw.ellipse((x0 + 44, ry + 12, x0 + 88, ry + 56), fill=GOLD_BRIGHT if destaque else (42, 118, 92))
        draw.text((x0 + 58, ry + 19), num, font=font("sans_bold", 26), fill=(7, 34, 26) if destaque else WHITE)
        draw.text((x0 + 106, ry + 18), tit, font=font("sans_bold", 25), fill=WHITE)
        draw.text((x0 + 300, ry + 20), desc, font=font("sans", 22), fill=MINT_SOFT)


def desenhar_quadro(cena: dict, idx: int, total: int, sub_atual: str, selo: str, t: float, dur: float, prog_global: float) -> Image.Image:
    img = make_gradient(EMERALD_DEEP, EMERALD_DARK)
    draw = ImageDraw.Draw(img)

    draw_header_bar(draw, selo, GOLD_BRIGHT, f"Cena {idx + 1}/{total}", prog_global, True)

    # Kicker
    draw.text((74, 224), str(cena.get("kicker", "")), font=font("sans_bold", 30), fill=GOLD_BRIGHT)

    # Título principal
    y = 274
    f_tit, l_tit, sz_tit = fit_lines(draw, str(cena.get("titulo", "")), "serif_bold", 54, 38, W - 148, 3)
    for linha in l_tit:
        draw.text((74, y), linha, font=f_tit, fill=WHITE)
        y += int(sz_tit * 1.2)

    # Ilustração animada quadro a quadro
    ilus_y = max(y + 24, 486)
    desenhar_ilustracao_animada(draw, str(cena.get("visual", "acao")), t, dur, ilus_y)

    # Cartão de destaque factual
    card_y1 = ilus_y + 446
    card_y2 = min(card_y1 + 210, 1420)
    draw.rounded_rectangle((70, card_y1, W - 70, card_y2), radius=24, fill=EMERALD, outline=GOLD_BRIGHT, width=3)
    dy = card_y1 + 32
    f_dest, l_dest, sz_dest = fit_lines(draw, str(cena.get("destaque", "")), "sans_bold", 35, 24, W - 200, 3)
    for linha in l_dest:
        draw.text((104, dy), linha, font=f_dest, fill=WHITE)
        dy += int(sz_dest * 1.32)

    draw_subtitle_box(draw, sub_atual)
    draw_footer_safe(draw, True)
    return img


def renderizar_video(video_obj: dict, selo: str, sem_audio: bool) -> tuple[Path, Path]:
    ffmpeg = find_ffmpeg()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_mp4 = OUT_DIR / Path(video_obj["mp4_rel"]).name
    out_poster = out_mp4.with_name(out_mp4.stem + "_poster.jpg")
    cenas = video_obj["cenas"]
    vid_id = video_obj["id"]

    with tempfile.TemporaryDirectory(prefix="mbc_amb_vid_") as tmp:
        tmp_path = Path(tmp)
        audio_parts: list[Path] = []
        cena_durs: list[float] = []

        for idx, cena in enumerate(cenas):
            raw_mp3 = tmp_path / f"cena_{idx}.mp3"
            dur_fallback = max(5.0, float(cena.get("fim_seg", 15) - cena.get("inicio_seg", 0)))
            pre_mp3 = AUDIO_ROOT / vid_id / f"cena_{idx + 1:02d}.mp3"

            if sem_audio:
                criar_silencio_mp3(ffmpeg, raw_mp3, dur_fallback)
                dur = dur_fallback
            elif pre_mp3.exists():
                aplicar_pausa_audio(ffmpeg, pre_mp3, 0.30, raw_mp3)
                dur = medir_duracao_audio(ffmpeg, raw_mp3)
            else:
                criar_silencio_mp3(ffmpeg, raw_mp3, dur_fallback)
                dur = dur_fallback

            audio_parts.append(raw_mp3)
            cena_durs.append(dur)

        lista_txt = tmp_path / "concat.txt"
        lista_txt.write_text("\n".join(f"file '{p.as_posix()}'" for p in audio_parts), encoding="utf-8")
        audio_final = tmp_path / "audio_final.mp3"
        subprocess.run(
            [ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", str(lista_txt), "-c:a", "libmp3lame", "-b:a", "128k", str(audio_final)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        # Salvar capa JPG (frame representativo da cena 1 em t=1.8s)
        poster_img = desenhar_quadro(cenas[0], 0, len(cenas), str(cenas[0].get("destaque", "")), selo, 1.8, cena_durs[0], 0.12)
        poster_img.save(out_poster, "JPEG", quality=92, optimize=True)

        total_dur = max(1.0, sum(cena_durs))
        proc = subprocess.Popen(
            [
                ffmpeg,
                "-y",
                "-f", "rawvideo",
                "-vcodec", "rawvideo",
                "-pix_fmt", "rgb24",
                "-s", f"{W}x{H}",
                "-r", str(FPS),
                "-i", "-",
                "-i", str(audio_final),
                "-c:v", "libx264",
                "-pix_fmt", "yuv420p",
                "-preset", "fast",
                "-crf", "24",
                "-c:a", "aac",
                "-b:a", "128k",
                "-shortest",
                "-movflags", "+faststart",
                str(out_mp4),
            ],
            stdin=subprocess.PIPE,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        assert proc.stdin is not None
        t_acum = 0.0
        for idx, (cena, dur) in enumerate(zip(cenas, cena_durs)):
            n_frames = max(1, int(round(dur * FPS)))
            subs = fatiar_legendas(cena["narracao"], max_palavras=7) or [cena["narracao"]]
            for f in range(n_frames):
                t = f / FPS
                sub_idx = min(len(subs) - 1, int((t / max(0.1, dur)) * len(subs)))
                sub_atual = subs[sub_idx]
                prog_global = (t_acum + t) / total_dur
                frame = desenhar_quadro(cena, idx, len(cenas), sub_atual, selo, t, dur, prog_global)
                proc.stdin.write(frame.tobytes())
            t_acum += dur
        proc.stdin.close()
        proc.wait()
        if proc.returncode != 0:
            raise RuntimeError(f"FFmpeg falhou ao renderizar {out_mp4.name}")

    return out_mp4, out_poster


def main() -> None:
    parser = argparse.ArgumentParser(description="Renderiza os 3 vídeos MP4 explicativos animados do Pilar Meio Ambiente (MBC).")
    parser.add_argument("--sem-audio", action="store_true", help="Gera vídeos com faixa silenciosa.")
    args = parser.parse_args()

    dados = json.loads(CONTEUDO_JSON.read_text(encoding="utf-8"))
    alvos = [
        (dados["el_nino"]["video"], "EL NIÑO · MEIO AMBIENTE MBC"),
        (dados["plantio_sp"]["video"], "PLANO DE PLANTIO · SÃO PAULO"),
        (dados["boletim_plantio_sp"]["video"], "BOLETIM CIDADÃO · COMO COBRAR"),
    ]
    for vid, selo in alvos:
        arq, poster = renderizar_video(vid, selo, args.sem_audio)
        sz_mb = arq.stat().st_size / (1024 * 1024)
        print(f"OK: {arq.name} ({sz_mb:.2f} MB) + {poster.name}")


if __name__ == "__main__":
    main()
