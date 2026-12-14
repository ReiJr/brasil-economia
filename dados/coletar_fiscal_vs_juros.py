#!/usr/bin/env python3
"""
Estudo 05 — Coleta Automatizada: Superávit/Déficit Primário vs. Taxa de Juros
(16 Países 1995–2025 + Complemento Brasil Ex-Ante Focus/Swap 2001–2026)
Projeto: Brasil Economia — Agente 1 (Curador de Bibliografia e Dados)

Fontes públicas primárias:
  1. IMF DataMapper API v1 (WEO + PFMH: pb, GGXCNL_NGDP, GGXWDG_NGDP, PCPIPCH, NGDP_RPCH, ie, rev, prim_exp)
  2. BIS Public SDMX API v1 (WS_CBPOL: Taxas Básicas de Política Monetária dos 16 BCs + Área do Euro XM)
  3. FRED CSV público (OECD MEI: Juros Soberanos de 10 anos IRLTLT01{ISO2}M156N)
  4. World Bank WDI API v2 (FR.INR.RINR, FR.INR.LEND, FR.INR.DPST, NY.GNS.ICTR.ZS, PX.REX.REER, FP.CPI.TOTL.ZG)
  5. Brasil Ex-Ante: BCB Olinda Focus API (IPCA 12m suavizada) + Ipeadata BMF12_SWAPDI36012 (Swap DI-Pré 360d)

Todos os arquivos brutos são salvos sem edição manual em `dados/raw/estudo05/`
com manifesto em `dados/raw/estudo05/manifesto_extracao_estudo05.json`.
Usa exclusivamente a biblioteca padrão do Python.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
RAW_E5_DIR = SCRIPT_DIR / "raw" / "estudo05"
RAW_E5_DIR.mkdir(parents=True, exist_ok=True)

HEADERS_JSON = {
    "User-Agent": "BrasilEconomia-Estudo05/1.0 (Pesquisa Academica; Python-urllib)",
    "Accept": "application/json, text/csv, */*",
}

# 16 Países (9 Emergentes + 7 Avançados)
PAISES = [
    # Emergentes (9)
    ("BRA", "BR", "Brasil", "Emergente"),
    ("MEX", "MX", "México", "Emergente"),
    ("CHL", "CL", "Chile", "Emergente"),
    ("COL", "CO", "Colômbia", "Emergente"),
    ("POL", "PL", "Polônia", "Emergente"),
    ("IND", "IN", "Índia", "Emergente"),
    ("IDN", "ID", "Indonésia", "Emergente"),
    ("ZAF", "ZA", "África do Sul", "Emergente"),
    ("TUR", "TR", "Turquia", "Emergente"),
    # Avançados (7)
    ("USA", "US", "Estados Unidos", "Avançado"),
    ("JPN", "JP", "Japão", "Avançado"),
    ("DEU", "DE", "Alemanha", "Avançado"),
    ("FRA", "FR", "França", "Avançado"),
    ("GBR", "GB", "Reino Unido", "Avançado"),
    ("ITA", "IT", "Itália", "Avançado"),
    ("KOR", "KR", "Coreia do Sul", "Avançado"),
]

PAISES_ISO3_SET = {p[0] for p in PAISES}
IMF_COUNTRY_STR = "/".join(p[0] for p in PAISES)


def http_get_bytes(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 40,
    retries: int = 3,
    sleep_base: float = 2.0,
) -> tuple[bytes, str]:
    hdrs = headers or HEADERS_JSON
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        req = urllib.request.Request(url, headers=hdrs)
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


def http_get_json(url: str, timeout: int = 40, retries: int = 3, sleep_base: float = 2.0) -> Any:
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
# 1. IMF DATAMAPPER API v1 (16 PAÍSES, 1995–2025)
# =============================================================================

IMF_INDICATORS = [
    ("pb", "resultado_primario_imf_pct_pib", "Government primary balance (% of GDP, PFMH)"),
    ("GGXCNL_NGDP", "resultado_nominal_imf_pct_pib", "General government net lending/borrowing (% of GDP, WEO)"),
    ("GGXWDG_NGDP", "divida_bruta_imf_pct_pib", "General government gross debt (% of GDP, WEO)"),
    ("PCPIPCH", "inflacao_cpi_imf_pct", "Inflation, average consumer prices (annual %, WEO)"),
    ("NGDP_RPCH", "pib_var_real_imf_pct", "Real GDP growth (annual %, WEO)"),
    ("ie", "juros_divida_imf_pct_pib", "Interest paid on public debt (% of GDP, PFMH)"),
    ("rev", "receita_geral_imf_pct_pib", "Government revenue (% of GDP, PFMH)"),
    ("prim_exp", "despesa_primaria_imf_pct_pib", "Government primary expenditure (% of GDP, PFMH)"),
]


def coletar_imf() -> list[dict[str, Any]]:
    print("\n=== [1/5] Coletando IMF DataMapper API v1 (16 países × 8 indicadores, 1995–2025) ===")
    registros: list[dict[str, Any]] = []

    for ind, slug, desc in IMF_INDICATORS:
        out_file = RAW_E5_DIR / f"imf_{ind}_{slug}.json"
        url = f"https://www.imf.org/external/datamapper/api/v1/{ind}/{IMF_COUNTRY_STR}"
        try:
            payload = load_json_if_exists(out_file)
            reap = False
            if isinstance(payload, dict) and payload.get("values", {}).get(ind):
                reap = True
            else:
                payload = http_get_json(url, timeout=45, retries=3)
                if not payload.get("values", {}).get(ind):
                    raise RuntimeError(f"Estrutura values.{ind} vazia no IMF DataMapper.")
                save_json(out_file, payload)
                time.sleep(0.35)

            vroot = payload["values"][ind]
            paises_ok = sorted(c for c in vroot.keys() if c in PAISES_ISO3_SET)
            anos: list[int] = []
            n_obs = 0
            for c in paises_ok:
                for yr_s, val in vroot[c].items():
                    if yr_s.isdigit() and 1995 <= int(yr_s) <= 2025 and val is not None:
                        n_obs += 1
                        anos.append(int(yr_s))

            tag = " [reaproveitada]" if reap else ""
            print(
                f"  [OK] IMF {ind}: {n_obs} obs (1995–2025) em {len(paises_ok)}/16 países "
                f"({min(anos) if anos else '-'} a {max(anos) if anos else '-'}){tag}"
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
                    "primeira_data": str(min(anos)) if anos else None,
                    "ultima_data": str(max(anos)) if anos else None,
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
# 2. BIS SDMX PUBLIC API — CENTRAL BANK POLICY RATES (WS_CBPOL, MENSAL)
# =============================================================================

def coletar_bis_policy_rates() -> list[dict[str, Any]]:
    print("\n=== [2/5] Coletando BIS SDMX API (WS_CBPOL — Taxas Básicas dos Bancos Centrais, 1995–2026) ===")
    registros: list[dict[str, Any]] = []
    # Inclui XM (Área do Euro) para DE, FR, IT a partir de 1999!
    codigos_bis = [p[1] for p in PAISES] + ["XM"]
    key = "+".join(codigos_bis)
    out_file = RAW_E5_DIR / "bis_ws_cbpol_mensal_16paises_xm.csv"

    # Testar API v1 e v2 com header SDMX-CSV
    urls_tentar = [
        (
            f"https://stats.bis.org/api/v1/data/WS_CBPOL/M.{key}?startPeriod=1995-01&format=csv",
            {"User-Agent": HEADERS_JSON["User-Agent"], "Accept": "application/vnd.sdmx.data+csv;version=1.0.0, text/csv"},
        ),
        (
            f"https://stats.bis.org/api/v2/data/dataflow/BIS/WS_CBPOL/1.0/M.{key}?startPeriod=1995-01&format=csv",
            {"User-Agent": HEADERS_JSON["User-Agent"], "Accept": "application/vnd.sdmx.data+csv;version=2.0.0, text/csv"},
        ),
    ]

    if out_file.exists() and out_file.stat().st_size > 1000:
        lines = [ln for ln in out_file.read_text(encoding="utf-8", errors="replace").splitlines() if ln.strip()]
        print(f"  [OK] BIS WS_CBPOL: {len(lines)-1} linhas [reaproveitada]")
        registros.append(
            {
                "fonte": "BIS SDMX API (WS_CBPOL)",
                "codigo": "WS_CBPOL",
                "slug": "bis_policy_rates_mensal",
                "descricao": "Central Bank Policy Rates (mensal, % a.a.) — 16 países + Área do Euro (XM)",
                "frequencia": "mensal",
                "status": "ok",
                "n_registros": len(lines) - 1,
                "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                "urls": [urls_tentar[0][0]],
            }
        )
        return registros

    last_err = ""
    for url, hdrs in urls_tentar:
        try:
            raw_bytes, charset = http_get_bytes(url, headers=hdrs, timeout=45, retries=2, sleep_base=2.0)
            text = raw_bytes.decode(charset, errors="replace")
            lines = [ln for ln in text.splitlines() if ln.strip()]
            if len(lines) < 50 or "," not in lines[0] or "<html" in lines[0].lower():
                raise RuntimeError(f"Resposta não-CSV do BIS (header={lines[0][:80] if lines else ''})")
            out_file.write_bytes(raw_bytes)
            print(f"  [OK] BIS WS_CBPOL: {len(lines)-1} observações mensais salvas ({len(raw_bytes):,} bytes)")
            registros.append(
                {
                    "fonte": "BIS SDMX API (WS_CBPOL)",
                    "codigo": "WS_CBPOL",
                    "slug": "bis_policy_rates_mensal",
                    "descricao": "Central Bank Policy Rates (mensal, % a.a.) — 16 países + Área do Euro (XM)",
                    "frequencia": "mensal",
                    "status": "ok",
                    "n_registros": len(lines) - 1,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": [url],
                }
            )
            return registros
        except Exception as exc:
            last_err = str(exc)
            time.sleep(1.0)

    print(f"  [ERRO] BIS WS_CBPOL: {last_err}")
    registros.append(
        {
            "fonte": "BIS SDMX API (WS_CBPOL)",
            "codigo": "WS_CBPOL",
            "slug": "bis_policy_rates_mensal",
            "descricao": "Central Bank Policy Rates (mensal)",
            "status": "erro",
            "erro": last_err,
            "urls": [u for u, _ in urls_tentar],
        }
    )
    return registros


# =============================================================================
# 3. FRED CSV PÚBLICO — JUROS SOBERANOS 10Y (OCDE MEI) PARA OS 16 PAÍSES
# =============================================================================

def coletar_fred_10y() -> list[dict[str, Any]]:
    print("\n=== [3/5] Coletando FRED / OCDE Juros Soberanos 10Y (testando todos os 16 países) ===")
    registros: list[dict[str, Any]] = []

    for iso3, iso2, nome, _ in PAISES:
        fid = f"IRLTLT01{iso2}M156N"
        url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={fid}"
        out_file = RAW_E5_DIR / f"fred_{fid}_bond10y_{iso3}.csv"
        try:
            reap = False
            if out_file.exists() and out_file.stat().st_size > 100:
                text = out_file.read_text(encoding="utf-8", errors="replace")
                reap = True
            else:
                raw_bytes, charset = http_get_bytes(url, timeout=30, retries=2, sleep_base=1.5)
                text = raw_bytes.decode(charset, errors="replace")
                lines_chk = [ln.strip() for ln in text.splitlines() if ln.strip()]
                if len(lines_chk) < 5 or "," not in lines_chk[0] or "<html" in lines_chk[0].lower():
                    raise RuntimeError("Resposta não-CSV recebida do FRED")
                out_file.write_bytes(raw_bytes)
                time.sleep(0.25)

            lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
            datas = [ln.split(",")[0] for ln in lines[1:] if len(ln.split(",")) >= 2 and ln.split(",")[1] not in ("", ".")]
            tag = " [reaproveitada]" if reap else ""
            print(f"  [OK] FRED 10Y {iso3} ({fid}): {len(datas)} obs ({datas[0]} a {datas[-1]}){tag}")
            registros.append(
                {
                    "fonte": "FRED / OECD MEI",
                    "codigo": fid,
                    "pais_iso3": iso3,
                    "slug": f"bond10y_{iso3}",
                    "descricao": f"Long-Term Government Bond Yields 10Y (% a.a., mensal) — {nome}",
                    "frequencia": "mensal",
                    "status": "ok",
                    "n_registros": len(datas),
                    "primeira_data": datas[0] if datas else None,
                    "ultima_data": datas[-1] if datas else None,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": [url],
                }
            )
        except urllib.error.HTTPError as exc_h:
            status_tag = "indisponivel_404" if exc_h.code == 404 else "erro"
            print(f"  [INDISP] FRED 10Y {iso3} ({fid}): HTTP {exc_h.code}")
            registros.append(
                {
                    "fonte": "FRED / OECD MEI",
                    "codigo": fid,
                    "pais_iso3": iso3,
                    "slug": f"bond10y_{iso3}",
                    "descricao": f"Long-Term Government Bond Yields 10Y — {nome}",
                    "status": status_tag,
                    "erro": f"HTTP {exc_h.code}",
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
# 4. WORLD BANK WDI API v2 (16 PAÍSES × 6 INDICADORES, 1995–2025, EM 2 LOTES)
# =============================================================================

WDI_INDICATORS = [
    ("FR.INR.RINR", "juro_real_wdi_pct", "Real interest rate (%)"),
    ("FR.INR.LEND", "juro_emprestimo_wdi_pct", "Lending interest rate (%)"),
    ("FR.INR.DPST", "juro_deposito_wdi_pct", "Deposit interest rate (%)"),
    ("NY.GNS.ICTR.ZS", "poupanca_bruta_pct_pib", "Gross savings (% of GDP)"),
    ("PX.REX.REER", "reer_idx", "Real effective exchange rate index (2010 = 100)"),
    ("FP.CPI.TOTL.ZG", "inflacao_cpi_wdi_pct", "Inflation, consumer prices (annual %)"),
]


def coletar_wdi() -> list[dict[str, Any]]:
    print("\n=== [4/5] Coletando World Bank WDI (16 países × 6 indicadores, 1995–2025, 2 lotes) ===")
    registros: list[dict[str, Any]] = []
    lotes = [
        "BRA;MEX;CHL;COL;POL;IND;IDN;ZAF",
        "TUR;USA;JPN;DEU;FRA;GBR;ITA;KOR",
    ]

    for ind, slug, desc in WDI_INDICATORS:
        out_file = RAW_E5_DIR / f"wdi_{ind.replace('.', '_')}_{slug}.json"
        urls_lote = [
            f"https://api.worldbank.org/v2/country/{lote}/indicator/{ind}?date=1995:2025&format=json&per_page=1000"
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
                    payload = http_get_json(url, timeout=30, retries=3, sleep_base=2.0)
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
            tag = " [reaproveitada]" if reap else ""
            print(
                f"  [OK] WDI {ind}: {len(valid_rows)}/{len(all_rows)} obs válidas "
                f"({anos[0] if anos else '-'} a {anos[-1] if anos else '-'}, {len(paises_ok)}/16 países){tag}"
            )
            registros.append(
                {
                    "fonte": "World Bank WDI",
                    "codigo": ind,
                    "slug": slug,
                    "descricao": desc,
                    "frequencia": "anual",
                    "status": "ok",
                    "n_registros": len(valid_rows),
                    "paises_cobertos": paises_ok,
                    "primeira_data": anos[0] if anos else None,
                    "ultima_data": anos[-1] if anos else None,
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


# =============================================================================
# 5. COMPLEMENTO BRASIL EX-ANTE (FOCUS OLINDA IPCA 12M + SWAP DI-PRÉ 360D)
# =============================================================================

def coletar_brasil_ex_ante() -> list[dict[str, Any]]:
    print("\n=== [5/5] Coletando Complemento Brasil Ex-Ante (Focus IPCA 12m + Swap DI-Pré 360d) ===")
    registros: list[dict[str, Any]] = []

    # 5a) BCB Olinda Focus API — Expectativa Mediana de IPCA 12 meses (Suavizada = 'S')
    focus_file = RAW_E5_DIR / "bcb_olinda_focus_ipca_12m_suavizada.json"
    qs = urllib.parse.quote("Indicador eq 'IPCA' and Suavizada eq 'S'", safe="'")
    focus_url = (
        "https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/"
        f"ExpectativasMercadoInflacao12Meses?$filter={qs}&$select=Data,Mediana,Media&$orderby=Data%20asc&$format=json"
    )
    try:
        payload = load_json_if_exists(focus_file)
        reap = False
        if isinstance(payload, dict) and payload.get("value"):
            reap = True
        else:
            payload = http_get_json(focus_url, timeout=60, retries=3, sleep_base=2.5)
            if not isinstance(payload, dict) or not payload.get("value"):
                raise RuntimeError("Lista 'value' vazia na API Olinda Focus.")
            save_json(focus_file, payload)
        vals = payload["value"]
        datas = [str(r.get("Data", ""))[:10] for r in vals if r.get("Data")]
        tag = " [reaproveitada]" if reap else ""
        print(f"  [OK] BCB Olinda Focus IPCA 12m: {len(vals)} obs diárias ({min(datas)} a {max(datas)}){tag}")
        registros.append(
            {
                "fonte": "BCB Olinda (Focus)",
                "codigo": "ExpectativasMercadoInflacao12Meses_IPCA_S",
                "slug": "focus_ipca_12m_suavizada",
                "descricao": "Expectativa de mercado (Mediana) para IPCA 12 meses à frente — suavizada (%)",
                "frequencia": "diaria",
                "status": "ok",
                "n_registros": len(vals),
                "primeira_data": min(datas),
                "ultima_data": max(datas),
                "arquivo_raw": str(focus_file.relative_to(SCRIPT_DIR.parent)),
                "urls": [focus_url],
            }
        )
    except Exception as exc:
        print(f"  [ERRO] BCB Olinda Focus IPCA 12m: {exc}")
        registros.append(
            {
                "fonte": "BCB Olinda (Focus)",
                "codigo": "ExpectativasMercadoInflacao12Meses_IPCA_S",
                "slug": "focus_ipca_12m_suavizada",
                "status": "erro",
                "erro": str(exc),
                "urls": [focus_url],
            }
        )

    # 5b) Swap DI-Pré 360 dias via Ipeadata (BMF12_SWAPDI36012)
    swap_file = RAW_E5_DIR / "ipeadata_BMF12_SWAPDI36012_swap_di_pre_360d.json"
    swap_urls = [
        "http://www.ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='BMF12_SWAPDI36012')",
        "https://www.ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='BMF12_SWAPDI36012')",
    ]
    try:
        payload = load_json_if_exists(swap_file)
        reap = False
        url_ok = swap_urls[0]
        if isinstance(payload, dict) and payload.get("value"):
            reap = True
        else:
            last_e = None
            for u in swap_urls:
                try:
                    payload = http_get_json(u, timeout=45, retries=2, sleep_base=2.0)
                    url_ok = u
                    break
                except Exception as e:
                    last_e = e
            if not isinstance(payload, dict) or not payload.get("value"):
                raise RuntimeError(f"Falha no Ipeadata BMF12_SWAPDI36012: {last_e}")
            save_json(swap_file, payload)

        vals = [r for r in payload["value"] if r.get("VALVALOR") is not None]
        datas = [str(r.get("VALDATA", ""))[:10] for r in vals]
        tag = " [reaproveitada]" if reap else ""
        print(f"  [OK] Ipeadata Swap DI-Pré 360d (BMF12_SWAPDI36012): {len(vals)} obs mensais ({min(datas)} a {max(datas)}){tag}")
        registros.append(
            {
                "fonte": "Ipeadata OData v4 (B3/BM&F)",
                "codigo": "BMF12_SWAPDI36012",
                "slug": "swap_di_pre_360d_mensal",
                "descricao": "Taxa referencial Swap DI x Pré-fixada 360 dias — média mensal (% a.a.)",
                "frequencia": "mensal",
                "status": "ok",
                "n_registros": len(vals),
                "primeira_data": min(datas),
                "ultima_data": max(datas),
                "arquivo_raw": str(swap_file.relative_to(SCRIPT_DIR.parent)),
                "urls": [url_ok],
            }
        )
    except Exception as exc:
        print(f"  [ERRO] Ipeadata Swap DI-Pré 360d: {exc}")
        registros.append(
            {
                "fonte": "Ipeadata OData v4 (B3/BM&F)",
                "codigo": "BMF12_SWAPDI36012",
                "slug": "swap_di_pre_360d_mensal",
                "status": "erro",
                "erro": str(exc),
                "urls": swap_urls,
            }
        )

    return registros


def main() -> int:
    try:
        sys.stdout.reconfigure(line_buffering=True)
    except Exception:
        pass

    inicio = datetime.now(timezone.utc)
    print(f"Iniciando coleta do Estudo 05 — Fiscal vs. Juros ({inicio.isoformat()})")
    print(f"Python: {sys.version.split()[0]} | Destino: {RAW_E5_DIR}")

    series: list[dict[str, Any]] = []
    series.extend(coletar_imf())
    series.extend(coletar_bis_policy_rates())
    series.extend(coletar_fred_10y())
    series.extend(coletar_wdi())
    series.extend(coletar_brasil_ex_ante())

    fim = datetime.now(timezone.utc)
    n_ok = sum(1 for s in series if s["status"] == "ok")
    n_indisp = sum(1 for s in series if s["status"] == "indisponivel_404")
    n_err = sum(1 for s in series if s["status"] not in ("ok", "indisponivel_404"))

    manifesto = {
        "projeto": "Brasil Economia — Estudo 05: Superávit/Déficit Primário vs. Taxa de Juros (16 Países 1995–2025 + Brasil Ex-Ante)",
        "data_extracao_utc": inicio.isoformat(),
        "conclusao_utc": fim.isoformat(),
        "duracao_segundos": round((fim - inicio).total_seconds(), 2),
        "python_versao": sys.version,
        "resumo": {
            "total_consultas": len(series),
            "sucesso": n_ok,
            "indisponivel_404": n_indisp,
            "erro": n_err,
        },
        "series": series,
    }

    manifesto_path = RAW_E5_DIR / "manifesto_extracao_estudo05.json"
    save_json(manifesto_path, manifesto)

    print("\n=== Resumo da Coleta — Estudo 05 ===")
    print(f"Sucesso: {n_ok}/{len(series)} | Indisponível (404 esperado em não-OCDE): {n_indisp} | Erros: {n_err}")
    print(f"Manifesto salvo em: {manifesto_path}")
    return 0 if n_ok > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
