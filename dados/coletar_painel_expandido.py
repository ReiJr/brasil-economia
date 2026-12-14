#!/usr/bin/env python3
"""
Fase 2 — Coleta Automatizada do Painel Macroeconômico Expandido do Brasil (1989–atual)
Projeto: Brasil Economia — Agente 1 (Curador de Bibliografia e Dados)

Não sobrescreve nenhum arquivo da Fase 1. Todos os dados brutos desta fase são
salvos sem edição manual em `dados/raw/fase2/` com manifesto detalhado em
`dados/raw/fase2/manifesto_extracao_fase2.json`.

Blocos coletados:
  - Bloco A: Fiscal detalhado, DLSP, RTN/Investimento Público Federal e Crédito/Spread (BCB SGS + Tesouro Transparente CKAN)
  - Bloco B: Setor Externo, Commodities (IC-Br), Termos de Troca, EMBI+ e Taxas dos EUA (BCB SGS + Ipeadata + FRED)
  - Bloco C: Mercado de Trabalho Estrutural / Formalidade / Informalidade / Conta Própria (IBGE SIDRA 4092, 4097, 8529)
  - Bloco D: Produtividade, Estrutura Produtiva e Comparação Internacional — 7 países (World Bank WDI + FRED/Penn World Table)

Usa exclusivamente a biblioteca padrão do Python para máxima reprodutibilidade.
"""

from __future__ import annotations

import json
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
RAW_F2_DIR = SCRIPT_DIR / "raw" / "fase2"
RAW_F2_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "BrasilEconomia-Curadoria/2.0 (Pesquisa Academica; Python-urllib)",
    "Accept": "application/json, text/csv, */*",
}

TODAY = date.today()


def normalize_text(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text or "")
    ascii_only = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return " ".join(ascii_only.lower().split())


def http_get_bytes(
    url: str,
    timeout: int = 40,
    retries: int = 3,
    sleep_base: float = 2.5,
) -> tuple[bytes, str]:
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


def http_get_json(url: str, timeout: int = 40, retries: int = 3, sleep_base: float = 2.5) -> Any:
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


def parse_br_date(s: str) -> date:
    return datetime.strptime(s, "%d/%m/%Y").date()


# =============================================================================
# 1. BLOCO C — IBGE SIDRA (MERCADO DE TRABALHO ESTRUTURAL: 4092, 4097, 8529)
# =============================================================================

IBGE_TRABALHO_TABLES = [
    {
        "tabela": "4092",
        "slug": "pnadc_forca_trabalho_condicao",
        "descricao": "PNAD Contínua Trimestral - Pessoas de 14+ por condição em relação à força de trabalho e ocupação",
        "bloco": "C",
    },
    {
        "tabela": "4097",
        "slug": "pnadc_posicao_ocupacao_categoria",
        "descricao": "PNAD Contínua Trimestral - Ocupados por posição na ocupação e categoria do emprego no trabalho principal",
        "bloco": "C",
    },
    {
        "tabela": "8529",
        "slug": "pnadc_taxa_informalidade",
        "descricao": "PNAD Contínua Trimestral - Taxa de informalidade das pessoas ocupadas (definição oficial IBGE)",
        "bloco": "C",
    },
]


