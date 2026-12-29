# -*- coding: utf-8 -*-
"""
Estudo 11 v2 — Geração da Narração Neural (pt-BR-ThalitaMultilingualNeural)
e legendas sincronizadas (.vtt e .srt) por cena para os vídeos Desktop (16:9) e Mobile (9:16).
"""
import asyncio
import json
import os
import subprocess
import edge_tts
import imageio_ffmpeg

BASE_DIR = r"c:\Users\reina\brasil_economia\estudos\11_alternativas_reducao_divida_pib_sem_cortar_selic\video_build"
MIDIA_DIR = r"c:\Users\reina\brasil_economia\saidas\simulador_web\midia"
os.makedirs(BASE_DIR, exist_ok=True)
os.makedirs(MIDIA_DIR, exist_ok=True)

VOICE = "pt-BR-ThalitaMultilingualNeural"
RATE = "+4%"

CENAS = [
    {
        "id": "cena01_gancho",
        "titulo": "Dívida de 83,7% do PIB — dá para baixar sem cortar a Selic no grito?",
        "fala": (
            "A dívida bruta do Brasil chegou a oitenta e três vírgula sete por cento do PIB, "
            "e só a conta de juros consome quase nove por cento do PIB por ano. "
            "Mas com os juros dos Estados Unidos altos em quatro vírgula setenta e cinco por cento, "
            "dá para conter essa dívida sem cortar a Selic na canetada?"
        ),
    },
    {
        "id": "cena02_risco_fiscal",
        "titulo": "O que 114 regressões reais provam sobre o 'Risco Fiscal'",
        "fala": (
            "Antes de qualquer teoria, olhamos os dados reais do Brasil e de dezesseis países. "
            "Primeiro fato: gerar superávit não derruba a Selic sozinho — o efeito na taxa curta é estatisticamente zero. "
            "Segundo fato: o risco fiscal aparece sim, mas na curva longa de dez anos e no dólar, "
            "porque nossa moeda é periférica e a conta de capitais é aberta."
        ),
    },
    {
        "id": "cena03_armadilhas",
        "titulo": "Os 2 atalhos que NÃO funcionam no Brasil",
        "fala": (
            "E dois atalhos muito falados falham no Brasil. "
            "Trocar compromissadas do Banco Central por DVR reduz a dívida bruta no papel, "
            "mas economiza zero reais de juros. "
            "E tentar derreter a dívida com inflação explode tudo: "
            "quase setenta e oito por cento da nossa dívida reajusta automaticamente pela Selic ou pelo IPCA."
        ),
    },
    {
        "id": "cena04_rotas_reais",
        "titulo": "Como outros países realmente derrubaram a dívida",
        "fala": (
            "Na história de vinte e quatro países, emergentes como Índia, Indonésia e Polônia "
            "derrubaram a dívida em vinte e seis pontos crescendo mais de cinco por cento ao ano "
            "com investimento alto e juro real baixo. "
            "O Brasil de dois mil e dois a dois mil e treze fez o triplo de superávit, "
            "mas caiu menos porque carregou o maior juro real da amostra."
        ),
    },
    {
        "id": "cena05_alavancas",
        "titulo": "As alavancas que funcionam de verdade na realidade material",
        "fala": (
            "Tirando o viés de que superávit baixa a Selic por mágica, "
            "nenhuma medida isolada estabiliza a dívida sozinha com o Fed alto. "
            "O que funciona é combinar cinco frentes reais: "
            "quebrar o Resíduo Brasil, reformar a arquitetura monetária com crédito produtivo para gargalos, "
            "crescer com Reforma Tributária e obras, cortar renúncias do topo com justiça tributária, "
            "e sair gradualmente das LFTs com escudo externo para o dólar."
        ),
    },
    {
        "id": "cena06_placar",
        "titulo": "Placar 2036 sem mágica: Ortodoxo × Heterodoxo × Convergente",
        "fala": (
            "No placar de dois mil e trinta e seis nos dados reais sem mágica: "
            "o pacote só ortodoxo leva a dívida bruta a noventa e sete por cento, crescendo pouco. "
            "O pacote heterodoxo estrutural entrega a mesma dívida, mas com três vezes mais PIB "
            "e quatro vezes mais renda para os quarenta por cento mais pobres. "
            "Já o pacto convergente é o único que estabiliza a dívida perto de oitenta e quatro por cento "
            "com PIB quinze por cento maior e renda da base subindo dezoito por cento."
        ),
    },
    {
        "id": "cena07_cta",
        "titulo": "Explore as 9 hipóteses e os estudos conectados",
        "fala": (
            "A saída não é um dogma único, mas um combo produtivo e financeiro feito sob medida para o Brasil. "
            "Explore agora cada uma das nove hipóteses aqui embaixo e navegue pelos estudos conectados no portal."
        ),
    },
]


