#!/usr/bin/env python3
"""
Coleta oficial e análise empírica China vs. Brasil (1990–2026*) para o Artigo 04.
Fontes oficiais:
  - IMF DataMapper API (WEO): GGXWDG_NGDP (Dívida Bruta GG % PIB), GGXCNL_NGDP (Déficit Nominal GG % PIB), NGDPD (PIB nominal US$ bi)
  - World Bank WDI API: Poupança Bruta (NY.GNS.ICTR.ZS), FBKF (NE.GDI.FTOT.ZS), Consumo das Famílias (NE.CON.PRVT.ZS),
    Transações Correntes (BN.CAB.XOKA.GD.ZS), Reservas Internacionais incl. ouro (FI.RES.TOTL.CD),
    Reservas em meses de importação (FI.RES.TOTL.MO), Crédito Doméstico ao Setor Privado (FS.AST.PRVT.GD.ZS)
  - Séries locais auditadas: painel_estudo06_produtividade_poupanca_11paises.csv, painel_anual_expandido.csv, bloco3_reauditoria_granger_11paises.csv
"""
from __future__ import annotations

import json
import urllib.request
from pathlib import Path
import pandas as pd
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
RAW_DIR = ROOT / "dados" / "raw" / "artigo_04_china"
OUT_DIR = ROOT / "saidas" / "artigos" / "dados_artigo_04"
RAW_DIR.mkdir(parents=True, exist_ok=True)
OUT_DIR.mkdir(parents=True, exist_ok=True)


def fetch_json(url: str, timeout: int = 25) -> dict | list:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            "Accept": "application/json, text/plain, */*",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_imf_indicator(ind: str) -> dict[str, dict[int, float]]:
    out: dict[str, dict[int, float]] = {"CHN": {}, "BRA": {}}
    url = f"https://www.imf.org/external/datamapper/api/v1/{ind}/CHN/BRA"
    try:
        data = fetch_json(url)
        (RAW_DIR / f"imf_{ind}.json").write_text(json.dumps(data, indent=2), encoding="utf-8")
        vals = data.get("values", {}).get(ind, {})
        for iso in ("CHN", "BRA"):
            for yr_s, v in vals.get(iso, {}).items():
                try:
                    yr = int(yr_s)
                    if 1990 <= yr <= 2027 and v is not None:
                        out[iso][yr] = float(v)
                except Exception:
                    pass
        if out["CHN"] or out["BRA"]:
            print(f"  IMF DataMapper {ind}: CHN={len(out['CHN'])}, BRA={len(out['BRA'])}")
            return out
    except Exception as e:
        print(f"  AVISO IMF DataMapper {ind}: {e} -> tentando DBnomics IMF/WEO...")
    # Fallback oficial: DBnomics IMF WEO
    for release in ("WEO:2026-04", "WEO:2025-10", "WEO:2025-04", "WEO:2024-10"):
        try:
            ok_any = False
            for iso in ("CHN", "BRA"):
                u2 = f"https://api.db.nomics.world/v22/series/IMF/{release}/{iso}.{ind}?observations=1"
                d2 = fetch_json(u2)
                docs = d2.get("series", {}).get("docs", [])
                if docs:
                    periods = docs[0].get("period", [])
                    values = docs[0].get("value", [])
                    for p, v in zip(periods, values):
                        if v not in (None, "NA"):
                            yr = int(str(p)[:4])
                            if 1990 <= yr <= 2027:
                                out[iso][yr] = float(v)
                                ok_any = True
            if ok_any:
                (RAW_DIR / f"dbnomics_imf_{ind}.json").write_text(json.dumps({"release": release, "values": out}, indent=2), encoding="utf-8")
                print(f"  DBnomics IMF/{release} {ind}: CHN={len(out['CHN'])}, BRA={len(out['BRA'])}")
                return out
        except Exception:
            continue
    return out


def fetch_wdi_indicator(ind: str) -> dict[str, dict[int, float]]:
    url = f"https://api.worldbank.org/v2/country/CHN;BRA/indicator/{ind}?format=json&per_page=1000&date=1990:2025"
    data = fetch_json(url)
    (RAW_DIR / f"wdi_{ind.replace('.', '_')}.json").write_text(json.dumps(data, indent=2), encoding="utf-8")
    out: dict[str, dict[int, float]] = {"CHN": {}, "BRA": {}}
    rows = data[1] if isinstance(data, list) and len(data) > 1 and isinstance(data[1], list) else []
    for r in rows:
        iso = r.get("countryiso3code")
        yr = r.get("date")
        val = r.get("value")
        if iso in out and yr and val is not None:
            out[iso][int(yr)] = float(val)
    return out