def coletar_ibge_bloco_c() -> list[dict[str, Any]]:
    print("\n=== [1/6] Bloco C — IBGE SIDRA (Mercado de Trabalho Estrutural) ===")
    registros: list[dict[str, Any]] = []

    for item in IBGE_TRABALHO_TABLES:
        tab = item["tabela"]
        slug = item["slug"]
        meta_file = RAW_F2_DIR / f"ibge_metadados_{tab}.json"
        data_file = RAW_F2_DIR / f"ibge_sidra_{tab}_{slug}.json"
        meta_url = f"https://servicodados.ibge.gov.br/api/v3/agregados/{tab}/metadados"
        urls = [meta_url]
        obs: list[str] = []

        try:
            meta = http_get_json(meta_url, timeout=40, retries=3)
            save_json(meta_file, meta)

            nome_oficial = meta.get("nome", item["descricao"])
            variaveis = meta.get("variaveis", [])
            classificacoes = meta.get("classificacoes", [])

            # Escolher variável principal (nível em mil pessoas para 4092/4097; taxa % para 8529)
            var_escolhida = None
            for v in variaveis:
                nm = normalize_text(v.get("nome", ""))
                un = normalize_text(v.get("unidade", ""))
                if "coeficiente" in nm or "variacao" in nm or "distribuicao" in nm:
                    continue
                if tab in ("4092", "4097") and ("mil pessoas" in un or "pessoas" in nm):
                    var_escolhida = v
                    break
                if tab == "8529" and ("taxa de informalidade" in nm or "%" in un):
                    var_escolhida = v
                    break
            if var_escolhida is None and variaveis:
                var_escolhida = variaveis[0]

            var_id = str(var_escolhida["id"]) if var_escolhida else "all"
            if var_escolhida:
                obs.append(f"Variável selecionada: {var_id} - {var_escolhida.get('nome')} ({var_escolhida.get('unidade')})")

            class_parts: list[str] = []
            for cl in classificacoes:
                c_id = cl["id"]
                cats = cl.get("categorias", [])
                # Para 8529 (se houver classificação sexo/cor/etc.), pegar apenas categoria "Total" para evitar explosão
                if tab == "8529":
                    total_cat = next((c for c in cats if normalize_text(c.get("nome", "")) == "total"), None)
                    if total_cat:
                        class_parts.append(f"/c{c_id}/{total_cat['id']}")
                        obs.append(f"Classificação c{c_id} ({cl.get('nome')}): fixada em Total ({total_cat['id']}).")
                    else:
                        class_parts.append(f"/c{c_id}/all")
                else:
                    class_parts.append(f"/c{c_id}/all")
                    obs.append(f"Classificação c{c_id} ({cl.get('nome')}): todas as {len(cats)} categorias.")

            sidra_url = f"https://apisidra.ibge.gov.br/values/t/{tab}/n1/all/v/{var_id}/p/all{''.join(class_parts)}"
            urls.append(sidra_url)
            dados = http_get_json(sidra_url, timeout=60, retries=3)
            if not isinstance(dados, list) or len(dados) < 2:
                raise RuntimeError(f"Resposta inesperada do SIDRA para tabela {tab}")

            save_json(data_file, dados)
            periodos = sorted({str(r.get("D3C", "")) for r in dados[1:] if r.get("D3C")})
            p_ini = periodos[0] if periodos else None
            p_fim = periodos[-1] if periodos else None
            n_obs = len(dados) - 1
            print(f"  [OK] IBGE SIDRA {tab} ({slug}): {n_obs} registros ({p_ini} a {p_fim})")
            registros.append(
                {
                    "bloco": item["bloco"],
                    "fonte": "IBGE SIDRA",
                    "codigo": tab,
                    "slug": slug,
                    "descricao": nome_oficial,
                    "frequencia": "trimestral",
                    "status": "ok",
                    "n_registros": n_obs,
                    "primeira_data_bruta": p_ini,
                    "ultima_data_bruta": p_fim,
                    "arquivo_raw": str(data_file.relative_to(SCRIPT_DIR.parent)),
                    "arquivo_metadados": str(meta_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": urls,
                    "observacoes": obs,
                }
            )
            time.sleep(0.4)
        except Exception as exc:
            print(f"  [ERRO] IBGE SIDRA {tab} ({slug}): {exc}")
            registros.append(
                {
                    "bloco": item["bloco"],
                    "fonte": "IBGE SIDRA",
                    "codigo": tab,
                    "slug": slug,
                    "descricao": item["descricao"],
                    "status": "erro",
                    "erro": str(exc),
                    "urls": urls,
                    "observacoes": obs,
                }
            )

    return registros


# =============================================================================
# 2. BLOCO D1 — WORLD BANK WDI API (7 PAÍSES × 9 INDICADORES, 1989–2025)
# =============================================================================

WDI_COUNTRIES = "BRA;KOR;CHN;POL;CHL;MEX;USA"
WDI_INDICATORS = [
    ("NY.GDP.PCAP.PP.KD", "pib_per_capita_ppc_const", "GDP per capita, PPP (constant international $)"),
    ("NE.GDI.FTOT.ZS", "fbkf_pct_pib", "Gross fixed capital formation (% of GDP)"),
    ("NV.IND.MANF.ZS", "industria_transf_pct_pib", "Manufacturing, value added (% of GDP)"),
    ("TX.VAL.MANF.ZS.UN", "exp_manufaturados_pct_merc", "Manufactures exports (% of merchandise exports)"),
    ("TX.VAL.TECH.MF.ZS", "exp_alta_tec_pct_manuf", "High-technology exports (% of manufactured exports)"),
    ("NY.GNS.ICTR.ZS", "poupanca_bruta_pct_pib", "Gross savings (% of GDP)"),
    ("SL.GDP.PCAP.EM.KD", "pib_por_ocupado_ppc_const", "GDP per person employed (constant PPP $)"),
    ("NE.TRD.GNFS.ZS", "abertura_comercial_pct_pib", "Trade (% of GDP)"),
    ("GB.XPD.RSDV.GD.ZS", "gasto_pd_pct_pib", "Research and development expenditure (% of GDP)"),
]


def coletar_wdi_bloco_d() -> list[dict[str, Any]]:
    print("\n=== [2/6] Bloco D1 — World Bank WDI API (7 países, 1989–2025) ===")
    registros: list[dict[str, Any]] = []

    for ind, slug, desc in WDI_INDICATORS:
        out_file = RAW_F2_DIR / f"wdi_{ind.replace('.', '_')}_{slug}.json"
        url = (
            f"https://api.worldbank.org/v2/country/{WDI_COUNTRIES}/indicator/{ind}"
            f"?date=1989:2025&format=json&per_page=1000"
        )
        try:
            payload = http_get_json(url, timeout=45, retries=3, sleep_base=2.0)
            if not isinstance(payload, list) or len(payload) < 2 or not isinstance(payload[1], list):
                raise RuntimeError(f"Payload WDI inesperado para {ind}")
            rows = payload[1]
            save_json(out_file, payload)

            valid_rows = [r for r in rows if r.get("value") is not None]
            anos = sorted({str(r.get("date")) for r in valid_rows if r.get("date")})
            paises = sorted({str(r.get("countryiso3code")) for r in valid_rows if r.get("countryiso3code")})
            nome_of = rows[0].get("indicator", {}).get("value") if rows else desc
            print(
                f"  [OK] WDI {ind}: {len(valid_rows)}/{len(rows)} obs válidas "
                f"({anos[0] if anos else '-'} a {anos[-1] if anos else '-'}, {len(paises)} países)"
            )
            registros.append(
                {
                    "bloco": "D",
                    "fonte": "World Bank WDI",
                    "codigo": ind,
                    "slug": slug,
                    "descricao": nome_of,
                    "frequencia": "anual",
                    "status": "ok",
                    "n_registros": len(valid_rows),
                    "n_registros_brutos": len(rows),
                    "paises_cobertos": paises,
                    "primeira_data_bruta": anos[0] if anos else None,
                    "ultima_data_bruta": anos[-1] if anos else None,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": [url],
                    "observacoes": [],
                }
            )
            time.sleep(0.3)
        except Exception as exc:
            print(f"  [ERRO] WDI {ind}: {exc}")
            registros.append(
                {
                    "bloco": "D",
                    "fonte": "World Bank WDI",
                    "codigo": ind,
                    "slug": slug,
                    "descricao": desc,
                    "status": "erro",
                    "erro": str(exc),
                    "urls": [url],
                    "observacoes": [],
                }
            )

    return registros


# =============================================================================
# 3. BLOCOS B5 & D2 — FRED CSV PÚBLICO (FEDFUNDS, DGS10, PWT TFP 7 PAÍSES)
# =============================================================================

FRED_SERIES = [
    ("FEDFUNDS", "B", "fed_funds_rate", "Federal Funds Effective Rate (% a.a., mensal)", "mensal"),
    ("DGS10", "B", "us_treasury_10y", "Market Yield on U.S. Treasury Securities at 10-Year Constant Maturity (% a.a., diária)", "diaria"),
    ("RTFPNABRA632NRUG", "D", "pwt_tfp_BRA", "PWT Total Factor Productivity at Constant National Prices — Brazil", "anual"),
    ("RTFPNAKRA632NRUG", "D", "pwt_tfp_KOR", "PWT Total Factor Productivity at Constant National Prices — South Korea", "anual"),
    ("RTFPNACNA632NRUG", "D", "pwt_tfp_CHN", "PWT Total Factor Productivity at Constant National Prices — China", "anual"),
    ("RTFPNAPLA632NRUG", "D", "pwt_tfp_POL", "PWT Total Factor Productivity at Constant National Prices — Poland", "anual"),
    ("RTFPNACLA632NRUG", "D", "pwt_tfp_CHL", "PWT Total Factor Productivity at Constant National Prices — Chile", "anual"),
    ("RTFPNAMXA632NRUG", "D", "pwt_tfp_MEX", "PWT Total Factor Productivity at Constant National Prices — Mexico", "anual"),
    ("RTFPNAUSA632NRUG", "D", "pwt_tfp_USA", "PWT Total Factor Productivity at Constant National Prices — United States", "anual"),
]


def coletar_fred() -> list[dict[str, Any]]:
    print("\n=== [3/6] Blocos B5 & D2 — FRED CSV Público (EUA Juros + PWT PTF 7 países) ===")
    registros: list[dict[str, Any]] = []

    for fid, bloco, slug, desc, freq in FRED_SERIES:
        out_file = RAW_F2_DIR / f"fred_{fid}_{slug}.csv"
        url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={fid}"
        try:
            raw_bytes, charset = http_get_bytes(url, timeout=45, retries=3, sleep_base=2.0)
            text = raw_bytes.decode(charset, errors="replace")
            lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
            if len(lines) < 5 or "," not in lines[0]:
                raise RuntimeError(f"CSV inesperado do FRED para {fid} (primeira linha: {lines[0] if lines else ''})")

            out_file.write_bytes(raw_bytes)
            datas_validas: list[str] = []
            for ln in lines[1:]:
                parts = ln.split(",")
                if len(parts) >= 2 and parts[1] not in ("", "."):
                    datas_validas.append(parts[0])
            print(
                f"  [OK] FRED {fid} ({slug}): {len(datas_validas)} obs válidas "
                f"({datas_validas[0] if datas_validas else '-'} a {datas_validas[-1] if datas_validas else '-'})"
            )
            registros.append(
                {
                    "bloco": bloco,
                    "fonte": "FRED (Federal Reserve Bank of St. Louis)",
                    "codigo": fid,
                    "slug": slug,
                    "descricao": desc,
                    "frequencia": freq,
                    "status": "ok",
                    "n_registros": len(datas_validas),
                    "primeira_data_bruta": datas_validas[0] if datas_validas else None,
                    "ultima_data_bruta": datas_validas[-1] if datas_validas else None,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": [url],
                    "observacoes": [],
                }
            )
            time.sleep(0.35)
        except Exception as exc:
            print(f"  [ERRO] FRED {fid} ({slug}): {exc}")
            registros.append(
                {
                    "bloco": bloco,
                    "fonte": "FRED",
                    "codigo": fid,
                    "slug": slug,
                    "descricao": desc,
                    "status": "erro",
                    "erro": str(exc),
                    "urls": [url],
                    "observacoes": [],
                }
            )

    return registros


# =============================================================================
# 4. BLOCO B2/B3 — IPEADATA ODATA v4 (TERMOS DE TROCA + EMBI+ BRASIL)
# =============================================================================

IPEA_F2_SERIES = [
    ("FUNCEX12_TTR12", "B", "termos_de_troca_funcex", "Termos de troca - índice (Funcex, mensal)"),
    ("JPM366_EMBI366", "B", "embi_risco_brasil", "EMBI+ Risco-Brasil (JP Morgan, diária — descontinuada em jul/2024)"),
]


def ipea_get_json(path_and_query: str, timeout: int = 45) -> tuple[Any, str]:
    bases = [
        "http://www.ipeadata.gov.br/api/odata4",
        "https://www.ipeadata.gov.br/api/odata4",
    ]
    last_err: Exception | None = None
    for base in bases:
        url = f"{base}/{path_and_query.lstrip('/')}"
        try:
            return http_get_json(url, timeout=timeout, retries=2, sleep_base=2.0), url
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"Ipeadata inacessível em {path_and_query}: {last_err}")


