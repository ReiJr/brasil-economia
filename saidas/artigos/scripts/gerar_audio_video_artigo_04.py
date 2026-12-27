#!/usr/bin/env python3
"""
Sintetiza a narração em voz neural PT-BR (edge-tts) para as 6 cenas do vídeo
do Artigo 04: "A China Não Emite Dívida Porque Poupa 45%? Checagem China × Brasil".
"""
from __future__ import annotations

import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parents[3]
VID_DIR = ROOT / "saidas" / "artigos" / "videos_artigo_04"
AUD_DIR = VID_DIR / "audio"
AUD_DIR.mkdir(parents=True, exist_ok=True)

CENAS = [
    {
        "id": "cena_01_gancho",
        "tipo": "gancho",
        "badge": "CHECAGEM FACTUAL · CHINA × BRASIL",
        "titulo": "A China NÃO emite dívida porque poupa 45%?",
        "subtitulo": "Testamos 4 afirmações virais com dados oficiais do FMI, Banco Mundial, BCB e Fitch.",
        "narracao": "Circulou nas redes que a China não precisa emitir dívida porque poupa quarenta e cinco por cento do PIB. Será verdade? Cruzamos os dados oficiais do FMI e do Banco Mundial e o resultado surpreende.",
    },
    {
        "id": "cena_02_divida",
        "tipo": "divida",
        "badge": "AFIRMAÇÃO 1 · FALSO",
        "titulo": "A China já deve MAIS que o Brasil na base do FMI",
        "subtitulo": "Em 2024–2026, Pequim emitiu trilhões em títulos ultra-longos e bônus locais — e o déficit nominal em 2025 foi idêntico ao brasileiro (~8,5% PIB).",
        "narracao": "Primeiro fato: dizer que a China não emite dívida é falso. Na mesma régua do FMI, a dívida pública chinesa saltou para noventa e seis por cento do PIB em dois mil e vinte e cinco — já acima dos noventa e dois por cento do Brasil — e passa de cento e vinte e cinco por cento com veículos locais.",
    },
    {
        "id": "cena_03_juros",
        "tipo": "juros",
        "badge": "O VERDADEIRO ABISMO",
        "titulo": "Mesmo déficit (~8,5%), juros completamente opostos",
        "subtitulo": "A China paga ~1% do PIB em juros (título de 10 anos a 1,54%); o Brasil transfere até 9% do PIB em juros (título longo a 14,5%).",
        "narracao": "Então qual é a diferença real? Em dois mil e vinte e cinco, os dois países tiveram quase o mesmo déficit nominal, perto de oito vírgula cinco por cento do PIB. Mas a China gasta menos de um por cento do PIB com juros, enquanto o Brasil transfere quase nove por cento.",
    },
    {
        "id": "cena_04_poupanca",
        "tipo": "poupanca",
        "badge": "AFIRMAÇÃO 2 · CAUSALIDADE INVERTIDA",
        "titulo": "Poupança de 43% é espelho de crédito alto e consumo baixo",
        "subtitulo": "Crédito privado chinês é 194% do PIB (2,6x o Brasil). E poupar 43% custou comprimir o consumo das famílias a apenas 40% do PIB.",
        "narracao": "E a poupança chinesa de quarenta e três por cento? Ela não substituiu crédito nem dívida: o crédito privado na China é de cento e noventa e quatro por cento do PIB. Poupar tanto é o espelho de investir muito e comprimir o consumo das famílias a só quarenta por cento do PIB, contra sessenta e três por cento no Brasil.",
    },
    {
        "id": "cena_05_reservas_rating",
        "tipo": "reservas_rating",
        "badge": "AFIRMAÇÕES 3 E 4 · ESCALA E IRONIA",
        "titulo": "Reservas em % do PIB são parecidas — e a Fitch cortou a China",
        "subtitulo": "Dividindo pelo PIB, reservas são 19,5% (China) vs. 16,9% (Brasil). E a Fitch rebaixou a China para nota A em abril de 2025 justamente pelo avanço da dívida!",
        "narracao": "Nas reservas, comparar três vírgula quatro trilhões com trezentos e sessenta bilhões sem dividir pelo PIB cria ilusão de escala: em proporção do PIB, são dezenove vírgula cinco contra dezesseis vírgula nove por cento. E a ironia final: a Fitch cortou a nota chinesa para A justamente pelo avanço dos déficits e da dívida.",
    },
    {
        "id": "cena_06_cta",
        "tipo": "cta",
        "badge": "LIÇÃO PARA O BRASIL · MBC",
        "titulo": "O nó brasileiro não é 'falta de cofrinho'",
        "subtitulo": "É derrubar juros reais, reconstruir a indústria (11,8% vs. 24,7%) e financiar investimento produtivo sem ignorar inflação e contas externas.",
        "narracao": "A lição é clara: o Brasil não precisa achatar o consumo popular, mas sair da armadilha dos juros extremos e voltar a investir em indústria e produtividade. Leia o artigo completo com todos os gráficos e fontes no Movimento Brasil Conhece.",
    },
]

VOZES = [
    "pt-BR-ThalitaMultilingualNeural",
    "pt-BR-FranciscaNeural",
    "pt-BR-AntonioNeural",
]


async def synth_one(texto: str, out_path: Path) -> str:
    last_err = None
    for voz in VOZES:
        try:
            comm = edge_tts.Communicate(texto, voice=voz, rate="+6%")
            await comm.save(str(out_path))
            if out_path.exists() and out_path.stat().st_size > 1500:
                return voz
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"Falha ao sintetizar {out_path.name}: {last_err}")


async def main_async() -> None:
    meta = []
    for idx, c in enumerate(CENAS):
        out_mp3 = AUD_DIR / f"{c['id']}.mp3"
        voz_ok = await synth_one(c["narracao"], out_mp3)
        print(f"OK [{idx+1}/{len(CENAS)}] {out_mp3.name} ({out_mp3.stat().st_size/1024:.1f} KB · {voz_ok})")
        meta.append({**c, "audio_file": str(out_mp3), "voz": voz_ok})
    (VID_DIR / "cenas_manifest.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Manifesto salvo em:", VID_DIR / "cenas_manifest.json")


if __name__ == "__main__":
    asyncio.run(main_async())
