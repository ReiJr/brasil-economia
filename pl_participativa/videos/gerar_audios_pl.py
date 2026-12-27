#!/usr/bin/env python3
"""
Gerador de Narração Neural PT-BR Natural — Pilar 5: Propor Lei (PL Participativa MBC)

Gera 4 vídeos explicativos (4 cenas cada = 16 arquivos .mp3 leves) cobrindo os
4 caminhos constitucionais para a população propor leis no Brasil:
  1. ecidadania_senado  — Ideia Legislativa no Senado (e-Cidadania · 20 mil apoios)
  2. clp_camara         — Comissão de Legislação Participativa (Câmara · CLP · 0 assinaturas)
  3. municipal_5pct     — Iniciativa Popular Municipal (Art. 29, XIII CF · 5% da cidade)
  4. federal_1pct       — Iniciativa Popular Federal (Art. 61, §2º CF · 1% Brasil + 5 UFs)

Saída:
  saidas/pl_participativa_web/video/audio/<video_id>/cena_01.mp3 ... cena_04.mp3
  saidas/pl_participativa_web/video/audio/manifest_audio.json
"""

from __future__ import annotations

import asyncio
import json
import re
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
AUDIO_ROOT = ROOT / "saidas" / "pl_participativa_web" / "video" / "audio"

VOICE_PTBR = "pt-BR-ThalitaMultilingualNeural"
RATE = "+2%"