def coletar_ipeadata_fase2() -> list[dict[str, Any]]:
    print("\n=== [4/6] Bloco B — Ipeadata OData v4 (Termos de Troca e EMBI+ Brasil) ===")
    registros: list[dict[str, Any]] = []
    metadados: dict[str, Any] = {}

    for sercodigo, bloco, slug, desc_fb in IPEA_F2_SERIES:
        out_file = RAW_F2_DIR / f"ipeadata_{sercodigo}_{slug}.json"
        urls: list[str] = []
        obs: list[str] = []
        try:
            meta_resp, meta_url = ipea_get_json(f"Metadados('{sercodigo}')", timeout=45)
            urls.append(meta_url)
            meta_item = meta_resp.get("value", [meta_resp])[0] if isinstance(meta_resp, dict) else {}
            metadados[sercodigo] = meta_item

            val_resp, val_url = ipea_get_json(f"ValoresSerie(SERCODIGO='{sercodigo}')", timeout=60)
            urls.append(val_url)
            valores = val_resp.get("value", []) if isinstance(val_resp, dict) else []
            if not valores:
                raise RuntimeError("Lista de valores vazia no Ipeadata.")

            save_json(out_file, val_resp)
            datas = sorted(str(v.get("VALDATA", ""))[:10] for v in valores if v.get("VALDATA") and v.get("VALVALOR") is not None)
            nome_of = meta_item.get("SERNOME") or desc_fb
            freq = meta_item.get("PERNOME") or "desconhecida"
            unid = meta_item.get("UNINOME") or ""
            obs.append(f"Unidade: {unid} | Frequência: {freq} | Fonte: {meta_item.get('FNTSIGLA')} | Status: {meta_item.get('SERSTATUS')}")

            print(f"  [OK] Ipeadata {sercodigo} ({slug}): {len(datas)} obs válidas ({datas[0]} a {datas[-1]})")
            registros.append(
                {
                    "bloco": bloco,
                    "fonte": "Ipeadata OData v4",
                    "codigo": sercodigo,
                    "slug": slug,
                    "descricao": nome_of,
                    "frequencia": freq,
                    "unidade": unid,
                    "status": "ok",
                    "n_registros": len(datas),
                    "primeira_data_bruta": datas[0] if datas else None,
                    "ultima_data_bruta": datas[-1] if datas else None,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": urls,
                    "observacoes": obs,
                }
            )
            time.sleep(0.4)
        except Exception as exc:
            print(f"  [ERRO] Ipeadata {sercodigo} ({slug}): {exc}")
            registros.append(
                {
                    "bloco": bloco,
                    "fonte": "Ipeadata OData v4",
                    "codigo": sercodigo,
                    "slug": slug,
                    "descricao": desc_fb,
                    "status": "erro",
                    "erro": str(exc),
                    "urls": urls,
                    "observacoes": obs,
                }
            )

    if metadados:
        save_json(RAW_F2_DIR / "ipeadata_metadados_fase2.json", metadados)
    return registros


