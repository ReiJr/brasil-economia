#!/usr/bin/env python3
"""
Estudo 03 — Coleta Automatizada de Episódios Internacionais de Austeridade (1985–2025)
Projeto: Brasil Economia — Agente 1 (Curador de Bibliografia e Dados)

Fontes públicas primárias:
  1. IMF DataMapper API v1 (WEO + Public Finances in Modern History: dívida bruta, saldo nominal,
     saldo primário, receita, despesa total, despesa primária, juros da dívida, PIB real, desemprego, inflação)
  2. FRED CSV público — Penn World Table 11.0 (PTF / TFP at Constant National Prices, 11 países)
  3. FRED CSV público — OCDE Long-Term Government Bond Yields 10Y (países OCDE/UE da amostra)
  4. World Bank WDI API v2 (11 países × 13 indicadores, 1985–2025)

Todos os arquivos brutos são salvos sem edição manual em `dados/raw/estudo03/`
com manifesto em `dados/raw/estudo03/manifesto_extracao_estudo03.json`.
Usa exclusivamente a biblioteca padrão do Python.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
RAW_E3_DIR = SCRIPT_DIR / "raw" / "estudo03"
RAW_E3_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "BrasilEconomia-Estudo03/1.0 (Pesquisa Academica; Python-urllib)",
    "Accept": "application/json, text/csv, */*",
}

PAISES = [
    ("SWE", "SE", "Suécia"),
    ("CAN", "CA", "Canadá"),
    ("IRL", "IE", "Irlanda"),
    ("LVA", "LV", "Letônia"),
    ("EST", "EE", "Estônia"),
    ("PRT", "PT", "Portugal"),
    ("GRC", "GR", "Grécia"),
    ("ITA", "IT", "Itália"),
    ("GBR", "GB", "Reino Unido"),
    ("ARG", "AR", "Argentina"),
    ("BRA", "BR", "Brasil"),
]

PAISES_ISO3_SET = {p[0] for p in PAISES}
IMF_COUNTRY_STR = "/".join(p[0] for p in PAISES)


def http_get_bytes(url: str, timeout: int = 35, retries: int = 3, sleep_base: float = 2.0) -> tuple[bytes, str]:
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw_bytes = resp.read()
                charset = resp.headers.get_content_charset() or "utf-8"
                return raw_bytes, charset
        except urllib.error.HTTPError as exc:
            last_err = exc
            if exc.code in (400, 404):
                raise
            if attempt < retries:
                time.sleep(sleep_base * (2 ** (attempt - 1)))
        except Exception as exc:
            last_err = exc
            if attempt < retries:
                time.sleep(sleep_base * (2 ** (attempt - 1)))
    raise RuntimeError(f"Falha ao consultar {url} após {retries} tentativas: {last_err}")


def http_get_json(url: str, timeout: int = 35, retries: int = 3, sleep_base: float = 2.0) -> Any:
    raw_bytes, charset = http_get_bytes(url, timeout=timeout, retries=retries, sleep_base=sleep_base)
    return json.loads(raw_bytes.decode(charset, errors="replace"))


def save_json(path: Path, data: Any) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def load_json_if_exists(path: Path) -> Any | None:
    if not path.exists():
        return None
    try:
        with path.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


# =============================================================================
# 1. IMF DATAMAPPER API v1 (WEO + PUBLIC FINANCES IN MODERN HISTORY)
# =============================================================================

IMF_INDICATORS = [
    ("GGXWDG_NGDP", "divida_bruta_geral_imf_pct_pib", "General government gross debt (% of GDP, WEO)"),
    ("GGXCNL_NGDP", "resultado_nominal_imf_pct_pib", "General government net lending/borrowing (% of GDP, WEO)"),
    ("pb", "resultado_primario_imf_pct_pib", "Government primary balance (% of GDP, IMF Fiscal Monitor / PFMH)"),
    ("rev", "receita_geral_imf_pct_pib", "Government revenue (% of GDP, IMF Fiscal Monitor / PFMH)"),
    ("exp", "despesa_geral_imf_pct_pib", "Government total expenditure (% of GDP, IMF Fiscal Monitor / PFMH)"),
    ("prim_exp", "despesa_primaria_imf_pct_pib", "Government primary expenditure (% of GDP, IMF Fiscal Monitor / PFMH)"),
    ("ie", "juros_divida_imf_pct_pib", "Interest paid on public debt (% of GDP, IMF Fiscal Monitor / PFMH)"),
    ("NGDP_RPCH", "pib_var_real_imf_pct", "Real GDP growth (annual %, WEO)"),
    ("LUR", "desemprego_imf_pct", "Unemployment rate (% of labor force, WEO)"),
    ("PCPIPCH", "inflacao_cpi_imf_pct", "Inflation rate, average consumer prices (annual %, WEO)"),
]


def coletar_imf() -> list[dict[str, Any]]:
    print("\n=== [1/4] Coletando IMF DataMapper API v1 (Fiscal, Dívida e Macro WEO — 11 países) ===")
    registros: list[dict[str, Any]] = []

    for ind, slug, desc in IMF_INDICATORS:
        out_file = RAW_E3_DIR / f"imf_{ind}_{slug}.json"
        url = f"https://www.imf.org/external/datamapper/api/v1/{ind}/{IMF_COUNTRY_STR}"
        try:
            payload = load_json_if_exists(out_file)
            reaproveitado = False
            if isinstance(payload, dict) and payload.get("values", {}).get(ind):
                reaproveitado = True
            else:
                payload = http_get_json(url, timeout=40, retries=3)
                values_root = payload.get("values", {}).get(ind, {}) if isinstance(payload, dict) else {}
                if not values_root:
                    raise RuntimeError(f"Estrutura 'values.{ind}' vazia no retorno do IMF DataMapper.")
                save_json(out_file, payload)
                time.sleep(0.35)

            values_root = payload["values"][ind]
            paises_ok = sorted(c for c in values_root.keys() if c in PAISES_ISO3_SET)
            anos_1985_2025: list[int] = []
            n_obs = 0
            for c in paises_ok:
                for yr_s, val in values_root[c].items():
                    if yr_s.isdigit() and 1985 <= int(yr_s) <= 2025 and val is not None:
                        n_obs += 1
                        anos_1985_2025.append(int(yr_s))

            tag_reap = " [reaproveitada]" if reaproveitado else ""
            print(
                f"  [OK] IMF {ind}: {n_obs} obs (1985–2025) em {len(paises_ok)}/11 países "
                f"({min(anos_1985_2025) if anos_1985_2025 else '-'} a {max(anos_1985_2025) if anos_1985_2025 else '-'}){tag_reap}"
            )
            registros.append(
                {
                    "fonte": "IMF DataMapper (WEO / PFMH)",
                    "codigo": ind,
                    "slug": slug,
                    "descricao": desc,
                    "frequencia": "anual",
                    "status": "ok",
                    "n_registros": n_obs,
                    "paises_cobertos": paises_ok,
                    "primeira_data_bruta": str(min(anos_1985_2025)) if anos_1985_2025 else None,
                    "ultima_data_bruta": str(max(anos_1985_2025)) if anos_1985_2025 else None,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": [url],
                }
            )
        except Exception as exc:
            print(f"  [ERRO] IMF {ind}: {exc}")
            registros.append(
                {
                    "fonte": "IMF DataMapper (WEO / PFMH)",
                    "codigo": ind,
                    "slug": slug,
                    "descricao": desc,
                    "status": "erro",
                    "erro": str(exc),
                    "urls": [url],
                }
            )
    return registros


# =============================================================================
# 2. FRED CSV PÚBLICO — PENN WORLD TABLE 11.0 (PTF / TFP, 11 PAÍSES)
# =============================================================================

def coletar_fred_pwt() -> list[dict[str, Any]]:
    print("\n=== [2/4] Coletando FRED / Penn World Table 11.0 (PTF, 11 países) ===")
    registros: list[dict[str, Any]] = []

    for iso3, iso2, nome in PAISES:
        candidatos = [f"RTFPNA{iso2}A632NRUG"]
        if f"RTFPNA{iso3}632NRUG" not in candidatos:
            candidatos.append(f"RTFPNA{iso3}632NRUG")

        # Checar se já existe salvo
        existente_path = None
        existente_fid = None
        for fid in candidatos:
            p = RAW_E3_DIR / f"fred_{fid}_pwt_tfp_{iso3}.csv"
            if p.exists() and p.stat().st_size > 100:
                existente_path = p
                existente_fid = fid
                break

        if existente_path and existente_fid:
            lines = [ln.strip() for ln in existente_path.read_text(encoding="utf-8", errors="replace").splitlines() if ln.strip()]
            datas = [ln.split(",")[0] for ln in lines[1:] if len(ln.split(",")) >= 2 and ln.split(",")[1] not in ("", ".")]
            print(f"  [OK] FRED PWT {iso3} ({existente_fid}): {len(datas)} obs ({datas[0]} a {datas[-1]}) [reaproveitada]")
            registros.append(
                {
                    "fonte": "FRED / Penn World Table 11.0",
                    "codigo": existente_fid,
                    "pais_iso3": iso3,
                    "slug": f"pwt_tfp_{iso3}",
                    "descricao": f"PWT Total Factor Productivity at Constant National Prices — {nome}",
                    "frequencia": "anual",
                    "status": "ok",
                    "n_registros": len(datas),
                    "primeira_data_bruta": datas[0] if datas else None,
                    "ultima_data_bruta": datas[-1] if datas else None,
                    "arquivo_raw": str(existente_path.relative_to(SCRIPT_DIR.parent)),
                    "urls": [f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={existente_fid}"],
                }
            )
            continue

        sucesso = False
        urls_tentadas: list[str] = []
        ultimo_erro = ""
        for fid in candidatos:
            url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={fid}"
            urls_tentadas.append(url)
            try:
                raw_bytes, charset = http_get_bytes(url, timeout=35, retries=2, sleep_base=1.5)
                text = raw_bytes.decode(charset, errors="replace")
                lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
                if len(lines) < 5 or "," not in lines[0] or "<html" in lines[0].lower():
                    raise RuntimeError("Resposta não-CSV recebida do FRED")

                out_file = RAW_E3_DIR / f"fred_{fid}_pwt_tfp_{iso3}.csv"
                out_file.write_bytes(raw_bytes)
                datas = [ln.split(",")[0] for ln in lines[1:] if len(ln.split(",")) >= 2 and ln.split(",")[1] not in ("", ".")]
                print(f"  [OK] FRED PWT {iso3} ({fid}): {len(datas)} obs ({datas[0]} a {datas[-1]})")
                registros.append(
                    {
                        "fonte": "FRED / Penn World Table 11.0",
                        "codigo": fid,
                        "pais_iso3": iso3,
                        "slug": f"pwt_tfp_{iso3}",
                        "descricao": f"PWT Total Factor Productivity at Constant National Prices — {nome}",
                        "frequencia": "anual",
                        "status": "ok",
                        "n_registros": len(datas),
                        "primeira_data_bruta": datas[0] if datas else None,
                        "ultima_data_bruta": datas[-1] if datas else None,
                        "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                        "urls": urls_tentadas,
                    }
                )
                sucesso = True
                break
            except Exception as exc:
                ultimo_erro = str(exc)
            time.sleep(0.3)

        if not sucesso:
            print(f"  [ERRO] FRED PWT {iso3}: {ultimo_erro}")
            registros.append(
                {
                    "fonte": "FRED / Penn World Table 11.0",
                    "codigo": "/".join(candidatos),
                    "pais_iso3": iso3,
                    "slug": f"pwt_tfp_{iso3}",
                    "descricao": f"PWT Total Factor Productivity — {nome}",
                    "status": "erro",
                    "erro": ultimo_erro,
                    "urls": urls_tentadas,
                }
            )
    return registros


# =============================================================================
# 3. FRED CSV PÚBLICO — JUROS SOBERANOS DE 10 ANOS (OCDE, PAÍSES DA AMOSTRA)
# =============================================================================

OECD_10Y_COUNTRIES = [
    ("SWE", "SE", "Suécia"),
    ("CAN", "CA", "Canadá"),
    ("IRL", "IE", "Irlanda"),
    ("PRT", "PT", "Portugal"),
    ("GRC", "GR", "Grécia"),
    ("ITA", "IT", "Itália"),
    ("GBR", "GB", "Reino Unido"),
]


def coletar_fred_juros_10y() -> list[dict[str, Any]]:
    print("\n=== [3/4] Coletando FRED / OCDE Juros Soberanos 10Y (7 países OCDE/UE) ===")
    registros: list[dict[str, Any]] = []

    for iso3, iso2, nome in OECD_10Y_COUNTRIES:
        fid = f"IRLTLT01{iso2}M156N"
        url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={fid}"
        out_file = RAW_E3_DIR / f"fred_{fid}_bond10y_{iso3}.csv"
        try:
            reap = False
            if out_file.exists() and out_file.stat().st_size > 100:
                text = out_file.read_text(encoding="utf-8", errors="replace")
                reap = True
            else:
                raw_bytes, charset = http_get_bytes(url, timeout=35, retries=2, sleep_base=1.5)
                text = raw_bytes.decode(charset, errors="replace")
                lines_chk = [ln.strip() for ln in text.splitlines() if ln.strip()]
                if len(lines_chk) < 5 or "," not in lines_chk[0] or "<html" in lines_chk[0].lower():
                    raise RuntimeError("Resposta não-CSV recebida do FRED")
                out_file.write_bytes(raw_bytes)
                time.sleep(0.3)

            lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
            datas = [ln.split(",")[0] for ln in lines[1:] if len(ln.split(",")) >= 2 and ln.split(",")[1] not in ("", ".")]
            tag_r = " [reaproveitada]" if reap else ""
            print(f"  [OK] FRED 10Y {iso3} ({fid}): {len(datas)} obs ({datas[0]} a {datas[-1]}){tag_r}")
            registros.append(
                {
                    "fonte": "FRED / OECD MEI",
                    "codigo": fid,
                    "pais_iso3": iso3,
                    "slug": f"bond10y_{iso3}",
                    "descricao": f"Long-Term Government Bond Yields: 10-Year (% a.a., mensal) — {nome}",
                    "frequencia": "mensal",
                    "status": "ok",
                    "n_registros": len(datas),
                    "primeira_data_bruta": datas[0] if datas else None,
                    "ultima_data_bruta": datas[-1] if datas else None,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": [url],
                }
            )
        except Exception as exc:
            print(f"  [ERRO] FRED 10Y {iso3} ({fid}): {exc}")
            registros.append(
                {
                    "fonte": "FRED / OECD MEI",
                    "codigo": fid,
                    "pais_iso3": iso3,
                    "slug": f"bond10y_{iso3}",
                    "descricao": f"Long-Term Government Bond Yields 10Y — {nome}",
                    "status": "erro",
                    "erro": str(exc),
                    "urls": [url],
                }
            )
    return registros


# =============================================================================
# 4. WORLD BANK WDI API (1985–2025, 11 PAÍSES)
# =============================================================================

WDI_INDICATORS = [
    ("NY.GDP.MKTP.KD.ZG", "pib_var_real_pct", "GDP growth (annual %)"),
    ("NY.GDP.PCAP.PP.KD", "pib_per_capita_ppc_const", "GDP per capita, PPP (constant international $)"),
    ("NY.GDP.PCAP.KD", "pib_per_capita_usd2015", "GDP per capita (constant 2015 US$)"),
    ("NE.GDI.FTOT.ZS", "fbkf_pct_pib", "Gross fixed capital formation (% of GDP)"),
    ("NV.IND.MANF.ZS", "industria_transf_pct_pib", "Manufacturing, value added (% of GDP)"),
    ("SL.UEM.TOTL.ZS", "desemprego_pct", "Unemployment, total (% of total labor force, modeled ILO)"),
    ("NE.CON.GOVT.ZS", "consumo_governo_pct_pib", "General government final consumption expenditure (% of GDP)"),
    ("NE.EXP.GNFS.ZS", "exportacoes_pct_pib", "Exports of goods and services (% of GDP)"),
    ("FP.CPI.TOTL.ZG", "inflacao_cpi_pct", "Inflation, consumer prices (annual %)"),
    ("FR.INR.RINR", "juro_real_wdi_pct", "Real interest rate (%)"),
    ("PX.REX.REER", "cambio_efetivo_real_reer", "Real effective exchange rate index (2010 = 100)"),
    ("SI.POV.GINI", "gini_idx", "Gini index"),
    ("GC.DOD.TOTL.GD.ZS", "divida_gov_central_wdi_pct_pib", "Central government debt, total (% of GDP)"),
]


def coletar_wdi() -> list[dict[str, Any]]:
    print("\n=== [4/4] Coletando World Bank WDI (11 países × 13 indicadores, 1985–2025) ===")
    registros: list[dict[str, Any]] = []
    lotes = [
        "SWE;CAN;IRL;LVA;EST;PRT",
        "GRC;ITA;GBR;ARG;BRA",
    ]

    for ind, slug, desc in WDI_INDICATORS:
        out_file = RAW_E3_DIR / f"wdi_{ind.replace('.', '_')}_{slug}.json"
        urls_lote = [
            f"https://api.worldbank.org/v2/country/{lote}/indicator/{ind}?date=1985:2025&format=json&per_page=1000"
            for lote in lotes
        ]
        try:
            existente = load_json_if_exists(out_file)
            reap = False
            if isinstance(existente, list) and len(existente) >= 2 and isinstance(existente[1], list) and len(existente[1]) > 50:
                all_rows = existente[1]
                reap = True
            else:
                all_rows = []
                meta_first: Any = {}
                for url in urls_lote:
                    payload = http_get_json(url, timeout=25, retries=3, sleep_base=2.0)
                    if not isinstance(payload, list) or len(payload) < 2 or not isinstance(payload[1], list):
                        raise RuntimeError(f"Payload WDI inesperado para {ind}")
                    if not meta_first:
                        meta_first = payload[0]
                    all_rows.extend(payload[1])
                    time.sleep(0.3)
                save_json(out_file, [meta_first, all_rows])

            valid_rows = [r for r in all_rows if r.get("value") is not None]
            anos = sorted({str(r.get("date")) for r in valid_rows if r.get("date")})
            paises_ok = sorted({str(r.get("countryiso3code")) for r in valid_rows if r.get("countryiso3code")})
            nome_of = all_rows[0].get("indicator", {}).get("value") if all_rows else desc
            tag_r = " [reaproveitada]" if reap else ""
            print(
                f"  [OK] WDI {ind}: {len(valid_rows)}/{len(all_rows)} obs válidas "
                f"({anos[0] if anos else '-'} a {anos[-1] if anos else '-'}, {len(paises_ok)}/11 países){tag_r}"
            )
            registros.append(
                {
                    "fonte": "World Bank WDI",
                    "codigo": ind,
                    "slug": slug,
                    "descricao": nome_of,
                    "frequencia": "anual",
                    "status": "ok",
                    "n_registros": len(valid_rows),
                    "n_registros_brutos": len(all_rows),
                    "paises_cobertos": paises_ok,
                    "primeira_data_bruta": anos[0] if anos else None,
                    "ultima_data_bruta": anos[-1] if anos else None,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": urls_lote,
                }
            )
        except Exception as exc:
            print(f"  [ERRO] WDI {ind}: {exc}")
            registros.append(
                {
                    "fonte": "World Bank WDI",
                    "codigo": ind,
                    "slug": slug,
                    "descricao": desc,
                    "status": "erro",
                    "erro": str(exc),
                    "urls": urls_lote,
                }
            )
    return registros


def main() -> int:
    try:
        sys.stdout.reconfigure(line_buffering=True)
    except Exception:
        pass

    inicio = datetime.now(timezone.utc)
    print(f"Iniciando coleta do Estudo 03 — Episódios Internacionais de Austeridade ({inicio.isoformat()})")
    print(f"Python: {sys.version.split()[0]} | Destino: {RAW_E3_DIR}")

    series: list[dict[str, Any]] = []
    series.extend(coletar_imf())
    series.extend(coletar_fred_pwt())
    series.extend(coletar_fred_juros_10y())
    series.extend(coletar_wdi())

    fim = datetime.now(timezone.utc)
    n_ok = sum(1 for s in series if s["status"] == "ok")
    n_err = sum(1 for s in series if s["status"] != "ok")

    manifesto = {
        "projeto": "Brasil Economia — Estudo 03: O Pós da Austeridade (Análise Internacional Comparada 1985–2025)",
        "data_extracao_utc": inicio.isoformat(),
        "conclusao_utc": fim.isoformat(),
        "duracao_segundos": round((fim - inicio).total_seconds(), 2),
        "python_versao": sys.version,
        "resumo": {
            "total_series": len(series),
            "sucesso": n_ok,
            "erro": n_err,
        },
        "series": series,
    }

    manifesto_path = RAW_E3_DIR / "manifesto_extracao_estudo03.json"
    save_json(manifesto_path, manifesto)

    print("\n=== Resumo da Coleta — Estudo 03 ===")
    print(f"Sucesso: {n_ok}/{len(series)} | Erros: {n_err}")
    print(f"Manifesto salvo em: {manifesto_path}")
    return 0 if n_ok > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
