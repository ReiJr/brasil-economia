#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Localiza via FachadaWSSGS o codigo EXATO das series de Operacoes Compromissadas do BCB
na DBGG (R$ mi e % PIB) e baixa a serie completa 2001-2026.
"""
from __future__ import annotations

import json
import re
import ssl
import urllib.request
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[3]
RAW_DIR = ROOT / "dados" / "raw" / "estudo09_v2"
PROC_DIR = ROOT / "dados" / "processed"
HEADERS = {"User-Agent": "Mozilla/5.0 (BrasilEconomia-Audit/1.0)"}


def get_sgs_meta(cod: int) -> dict | None:
    soap = f"""<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://publico.ws.casosdeuso.sgs.pec.bcb.gov.br">
  <soapenv:Header/>
  <soapenv:Body><ser:getUltimoValorVO><in0>{cod}</in0></ser:getUltimoValorVO></soapenv:Body>
</soapenv:Envelope>"""
    req = urllib.request.Request(
        "https://www3.bcb.gov.br/wssgs/services/FachadaWSSGS",
        data=soap.encode("utf-8"),
        headers={"Content-Type": "text/xml; charset=utf-8", "SOAPAction": "", "User-Agent": HEADERS["User-Agent"]},
    )
    ctx = ssl.create_default_context()
    try:
        with urllib.request.urlopen(req, timeout=8, context=ctx) as r:
            xml_txt = r.read().decode("utf-8", errors="replace")
        def tag(name):
            m = re.search(rf"<{name}[^>]*>(.*?)</{name}>", xml_txt, re.S)
            return m.group(1).strip() if m else ""
        nome = tag("nomeCompleto")
        if not nome:
            return None
        # decodifica entidades HTML numericas
        import html as html_lib
        return {
            "codigo": cod,
            "nome": html_lib.unescape(nome),
            "unidade": html_lib.unescape(tag("unidadePadrao")),
            "valor": tag("svalor"),
        }
    except Exception:
        return None


def baixar_sgs_json(cod: int) -> pd.DataFrame:
    frames = []
    ctx = ssl.create_default_context()
    for a1, a2 in [(2001, 2008), (2009, 2016), (2017, 2024), (2025, 2026)]:
        u = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial=01/01/{a1}&dataFinal=31/12/{a2}"
        try:
            req = urllib.request.Request(u, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=20, context=ctx) as r:
                rows = json.loads(r.read().decode("utf-8"))
            if rows:
                frames.append(pd.DataFrame(rows))
        except Exception:
            pass
    if not frames:
        return pd.DataFrame()
    df = pd.concat(frames, ignore_index=True).drop_duplicates(subset=["data"])
    df["data"] = pd.to_datetime(df["data"], format="%d/%m/%Y", errors="coerce")
    df["valor"] = pd.to_numeric(df["valor"], errors="coerce")
    return df.dropna().sort_values("data").reset_index(drop=True)


def main() -> None:
    # Codigos da tabela de DBGG (metodologia 2008) no BCB SGS ficam logo apos 13762 (13764..13825) e em 4536..4560 / 10615..10660 / 1838..1845
    candidatos = (
        list(range(13764, 13805))
        + [4516, 4517, 4518, 4519, 4520, 4536, 4537, 4538, 4539, 4540, 4541, 4542, 4543, 4544, 4545]
        + [20615, 20616, 20617, 20618, 20619, 20620, 27812, 27813, 27815]
    )
    achados = []
    for c in candidatos:
        m = get_sgs_meta(c)
        if m:
            nl = m["nome"].lower()
            if any(k in nl for k in ["compromissad", "mercado aberto", "banco central", "bruta", "mobili"]):
                achados.append(m)
                print(f"  SGS {c:5d} | {m['unidade']:14s} | val={m['valor']:>12s} | {m['nome']}")

    (RAW_DIR / "bcb_compromissadas_descobertas.json").write_text(
        json.dumps(achados, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Baixar todas as series cujo nome contenha "compromissad" (ou 4516/4514/4515 se DLSP BC interna)
    to_dl = [m["codigo"] for m in achados if "compromissad" in m["nome"].lower()]
    # Tambem baixar 4514 e 4515 (para DLSP Interna BC % PIB = 4514 - 4515)
    for extra in [4514, 4515, 4516]:
        if extra not in to_dl:
            to_dl.append(extra)
    print("\nBaixando series confirmadas:", to_dl)
    for c in to_dl:
        df = baixar_sgs_json(c)
        if not df.empty:
            df.to_csv(RAW_DIR / f"bcb_sgs_{c}.csv", index=False)
            print(f"  OK SGS {c}: {len(df)} meses ({str(df['data'].min())[:10]}..{str(df['data'].max())[:10]}), ult={df.iloc[-1]['valor']}")


if __name__ == "__main__":
    main()