# =============================================================================
# 5. BLOCO A3 — TESOURO TRANSPARENTE CKAN (RESULTADO DO TESOURO NACIONAL - RTN)
# =============================================================================

def coletar_tesouro_rtn() -> list[dict[str, Any]]:
    print("\n=== [5/6] Bloco A3 — Tesouro Transparente CKAN (RTN — Despesa Primária e Investimento Público) ===")
    registros: list[dict[str, Any]] = []
    ckan_url = "https://www.tesourotransparente.gov.br/ckan/api/3/action/package_show?id=resultado-do-tesouro-nacional"
    meta_file = RAW_F2_DIR / "tesouro_rtn_ckan_meta.json"
    urls = [ckan_url]
    obs: list[str] = []

    try:
        pkg = http_get_json(ckan_url, timeout=45, retries=3)
        save_json(meta_file, pkg)
        if not pkg.get("success"):
            raise RuntimeError("API CKAN retornou success=false")

        resources = pkg.get("result", {}).get("resources", [])
        # Selecionar o recurso de Série Histórica Mensal (XLSX) — priorizar "Série Histórica" e formato XLSX
        escolhido = None
        for res in resources:
            nm = normalize_text(res.get("name", "") + " " + res.get("description", ""))
            fmt = normalize_text(res.get("format", ""))
            url_r = str(res.get("url", ""))
            if ("serie historica" in nm or "mensal" in nm) and ("xlsx" in fmt or url_r.lower().endswith(".xlsx")):
                if "dicionario" not in nm and "metodologia" not in nm and "nota" not in nm:
                    escolhido = res
                    break
        if escolhido is None:
            for res in resources:
                fmt = normalize_text(res.get("format", ""))
                url_r = str(res.get("url", ""))
                if "xlsx" in fmt or url_r.lower().endswith(".xlsx"):
                    escolhido = res
                    break

        if not escolhido or not escolhido.get("url"):
            raise RuntimeError(f"Nenhum recurso XLSX encontrado entre {len(resources)} recursos do RTN.")

        dl_url = str(escolhido["url"])
        urls.append(dl_url)
        obs.append(f"Recurso CKAN selecionado: {escolhido.get('name')} | Formato: {escolhido.get('format')} | Última modificação: {escolhido.get('last_modified')}")
        raw_bytes, _ = http_get_bytes(dl_url, timeout=60, retries=3, sleep_base=2.0)

        out_file = RAW_F2_DIR / "tesouro_rtn_serie_historica.xlsx"
        out_file.write_bytes(raw_bytes)
        print(f"  [OK] Tesouro Nacional RTN: {len(raw_bytes):,} bytes salvos ({escolhido.get('name')})")

        registros.append(
            {
                "bloco": "A",
                "fonte": "Tesouro Nacional (CKAN Tesouro Transparente)",
                "codigo": "RTN-SERIE-HISTORICA",
                "slug": "tesouro_rtn_serie_historica",
                "descricao": escolhido.get("name") or "Resultado do Tesouro Nacional - Série Histórica Mensal",
                "frequencia": "mensal",
                "status": "ok",
                "n_bytes": len(raw_bytes),
                "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                "arquivo_metadados": str(meta_file.relative_to(SCRIPT_DIR.parent)),
                "urls": urls,
                "observacoes": obs,
            }
        )
    except Exception as exc:
        print(f"  [ERRO] Tesouro Nacional RTN: {exc}")
        registros.append(
            {
                "bloco": "A",
                "fonte": "Tesouro Nacional (CKAN Tesouro Transparente)",
                "codigo": "RTN-SERIE-HISTORICA",
                "slug": "tesouro_rtn_serie_historica",
                "descricao": "Resultado do Tesouro Nacional - Série Histórica Mensal",
                "status": "erro",
                "erro": str(exc),
                "urls": urls,
                "observacoes": obs,
            }
        )

    return registros


