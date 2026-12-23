#!/usr/bin/env python3
"""
Gerador do Vídeo Institucional de Apresentação do Movimento Brasil Conhece (MBC)
Formato vertical 9:16 (1080x1920, 24 fps, H.264 + AAC, otimizado para WhatsApp, Instagram Reels e Facebook).
Usa voz neural feminina PT-BR (Azure AI Speech — pt-BR-ThalitaMultilingualNeural) e dados reais auditados do portal.

Uso:
  python escritor/social/gerar_video_apresentacao.py
  python escritor/social/gerar_video_apresentacao.py --sem-audio
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

from gerar_reels_artigo import (  # noqa: E402
    BORDER,
    CREAM,
    EMERALD,
    EMERALD_DARK,
    EMERALD_DEEP,
    EMERALD_MID,
    EMERALD_SOFT,
    FPS,
    GOLD,
    GOLD_BRIGHT,
    GOLD_SOFT,
    H,
    INK,
    INK_SOFT,
    MUTED,
    ROOT,
    W,
    WHITE,
    aplicar_pausa_audio,
    clean_text,
    criar_silencio_mp3,
    draw_footer_safe,
    draw_header_bar,
    draw_subtitle_box,
    ease_out_cubic,
    fatiar_legendas,
    find_ffmpeg,
    fit_lines,
    font,
    make_gradient,
    medir_duracao_audio,
    sintetizar_voz_azure,
)

WPP_GREEN = (37, 211, 102)
WPP_DARK = (12, 92, 54)

CENAS_APRESENTACAO: list[dict[str, Any]] = [
    {
        "id": "abertura",
        "visual": "abertura",
        "titulo_tela": "O que é o Portal Brasil Conhece?",
        "texto_tela": "Um portal gratuito, aberto e sem partido para você entender o Brasil com dados oficiais e linguagem simples.",
        "narracao": (
            "O que é o Movimento Brasil Conhece? É um portal gratuito, aberto e sem partido, "
            "criado para aproximar o povo brasileiro dos dados oficiais do país, em linguagem clara e sem complicação."
        ),
    },
    {
        "id": "pilares",
        "visual": "pilares",
        "titulo_tela": "Tudo em um só lugar, 100% oficial",
        "pilares": [
            (
                "1. Economia (1989–2026)",
                "Juros, inflação, Banco Central, emprego e simulador até 2036 ouvindo os dois lados do debate.",
            ),
            (
                "2. Radar de Emendas (27 UFs)",
                "2.205 emendas em 729 cidades, com rastro de repasses e minutas prontas da Lei de Acesso à Informação.",
            ),
            (
                "3. Congresso Nacional",
                "Votações nominais e simbólicas, pauta do plenário e 596 parlamentares ligados às fontes oficiais.",
            ),
        ],
        "narracao": (
            "No portal, você encontra tudo no mesmo lugar: a Economia do Brasil com simulador e glossário sem economês, "
            "o Radar de Emendas nos vinte e sete estados com minutas prontas da Lei de Acesso à Informação, "
            "e as votações do Congresso Nacional."
        ),
    },
    {
        "id": "objetivo",
        "visual": "objetivo",
        "titulo_tela": "Nosso objetivo: conhecimento cidadão",
        "itens": [
            "Entender como juros, inflação e orçamento público afetam o bolso da sua família.",
            "Consultar sua cidade e acompanhar seus representantes com serenidade, respeito e fatos.",
            "Artigos com gráficos, exemplos práticos e vídeos curtos toda segunda, quarta e sexta.",
        ],
        "narracao": (
            "Nosso objetivo é ajudar cada cidadão a ter mais conhecimento sobre o próprio país. "
            "Para proteger o orçamento da família, entender o que acontece em Brasília e cobrar transparência com respeito e fatos."
        ),
    },
    {
        "id": "crescimento",
        "visual": "crescimento",
        "titulo_tela": "E o portal vai crescer ainda mais!",
        "etapas": [
            ("Hoje", "No ar", "Economia, Emendas (27 UFs), Congresso e artigos com gráficos e vídeos."),
            ("Em breve", "Mais áreas", "Novos estudos econômicos, novas instituições públicas e mais cidades."),
            ("Sempre", "100% Aberto", "Sem anúncios, sem rastreadores e com link direto para cada fonte oficial."),
            ("Com você", "Cidadania", "Quanto mais gente conhece os dados reais, mais forte fica o Brasil."),
        ],
        "narracao": (
            "E isso é só o começo: o Portal Brasil Conhece vai crescer ainda mais, "
            "trazendo novas informações, mais dados públicos e novas áreas para acompanhar o país de perto."
        ),
    },
    {
        "id": "whatsapp",
        "visual": "whatsapp",
        "titulo_tela": "Compartilhe no WhatsApp!",
        "texto_tela": "Mande este vídeo nos grupos da família, dos amigos e do trabalho.",
        "narracao": (
            "Se você acredita que informação clara fortalece a cidadania, compartilhe este vídeo agora mesmo "
            "no WhatsApp com sua família, seus amigos e seus grupos."
        ),
    },
    {
        "id": "cta",
        "visual": "cta",
        "titulo_tela": "brasilconhece.com.br",
        "texto_tela": "Acesse de graça, consulte sua cidade e acompanhe um portal que só cresce em informação cidadã.",
        "narracao": (
            "Acesse de graça em brasil conhece ponto com ponto br e ajude mais brasileiros "
            "a conhecerem o Brasil com dados de verdade."
        ),
    },
]


def render_frame_apresentacao(
    bg_dark: Image.Image,
    bg_light: Image.Image,
    cena: dict[str, Any],
    scene_t: float,
    global_t: float,
    subtitle_text: str,
) -> Image.Image:
    visual = cena["visual"]
    dark_mode = visual in ("abertura", "whatsapp", "cta")
    img = (bg_dark if dark_mode else bg_light).copy()
    draw = ImageDraw.Draw(img)
    p = ease_out_cubic(min(1.0, scene_t * 2.2))

    draw_header_bar(draw, "APRESENTAÇÃO OFICIAL", GOLD_BRIGHT, "PORTAL CÍVICO", global_t, dark_mode)
    safe_right = W - 128

    if visual == "abertura":
        y_off = int((1.0 - p) * 34)
        draw.rounded_rectangle((72, 285 + y_off, 520, 342 + y_off), radius=28, fill=EMERALD_MID, outline=GOLD_BRIGHT, width=2)
        draw.text((100, 300 + y_off), "CONHECIMENTO CIDADÃO · GRÁTIS", font=font("sans_bold", 21), fill=GOLD_BRIGHT)

        f_tit, l_tit, sz_tit = fit_lines(draw, cena["titulo_tela"], "serif_bold", 82, 56, safe_right - 72, 3)
        cy = 395 + y_off
        for ln in l_tit:
            draw.text((72, cy), ln, font=f_tit, fill=WHITE)
            cy += int(sz_tit * 1.16)

        line_w = int(310 * p)
        draw.rounded_rectangle((72, cy + 20, 72 + max(24, line_w), cy + 30), radius=5, fill=GOLD_BRIGHT)

        f_sub, l_sub, sz_sub = fit_lines(draw, cena["texto_tela"], "sans", 38, 28, safe_right - 72, 4)
        cy += 64
        for ln in l_sub:
            draw.text((72, cy), ln, font=f_sub, fill=(225, 240, 234))
            cy += int(sz_sub * 1.38)

        # 2 cards de credenciais reais do portal
        card_y = max(cy + 46, 1085)
        card_w = (safe_right - 72 - 20) // 2
        cards = [
            ("27 Estados", "729 cidades rastreadas", "Dados oficiais auditados"),
            ("100% Livre", "Sem partido · Sem viés", "Aberto para todo cidadão"),
        ]
        for i, (val, rot, sub) in enumerate(cards):
            cx = 72 + i * (card_w + 20)
            draw.rounded_rectangle((cx, card_y, cx + card_w, card_y + 195), radius=20, fill=(9, 66, 48), outline=GOLD_BRIGHT if i == 0 else (56, 130, 104), width=2)
            draw.text((cx + 22, card_y + 24), val, font=font("serif_bold", 44), fill=GOLD_BRIGHT)
            draw.text((cx + 22, card_y + 92), rot, font=font("sans_bold", 23), fill=WHITE)
            draw.text((cx + 22, card_y + 144), sub, font=font("sans", 19), fill=(175, 210, 196))

    elif visual == "pilares":
        f_t, l_t, sz_t = fit_lines(draw, cena["titulo_tela"], "serif_bold", 56, 42, safe_right - 72, 2)
        cy = 248
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=EMERALD_DARK)
            cy += int(sz_t * 1.18)

        draw.text((72, cy + 6), "Dados oficiais do BCB, IBGE, Tesouro, CGU, Câmara e Senado", font=font("sans", 24), fill=MUTED)
        cy += 62

        cores = [EMERALD, GOLD, (21, 83, 138)]
        for idx, (tit, desc) in enumerate(cena["pilares"]):
            aparece = ease_out_cubic(min(1.0, max(0.0, (scene_t - idx * 0.16) * 2.6)))
            if aparece <= 0.02:
                continue
            dx = int((1.0 - aparece) * 64)
            card_h = 315
            draw.rounded_rectangle((72 + dx, cy, safe_right + dx, cy + card_h), radius=24, fill=WHITE, outline=cores[idx], width=3)
            draw.rounded_rectangle((72 + dx, cy, 90 + dx, cy + card_h), radius=8, fill=cores[idx])
            draw.text((118 + dx, cy + 30), tit, font=font("serif_bold", 36), fill=EMERALD_DARK)
            f_d, l_d, sz_d = fit_lines(draw, desc, "sans", 30, 24, safe_right - 150, 4)
            dy = cy + 94
            for ln in l_d:
                draw.text((118 + dx, dy), ln, font=f_d, fill=INK_SOFT)
                dy += int(sz_d * 1.38)
            cy += card_h + 26

    elif visual == "objetivo":
        f_t, l_t, sz_t = fit_lines(draw, cena["titulo_tela"], "serif_bold", 56, 40, safe_right - 72, 2)
        cy = 250
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=EMERALD_DARK)
            cy += int(sz_t * 1.18)

        draw.text((72, cy + 6), "Informação clara para decisões melhores no dia a dia", font=font("sans", 25), fill=MUTED)
        cy += 64

        for idx, item in enumerate(cena["itens"]):
            aparece = ease_out_cubic(min(1.0, max(0.0, (scene_t - idx * 0.16) * 2.5)))
            if aparece <= 0.02:
                continue
            dx = int((1.0 - aparece) * 56)
            f_p, l_p, sz_p = fit_lines(draw, item, "sans", 32, 25, safe_right - 72 - 115, 4)
            card_h = max(210, len(l_p) * int(sz_p * 1.38) + 74)
            draw.rounded_rectangle(
                (72 + dx, cy, safe_right + dx, cy + card_h),
                radius=24,
                fill=GOLD_SOFT if idx == 0 else WHITE,
                outline=GOLD if idx == 0 else BORDER,
                width=3 if idx == 0 else 2,
            )
            draw.ellipse((98 + dx, cy + 34, 158 + dx, cy + 94), fill=EMERALD)
            draw.text((119 + dx, cy + 45), str(idx + 1), font=font("sans_bold", 30), fill=GOLD_BRIGHT)
            ty = cy + 34
            for ln in l_p:
                draw.text((180 + dx, ty), ln, font=f_p, fill=INK)
                ty += int(sz_p * 1.36)
            cy += card_h + 28

    elif visual == "crescimento":
        f_t, l_t, sz_t = fit_lines(draw, cena["titulo_tela"], "serif_bold", 56, 40, safe_right - 72, 2)
        cy = 248
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=EMERALD_DARK)
            cy += int(sz_t * 1.18)

        draw.text((72, cy + 6), "Infraestrutura cívica em evolução contínua para todo o Brasil", font=font("sans", 24), fill=MUTED)
        cy += 58

        for idx, (tag, tit, desc) in enumerate(cena["etapas"]):
            ativo = scene_t >= idx * 0.17
            card_h = 225
            draw.rounded_rectangle(
                (72, cy, safe_right, cy + card_h),
                radius=22,
                fill=EMERALD_SOFT if ativo else WHITE,
                outline=EMERALD if ativo else BORDER,
                width=3 if ativo else 2,
            )
            draw.rounded_rectangle((96, cy + 24, 290, cy + 68), radius=18, fill=GOLD if idx == 1 and ativo else (EMERALD if ativo else MUTED))
            draw.text((118, cy + 33), tag.upper(), font=font("sans_bold", 22), fill=EMERALD_DARK if (idx == 1 and ativo) else WHITE)
            draw.text((312, cy + 30), tit, font=font("serif_bold", 32), fill=EMERALD_DARK)
            f_d, l_d, sz_d = fit_lines(draw, desc, "sans", 28, 22, safe_right - 72 - 52, 3)
            dy = cy + 92
            for ln in l_d:
                draw.text((96, dy), ln, font=f_d, fill=INK_SOFT)
                dy += int(sz_d * 1.34)
            cy += card_h + 22

    elif visual == "whatsapp":
        y_off = int((1.0 - p) * 32)
        # Badge destaque WhatsApp
        draw.rounded_rectangle((72, 310 + y_off, 570, 374 + y_off), radius=32, fill=WPP_GREEN)
        draw.text((104, 326 + y_off), "ENVIE AGORA NO WHATSAPP", font=font("sans_bold", 26), fill=EMERALD_DEEP)

        f_t, l_t, sz_t = fit_lines(draw, cena["titulo_tela"], "serif_bold", 82, 56, safe_right - 72, 2)
        cy = 420 + y_off
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=WHITE)
            cy += int(sz_t * 1.16)

        # Card principal de compartilhamento estilo mensagem de WhatsApp
        box_y = cy + 36
        draw.rounded_rectangle((72, box_y, safe_right, box_y + 440), radius=28, fill=WPP_DARK, outline=WPP_GREEN, width=4)
        draw.text((110, box_y + 38), "Encaminhe para quem você gosta:", font=font("sans_bold", 28), fill=WPP_GREEN)

        grupos = [
            "• Grupo da família",
            "• Amigos e vizinhos da sua cidade",
            "• Colegas de trabalho e estudos",
        ]
        gy = box_y + 102
        for g in grupos:
            draw.text((110, gy), g, font=font("sans_bold", 34), fill=WHITE)
            gy += 64

        draw.rounded_rectangle((110, box_y + 322, safe_right - 38, box_y + 402), radius=40, fill=GOLD_BRIGHT)
        draw.text((152, box_y + 341), "brasilconhece.com.br", font=font("sans_bold", 40), fill=EMERALD_DEEP)

    else:  # cta
        y_off = int((1.0 - p) * 28)
        draw.rounded_rectangle((350, 360 + y_off, 730, 505 + y_off), radius=30, fill=EMERALD_MID, outline=GOLD_BRIGHT, width=4)
        draw.text((435, 390 + y_off), "MBC", font=font("serif_bold", 82), fill=GOLD_BRIGHT)

        f_u, l_u, _ = fit_lines(draw, "brasilconhece.com.br", "serif_bold", 66, 48, safe_right - 72, 2)
        cy = 570 + y_off
        for ln in l_u:
            draw.text((72, cy), ln, font=f_u, fill=GOLD_BRIGHT)
            cy += 80

        f_t, l_t, sz_t = fit_lines(draw, cena["texto_tela"], "sans", 36, 28, safe_right - 72, 4)
        cy += 22
        for ln in l_t:
            draw.text((72, cy), ln, font=f_t, fill=WHITE)
            cy += int(sz_t * 1.38)

        draw.rounded_rectangle((72, cy + 40, safe_right, cy + 178), radius=22, fill=(9, 66, 48), outline=WPP_GREEN, width=3)
        draw.text((104, cy + 66), "Compartilhe no WhatsApp · @brasilconhece", font=font("sans_bold", 27), fill=WPP_GREEN)
        draw.text((104, cy + 114), "Portal em constante crescimento · 100% Oficial & Sem Viés", font=font("sans", 22), fill=WHITE)

    draw_subtitle_box(draw, subtitle_text)
    draw_footer_safe(draw, dark_mode)
    return img


def gerar_video_apresentacao(sem_audio: bool = False) -> dict[str, Any]:
    voz = os.environ.get("MBC_REELS_VOICE") or "pt-BR-ThalitaMultilingualNeural"
    speech_key = os.environ.get("AZURE_SPEECH_KEY") or os.environ.get("AZURE_AI_API_KEY") or ""
    speech_region = os.environ.get("AZURE_SPEECH_REGION") or "brazilsouth"
    ffmpeg_exe = find_ffmpeg()

    reels_dir = ROOT / "escritor" / "dados" / "reels"
    social_dir = ROOT / "portal_mbc" / "social"
    reels_dir.mkdir(parents=True, exist_ok=True)
    social_dir.mkdir(parents=True, exist_ok=True)

    out_mp4 = reels_dir / "apresentacao_mbc_portal.mp4"
    poster_jpg = social_dir / "apresentacao_mbc_portal_poster.jpg"
    social_copy_mp4 = social_dir / "apresentacao_mbc_portal.mp4"

    bg_dark = make_gradient(EMERALD_DEEP, EMERALD)
    bg_light = make_gradient(CREAM, (238, 244, 240))

    with tempfile.TemporaryDirectory(prefix="mbc_intro_") as tmp:
        tmp_path = Path(tmp)
        audio_parts: list[Path] = []
        scene_durations: list[float] = []
        tts_usado = False

        for idx, cena in enumerate(CENAS_APRESENTACAO):
            narr = clean_text(cena["narracao"])
            raw_mp3 = tmp_path / f"s_{idx:02d}_raw.mp3"
            pad_mp3 = tmp_path / f"s_{idx:02d}.mp3"
            gerou = False
            if not sem_audio and speech_key and narr:
                gerou = sintetizar_voz_azure(narr, raw_mp3, voz, speech_key, speech_region)
            if gerou:
                tts_usado = True
                pad = 0.45 if idx < len(CENAS_APRESENTACAO) - 1 else 0.85
                aplicar_pausa_audio(ffmpeg_exe, raw_mp3, pad, pad_mp3)
                dur = medir_duracao_audio(ffmpeg_exe, pad_mp3)
            else:
                est = max(4.5, min(11.0, len(narr.split()) / 2.6 + 1.0))
                criar_silencio_mp3(ffmpeg_exe, est, pad_mp3)
                dur = est
            audio_parts.append(pad_mp3)
            scene_durations.append(dur)

        concat_txt = tmp_path / "list.txt"
        concat_txt.write_text("\n".join(f"file '{p.as_posix()}'" for p in audio_parts), encoding="utf-8")
        full_audio = tmp_path / "full.m4a"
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

        # Capa nítida 1080x1920
        poster = render_frame_apresentacao(bg_dark, bg_light, CENAS_APRESENTACAO[0], 0.9, 0.08, "")
        poster.save(poster_jpg, format="JPEG", quality=92, optimize=True)

        total_dur = sum(scene_durations)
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
        for cena, dur in zip(CENAS_APRESENTACAO, scene_durations):
            n_frames = max(1, int(round(dur * FPS)))
            chunks = fatiar_legendas(cena["narracao"])
            n_chunks = max(1, len(chunks))
            last_key: tuple[bool, str] | None = None
            last_bytes: bytes | None = None
            for f_idx in range(n_frames):
                scene_t = f_idx / max(1, n_frames - 1)
                global_t = (elapsed + f_idx / FPS) / max(0.1, total_dur)
                sub_txt = chunks[min(n_chunks - 1, int(scene_t * n_chunks))] if chunks else ""
                # Otimização: após a animação estabilizar, atualiza a cada 4 frames para barra suave sem redesenho redundante
                anim_done = scene_t > 0.72
                key = (anim_done and (f_idx % 4 != 0), sub_txt)
                if anim_done and last_bytes is not None and last_key == (True, sub_txt) and (f_idx % 4 != 0):
                    proc.stdin.write(last_bytes)
                else:
                    frame = render_frame_apresentacao(bg_dark, bg_light, cena, scene_t, global_t, sub_txt)
                    last_bytes = frame.tobytes()
                    last_key = (anim_done, sub_txt)
                    proc.stdin.write(last_bytes)
            elapsed += dur

        proc.stdin.close()
        stderr_out = proc.stderr.read().decode("utf-8", "ignore") if proc.stderr else ""
        ret = proc.wait()
        if ret != 0:
            raise RuntimeError(f"FFmpeg falhou (code={ret}): {stderr_out[-400:]}")

    # Copia também para portal_mbc/social/ para acesso fácil no PC/WhatsApp
    social_copy_mp4.write_bytes(out_mp4.read_bytes())

    size_mb = round(out_mp4.stat().st_size / (1024 * 1024), 2)
    meta = {
        "video_id": "apresentacao_mbc_portal",
        "arquivo_reels": str(out_mp4),
        "arquivo_social": str(social_copy_mp4),
        "poster_jpg": str(poster_jpg),
        "resolucao": f"{W}x{H}",
        "fps": FPS,
        "duracao_seg": round(total_dur, 1),
        "tamanho_mb": size_mb,
        "tts_azure_ativo": tts_usado,
        "voz": voz if tts_usado else "silencio_fallback",
    }
    print(json.dumps(meta, ensure_ascii=False, indent=2))
    return meta


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--sem-audio", action="store_true")
    args = parser.parse_args()
    gerar_video_apresentacao(sem_audio=args.sem_audio)
