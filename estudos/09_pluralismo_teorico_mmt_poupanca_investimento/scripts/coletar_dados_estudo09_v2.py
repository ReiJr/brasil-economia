#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Descoberta e Coleta Oficial (Estudo 09 v2):
1. Metadados Ipeadata (Compromissadas BCB + Investimento Publico/Estatais)
2. Home do Observatorio de Politica Fiscal (FGV IBRE) -> Serie 1947-2025 (.xlsx)
3. Codigos BCB SGS da tabela DBGG / Operacoes Compromissadas do BCB.
"""
from __future__ import annotations

import json
import re
import ssl
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
RAW_DIR = ROOT / "dados" / "raw" / "estudo09_v2"
RAW_DIR.mkdir(parents=True, exist_ok=True)
HEADERS = {"User-Agent": "Mozilla/5.0 (BrasilEconomia-Audit/1.0)"}


def fetch_bytes(url: str, timeout: int = 45) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as r:
        return r.read()


def fetch_json(url: str, timeout: int = 45):
    return json.loads(fetch_bytes(url, timeout=timeout).decode("utf-8", errors="replace"))


def main() -> None:
    print("1) Baixando catalogo Ipeadata Metadados...")
    try:
        meta = fetch_json("http://www.ipeadata.gov.br/api/odata4/Metadados", timeout=60).get("value", [])
        print(f"   Total series Ipeadata: {len(meta)}")
        if meta:
            print("   Chaves:", list(meta[0].keys())[:12])

        def busca(fn, label):
            hits = [m for m in meta if fn((m.get("SERNOME") or "").lower(), (m.get("SERCODIGO") or "").lower())]
            hits.sort(key=lambda x: str(x.get("SERMAXDATA") or ""), reverse=True)
            print(f"\n[{label}] {len(hits)} encontradas (top 15):")
            for h in hits[:15]:
                print(
                    f"  {h['SERCODIGO']} | {h.get('PERNOME')} | {h.get('FNTSIGLA')} | "
                    f"{str(h.get('SERMINDATA'))[:10]}..{str(h.get('SERMAXDATA'))[:10]} | {h['SERNOME']}"
                )
            return hits

        h_comp = busca(lambda n, c: "compromissad" in n, "COMPROMISSADAS")
        h_inv_pub = busca(
            lambda n, c: ("investimento" in n or "capital fixo" in n or "fbcf" in n)
            and any(k in n for k in ["públic", "public", "governo", "estata", "administra", "munic", "estadua"]),
            "INVESTIMENTO_PUBLICO_ESTATAIS",
        )
        h_dbgg = busca(lambda n, c: "dívida bruta" in n or "divida bruta" in n, "DBGG_COMPONENTES")
        (RAW_DIR / "ipeadata_hits_estudo09.json").write_text(
            json.dumps({"compromissadas": h_comp[:40], "invest_publico": h_inv_pub[:50], "dbgg": h_dbgg[:40]}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    except Exception as e:
        print(f"   Erro Ipeadata: {e}")

    print("\n2) Buscando serie 1947-2025 no Observatorio de Politica Fiscal (FGV IBRE)...")
    try:
        for url in [
            "https://observatorio-politica-fiscal.ibre.fgv.br/series-historicas/investimentos-publicos",
            "https://observatorio-politica-fiscal.ibre.fgv.br/series-historicas/investimentos-publicos/investimentos-publicos-1947-2025",
            "https://observatorio-politica-fiscal.ibre.fgv.br/series-historicas/investimentos-publicos/investimentos-publicos-1947-2024",
            "https://observatorio-politica-fiscal.ibre.fgv.br/",
        ]:
            try:
                html = fetch_bytes(url, timeout=25).decode("utf-8", errors="replace")
                links = sorted(set(re.findall(r'href=["\']([^"\']*(?:investimento|xls|xlsx|csv)[^"\']*)["\']', html, re.I)))
                print(f"   OK {url} -> {len(links)} links relevantes")
                for lk in links[:12]:
                    print(f"     - {lk}")
            except Exception as e2:
                print(f"   FAIL {url}: {e2}")
    except Exception as e:
        print(f"   Erro FGV: {e}")

    print("\n3) Checando BCB SGS Operacoes Compromissadas / DBGG...")
    for cod in [4468, 4471, 4472, 4473, 4474, 4475, 4476, 4477, 10620, 10621, 10622, 10623, 10624, 10625, 13763, 13764, 13765, 27812, 27813, 27815]:
        try:
            u = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados/ultimos/2?formato=json"
            rows = fetch_json(u, timeout=8)
            if rows:
                print(f"   SGS {cod}: {rows[-1]}")
        except Exception as e:
            print(f"   SGS {cod}: {str(e)[:45]}")


if __name__ == "__main__":
    main()