VIDEOS_PL = [
    {
        "id": "ecidadania_senado",
        "titulo": "Caminho 1: Ideia Legislativa → vira SUG no Senado (e-Cidadania)",
        "subtitulo": "O voto decisivo é na IDEIA (20.000 apoios em 4 meses) · Depois vira SUG na CDH",
        "tag": "Via 1 · Ideia → SUG",
        "cor": "emerald",
        "cta_tab": "tab-rastreador",
        "cta_label": "Abrir Rastreador de SUGs →",
        "cenas": [
            {
                "id": "c1",
                "etapa": "1. A IDEIA LEGISLATIVA",
                "titulo": "Tudo começa na Ideia Legislativa — grátis com Gov.br",
                "visual": "ecid_cadastro",
                "destaque": "É na fase da IDEIA que o apoio popular tem efeito obrigatório",
                "narracao": (
                    "O caminho cem por cento digital começa com uma Ideia Legislativa no portal e-Cidadania do Senado. "
                    "Qualquer brasileiro com conta Gov.br cadastra sua ideia de graça, sem papel e sem partido — e é aqui que a votação popular realmente abre a porta."
                ),
            },
            {
                "id": "c2",
                "etapa": "2. 20 MIL APOIOS NA IDEIA",
                "titulo": "Votação decisiva: 20.000 apoios transformam Ideia em SUG",
                "visual": "ecid_meta",
                "destaque": "Sem 20 mil apoios em 4 meses, a Ideia expira · Bateu 20 mil → vira SUG!",
                "narracao": (
                    "Essa é a etapa mais importante: a Ideia precisa atingir vinte mil apoios digitais em até quatro meses. "
                    "Sem essa marca, ela é arquivada. Bateu vinte mil apoios? Ela vira obrigatoriamente uma Sugestão Legislativa, a S U G, dentro do Senado."
                ),
            },
            {
                "id": "c3",
                "etapa": "3. VIROU SUG NA CDH",
                "titulo": "Não confunda: na SUG, a enquete Sim/Não é só termômetro",
                "visual": "ecid_cdh",
                "destaque": "O placar Sim/Não da SUG zera e NÃO é vinculante · Quem vota são os senadores",
                "narracao": (
                    "Atenção para não se confundir: depois que a Ideia bate vinte mil apoios e vira S U G na Comissão de Direitos Humanos, "
                    "o Senado abre uma enquete de Sim ou Não do zero. Esse placar novo é apenas um termômetro político — quem decide a aprovação ali são o relator e os senadores da comissão."
                ),
            },
            {
                "id": "c4",
                "etapa": "4. COBRE PAUTA & RELATOR",
                "titulo": "Depois de virar SUG, o foco muda para cobrar relator e pauta",
                "visual": "ecid_rastreador",
                "destaque": "Mobilize 20 mil na Ideia → depois cobre relator e pauta no Rastreador MBC",
                "narracao": (
                    "Resumo prático: concentre a força de votos na fase da Ideia até bater vinte mil apoios. "
                    "Depois que ela virar S U G, use o Rastreador do Brasil Conhece para acompanhar o relator, ver há quantos dias está parada e cobrar que vá a votação para virar Projeto de Lei."
                ),
            },
        ],
    },
    {
        "id": "clp_camara",
        "titulo": "Caminho 2: Comissão de Legislação Participativa (Câmara · CLP)",
        "subtitulo": "Zero assinaturas individuais · Via associação, ONG, sindicato ou conselho",
        "tag": "Via 2 · Entidades Civis",
        "cor": "blue",
        "cta_tab": "tab-construtor",
        "cta_label": "Montar Minuta no Construtor →",
        "cenas": [
            {
                "id": "c1",
                "etapa": "1. QUEM PODE PROPOR",
                "titulo": "Associações de bairro, ONGs e sindicatos têm canal direto",
                "visual": "clp_entidades",
                "destaque": "Associação registrada (CNPJ) envia proposta direto à Câmara",
                "narracao": (
                    "Se você participa de uma associação de moradores, uma ONG, um sindicato ou um conselho profissional, "
                    "a Câmara dos Deputados tem uma porta exclusiva: a Comissão de Legislação Participativa, a C L P."
                ),
            },
            {
                "id": "c2",
                "etapa": "2. ZERO ASSINATURAS",
                "titulo": "Não exige coletar milhares de assinaturas no papel",
                "visual": "clp_zero",
                "destaque": "Basta ata da entidade, estatuto e minuta bem redigida",
                "narracao": (
                    "A grande vantagem desse caminho é que não exige nenhuma coleta de assinaturas individuais. "
                    "A entidade precisa apenas apresentar seus documentos regulares, a ata aprovando a proposta e o texto da sugestão."
                ),
            },
            {
                "id": "c3",
                "etapa": "3. PARECER E AUDIÊNCIA",
                "titulo": "Um deputado relata e pode convocar audiência pública",
                "visual": "clp_tramite",
                "destaque": "Aprovada na CLP, a sugestão vira PL oficial da comissão",
                "narracao": (
                    "Na C L P, um deputado federal é escolhido como relator e pode chamar a própria entidade para defender a ideia em audiência pública. "
                    "Se a comissão aprovar, a proposta ganha número oficial de Projeto de Lei da Câmara."
                ),
            },
            {
                "id": "c4",
                "etapa": "4. QUALIDADE TÉCNICA",
                "titulo": "Use o Construtor do MBC para evitar rejeição formal",
                "visual": "clp_construtor",
                "destaque": "Padrão LC 95/1998 + checagem de armadilhas constitucionais",
                "narracao": (
                    "Muitas sugestões travam porque chegam com erro constitucional ou texto confuso. "
                    "No nosso Construtor de Minuta, você já estrutura os artigos no padrão da Lei Complementar noventa e cinco e baixa tudo pronto para protocolar."
                ),
            },
        ],
    },
    {
        "id": "municipal_5pct",
        "titulo": "Caminho 3: Iniciativa Popular Municipal (5% da Sua Cidade)",
        "subtitulo": "Art. 29, XIII da Constituição · O caminho constitucional mais viável hoje",
        "tag": "Via 3 · Sua Cidade (5%)",
        "cor": "gold",
        "cta_tab": "tab-calculadora",
        "cta_label": "Calcular 5% da Minha Cidade →",
        "cenas": [
            {
                "id": "c1",
                "etapa": "1. PODER LOCAL REAL",
                "titulo": "Na sua cidade, a população muda leis de verdade",
                "visual": "mun_cidade",
                "destaque": "Arborização, transporte, transparência local e zeladoria",
                "narracao": (
                    "Quer resolver um problema concreto do seu bairro, como arborização, transporte ou transparência da prefeitura? "
                    "O artigo vinte e nove da Constituição garante a Iniciativa Popular Municipal, o caminho de iniciativa popular com maior taxa de sucesso no Brasil."
                ),
            },
            {
                "id": "c2",
                "etapa": "2. A CONTA DOS 5%",
                "titulo": "5% dos eleitores do município + margem de segurança",
                "visual": "mun_conta",
                "destaque": "Use a Calculadora TSE do portal com margem de +15%",
                "narracao": (
                    "A Constituição exige assinaturas de pelo menos cinco por cento do eleitorado do município. "
                    "Em uma cidade de cinquenta mil eleitores, são duas mil e quinhentas assinaturas — recomendando sempre quinze por cento extras para cobrir rasuras."
                ),
            },
            {
                "id": "c3",
                "etapa": "3. FOLHA A4 + LGPD",
                "titulo": "Coleta presencial segura sem expor CPF na internet",
                "visual": "mun_folha",
                "destaque": "Imprima a Folha Oficial A4 gerada 100% no seu navegador",
                "narracao": (
                    "A coleta municipal geralmente exige assinatura física com nome completo e título de eleitor conferidos pela Câmara Municipal. "
                    "Aqui no portal, você gera e imprime a Folha Oficial A4 com os campos certos, sem nunca enviar dados pessoais pela internet."
                ),
            },
            {
                "id": "c4",
                "etapa": "4. PROTOCOLO E TRIBUNA",
                "titulo": "Protocolou na Câmara dos Vereadores? Ocupe a Tribuna Livre",
                "visual": "mun_camara",
                "destaque": "Lei Orgânica local obriga leitura e tramitação na Câmara",
                "narracao": (
                    "Depois de protocolar as listas na Câmara dos Vereadores, acompanhe a comissão de justiça e peça espaço na Tribuna Livre. "
                    "Pressão cidadã organizada no município transforma minutas em leis reais muito mais rápido."
                ),
            },
        ],
    },
    {
        "id": "federal_1pct",
        "titulo": "Caminho 4: Iniciativa Popular Federal (1% do Brasil + 5 Estados)",
        "subtitulo": "Art. 61, § 2º da Constituição · ~1,59 milhão de assinaturas + 0,3% em 5 UFs",
        "tag": "Via 4 · Mobilização Nacional",
        "cor": "purple",
        "cta_tab": "tab-calculadora",
        "cta_label": "Ver Piso dos 27 Estados (TSE) →",
        "cenas": [
            {
                "id": "c1",
                "etapa": "1. A REGRA CONSTITUCIONAL",
                "titulo": "1% do eleitorado nacional distribuído em 5 estados",
                "visual": "fed_regra",
                "destaque": "~1,59 milhão de eleitores + mínimo 0,3% em 5 UFs diferentes",
                "narracao": (
                    "A Iniciativa Popular Federal, prevista no artigo sessenta e um da Constituição, é a via mais famosa — e também a mais exigente. "
                    "Ela pede um por cento de todo o eleitorado brasileiro, cerca de um milhão e seiscentas mil assinaturas, espalhadas em pelo menos cinco estados."
                ),
            },
            {
                "id": "c2",
                "etapa": "2. LEIS QUE VENCERAM",
                "titulo": "4 grandes leis brasileiras nasceram dessa mobilização",
                "visual": "fed_historia",
                "destaque": "Crimes Hediondos, Compra de Votos, FNHIS e Lei da Ficha Limpa",
                "narracao": (
                    "Desde mil novecentos e oitenta e oito, apenas quatro grandes projetos chegaram a virar lei federal por esse caminho: "
                    "Crimes Hediondos, Combate à Compra de Votos, Fundo de Habitação Popular e a famosa Lei da Ficha Limpa."
                ),
            },
            {
                "id": "c3",
                "etapa": "3. ATALHO ESTRATÉGICO",
                "titulo": "Como movimentos modernos aceleram a tramitação",
                "visual": "fed_estrategia",
                "destaque": "Combine abaixo-assinado + e-Cidadania + apoio de parlamentares",
                "narracao": (
                    "Como a conferência manual de mais de um milhão de fichas físicas é lenta na Câmara, os movimentos vencedores sempre combinam a mobilização popular com pressão digital "
                    "e pedem que deputados ou senadores também endossem o texto para acelerar o protocolo."
                ),
            },
            {
                "id": "c4",
                "etapa": "4. ARMADILHAS LEGAIS",
                "titulo": "Evite os 2 erros que derrubam uma PL na primeira comissão",
                "visual": "fed_armadilhas",
                "destaque": "Tema único (Lei 9.709/98) e zero invasão do Art. 61 §1º CF",
                "narracao": (
                    "Antes de começar qualquer campanha, cuide de duas regras: a lei popular precisa tratar de um único assunto claro, "
                    "e não pode invadir temas privativos do Presidente, como criar ministérios ou fixar salários de servidores. Nosso Construtor checa tudo isso para você."
                ),
            },
        ],
    },
]


