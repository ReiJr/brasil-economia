#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
1) Le fgv_investimentos_publicos_1947_2025.xlsx usando apenas stdlib (zipfile + xml)
2) Baixa a planilha oficial de Estatisticas Fiscais do BCB (que contem o estoque total de
   Operacoes Compromissadas do BCB na DBGG em R$ mi e % PIB, alem dos codigos SGS oficiais).
"""
from __future__ import annotations

import json
import re
import ssl
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
RAW_DIR = ROOT / "dados" / "raw" / "estudo09_v2"
RAW_DIR.mkdir(parents=True, exist_ok=True)
HEADERS = {"User-Agent": "Mozilla/5.0 (BrasilEconomia-Audit/1.0)"}


def fetch_bytes(url: str, timeout: int = 35) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as r:
        return r.read()


def read_xlsx_stdlib(path: Path) -> dict[str, list[list[str]]]:
    ns = {"main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(path, "r") as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            root_ss = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root_ss.findall("main:si", ns):
                texts = [t.text or "" for t in si.findall(".//main:t", ns)]
                shared.append("".join(texts))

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
                    ref = c.attrib.get("r", "")
                    m = re.match(r"([A-Z]+)", ref)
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
                        if t == "s":
                            val = shared[int(v_el.text)]
                        else:
                            val = v_el.text
                    else:
                        is_el = c.find("main:is", ns)
                        if is_el is not None:
                            val = "".join(x.text or "" for x in is_el.findall(".//main:t", ns))
                    vals[col_idx] = val
                rows.append([vals.get(i, "") for i in range(max_col + 1)])
            sheets[name] = rows
        return sheets


def main() -> None:
    fgv_path = RAW_DIR / "fgv_investimentos_publicos_1947_2025.xlsx"
    print("=== 1. INSPECIONANDO FGV IBRE 1947-2025 ===")
    sheets = read_xlsx_stdlib(fgv_path)
    for name, rows in sheets.items():
        print(f"\nAba: {name} ({len(rows)} linhas)")
        for r in rows[:12]:
            if any(x.strip() for x in r):
                print("  ", [x[:32] for x in r[:12]])
        print("  ... ultimas 5 linhas:")
        for r in rows[-5:]:
            if any(x.strip() for x in r):
                print("  ", [x[:20] for x in r[:12]])

    print("\n=== 2. BAIXANDO PLANILHA OFICIAL ESTATISTICAS FISCAIS BCB (COMPROMISSADAS TOTAIS) ===")
    # O BCB publica as planilhas de Estatisticas Fiscais via API /api/servico/sitebcb/estatisticasfiscais ou URLs diretas
    urls_bcb = [
        "https://www.bcb.gov.br/content/estatisticas/hist_estatisticasfiscais/202611_Estatisticas_Fiscais.xlsx",
        "https://www.bcb.gov.br/content/estatisticas/hist_estatisticasfiscais/202610_Estatisticas_Fiscais.xlsx",
        "https://www.bcb.gov.br/api/servico/sitebcb/estatisticasfiscais/ultimos?quantidade=3",
        "https://www.bcb.gov.br/api/servico/sitebcb/tabelasespeciais?quantidade=20",
    ]
    for u in urls_bcb:
        try:
            b = fetch_bytes(u, timeout=25)
            print(f"   OK {u} ({len(b)/1024:.1f} KB)")
            if u.endswith(".xlsx"):
                p = RAW_DIR / Path(u).name
                p.write_bytes(b)
            else:
                txt = b.decode("utf-8", errors="replace")
                print("   Preview:", txt[:600])
                (RAW_DIR / "bcb_api_preview.txt").write_text(txt, encoding="utf-8")
        except Exception as e:
            print(f"   FAIL {u}: {e}")

    # Checar tambem o codigo exato de Operacoes Compromissadas do BCB na DBGG via SGS:
    # Na familia 10615..10635 (% PIB) e 13750..13775 e 4470..4515:
    # Vamos testar codigos conhecidos de compromissadas BCB: 4470, 4479, 4480, 4481, 4482, 4483, 4484, 4485, 4506, 4507, 4508, 4509, 4510, 4511, 10627..10645
    print("\n=== 3. CHECANDO SERIES BCB SGS COMPROMISSADAS (DBGG / Mercado Aberto) ===")
    # DBGG out/2026 = R$ 11.268.268 mi (83,28% PIB). Compromissadas totais do BCB em out/2026 ficam ~R$ 1,3 a 1,7 tri (~10%-13% PIB)!
    for cod in [4479, 4480, 4481, 4482, 4483, 4484, 4485, 4486, 4487, 4506, 4507, 4508, 4509, 4510, 4511, 4513, 4514, 4515, 10627, 10628, 10629, 10630, 10631, 10632, 10633, 10634, 10635, 13766, 13767, 13768, 13769, 13770]:
        try:
            u = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados/ultimos/2?formato=json"
            rows = json.loads(fetch_bytes(u, timeout=6).decode("utf-8"))
            if rows:
                print(f"   SGS {cod}: {rows[-1]}")
        except Exception:
            pass


if __name__ == "__main__":
    main()