def main() -> None:
    print("=== 1. Coletando IMF DataMapper (WEO oficial) ===")
    imf_debt = fetch_imf_indicator("GGXWDG_NGDP")
    imf_bal = fetch_imf_indicator("GGXCNL_NGDP")
    imf_gdp = fetch_imf_indicator("NGDPD")

    print("=== 2. Coletando World Bank WDI (oficial) ===")
    wdi_sav = fetch_wdi_indicator("NY.GNS.ICTR.ZS")
    wdi_fbkf = fetch_wdi_indicator("NE.GDI.FTOT.ZS")
    wdi_cons = fetch_wdi_indicator("NE.CON.PRVT.ZS")
    wdi_ca = fetch_wdi_indicator("BN.CAB.XOKA.GD.ZS")
    wdi_res_usd = fetch_wdi_indicator("FI.RES.TOTL.CD")
    wdi_res_mo = fetch_wdi_indicator("FI.RES.TOTL.MO")
    wdi_cred = fetch_wdi_indicator("FS.AST.PRVT.GD.ZS")
    wdi_gdp_usd = fetch_wdi_indicator("NY.GDP.MKTP.CD")

    rows = []
    for iso, nome in [("CHN", "China"), ("BRA", "Brasil")]:
        for yr in range(1990, 2027):
            gdp_bi = imf_gdp[iso].get(yr)
            if gdp_bi is None and yr in wdi_gdp_usd[iso]:
                gdp_bi = wdi_gdp_usd[iso][yr] / 1e9
            res_bi = wdi_res_usd[iso].get(yr)
            res_bi = (res_bi / 1e9) if res_bi is not None else None
            res_pct_pib = (res_bi / gdp_bi * 100.0) if (res_bi is not None and gdp_bi and gdp_bi > 0) else None

            rows.append({
                "pais_iso3": iso,
                "pais_nome": nome,
                "ano": yr,
                "divida_bruta_imf_pct_pib": round(imf_debt[iso][yr], 2) if yr in imf_debt[iso] else np.nan,
                "saldo_nominal_imf_pct_pib": round(imf_bal[iso][yr], 2) if yr in imf_bal[iso] else np.nan,
                "pib_nominal_usd_bi": round(gdp_bi, 2) if gdp_bi is not None else np.nan,
                "poupanca_bruta_wdi_pct_pib": round(wdi_sav[iso][yr], 2) if yr in wdi_sav[iso] else np.nan,
                "fbkf_wdi_pct_pib": round(wdi_fbkf[iso][yr], 2) if yr in wdi_fbkf[iso] else np.nan,
                "consumo_familias_wdi_pct_pib": round(wdi_cons[iso][yr], 2) if yr in wdi_cons[iso] else np.nan,
                "transacoes_correntes_wdi_pct_pib": round(wdi_ca[iso][yr], 2) if yr in wdi_ca[iso] else np.nan,
                "reservas_totais_usd_bi": round(res_bi, 2) if res_bi is not None else np.nan,
                "reservas_pct_pib": round(res_pct_pib, 2) if res_pct_pib is not None else np.nan,
                "reservas_meses_import": round(wdi_res_mo[iso][yr], 2) if yr in wdi_res_mo[iso] else np.nan,
                "credito_privado_wdi_pct_pib": round(wdi_cred[iso][yr], 2) if yr in wdi_cred[iso] else np.nan,
            })

    df = pd.DataFrame(rows)
    out_csv = OUT_DIR / "painel_china_vs_brasil_1990_2026.csv"
    df.to_csv(out_csv, index=False)

    print(f"\nSalvo: {out_csv} ({len(df)} linhas)")
    for iso in ("CHN", "BRA"):
        sub = df[(df["pais_iso3"] == iso) & (df["ano"].isin([2000, 2005, 2008, 2010, 2015, 2019, 2020, 2022, 2023, 2024, 2025, 2026]))]
        print(f"\n=== {iso} (2000–2026) ===")
        print(sub[["ano", "divida_bruta_imf_pct_pib", "saldo_nominal_imf_pct_pib", "poupanca_bruta_wdi_pct_pib", "fbkf_wdi_pct_pib", "consumo_familias_wdi_pct_pib", "transacoes_correntes_wdi_pct_pib", "reservas_totais_usd_bi", "reservas_pct_pib", "reservas_meses_import", "credito_privado_wdi_pct_pib"]].to_string(index=False))

    # Estatísticas de correlação e identidade
    summary = {}
    for iso in ("CHN", "BRA"):
        s = df[(df["pais_iso3"] == iso) & (df["ano"] >= 1995) & (df["ano"] <= 2024)].dropna(subset=["poupanca_bruta_wdi_pct_pib", "fbkf_wdi_pct_pib", "transacoes_correntes_wdi_pct_pib"])
        r_sf = float(s["poupanca_bruta_wdi_pct_pib"].corr(s["fbkf_wdi_pct_pib"]))
        r_sc = float(s["poupanca_bruta_wdi_pct_pib"].corr(s["consumo_familias_wdi_pct_pib"])) if s["consumo_familias_wdi_pct_pib"].notna().sum() > 5 else None
        summary[iso] = {
            "n_anos_1995_2024": int(len(s)),
            "media_poupanca_1995_2024": round(float(s["poupanca_bruta_wdi_pct_pib"].mean()), 2),
            "media_fbkf_1995_2024": round(float(s["fbkf_wdi_pct_pib"].mean()), 2),
            "media_tc_1995_2024": round(float(s["transacoes_correntes_wdi_pct_pib"].mean()), 2),
            "media_consumo_fam_1995_2024": round(float(s["consumo_familias_wdi_pct_pib"].mean()), 2),
            "corr_poupanca_fbkf": round(r_sf, 4),
            "corr_poupanca_consumo_fam": round(r_sc, 4) if r_sc is not None else None,
        }
    (OUT_DIR / "resumo_china_vs_brasil.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print("\nResumo estatístico:", json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
