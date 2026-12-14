"""
Coleta Oficial Complementar — Estudo 06:
Produtividade (PTF & Growth Accounting), Poupança Doméstica (Pública vs. Privada)
e Salário Mínimo (Mercado de Trabalho & Efeito Fiscal)

Fontes oficiais públicas (stdlib-only, resumível via cache local):
  1. FRED / Penn World Table 11.0 (11 países × 6 séries: RGDPNA, RKNANP, RTFPNA, EMPENG, HCIYIS, LABSHP)
  2. World Bank WDI API v2 (11 países × 17 indicadores, 1989/1990–2025, em 2 lotes)
  3. IBGE SIDRA API — Tabela 2072 (Contas Econômicas Trimestrais: PIB, RNDB, Consumo, Poupança Bruta, FBC, Cap/Nec Financiamento)
  4. Ipeadata OData v4 — MTE12_SALMIN12 (Salário Mínimo Nominal Vigente no Brasil, mensal)

Saídas em `dados/raw/estudo06/` + `dados/raw/estudo06/manifesto_extracao_estudo06.json`.
Não sobrescreve nenhum arquivo das Fases 1–2 nem dos Estudos 03–05.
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

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "dados" / "raw" / "estudo06"
RAW_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "BrasilEconomia-Curadoria/6.0 (Pesquisa Academica; Python-urllib)",
    "Accept": "application/json, text/csv, */*",
}

PAISES = [
    {"iso3": "BRA", "pwt": "BRA", "nome": "Brasil"},
    {"iso3": "KOR", "pwt": "KRA", "nome": "Coreia do Sul"},
    {"iso3": "CHN", "pwt": "CNA", "nome": "China"},
    {"iso3": "POL", "pwt": "PLA", "nome": "Polônia"},
    {"iso3": "CHL", "pwt": "CLA", "nome": "Chile"},
    {"iso3": "MEX", "pwt": "MXA", "nome": "México"},
    {"iso3": "USA", "pwt": "USA", "nome": "Estados Unidos"},
    {"iso3": "DEU", "pwt": "DEA", "nome": "Alemanha"},
    {"iso3": "JPN", "pwt": "JPA", "nome": "Japão"},
    {"iso3": "IND", "pwt": "INA", "nome": "Índia"},
    {"iso3": "ZAF", "pwt": "ZAA", "nome": "África do Sul"},
]

WDI_BATCH_1 = ["BRA", "KOR", "CHN", "POL", "CHL", "MEX"]
WDI_BATCH_2 = ["USA", "DEU", "JPN", "IND", "ZAF"]

PWT_INDICATORS = [
    ("RGDPNA", "666NRUG", "rgdpna", "PWT Real GDP at Constant National Prices (Mil. 2021 USD)"),
    ("RKNANP", "666NRUG", "rkna", "PWT Capital Stock at Constant National Prices (Mil. 2021 USD)"),
    ("RTFPNA", "632NRUG", "rtfpna", "PWT Total Factor Productivity at Constant National Prices (Index, 2021=1)"),
    ("EMPENG", "148NRUG", "emp", "PWT Number of Persons Engaged (Millions)"),
    ("HCIYIS", "066NRUG", "hc", "PWT Index of Human Capital per Person (Index)"),
    ("LABSHP", "156NRUG", "labsh", "PWT Share of Labour Compensation in GDP at Current National Prices"),
]

WDI_INDICATORS = [
    ("SL.GDP.PCAP.EM.KD", "produtividade_trabalho_ppc", "GDP per person employed (constant 2021 PPP $)", "1990:2025"),
    ("IP.PAT.RESD", "patentes_residentes", "Patent applications, residents", "1990:2025"),
    ("GB.XPD.RSDV.GD.ZS", "gasto_pd_pct_pib", "Research and development expenditure (% of GDP)", "1990:2025"),
    ("SP.POP.TOTL", "populacao_total", "Population, total", "1990:2025"),
    ("SE.XPD.TOTL.GD.ZS", "gasto_educacao_pct_pib", "Government expenditure on education, total (% of GDP)", "1990:2025"),
    ("SE.TER.ENRR", "matricula_superior_bruta_pct", "School enrollment, tertiary (% gross)", "1990:2025"),
    ("NV.AGR.TOTL.ZS", "va_agro_pct_pib", "Agriculture, forestry, and fishing, value added (% of GDP)", "1990:2025"),
    ("NV.IND.TOTL.ZS", "va_ind_total_pct_pib", "Industry (including construction), value added (% of GDP)", "1990:2025"),
    ("NV.IND.MANF.ZS", "va_ind_transf_pct_pib", "Manufacturing, value added (% of GDP)", "1990:2025"),
    ("NV.SRV.TOTL.ZS", "va_servicos_pct_pib", "Services, value added (% of GDP)", "1990:2025"),
    ("SL.AGR.EMPL.ZS", "emp_agro_pct", "Employment in agriculture (% of total employment, ILO)", "1990:2025"),
    ("SL.IND.EMPL.ZS", "emp_ind_total_pct", "Employment in industry (% of total employment, ILO)", "1990:2025"),
    ("SL.SRV.EMPL.ZS", "emp_servicos_pct", "Employment in services (% of total employment, ILO)", "1990:2025"),
    ("BN.CAB.XOKA.GD.ZS", "transacoes_correntes_pct_pib", "Current account balance (% of GDP)", "1990:2025"),
    ("NY.GNS.ICTR.ZS", "poupanca_bruta_pct_pib", "Gross savings (% of GDP)", "1990:2025"),
    ("NE.GDI.FTOT.ZS", "fbkf_pct_pib", "Gross fixed capital formation (% of GDP)", "1990:2025"),
    ("SI.POV.GINI", "indice_gini", "Gini index (World Bank estimate)", "1989:2025"),
]


def http_get_bytes(url: str, timeout: int = 45, retries: int = 3, sleep_base: float = 2.0) -> tuple[bytes, str]:
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read(), resp.headers.get_content_charset() or "utf-8"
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
    raise RuntimeError(f"Falha em {url} após {retries} tentativas: {last_err}")


def http_get_json(url: str, timeout: int = 45, retries: int = 3) -> Any:
    raw, cs = http_get_bytes(url, timeout=timeout, retries=retries)
    return json.loads(raw.decode(cs, errors="replace"))


def save_json(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


# =============================================================================
# 1. FRED / PENN WORLD TABLE 11.0 (11 PAÍSES × 6 INDICADORES)
# =============================================================================

def coletar_pwt_fred() -> list[dict[str, Any]]:
    print("\n=== [1/4] Coletando FRED / Penn World Table 11.0 (11 países × 6 séries) ===")
    registros: list[dict[str, Any]] = []

    for p in PAISES:
        iso3 = p["iso3"]
        pwt_code = p["pwt"]
        for pref, suf, slug_var, desc_var in PWT_INDICATORS:
            fid_primary = f"{pref}{pwt_code}{suf}"
            out_file = RAW_DIR / f"fred_pwt_{slug_var}_{iso3}.csv"
            url_used = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={fid_primary}"

            # Cache local
            if out_file.exists() and out_file.stat().st_size > 80:
                lines = [ln.strip() for ln in out_file.read_text(encoding="utf-8", errors="replace").splitlines() if ln.strip()]
                valid = [ln.split(",")[0] for ln in lines[1:] if len(ln.split(",")) >= 2 and ln.split(",")[1] not in ("", ".")]
                if valid:
                    fid_cached = lines[0].split(",")[1] if "," in lines[0] else fid_primary
                    print(f"  [CACHE] PWT {slug_var} {iso3} ({fid_cached}): {len(valid)} obs ({valid[0]} a {valid[-1]})")
                    registros.append({
                        "bloco": "Pilar1_PWT",
                        "fonte": "FRED / Penn World Table 11.0",
                        "codigo": fid_cached,
                        "pais_iso3": iso3,
                        "slug": f"pwt_{slug_var}_{iso3}",
                        "descricao": f"{desc_var} — {p['nome']}",
                        "frequencia": "anual",
                        "status": "ok",
                        "n_registros": len(valid),
                        "primeira_data": valid[0],
                        "ultima_data": valid[-1],
                        "arquivo_raw": str(out_file.relative_to(ROOT)),
                        "urls": [f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={fid_cached}"],
                    })
                    continue

            candidates = [fid_primary]
            if pwt_code != iso3:
                candidates.append(f"{pref}{iso3}{suf}")

            ok = False
            last_err = ""
            for fid in candidates:
                url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={fid}"
                try:
                    raw, cs = http_get_bytes(url, timeout=35, retries=2)
                    text = raw.decode(cs, errors="replace")
                    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
                    if len(lines) < 5 or "," not in lines[0]:
                        raise RuntimeError("CSV inválido")
                    valid = [ln.split(",")[0] for ln in lines[1:] if len(ln.split(",")) >= 2 and ln.split(",")[1] not in ("", ".")]
                    out_file.write_bytes(raw)
                    print(f"  [OK] PWT {slug_var:<6} {iso3} ({fid}): {len(valid)} obs ({valid[0]} a {valid[-1]})")
                    registros.append({
                        "bloco": "Pilar1_PWT",
                        "fonte": "FRED / Penn World Table 11.0",
                        "codigo": fid,
                        "pais_iso3": iso3,
                        "slug": f"pwt_{slug_var}_{iso3}",
                        "descricao": f"{desc_var} — {p['nome']}",
                        "frequencia": "anual",
                        "status": "ok",
                        "n_registros": len(valid),
                        "primeira_data": valid[0] if valid else None,
                        "ultima_data": valid[-1] if valid else None,
                        "arquivo_raw": str(out_file.relative_to(ROOT)),
                        "urls": [url],
                    })
                    ok = True
                    time.sleep(0.15)
                    break
                except urllib.error.HTTPError as exc:
                    last_err = f"HTTP {exc.code}"
                except Exception as exc:
                    last_err = str(exc)

            if not ok:
                status = "indisponivel_404" if "404" in last_err else "erro"
                tag = "INDISP" if status == "indisponivel_404" else "ERRO"
                print(f"  [{tag}] PWT {slug_var:<6} {iso3} ({fid_primary}): {last_err}")
                registros.append({
                    "bloco": "Pilar1_PWT",
                    "fonte": "FRED / Penn World Table 11.0",
                    "codigo": fid_primary,
                    "pais_iso3": iso3,
                    "slug": f"pwt_{slug_var}_{iso3}",
                    "descricao": f"{desc_var} — {p['nome']}",
                    "status": status,
                    "erro": last_err,
                    "urls": [url_used],
                })

    return registros


# =============================================================================
# 2. WORLD BANK WDI (11 PAÍSES × 17 INDICADORES, 2 LOTES)
# =============================================================================

def coletar_wdi() -> list[dict[str, Any]]:
    print("\n=== [2/4] Coletando World Bank WDI (11 países × 17 indicadores, 2 lotes) ===")
    registros: list[dict[str, Any]] = []

    for ind, slug, desc, date_rng in WDI_INDICATORS:
        out_file = RAW_DIR / f"wdi_{ind.replace('.', '_')}_{slug}.json"
        urls = [
            f"https://api.worldbank.org/v2/country/{';'.join(WDI_BATCH_1)}/indicator/{ind}?date={date_rng}&format=json&per_page=1000",
            f"https://api.worldbank.org/v2/country/{';'.join(WDI_BATCH_2)}/indicator/{ind}?date={date_rng}&format=json&per_page=1000",
        ]

        if out_file.exists() and out_file.stat().st_size > 200:
            cached = json.loads(out_file.read_text(encoding="utf-8"))
            recs = [r for elem in cached if isinstance(elem, list) for r in elem if isinstance(r, dict)]
            valid = [r for r in recs if r.get("value") is not None]
            paises_ok = sorted({r.get("countryiso3code") for r in valid if r.get("countryiso3code")})
            anos_ok = sorted({r.get("date") for r in valid if r.get("date")})
            print(f"  [CACHE] WDI {ind}: {len(valid)}/{len(recs)} obs válidas ({len(paises_ok)}/11 países)")
            registros.append({
                "bloco": "Pilares1_2_3_WDI",
                "fonte": "World Bank WDI",
                "codigo": ind,
                "slug": slug,
                "descricao": desc,
                "frequencia": "anual",
                "status": "ok",
                "n_registros": len(valid),
                "paises_cobertos": paises_ok,
                "primeira_data": anos_ok[0] if anos_ok else None,
                "ultima_data": anos_ok[-1] if anos_ok else None,
                "arquivo_raw": str(out_file.relative_to(ROOT)),
                "urls": urls,
            })
            continue

        try:
            combined: list[Any] = []
            for u in urls:
                data = http_get_json(u, timeout=45, retries=3)
                if not isinstance(data, list) or len(data) < 2 or not isinstance(data[1], list):
                    raise RuntimeError(f"Estrutura WDI inesperada em {u}")
                combined.extend(data)
                time.sleep(0.3)

            save_json(out_file, combined)
            recs = [r for elem in combined if isinstance(elem, list) for r in elem if isinstance(r, dict)]
            valid = [r for r in recs if r.get("value") is not None]
            paises_ok = sorted({r.get("countryiso3code") for r in valid if r.get("countryiso3code")})
            anos_ok = sorted({r.get("date") for r in valid if r.get("date")})
            print(
                f"  [OK] WDI {ind:<20}: {len(valid)}/{len(recs)} obs válidas "
                f"({anos_ok[0] if anos_ok else '-'} a {anos_ok[-1] if anos_ok else '-'}, {len(paises_ok)}/11 países)"
            )
            registros.append({
                "bloco": "Pilares1_2_3_WDI",
                "fonte": "World Bank WDI",
                "codigo": ind,
                "slug": slug,
                "descricao": desc,
                "frequencia": "anual",
                "status": "ok",
                "n_registros": len(valid),
                "paises_cobertos": paises_ok,
                "primeira_data": anos_ok[0] if anos_ok else None,
                "ultima_data": anos_ok[-1] if anos_ok else None,
                "arquivo_raw": str(out_file.relative_to(ROOT)),
                "urls": urls,
            })
        except Exception as exc:
            print(f"  [ERRO] WDI {ind}: {exc}")
            registros.append({
                "bloco": "Pilares1_2_3_WDI",
                "fonte": "World Bank WDI",
                "codigo": ind,
                "slug": slug,
                "descricao": desc,
                "status": "erro",
                "erro": str(exc),
                "urls": urls,
            })

    return registros


# =============================================================================
# 3. IBGE SIDRA TABELA 2072 — CONTAS ECONÔMICAS TRIMESTRAIS (POUPANÇA BRUTA)
# =============================================================================

def coletar_ibge_2072() -> list[dict[str, Any]]:
    print("\n=== [3/4] Coletando IBGE SIDRA Tabela 2072 (Contas Econômicas Trimestrais — Poupança Bruta) ===")
    out_file = RAW_DIR / "ibge_sidra_2072_contas_economicas_trimestrais.json"
    meta_file = RAW_DIR / "ibge_sidra_2072_metadados.json"
    url_meta = "https://servicodados.ibge.gov.br/api/v3/agregados/2072/metadados"
    urls = [url_meta]

    try:
        meta = http_get_json(url_meta, timeout=45, retries=3)
        save_json(meta_file, meta)
        var_ids = [str(v["id"]) for v in meta.get("variaveis", []) if v.get("id")]
        if not var_ids:
            raise RuntimeError("Nenhuma variável retornada nos metadados da tabela 2072.")
        url = f"https://apisidra.ibge.gov.br/values/t/2072/n1/all/v/{','.join(var_ids)}/p/all"
        urls.append(url)
        data = http_get_json(url, timeout=60, retries=3)
        if not isinstance(data, list) or len(data) < 10:
            raise RuntimeError("Resposta inesperada da API SIDRA 2072.")
        save_json(out_file, data)
        rows = data[1:]  # primeira linha é cabeçalho
        periodos = sorted({r.get("D3C") for r in rows if r.get("D3C") and r.get("V") not in (None, "", "-", "...", "..")})
        vars_ok = sorted({f"{r.get('D2C')}:{r.get('D2N')}" for r in rows if r.get("D2C")})
        print(f"  [OK] IBGE SIDRA 2072: {len(rows)} registros ({periodos[0]} a {periodos[-1]}, {len(vars_ok)} variáveis)")
        return [{
            "bloco": "Pilar2_Poupanca_IBGE",
            "fonte": "IBGE SIDRA (SCNT)",
            "codigo": "2072",
            "slug": "contas_economicas_trimestrais_poupanca",
            "descricao": "Contas Econômicas Trimestrais (PIB, RNB, RNDB, Consumo Final, Poupança Bruta, FBC, Cap/Nec Financiamento)",
            "frequencia": "trimestral",
            "status": "ok",
            "n_registros": len(rows),
            "primeira_data": periodos[0] if periodos else None,
            "ultima_data": periodos[-1] if periodos else None,
            "variaveis": vars_ok,
            "arquivo_raw": str(out_file.relative_to(ROOT)),
            "urls": urls,
        }]
    except Exception as exc:
        print(f"  [ERRO] IBGE SIDRA 2072: {exc}")
        return [{
            "bloco": "Pilar2_Poupanca_IBGE",
            "fonte": "IBGE SIDRA (SCNT)",
            "codigo": "2072",
            "slug": "contas_economicas_trimestrais_poupanca",
            "status": "erro",
            "erro": str(exc),
            "urls": urls,
        }]


# =============================================================================
# 4. IPEADATA ODATA v4 — MTE12_SALMIN12 (SALÁRIO MÍNIMO NOMINAL VIGENTE)
# =============================================================================

def coletar_salario_minimo_nominal() -> list[dict[str, Any]]:
    print("\n=== [4/4] Coletando Ipeadata MTE12_SALMIN12 (Salário Mínimo Nominal Vigente Brasil) ===")
    ser = "MTE12_SALMIN12"
    out_file = RAW_DIR / f"ipeadata_{ser}_salario_minimo_nominal.json"
    meta_file = RAW_DIR / f"ipeadata_{ser}_metadados.json"
    url_val = f"http://www.ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='{ser}')"
    url_meta = f"http://www.ipeadata.gov.br/api/odata4/Metadados('{ser}')"

    if out_file.exists() and out_file.stat().st_size > 1000:
        vals = json.loads(out_file.read_text(encoding="utf-8"))
        items = vals.get("value", []) if isinstance(vals, dict) else []
        datas = sorted(str(v.get("VALDATA", ""))[:10] for v in items if v.get("VALDATA") and v.get("VALVALOR") is not None)
        print(f"  [CACHE] Ipeadata {ser}: {len(datas)} obs mensais ({datas[0]} a {datas[-1]})")
        return [{
            "bloco": "Pilar3_SalarioMinimo",
            "fonte": "Ipeadata OData v4 (MTE)",
            "codigo": ser,
            "slug": "salario_minimo_nominal_mensal",
            "descricao": "Salário mínimo vigente nominal mensal (R$, pós-1994)",
            "frequencia": "mensal",
            "status": "ok",
            "n_registros": len(datas),
            "primeira_data": datas[0] if datas else None,
            "ultima_data": datas[-1] if datas else None,
            "arquivo_raw": str(out_file.relative_to(ROOT)),
            "urls": [url_val, url_meta],
        }]

    try:
        meta = http_get_json(url_meta, timeout=45, retries=3)
        save_json(meta_file, meta)
        vals = http_get_json(url_val, timeout=60, retries=3)
        items = vals.get("value", []) if isinstance(vals, dict) else []
        if not items:
            raise RuntimeError("Lista de valores vazia no Ipeadata.")
        save_json(out_file, vals)
        datas = sorted(str(v.get("VALDATA", ""))[:10] for v in items if v.get("VALDATA") and v.get("VALVALOR") is not None)
        print(f"  [OK] Ipeadata {ser}: {len(datas)} obs mensais ({datas[0]} a {datas[-1]})")
        return [{
            "bloco": "Pilar3_SalarioMinimo",
            "fonte": "Ipeadata OData v4 (MTE)",
            "codigo": ser,
            "slug": "salario_minimo_nominal_mensal",
            "descricao": "Salário mínimo vigente nominal mensal (R$, pós-1994)",
            "frequencia": "mensal",
            "status": "ok",
            "n_registros": len(datas),
            "primeira_data": datas[0] if datas else None,
            "ultima_data": datas[-1] if datas else None,
            "arquivo_raw": str(out_file.relative_to(ROOT)),
            "urls": [url_val, url_meta],
        }]
    except Exception as exc:
        print(f"  [ERRO] Ipeadata {ser}: {exc}")
        return [{
            "bloco": "Pilar3_SalarioMinimo",
            "fonte": "Ipeadata OData v4 (MTE)",
            "codigo": ser,
            "slug": "salario_minimo_nominal_mensal",
            "status": "erro",
            "erro": str(exc),
            "urls": [url_val, url_meta],
        }]


def main() -> int:
    try:
        sys.stdout.reconfigure(line_buffering=True)
    except Exception:
        pass

    inicio = datetime.now(timezone.utc)
    print(f"Iniciando coleta do Estudo 06 — Produtividade, Poupança e Salário Mínimo ({inicio.isoformat()})")
    print(f"Python: {sys.version.split()[0]} | Destino: {RAW_DIR}")

    series: list[dict[str, Any]] = []
    series.extend(coletar_pwt_fred())
    series.extend(coletar_wdi())
    series.extend(coletar_ibge_2072())
    series.extend(coletar_salario_minimo_nominal())

    fim = datetime.now(timezone.utc)
    n_ok = sum(1 for s in series if s.get("status") == "ok")
    n_404 = sum(1 for s in series if s.get("status") == "indisponivel_404")
    n_err = sum(1 for s in series if s.get("status") == "erro")

    manifesto = {
        "projeto": "Brasil Economia — Estudo 06: Produtividade (PTF & Growth Accounting), Poupança Doméstica e Salário Mínimo",
        "data_extracao_utc": inicio.isoformat(),
        "conclusao_utc": fim.isoformat(),
        "duracao_segundos": round((fim - inicio).total_seconds(), 2),
        "python_versao": sys.version,
        "resumo": {
            "total_consultas": len(series),
            "sucesso": n_ok,
            "indisponivel_404": n_404,
            "erro": n_err,
        },
        "series": series,
    }
    man_path = RAW_DIR / "manifesto_extracao_estudo06.json"
    save_json(man_path, manifesto)

    print("\n=== Resumo da Coleta — Estudo 06 ===")
    print(f"Sucesso: {n_ok}/{len(series)} | Indisponível (404): {n_404} | Erros: {n_err}")
    print(f"Manifesto salvo em: {man_path}")
    return 0 if n_err == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