# =============================================================================
# 6. BLOCOS A & B — BANCO CENTRAL DO BRASIL (SGS — 16 SÉRIES MENSAIS)
# =============================================================================

BCB_F2_SERIES = [
    # Bloco A — Fiscal e Dívida
    (5793, "A", "nfsp_primario_12m_pct_pib", "NFSP sem desvalorização cambial - Primário acumulado 12m (% PIB, Setor Público Consolidado; +=déficit, -=superávit)", 1991),
    (5760, "A", "nfsp_juros_nominais_12m_pct_pib", "NFSP sem desvalorização cambial - Juros nominais acumulados 12m (% PIB, Setor Público Consolidado)", 1991),
    (5727, "A", "nfsp_nominal_12m_pct_pib", "NFSP sem desvalorização cambial - Nominal acumulado 12m (% PIB, Setor Público Consolidado)", 1991),
    (4513, "A", "dlsp_pct_pib", "Dívida Líquida do Setor Público (% PIB) - Total - Setor Público Consolidado", 1991),
    # Bloco A — Crédito e Juros Bancários
    (20622, "A", "credito_total_pct_pib", "Saldo da carteira de crédito em relação ao PIB (%) - Total", 2007),
    (20625, "A", "credito_livre_pct_pib", "Saldo da carteira de crédito com recursos livres em relação ao PIB (%) - Total", 2007),
    (20628, "A", "credito_direcionado_pct_pib", "Saldo da carteira de crédito com recursos direcionados em relação ao PIB (%) - Total", 2007),
    (20714, "A", "taxa_juros_credito_total_aa", "Taxa média de juros das operações de crédito (% a.a.) - Total", 2011),
    (20783, "A", "spread_credito_total_pp", "Spread médio das operações de crédito (p.p.) - Total", 2011),
    # Bloco B — Commodities (IC-Br) e Setor Externo
    (27574, "B", "icbr_geral_brl", "Índice de Commodities - Brasil (IC-Br) Geral em Reais", 1998),
    (29042, "B", "icbr_geral_usd", "Índice de Commodities - Brasil (IC-Br) Geral em Dólares", 1998),
    (27575, "B", "icbr_agro_brl", "Índice de Commodities - Brasil (IC-Br) Agropecuária em Reais", 1998),
    (27576, "B", "icbr_metal_brl", "Índice de Commodities - Brasil (IC-Br) Metal em Reais", 1998),
    (27577, "B", "icbr_energia_brl", "Índice de Commodities - Brasil (IC-Br) Energia em Reais", 1998),
    (23079, "B", "transacoes_correntes_12m_pct_pib", "Transações correntes acumuladas em 12 meses (% PIB)", 1995),
    (23080, "B", "idp_12m_pct_pib", "Investimento direto no país (IDP) acumulado em 12 meses (% PIB)", 1995),
]


