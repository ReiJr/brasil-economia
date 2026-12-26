#!/usr/bin/env python3
"""
Gerador de Vídeos MP4 Explicativos do Pilar Meio Ambiente (MBC)
Renderiza os 3 vídeos oficiais a partir de meio_ambiente/dados/processed/conteudo_ambiental.json:
  1. el_nino_explicativo_ptbr.mp4
  2. plantio_sp_explicativo_ptbr.mp4
  3. boletim_cobrar_plantio_sp_ptbr.mp4

Reutiliza o motor PIL + FFmpeg + Azure AI Speech (pt-BR-ThalitaMultilingualNeural) de
escritor/social/gerar_reels_artigo.py, gerando vídeos prontos para Web, WhatsApp, Instagram e YouTube.

Uso (no host com Python + Pillow + imageio-ffmpeg):
  python meio_ambiente/videos/gerar_videos_ambientais.py
  python meio_ambiente/videos/gerar_videos_ambientais.py --sem-audio
"""

from __future__ import annotations

import argparse
import json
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
    sintetizar_voz_azure,
)

CONTEUDO_JSON = ROOT / "meio_ambiente" / "dados" / "processed" / "conteudo_ambiental.json"
OUT_DIR = ROOT / "saidas" / "meio_ambiente_web" / "video"


def desenhar_quadro(cena: dict, idx: int, total: int, sub_atual: str, selo: str) -> Image.Image:
    img = make_gradient(W, H, EMERALD_DEEP, EMERALD_DARK)
    draw = ImageDraw.Draw(img)
    draw_header_bar(draw, selo, GOLD_BRIGHT, f"Cena {idx + 1}/{total}")

    # Kicker
    draw.text((74, 240), str(cena.get("kicker", "")), font=font("sans_bold", 34), fill=GOLD_BRIGHT)

    # Título principal
    y = 305
    for linha in fit_lines(draw, str(cena.get("titulo", "")), font("serif_bold", 62), W - 148)[:4]:
        draw.text((74, y), linha, font=font("serif_bold", 62), fill=WHITE)
        y += 76

    # Cartão de destaque factual
    card_y1 = max(y + 40, 690)
    card_y2 = card_y1 + 290
    draw.rounded_rectangle((70, card_y1, W - 70, card_y2), radius=28, fill=EMERALD, outline=GOLD_BRIGHT, width=3)
    dy = card_y1 + 42
    for linha in fit_lines(draw, str(cena.get("destaque", "")), font("sans_bold", 40), W - 210)[:4]:
        draw.text((105, dy), linha, font=font("sans_bold", 40), fill=WHITE)
        dy += 54

    draw_subtitle_box(draw, sub_atual)
    draw_footer_safe(draw, "brasilconhece.com.br/meio_ambiente/")
    return img


def renderizar_video(video_obj: dict, selo: str, sem_audio: bool) -> Path:
    ffmpeg = find_ffmpeg()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_mp4 = OUT_DIR / Path(video_obj["mp4_rel"]).name
    cenas = video_obj["cenas"]

    with tempfile.TemporaryDirectory(prefix="mbc_amb_vid_") as tmp:
        tmp_path = Path(tmp)
        audio_parts: list[Path] = []
        cena_durs: list[float] = []

        for idx, cena in enumerate(cenas):
            raw_mp3 = tmp_path / f"cena_{idx}.mp3"
            dur_fallback = max(5.0, float(cena.get("fim_seg", 15) - cena.get("inicio_seg", 0)))
            if sem_audio:
                criar_silencio_mp3(ffmpeg, raw_mp3, dur_fallback)
                dur = dur_fallback
            else:
                try:
                    sintetizar_voz_azure(cena["narracao"], raw_mp3)
                    aplicar_pausa_audio(ffmpeg, raw_mp3, 0.35)
                    dur = medir_duracao_audio(ffmpeg, raw_mp3)
                except Exception:
                    criar_silencio_mp3(ffmpeg, raw_mp3, dur_fallback)
                    dur = dur_fallback
            audio_parts.append(raw_mp3)
            cena_durs.append(dur)

        lista_txt = tmp_path / "concat.txt"
        lista_txt.write_text("\n".join(f"file '{p.as_posix()}'" for p in audio_parts), encoding="utf-8")
        audio_final = tmp_path / "audio_final.mp3"
        subprocess.run(
            [ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", str(lista_txt), "-c", "copy", str(audio_final)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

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
                "-preset", "medium",
                "-crf", "23",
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
        for idx, (cena, dur) in enumerate(zip(cenas, cena_durs)):
            n_frames = max(1, int(round(dur * FPS)))
            subs = fatiar_legendas(cena["narracao"], dur)
            for f in range(n_frames):
                t = f / FPS
                sub_atual = subs[-1][2] if subs else cena["narracao"]
                for s_ini, s_fim, txt in subs:
                    if s_ini <= t <= s_fim:
                        sub_atual = txt
                        break
                frame = desenhar_quadro(cena, idx, len(cenas), sub_atual, selo)
                proc.stdin.write(frame.tobytes())
        proc.stdin.close()
        proc.wait()
        if proc.returncode != 0:
            raise RuntimeError(f"FFmpeg falhou ao renderizar {out_mp4.name}")

    return out_mp4


def main() -> None:
    parser = argparse.ArgumentParser(description="Renderiza os 3 vídeos MP4 explicativos do Pilar Meio Ambiente (MBC).")
    parser.add_argument("--sem-audio", action="store_true", help="Gera vídeos com faixa silenciosa (teste offline sem Azure Speech).")
    args = parser.parse_args()

    dados = json.loads(CONTEUDO_JSON.read_text(encoding="utf-8"))
    alvos = [
        (dados["el_nino"]["video"], "EL NIÑO · MEIO AMBIENTE MBC"),
        (dados["plantio_sp"]["video"], "PLANO DE PLANTIO · SÃO PAULO"),
        (dados["boletim_plantio_sp"]["video"], "BOLETIM CIDADÃO · COMO COBRAR"),
    ]
    for vid, selo in alvos:
        arq = renderizar_video(vid, selo, args.sem_audio)
        print(f"OK: {arq}")


if __name__ == "__main__":
    main()