def get_duration_sec(mp3_path: str) -> float:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    res = subprocess.run(
        [ffmpeg, "-i", mp3_path],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    for line in res.stderr.splitlines():
        if "Duration:" in line:
            t_str = line.split("Duration:")[1].split(",")[0].strip()
            h, m, s = t_str.split(":")
            return int(h) * 3600 + int(m) * 60 + float(s)
    raise RuntimeError(f"Nao foi possivel ler duracao de {mp3_path}")


def fmt_vtt(sec: float) -> str:
    ms = int(round(sec * 1000))
    h = ms // 3600000
    ms %= 3600000
    m = ms // 60000
    ms %= 60000
    s = ms // 1000
    ms %= 1000
    return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"


def fmt_srt(sec: float) -> str:
    return fmt_vtt(sec).replace(".", ",")


async def main():
    meta = []
    cur = 0.0
    vtt_lines = ["WEBVTT", ""]
    srt_lines = []
    concat_files = []

    for idx, cena in enumerate(CENAS, start=1):
        mp3_path = os.path.join(BASE_DIR, f"{cena['id']}.mp3")
        comm = edge_tts.Communicate(cena["fala"], VOICE, rate=RATE)
        await comm.save(mp3_path)
        dur = get_duration_sec(mp3_path)
        pad = 0.45  # pequena respiracao editorial entre cenas
        start_t = cur
        end_t = cur + dur
        meta.append({
            "idx": idx,
            "id": cena["id"],
            "titulo": cena["titulo"],
            "fala": cena["fala"],
            "mp3": mp3_path,
            "audio_dur": round(dur, 3),
            "scene_dur": round(dur + pad, 3),
            "start": round(start_t, 3),
            "end": round(end_t, 3),
        })
        # Quebrar legenda em frases legiveis dentro da cena
        frases = [f.strip() for f in cena["fala"].replace(" — ", ". ").split(". ") if f.strip()]
        total_chars = sum(len(f) for f in frases)
        t_f = start_t
        for f_txt in frases:
            f_dur = dur * (len(f_txt) / max(1, total_chars))
            f_end = min(end_t, t_f + f_dur)
            clean_txt = f_txt if f_txt.endswith((".", "?", "!")) else f_txt + "."
            vtt_lines.append(f"{fmt_vtt(t_f)} --> {fmt_vtt(f_end)}")
            vtt_lines.append(clean_txt)
            vtt_lines.append("")
            srt_idx = len(srt_lines) // 4 + 1
            srt_lines.extend([str(srt_idx), f"{fmt_srt(t_f)} --> {fmt_srt(f_end)}", clean_txt, ""])
            t_f = f_end

        cur += dur + pad
        concat_files.append((mp3_path, dur + pad))

    # Montar faixa de audio unica com silencio exato de 0.45s entre cenas
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    wav_list = os.path.join(BASE_DIR, "concat_audio.txt")
    padded_wavs = []
    for i, (mp3_p, target_d) in enumerate(concat_files):
        wav_p = os.path.join(BASE_DIR, f"scene_{i+1:02d}.wav")
        subprocess.run(
            [
                ffmpeg, "-y", "-i", mp3_p,
                "-af", f"apad=whole_dur={target_d:.3f}",
                "-ar", "44100", "-ac", "2",
                wav_p,
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        padded_wavs.append(wav_p)

    with open(wav_list, "w", encoding="utf-8") as f:
        for wp in padded_wavs:
            safe_wp = wp.replace("\\", "/")
            f.write(f"file '{safe_wp}'\n")

    master_audio = os.path.join(BASE_DIR, "narracao_estudo11_master.m4a")
    subprocess.run(
        [
            ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", wav_list,
            "-c:a", "aac", "-b:a", "128k",
            master_audio,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    vtt_path = os.path.join(MIDIA_DIR, "legendas_estudo11_divida.vtt")
    srt_path = os.path.join(MIDIA_DIR, "legendas_estudo11_divida.srt")
    with open(vtt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(vtt_lines))
    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(srt_lines))

    meta_path = os.path.join(BASE_DIR, "cenas_audio_meta.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump({"total_dur": round(cur, 3), "master_audio": master_audio, "cenas": meta}, f, ensure_ascii=False, indent=2)

    print(f"OK! Duracao total: {cur:.2f}s | Master: {master_audio} | VTT: {vtt_path}")


if __name__ == "__main__":
    asyncio.run(main())