def gerar_janelas_10a(ano_inicio: int, data_fim: date) -> list[tuple[str, str]]:
    janelas: list[tuple[str, str]] = []
    cur = date(ano_inicio, 1, 1)
    while cur <= data_fim:
        fim = min(date(cur.year + 9, 12, 31), data_fim)
        janelas.append((cur.strftime("%d/%m/%Y"), fim.strftime("%d/%m/%Y")))
        cur = date(fim.year + 1, 1, 1)
    return janelas


def coletar_bcb_fase2() -> list[dict[str, Any]]:
    print("\n=== [6/6] Blocos A & B — Banco Central do Brasil (SGS — 16 séries mensais) ===")
    registros: list[dict[str, Any]] = []

    for cod, bloco, slug, desc, ano_ini in BCB_F2_SERIES:
        out_file = RAW_F2_DIR / f"bcb_sgs_{cod}_{slug}.json"
        urls: list[str] = []
        obs: list[str] = []

        # Reaproveitar se já foi coletado integralmente nesta fase
        existente = load_json_if_exists(out_file)
        if isinstance(existente, list) and len(existente) >= 100:
            print(
                f"  [OK] BCB {cod} ({slug}): {len(existente)} obs "
                f"({existente[0].get('data')} a {existente[-1].get('data')}) [reaproveitada]"
            )
            registros.append(
                {
                    "bloco": bloco,
                    "fonte": "BCB SGS",
                    "codigo": str(cod),
                    "slug": slug,
                    "descricao": desc,
                    "frequencia": "mensal",
                    "status": "ok",
                    "n_registros": len(existente),
                    "primeira_data_bruta": existente[0].get("data"),
                    "ultima_data_bruta": existente[-1].get("data"),
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": [
                        f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial=01/01/{ano_ini}&dataFinal={TODAY.strftime('%d/%m/%Y')}"
                    ],
                    "observacoes": ["Reaproveitada de extração raw íntegra anterior desta fase."],
                }
            )
            continue

        s_ini = f"01/01/{ano_ini}"
        s_fim = TODAY.strftime("%d/%m/%Y")
        url_full = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial={s_ini}&dataFinal={s_fim}"
        urls.append(url_full)

        try:
            por_data: dict[str, dict[str, Any]] = {}
            falhas: list[str] = []
            try:
                chunk = http_get_json(url_full, timeout=30, retries=3, sleep_base=3.0)
                if isinstance(chunk, list):
                    for r in chunk:
                        if isinstance(r, dict) and r.get("data"):
                            por_data[r["data"]] = r
            except urllib.error.HTTPError as exc_http:
                if exc_http.code == 400:
                    obs.append("Consulta completa retornou HTTP 400; fatiando em blocos de 10 anos.")
                    for ji, jf in gerar_janelas_10a(ano_ini, TODAY):
                        u_sub = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial={ji}&dataFinal={jf}"
                        urls.append(u_sub)
                        try:
                            sc = http_get_json(u_sub, timeout=30, retries=3, sleep_base=3.0)
                            if isinstance(sc, list):
                                for r in sc:
                                    if isinstance(r, dict) and r.get("data"):
                                        por_data[r["data"]] = r
                        except urllib.error.HTTPError as e2:
                            if e2.code != 404:
                                falhas.append(f"{ji}-{jf} (HTTP {e2.code})")
                        except Exception as e2:
                            falhas.append(f"{ji}-{jf} ({e2})")
                        time.sleep(2.0)
                else:
                    raise

            dados = sorted(por_data.values(), key=lambda r: parse_br_date(r["data"]))
            if not dados:
                raise RuntimeError("Nenhum registro retornado pelo BCB SGS.")

            save_json(out_file, dados)
            status = "ok" if not falhas else "parcial"
            tag = "OK" if status == "ok" else "PARCIAL"
            print(
                f"  [{tag}] BCB {cod} ({slug}): {len(dados)} obs "
                f"({dados[0].get('data')} a {dados[-1].get('data')})"
            )
            registros.append(
                {
                    "bloco": bloco,
                    "fonte": "BCB SGS",
                    "codigo": str(cod),
                    "slug": slug,
                    "descricao": desc,
                    "frequencia": "mensal",
                    "status": status,
                    "n_registros": len(dados),
                    "primeira_data_bruta": dados[0].get("data"),
                    "ultima_data_bruta": dados[-1].get("data"),
                    "janelas_com_falha": falhas,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": urls,
                    "observacoes": obs,
                }
            )
        except Exception as exc:
            print(f"  [ERRO] BCB {cod} ({slug}): {exc}")
            registros.append(
                {
                    "bloco": bloco,
                    "fonte": "BCB SGS",
                    "codigo": str(cod),
                    "slug": slug,
                    "descricao": desc,
                    "frequencia": "mensal",
                    "status": "erro",
                    "erro": str(exc),
                    "urls": urls,
                    "observacoes": obs,
                }
            )
        time.sleep(2.0)

    return registros


