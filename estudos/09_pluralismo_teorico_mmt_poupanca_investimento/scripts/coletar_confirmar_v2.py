#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Consulta metadados oficiais via FachadaWSSGS (SOAP oficial do BCB) para confirmar
o nome exato das series de Operacoes Compromissadas do BCB na DBGG (ex. 4479-4481, 4505-4515, 13761-13762)
e baixa a serie mensal completa 2001-2026 + extrai a planilha FGV IBRE 1947-2025 para CSV limpo.
"""
from __future__ import annotations

import json
import re
import ssl
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[3]
RAW_DIR = ROOT / "dados" / "raw" / "estudo09_v2"
PROC_DIR = ROOT / "dados" / "processed"
RAW_DIR.mkdir(parents=True, exist_ok=True)
HEADERS = {"User-Agent": "Mozilla/5.0 (BrasilEconomia-Audit/1.0)"}


def get_sgs_meta(cod: int) -> dict:
    soap = f"""<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://publico.ws.casosdeuso.sgs.pec.bcb.gov.br">
  <soapenv:Header/>
  <soapenv:Body>
    <ser:getUltimoValorVO>
      <in0>{cod}</in0>
    </ser:getUltimoValorVO>
  </soapenv:Body>
</soapenv:Envelope>"""
    req = urllib.request.Request(
        "https://www3.bcb.gov.br/wssgs/services/FachadaWSSGS",
        data=soap.encode("utf-8"),
        headers={
            "Content-Type": "text/xml; charset=utf-8",
            "SOAPAction": "",
            "User-Agent": HEADERS["User-Agent"],
        },
    )
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=15, context=ctx) as r:
        xml_txt = r.read().decode("utf-8", errors="replace")
    def tag(name):
        m = re.search(rf"<{name}[^>]*>(.*?)</{name}>", xml_txt, re.S)
        return m.group(1).strip() if m else ""
    return {
        "codigo": cod,
        "nome": tag("nomeCompleto"),
        "unidade": tag("unidadePadrao"),
        "periodicidade": tag("periodicidade"),
        "valor": tag("svalor"),
    }


def baixar_sgs_json(cod: int, ini: str = "01/01/2001", fim: str = "31/12/2026") -> pd.DataFrame:
    # A API do BCB limita janelas grandes em algumas series; baixar em blocos de 8 anos e juntar
    frames = []
    anos = [(2001, 2008), (2009, 2016), (2017, 2024), (2025, 2026)]
    ctx = ssl.create_default_context()
    for a1, a2 in anos:
        u = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial=01/01/{a1}&dataFinal=31/12/{a2}"
        try:
            req = urllib.request.Request(u, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=20, context=ctx) as r:
                rows = json.loads(r.read().decode("utf-8"))
            if rows:
                frames.append(pd.DataFrame(rows))
        except Exception as e:
            print(f"    aviso SGS {cod} {a1}-{a2}: {str(e)[:60]}")
    if not frames:
        return pd.DataFrame()
    df = pd.concat(frames, ignore_index=True).drop_duplicates(subset=["data"])
    df["data"] = pd.to_datetime(df["data"], format="%d/%m/%Y", errors="coerce")
    df["valor"] = pd.to_numeric(df["valor"], errors="coerce")
    return df.dropna().sort_values("data").reset_index(drop=True)


def read_xlsx_stdlib(path: Path) -> dict[str, list[list[str]]]:
    ns = {"main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(path, "r") as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            root_ss = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root_ss.findall("main:si", ns):
                shared.append("".join(t.text or "" for t in si.findall(".//main:t", ns)))
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels}
        sheets = {}
        for sh in wb.findall(".//main:sheet", ns):
            name = sh.attrib["name"]
            rid = sh.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
            target = rel_map[rid].lstrip("/")
            if not target.startswith("xl/"):
                target = "xl/" + target
            sroot = ET.fromstring(z.read(target))
            rows = []
            for row in sroot.findall(".//main:sheetData/main:row", ns):
                vals = {}
                max_col = 0
                for c in row.findall("main:c", ns):
                    m = re.match(r"([A-Z]+)", c.attrib.get("r", ""))
                    col_idx = 0
                    if m:
                        for ch in m.group(1):
                            col_idx = col_idx * 26 + (ord(ch) - ord("A") + 1)
                        col_idx -= 1
                    max_col = max(max_col, col_idx)
                    t = c.attrib.get("t", "")
                    v_el = c.find("main:v", ns)
                    val = ""
                    if v_el is not None and v_el.text is not None:
                        val = shared[int(v_el.text)] if t == "s" else v_el.text
                    else:
                        is_el = c.find("main:is", ns)
                        if is_el is not None:
                            val = "".join(x.text or "" for x in is_el.findall(".//main:t", ns))
                    vals[col_idx] = val
                rows.append([vals.get(i, "") for i in range(max_col + 1)])
            sheets[name] = rows
        return sheets


def main() -> None:
    print("=== 1. METADADOS OFICIAIS BCB SGS (FachadaWSSGS) ===")
    cods = [4468, 4478, 4479, 4480, 4481, 4503, 4504, 4505, 4513, 4514, 4515, 13761, 13762, 13763, 1839]
    metas = []
    for c in cods:
        try:
            m = get_sgs_meta(c)
            metas.append(m)
            print(f"  SGS {c:5d} | {m['unidade']:12s} | val={m['valor']:>12s} | {m['nome']}")
        except Exception as e:
            print(f"  SGS {c:5d} | erro: {str(e)[:60]}")
    (RAW_DIR / "bcb_sgs_metadados_confirmados.json").write_text(
        json.dumps(metas, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Identificar automaticamente a serie de Operacoes Compromissadas do BCB (ou 4481 se confirmado)
    comp_cods = [m["codigo"] for m in metas if "compromissad" in m["nome"].lower() and "m3" not in m["nome"].lower()]
    print("\nSeries de Operacoes Compromissadas confirmadas:", comp_cods)

    # Baixar 4479, 4480, 4481, 13761, 13762 (e qualquer outra compromissada encontrada)
    to_dl = sorted(set([4479, 4480, 4481, 13761, 13762] + comp_cods))
    sgs_dfs = {}
    for c in to_dl:
        df = baixar_sgs_json(c)
        if not df.empty:
            df.to_csv(RAW_DIR / f"bcb_sgs_{c}.csv", index=False)
            sgs_dfs[c] = df
            print(f"  Baixado SGS {c}: {len(df)} meses ({str(df['data'].min())[:10]}..{str(df['data'].max())[:10]})")

    print("\n=== 2. EXTRAINDO FGV IBRE 1947-2025 PARA CSV LIMPO ===")
    sheets = read_xlsx_stdlib(RAW_DIR / "fgv_investimentos_publicos_1947_2025.xlsx")
    pct_rows = sheets["Em % do PIB"]
    header = pct_rows[0]
    anos_cols = [(i, int(float(h))) for i, h in enumerate(header) if h.strip() and h.strip().replace(".", "").isdigit()]
    # Primeiras 7 linhas de dados apos o cabecalho: GC, GE, GM, GG, EPU, SP (GG+EPU), FBCF
    serie_map = {}
    for r in pct_rows[1:8]:
        if not r or not r[0].strip():
            continue
        lbl = r[0].strip()
        serie_map[lbl] = {}
        for col_i, ano in anos_cols:
            if col_i < len(r) and r[col_i].strip():
                try:
                    serie_map[lbl][ano] = float(r[col_i])
                except ValueError:
                    pass

    fgv_records = []
    for _, ano in anos_cols:
        gc = serie_map.get("GC", {}).get(ano)
        ge = serie_map.get("GE", {}).get(ano)
        gm = serie_map.get("GM", {}).get(ano)
        gg = serie_map.get("GG", {}).get(ano)
        epu = serie_map.get("EPU", {}).get(ano)
        sp = serie_map.get("SP (GG+EPU)", {}).get(ano)
        fbcf = serie_map.get("FBCF", {}).get(ano)
        priv = (fbcf - sp) if (fbcf is not None and sp is not None) else None
        fgv_records.append({
            "ano": ano,
            "inv_gc_pct_pib": round(gc, 4) if gc is not None else None,
            "inv_ge_pct_pib": round(ge, 4) if ge is not None else None,
            "inv_gm_pct_pib": round(gm, 4) if gm is not None else None,
            "inv_gg_pct_pib": round(gg, 4) if gg is not None else None,
            "inv_epu_estatais_pct_pib": round(epu, 4) if epu is not None else None,
            "inv_publico_total_sp_pct_pib": round(sp, 4) if sp is not None else None,
            "fbcf_total_fgv_pct_pib": round(fbcf, 4) if fbcf is not None else None,
            "inv_privado_impl_pct_pib": round(priv, 4) if priv is not None else None,
        })
    df_fgv = pd.DataFrame(fgv_records)
    out_fgv_csv = PROC_DIR / "painel_fgv_investimento_publico_1947_2025.csv"
    df_fgv.to_csv(out_fgv_csv, index=False)
    print(f"  Salvo {out_fgv_csv.name}: {len(df_fgv)} anos ({df_fgv['ano'].min()}..{df_fgv['ano'].max()})")
    print(df_fgv[df_fgv["ano"].isin([1995, 2002, 2010, 2013, 2015, 2019, 2021, 2024, 2025])].to_string(index=False))


if __name__ == "__main__":
    main()
