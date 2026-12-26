#!/usr/bin/env python3
"""
Gerador de Narração Neural PT-BR Natural — Pilar Meio Ambiente (MBC)

Gera arquivos .mp3 leves e naturais (Microsoft Neural Voice pt-BR-ThalitaMultilingualNeural)
para cada cena dos 3 vídeos explicativos do Pilar Meio Ambiente, junto com um
manifesto JSON contendo durações reais e marcas de frase para legendas sincronizadas.

Saída:
  saidas/meio_ambiente_web/video/audio/<video_id>/cena_01.mp3 ... cena_05.mp3
  saidas/meio_ambiente_web/video/audio/manifest_audio.json
"""

from __future__ import annotations

import asyncio
import json
import re
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
CONTEUDO_JSON = ROOT / "meio_ambiente" / "dados" / "processed" / "conteudo_ambiental.json"
AUDIO_ROOT = ROOT / "saidas" / "meio_ambiente_web" / "video" / "audio"

VOICE_PTBR = "pt-BR-ThalitaMultilingualNeural"
RATE = "+2%"


def dividir_frases(texto: str) -> list[str]:
    partes = [p.strip() for p in re.split(r"(?<=[.!?])\s+", texto.strip()) if p.strip()]
    if len(partes) <= 1 and len(texto) > 110:
        # Divide em cláusulas se for uma frase longa
        partes = [p.strip() for p in re.split(r"(?<=[,:;])\s+", texto.strip()) if p.strip()]
    return partes or [texto.strip()]


async def sintetizar_cena(texto: str, out_mp3: Path) -> tuple[float, list[dict]]:
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    comm = edge_tts.Communicate(texto, VOICE_PTBR, rate=RATE)
    words: list[tuple[float, float, str]] = []
    audio_chunks = bytearray()

    async for chunk in comm.stream():
        ctype = chunk.get("type")
        if ctype == "audio":
            audio_chunks.extend(chunk["data"])
        elif ctype == "WordBoundary":
            ini = chunk["offset"] / 10_000_000.0
            dur = chunk["duration"] / 10_000_000.0
            words.append((ini, ini + dur, chunk.get("text", "")))

    out_mp3.write_bytes(bytes(audio_chunks))
    duracao_total = round(words[-1][1] + 0.35, 2) if words else round(max(4.0, len(texto) / 14.5), 2)

    # Construir cues de legenda por frase com base proporcional ou WordBoundary
    frases = dividir_frases(texto)
    total_chars = max(1, sum(len(f) for f in frases))
    cues: list[dict] = []
    t_acc = 0.0
    for idx, fr in enumerate(frases):
        f_dur = (len(fr) / total_chars) * duracao_total
        t_fim = duracao_total if idx == len(frases) - 1 else round(t_acc + f_dur, 2)
        cues.append({"ini": round(t_acc, 2), "fim": t_fim, "texto": fr})
        t_acc = t_fim

    return duracao_total, cues


async def main() -> None:
    dados = json.loads(CONTEUDO_JSON.read_text(encoding="utf-8"))
    videos = [
        dados["el_nino"]["video"],
        dados["plantio_sp"]["video"],
        dados["boletim_plantio_sp"]["video"],
    ]

    manifest: dict[str, dict] = {
        "_meta": {
            "voz": VOICE_PTBR,
            "formato": "audio/mpeg",
            "gerador": "meio_ambiente/videos/gerar_audios_neurais.py",
        },
        "videos": {},
    }

    total_bytes = 0
    for vid in videos:
        vid_id = vid["id"]
        vid_dir = AUDIO_ROOT / vid_id
        cenas_meta = []
        dur_video = 0.0

        for idx, cena in enumerate(vid["cenas"], start=1):
            fname = f"cena_{idx:02d}.mp3"
            out_path = vid_dir / fname
            dur, cues = await sintetizar_cena(cena["narracao"], out_path)
            sz = out_path.stat().st_size
            total_bytes += sz
            dur_video += dur
            rel_url = f"video/audio/{vid_id}/{fname}"
            cenas_meta.append(
                {
                    "id": cena["id"],
                    "audio_rel": rel_url,
                    "duracao_seg": dur,
                    "bytes": sz,
                    "cues": cues,
                }
            )
            print(f"OK: {rel_url} ({dur:.2f}s · {sz // 1024} KB)")

        manifest["videos"][vid_id] = {
            "duracao_total_seg": round(dur_video, 1),
            "cenas": cenas_meta,
        }

    AUDIO_ROOT.mkdir(parents=True, exist_ok=True)
    manifest_path = AUDIO_ROOT / "manifest_audio.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nCONCLUÍDO: 15 áudios neurais gerados ({total_bytes / 1024:.0f} KB total) -> {manifest_path}")


if __name__ == "__main__":
    asyncio.run(main())