def dividir_frases(texto: str) -> list[str]:
    partes = [p.strip() for p in re.split(r"(?<=[.!?])\s+", texto.strip()) if p.strip()]
    if len(partes) <= 1 and len(texto) > 110:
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
    manifest: dict = {
        "_meta": {
            "voz": VOICE_PTBR,
            "formato": "audio/mpeg",
            "gerador": "pl_participativa/videos/gerar_audios_pl.py",
        },
        "videos": {},
    }

    total_bytes = 0
    for vid in VIDEOS_PL:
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
                    "etapa": cena["etapa"],
                    "titulo": cena["titulo"],
                    "visual": cena["visual"],
                    "destaque": cena["destaque"],
                    "narracao": cena["narracao"],
                    "audio_rel": rel_url,
                    "duracao_seg": dur,
                    "bytes": sz,
                    "cues": cues,
                }
            )
            print(f"OK: {rel_url} ({dur:.2f}s · {sz // 1024} KB)")

        manifest["videos"][vid_id] = {
            "id": vid_id,
            "titulo": vid["titulo"],
            "subtitulo": vid["subtitulo"],
            "tag": vid["tag"],
            "cor": vid["cor"],
            "cta_tab": vid["cta_tab"],
            "cta_label": vid["cta_label"],
            "duracao_total_seg": round(dur_video, 1),
            "cenas": cenas_meta,
        }

    AUDIO_ROOT.mkdir(parents=True, exist_ok=True)
    out_manifest = AUDIO_ROOT / "manifest_audio.json"
    out_manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nManifesto salvo em {out_manifest} ({total_bytes / 1024:.1f} KB totais em 16 cenas).")


if __name__ == "__main__":
    asyncio.run(main())
