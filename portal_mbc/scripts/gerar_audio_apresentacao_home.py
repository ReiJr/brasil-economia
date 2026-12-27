#!/usr/bin/env python3
"""
Gerador de Narração Neural PT-BR — Vídeo de Canto de Apresentação do Portal MBC (5 Pilares)

Gera 6 cenas leves em .mp3 (pt-BR-ThalitaMultilingualNeural) + manifesto JSON para o
player flutuante não-intrusivo da página inicial (https://brasilconhece.com.br/).

Saída:
  portal_mbc/web/video/audio/apresentacao_mbc/cena_01.mp3 ... cena_06.mp3
  portal_mbc/web/video/audio/manifest_home_video.json
"""

from __future__ import annotations

import asyncio
import json
import re
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
AUDIO_ROOT = ROOT / "portal_mbc" / "web" / "video" / "audio"

VOICE_PTBR = "pt-BR-ThalitaMultilingualNeural"
RATE = "+3%"

CENAS_HOME = [
    {
        "id": "boas_vindas",
        "etapa": "1/6 · O PORTAL MBC",
        "titulo": "Dados oficiais do Brasil em 1 lugar, sem partido",
        "visual": "home_intro",
        "cta_href": "quem-somos/index.html",
        "cta_label": "Conhecer o Movimento →",
        "narracao": (
            "Bem-vindo ao Movimento Brasil Conhece! Um portal gratuito, aberto e apartidário "
            "para você acompanhar Economia, Emendas, Congresso, Meio Ambiente e como Propor Leis, sempre direto da fonte oficial."
        ),
    },
    {
        "id": "pilar_economia",
        "etapa": "2/6 · ECONOMIA",
        "titulo": "Simulador até 2036, 9 Estudos e 52 termos sem economês",
        "visual": "home_eco",
        "cta_href": "economia/index.html",
        "cta_label": "Abrir Economia →",
        "narracao": (
            "Em Economia, você simula o futuro do Brasil até dois mil e trinta e seis vendo as escolas ortodoxa e heterodoxa lado a lado, "
            "consulta o Banco Central, a nova equipe econômica e cinquenta e dois termos explicados sem economês."
        ),
    },
    {
        "id": "pilar_emendas",
        "etapa": "3/6 · EMENDAS (27 UFs)",
        "titulo": "Veja quanto sua cidade recebeu e gere pedidos LAI",
        "visual": "home_eme",
        "cta_href": "emendas/index.html",
        "cta_label": "Abrir Radar de Emendas →",
        "narracao": (
            "No Radar de Emendas, você busca seu estado ou sua cidade nos vinte e sete estados, vê o tipo de emenda e os valores empenhados, "
            "e gera em um clique uma minuta pronta da Lei de Acesso à Informação quando falta dado público."
        ),
    },
    {
        "id": "pilar_congresso",
        "etapa": "4/6 · CONGRESSO",
        "titulo": "Como seu deputado votou × para onde mandou emendas",
        "visual": "home_cong",
        "cta_href": "congresso/index.html",
        "cta_label": "Abrir Congresso →",
        "narracao": (
            "Em Congresso, você acompanha votações nominais da Câmara e do Senado em linguagem clara "
            "e cruza como cada parlamentar votou com os recursos que ele destinou."
        ),
    },
    {
        "id": "pilar_ambiente",
        "etapa": "5/6 · MEIO AMBIENTE",
        "titulo": "8 Mitos & Verdades, El Niño e Plano de Plantio",
        "visual": "home_amb",
        "cta_href": "meio_ambiente/index.html",
        "cta_label": "Abrir Meio Ambiente →",
        "narracao": (
            "Em Meio Ambiente, derrubamos oito mitos com números reais do IBGE, INPE e ANA, "
            "e explicamos em vídeo o El Niño e como cobrar arborização urbana na sua cidade."
        ),
    },
    {
        "id": "pilar_propor_lei",
        "etapa": "6/6 · PROPOR LEI",
        "titulo": "4 caminhos, 76 SUGs do Senado e Construtor de PL",
        "visual": "home_pl",
        "cta_href": "pl_participativa/index.html",
        "cta_label": "Abrir Propor Lei →",
        "narracao": (
            "E no novo pilar Propor Lei, você descobre os quatro caminhos constitucionais, monitora sugestões populares no Senado, "
            "monta sua minuta de projeto de lei e calcula quantas assinaturas precisa pelo T S E. Explore à vontade!"
        ),
    },
]


def dividir_frases(texto: str) -> list[str]:
    partes = [p.strip() for p in re.split(r"(?<=[.!?])\s+", texto.strip()) if p.strip()]
    return partes or [texto.strip()]


async def sintetizar(texto: str, out_mp3: Path) -> tuple[float, list[dict]]:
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
    duracao = round(words[-1][1] + 0.3, 2) if words else round(max(4.0, len(texto) / 14.5), 2)
    frases = dividir_frases(texto)
    total_chars = max(1, sum(len(f) for f in frases))
    cues = []
    t_acc = 0.0
    for i, fr in enumerate(frases):
        f_dur = (len(fr) / total_chars) * duracao
        t_fim = duracao if i == len(frases) - 1 else round(t_acc + f_dur, 2)
        cues.append({"ini": round(t_acc, 2), "fim": t_fim, "texto": fr})
        t_acc = t_fim
    return duracao, cues


async def main() -> None:
    vid_dir = AUDIO_ROOT / "apresentacao_mbc"
    cenas_out = []
    total_dur = 0.0
    total_bytes = 0

    for idx, c in enumerate(CENAS_HOME, start=1):
        fname = f"cena_{idx:02d}.mp3"
        out_path = vid_dir / fname
        dur, cues = await sintetizar(c["narracao"], out_path)
        sz = out_path.stat().st_size
        total_dur += dur
        total_bytes += sz
        rel = f"video/audio/apresentacao_mbc/{fname}"
        cenas_out.append({**c, "audio_rel": rel, "duracao_seg": dur, "bytes": sz, "cues": cues})
        print(f"OK: {rel} ({dur:.2f}s · {sz // 1024} KB)")

    manifest = {
        "_meta": {
            "voz": VOICE_PTBR,
            "formato": "audio/mpeg",
            "gerador": "portal_mbc/scripts/gerar_audio_apresentacao_home.py",
        },
        "id": "apresentacao_mbc",
        "titulo": "Conheça o Portal Brasil Conhece (5 Pilares em 1 min)",
        "duracao_total_seg": round(total_dur, 1),
        "cenas": cenas_out,
    }
    AUDIO_ROOT.mkdir(parents=True, exist_ok=True)
    out_json = AUDIO_ROOT / "manifest_home_video.json"
    out_json.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nManifesto Home salvo em {out_json} ({total_dur:.1f}s · {total_bytes / 1024:.1f} KB totais).")


if __name__ == "__main__":
    asyncio.run(main())