def main() -> int:
    try:
        sys.stdout.reconfigure(line_buffering=True)
    except Exception:
        pass

    inicio = datetime.now(timezone.utc)
    print(f"Iniciando coleta da Fase 2 — Painel Macroeconômico Expandido ({inicio.isoformat()})")
    print(f"Python: {sys.version.split()[0]} | Destino: {RAW_F2_DIR}")

    series: list[dict[str, Any]] = []
    series.extend(coletar_ibge_bloco_c())
    series.extend(coletar_wdi_bloco_d())
    series.extend(coletar_fred())
    series.extend(coletar_ipeadata_fase2())
    series.extend(coletar_tesouro_rtn())
    series.extend(coletar_bcb_fase2())

    fim = datetime.now(timezone.utc)
    n_ok = sum(1 for s in series if s["status"] == "ok")
    n_parcial = sum(1 for s in series if s["status"] == "parcial")
    n_err = sum(1 for s in series if s["status"] == "erro")

    manifesto = {
        "projeto": "Brasil Economia — Fase 2: Painel Macroeconômico Expandido (1989–atual)",
        "data_extracao_utc": inicio.isoformat(),
        "conclusao_utc": fim.isoformat(),
        "duracao_segundos": round((fim - inicio).total_seconds(), 2),
        "python_versao": sys.version,
        "resumo": {
            "total_series": len(series),
            "sucesso": n_ok,
            "parcial": n_parcial,
            "erro": n_err,
        },
        "series": series,
    }

    manifesto_path = RAW_F2_DIR / "manifesto_extracao_fase2.json"
    save_json(manifesto_path, manifesto)

    print("\n=== Resumo da Coleta — Fase 2 ===")
    print(f"Sucesso: {n_ok}/{len(series)} | Parciais: {n_parcial} | Erros: {n_err}")
    print(f"Manifesto salvo em: {manifesto_path}")
    return 0 if n_ok > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
