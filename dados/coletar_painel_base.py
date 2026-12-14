#!/usr/bin/env python3
"""
Coleta automatizada do Painel Macroeconômico Base do Brasil (1989–atual)
Projeto: Brasil Economia — Agente 1 (Curador de Bibliografia e Dados)

Fontes públicas primárias:
  1. IBGE (API de Metadados + API SIDRA: Contas Nacionais, PNAD Contínua, IPCA)
  2. Ipeadata (API OData v4: séries longas desde <= 1989 + espelhos oficiais BCB)
  3. Banco Central do Brasil (BCB SGS: Selic, IPCA, Câmbio nominal/real, DBGG)

Todos os arquivos brutos são salvos sem edição manual em `dados/raw/`
juntamente com `dados/raw/manifesto_extracao.json`.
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

# Diretórios do projeto
SCRIPT_DIR = Path(__file__).resolve().parent
RAW_DIR = SCRIPT_DIR / "raw"
RAW_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "BrasilEconomia-Curadoria/1.0 (Pesquisa Academica; Python-urllib)",
    "Accept": "application/json",
}

START_YEAR = 1989
TODAY = date.today()


def normalize_text(text: str) -> str:
    """Remove acentos e normaliza espaços/caixa para busca robusta em metadados."""
    nfkd = unicodedata.normalize("NFKD", text or "")
    ascii_only = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return " ".join(ascii_only.lower().split())


def http_get_json(
    url: str,
    timeout: int = 25,
    retries: int = 3,
    sleep_base: float = 2.5,
) -> Any:
    """Executa GET retornando JSON decodificado, com backoff exponencial em erros transitórios."""
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw_bytes = resp.read()
                charset = resp.headers.get_content_charset() or "utf-8"
                text = raw_bytes.decode(charset, errors="replace")
                return json.loads(text)
        except urllib.error.HTTPError as exc:
            last_err = exc
            if exc.code in (400, 404):
                raise
            if attempt < retries:
                wait = sleep_base * (2 ** (attempt - 1))
                time.sleep(wait)
        except Exception as exc:
            last_err = exc
            if attempt < retries:
                wait = sleep_base * (2 ** (attempt - 1))
                time.sleep(wait)
    raise RuntimeError(f"Falha ao consultar {url} após {retries} tentativas: {last_err}")


def save_json(path: Path, data: Any) -> None:
    """Salva objeto JSON em UTF-8 preservando acentuação."""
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
# 1. IBGE — API DE METADADOS + API SIDRA
# =============================================================================

IBGE_TABLES = [
    {
        "tabela": "1846",
        "slug": "cnt_valores_correntes",
        "descricao": "Contas Nacionais Trimestrais - Valores a preços correntes (R$ milhões)",
        "frequencia_esperada": "trimestral",
        "modo": "cnt_c11255",
    },
    {
        "tabela": "1621",
        "slug": "cnt_volume_dessazonalizado",
        "descricao": "Contas Nacionais Trimestrais - Série encadeada do índice de volume trimestral com ajuste sazonal",
        "frequencia_esperada": "trimestral",
        "modo": "cnt_c11255",
    },
    {
        "tabela": "6381",
        "slug": "pnadc_taxa_desocupacao",
        "descricao": "PNAD Contínua Mensal - Taxa de desocupação (trimestre móvel, %)",
        "frequencia_esperada": "mensal_trimestre_movel",
        "modo": "simples",
    },
    {
        "tabela": "6387",
        "slug": "pnadc_rendimento_medio_real_efetivo",
        "descricao": "PNAD Contínua Mensal - Rendimento médio real efetivamente recebido (todos os trabalhos)",
        "frequencia_esperada": "mensal_trimestre_movel",
        "modo": "simples",
    },
    {
        "tabela": "6390",
        "slug": "pnadc_rendimento_medio_real_habitual",
        "descricao": "PNAD Contínua Mensal - Rendimento médio real habitualmente recebido (todos os trabalhos)",
        "frequencia_esperada": "mensal_trimestre_movel",
        "modo": "simples",
    },
    {
        "tabela": "1737",
        "slug": "ipca_variacao_mensal",
        "descricao": "IPCA - Série histórica - Variação mensal (%) [Fonte primária IBGE]",
        "frequencia_esperada": "mensal",
        "modo": "simples",
    },
]


def coletar_ibge() -> list[dict[str, Any]]:
    print("\n=== [1/3] Coletando IBGE (Metadados + SIDRA) ===")
    registros_manifesto: list[dict[str, Any]] = []

    for item in IBGE_TABLES:
        tab = item["tabela"]
        slug = item["slug"]
        meta_file = RAW_DIR / f"ibge_metadados_{tab}.json"
        data_file = RAW_DIR / f"ibge_sidra_{tab}_{slug}.json"
        meta_url = f"https://servicodados.ibge.gov.br/api/v3/agregados/{tab}/metadados"
        urls_consultadas = [meta_url]
        observacoes: list[str] = []

        try:
            meta = http_get_json(meta_url, timeout=35, retries=3, sleep_base=2.0)
            save_json(meta_file, meta)

            nome_oficial = meta.get("nome", item["descricao"])
            variaveis = meta.get("variaveis", [])
            classificacoes = meta.get("classificacoes", [])

            if item["modo"] == "cnt_c11255":
                var_ids = [str(v["id"]) for v in variaveis]
                var_param = ",".join(var_ids) if len(var_ids) <= 3 else str(var_ids[0])
                class_part = ""
                if classificacoes:
                    c_id = classificacoes[0]["id"]
                    cats = classificacoes[0].get("categorias", [])
                    observacoes.append(
                        f"Classificação c{c_id} ({classificacoes[0].get('nome')}) com {len(cats)} categorias."
                    )
                    class_part = f"/c{c_id}/all"
                sidra_url = f"https://apisidra.ibge.gov.br/values/t/{tab}/n1/all/v/{var_param}/p/all{class_part}"
            else:
                var_escolhida = None
                if tab == "6381":
                    for v in variaveis:
                        nm = normalize_text(v.get("nome", ""))
                        if str(v.get("id")) == "4099" or (
                            "taxa de desocupacao" in nm and "coeficiente" not in nm and "variacao" not in nm
                        ):
                            var_escolhida = v
                            break
                elif tab in ("6387", "6390"):
                    for v in variaveis:
                        nm = normalize_text(v.get("nome", ""))
                        if "rendimento medio mensal real" in nm and "coeficiente" not in nm and "variacao" not in nm:
                            var_escolhida = v
                            break
                elif tab == "1737":
                    for v in variaveis:
                        if str(v.get("id")) == "63" or "variacao mensal" in normalize_text(v.get("nome", "")):
                            var_escolhida = v
                            break
                if var_escolhida is None and variaveis:
                    var_escolhida = variaveis[0]

                var_id = str(var_escolhida["id"]) if var_escolhida else "all"
                if var_escolhida:
                    observacoes.append(
                        f"Variável selecionada via metadados: {var_id} - {var_escolhida.get('nome')} ({var_escolhida.get('unidade')})"
                    )
                sidra_url = f"https://apisidra.ibge.gov.br/values/t/{tab}/n1/all/v/{var_id}/p/all"

            urls_consultadas.append(sidra_url)
            dados = http_get_json(sidra_url, timeout=60, retries=3, sleep_base=2.0)
            if not isinstance(dados, list) or len(dados) < 2:
                raise RuntimeError(f"Resposta inesperada do SIDRA (tipo={type(dados)})")

            save_json(data_file, dados)
            n_obs = len(dados) - 1
            periodos = sorted({str(r.get("D3C", "")) for r in dados[1:] if r.get("D3C")})
            p_ini = periodos[0] if periodos else None
            p_fim = periodos[-1] if periodos else None

            print(f"  [OK] IBGE SIDRA {tab} ({slug}): {n_obs} registros ({p_ini} a {p_fim})")
            registros_manifesto.append(
                {
                    "fonte": "IBGE SIDRA",
                    "codigo": tab,
                    "slug": slug,
                    "descricao": nome_oficial,
                    "frequencia_esperada": item["frequencia_esperada"],
                    "status": "ok",
                    "n_registros": n_obs,
                    "primeira_data_bruta": p_ini,
                    "ultima_data_bruta": p_fim,
                    "arquivo_raw": str(data_file.relative_to(SCRIPT_DIR.parent)),
                    "arquivo_metadados": str(meta_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": urls_consultadas,
                    "observacoes": observacoes,
                }
            )
            time.sleep(0.4)
        except Exception as exc:
            print(f"  [ERRO] IBGE SIDRA {tab} ({slug}): {exc}")
            registros_manifesto.append(
                {
                    "fonte": "IBGE SIDRA",
                    "codigo": tab,
                    "slug": slug,
                    "descricao": item["descricao"],
                    "frequencia_esperada": item["frequencia_esperada"],
                    "status": "erro",
                    "erro": str(exc),
                    "urls": urls_consultadas,
                    "observacoes": observacoes,
                }
            )

    return registros_manifesto


# =============================================================================
# 2. IPEADATA — API ODATA v4
# =============================================================================

IPEA_CANDIDATAS_DIRETAS = [
    ("SCN10_PIBG10", "pib_var_real_anual", "PIB a preços de mercado - variação real anual (% a.a.)"),
    ("SCN10_VAITG10", "industria_transf_var_real_anual", "Indústria de transformação - variação real anual (% a.a.)"),
    ("SCN10_PIBPBG10", "pib_precos_basicos_var_real_anual", "PIB a preços básicos - variação real anual (% a.a.)"),
    ("SCN10_FBKFG10", "fbkf_var_real_anual", "Formação bruta de capital fixo - variação real anual (% a.a.)"),
    ("SCN10_FBKFPIBV10", "taxa_investimento_anual_scn10", "Taxa de investimento - FBKF/PIB a preços correntes (%)"),
    ("GAC12_SALMINRE12", "salario_minimo_real_mensal", "Salário mínimo real mensal (R$ constantes)"),
    ("BM12_TJOVER12", "selic_over_mensal_ipea", "Taxa de juros - Over / Selic - acumulada no mês (% a.m.) [BCB via Ipeadata]"),
    ("BM12_ERC12", "cambio_comercial_mensal_ipea", "Taxa de câmbio - R$/US$ - comercial - média mensal [BCB via Ipeadata]"),
]


def ipea_get_json(path_and_query: str, timeout: int = 45) -> tuple[Any, str]:
    """Consulta API OData do Ipeadata tentando http (padrão oficial) e https como fallback."""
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


def descobrir_series_ipeadata() -> tuple[list[dict[str, Any]], list[str]]:
    """
    Consulta o catálogo de Metadados do Ipeadata (sem $filter complexo, que o servidor
    OData do Ipeadata rejeita com HTTP 400/500) e filtra localmente em Python.
    """
    select_fields = "SERCODIGO,SERNOME,PERNOME,UNINOME,SERSTATUS,FNTSIGLA"
    consultas = [
        f"Metadados?$select={select_fields}",
    ]
    encontradas: dict[str, dict[str, Any]] = {}
    urls_usadas: list[str] = []

    for q in consultas:
        try:
            resp, url_ok = ipea_get_json(q, timeout=60)
            urls_usadas.append(url_ok)
            for row in resp.get("value", []):
                cod = row.get("SERCODIGO")
                if not cod:
                    continue
                nm = normalize_text(row.get("SERNOME", ""))
                if (
                    str(cod).startswith("SCN10_")
                    or ("per capita" in nm and row.get("PERNOME") == "Anual")
                    or ("capital fixo" in nm and row.get("PERNOME") == "Anual")
                    or ("bruta do governo geral" in nm and row.get("PERNOME") == "Mensal")
                ):
                    encontradas[cod] = row
        except Exception as exc:
            print(f"  [AVISO] Consulta de descoberta Ipeadata falhou ({q}): {exc}")

    return list(encontradas.values()), urls_usadas


def selecionar_extras_ipeadata(catalogo: list[dict[str, Any]]) -> list[tuple[str, str, str]]:
    """Seleciona de forma determinística e auditável séries relevantes no catálogo OData."""
    extras: list[tuple[str, str, str]] = []
    escolhidos: set[str] = {c[0] for c in IPEA_CANDIDATAS_DIRETAS}

    def escolher_melhor(candidatos: list[dict[str, Any]]) -> dict[str, Any] | None:
        if not candidatos:
            return None
        candidatos.sort(
            key=lambda r: (
                0 if r.get("SERSTATUS") == "A" else 1,
                0 if str(r.get("SERCODIGO", "")).startswith("SCN10_") else 1,
                str(r.get("SERCODIGO", "")),
            )
        )
        return candidatos[0]

    # 1) PIB per capita anual (variação real ou R$ constantes)
    cands_pc = [
        r for r in catalogo
        if r.get("PERNOME") == "Anual"
        and ("pib" in normalize_text(r.get("SERNOME", "")) or "produto interno bruto" in normalize_text(r.get("SERNOME", "")))
        and "per capita" in normalize_text(r.get("SERNOME", ""))
        and ("var" in normalize_text(r.get("SERNOME", "")) or "real" in normalize_text(r.get("SERNOME", "")) or "constante" in normalize_text(r.get("SERNOME", "")) or "r$" in normalize_text(r.get("UNINOME", "")))
        and r.get("SERCODIGO") not in escolhidos
    ]
    best_pc = escolher_melhor(cands_pc)
    if best_pc:
        cod = best_pc["SERCODIGO"]
        escolhidos.add(cod)
        extras.append((cod, "pib_per_capita_anual", best_pc.get("SERNOME", "")))

    # 2) PIB a preços correntes (SCN10 anual)
    cands_pib_corr = [
        r for r in catalogo
        if str(r.get("SERCODIGO", "")).startswith("SCN10_")
        and "r$" in normalize_text(r.get("UNINOME", ""))
        and "mercado" in normalize_text(r.get("SERNOME", ""))
        and "var" not in normalize_text(r.get("SERNOME", ""))
        and "per capita" not in normalize_text(r.get("SERNOME", ""))
        and r.get("SERCODIGO") not in escolhidos
    ]
    best_pib_corr = escolher_melhor(cands_pib_corr)
    if best_pib_corr:
        cod = best_pib_corr["SERCODIGO"]
        escolhidos.add(cod)
        extras.append((cod, "scn10_pib_corrente_anual", best_pib_corr.get("SERNOME", "")))

    # 3) Indústria de transformação a preços correntes (SCN10 anual)
    cands_ind_corr = [
        r for r in catalogo
        if str(r.get("SERCODIGO", "")).startswith("SCN10_")
        and "transformacao" in normalize_text(r.get("SERNOME", ""))
        and "r$" in normalize_text(r.get("UNINOME", ""))
        and "var" not in normalize_text(r.get("SERNOME", ""))
        and r.get("SERCODIGO") not in escolhidos
    ]
    best_ind_corr = escolher_melhor(cands_ind_corr)
    if best_ind_corr:
        cod = best_ind_corr["SERCODIGO"]
        escolhidos.add(cod)
        extras.append((cod, "scn10_ind_transf_corrente_anual", best_ind_corr.get("SERNOME", "")))

    # 4) Valor adicionado a preços básicos (total) a preços correntes (SCN10 anual)
    cands_va_corr = [
        r for r in catalogo
        if str(r.get("SERCODIGO", "")).startswith("SCN10_")
        and ("precos basicos" in normalize_text(r.get("SERNOME", "")) or "valor adicionado" in normalize_text(r.get("SERNOME", "")))
        and "r$" in normalize_text(r.get("UNINOME", ""))
        and "industria" not in normalize_text(r.get("SERNOME", ""))
        and "agropecuaria" not in normalize_text(r.get("SERNOME", ""))
        and "servicos" not in normalize_text(r.get("SERNOME", ""))
        and "var" not in normalize_text(r.get("SERNOME", ""))
        and r.get("SERCODIGO") not in escolhidos
    ]
    best_va_corr = escolher_melhor(cands_va_corr)
    if best_va_corr:
        cod = best_va_corr["SERCODIGO"]
        escolhidos.add(cod)
        extras.append((cod, "scn10_va_total_corrente_anual", best_va_corr.get("SERNOME", "")))

    # 5) FBKF a preços correntes e variação real anual (SCN10 anual)
    cands_fbkf_corr = [
        r for r in catalogo
        if str(r.get("SERCODIGO", "")).startswith("SCN10_")
        and "capital fixo" in normalize_text(r.get("SERNOME", ""))
        and "r$" in normalize_text(r.get("UNINOME", ""))
        and "var" not in normalize_text(r.get("SERNOME", ""))
        and r.get("SERCODIGO") not in escolhidos
    ]
    best_fbkf_corr = escolher_melhor(cands_fbkf_corr)
    if best_fbkf_corr:
        cod = best_fbkf_corr["SERCODIGO"]
        escolhidos.add(cod)
        extras.append((cod, "scn10_fbkf_corrente_anual", best_fbkf_corr.get("SERNOME", "")))

    cands_fbkf_var = [
        r for r in catalogo
        if str(r.get("SERCODIGO", "")).startswith("SCN10_")
        and "capital fixo" in normalize_text(r.get("SERNOME", ""))
        and "var" in normalize_text(r.get("SERNOME", ""))
        and "%" in normalize_text(r.get("UNINOME", ""))
        and r.get("SERCODIGO") not in escolhidos
    ]
    best_fbkf_var = escolher_melhor(cands_fbkf_var)
    if best_fbkf_var:
        cod = best_fbkf_var["SERCODIGO"]
        escolhidos.add(cod)
        extras.append((cod, "scn10_fbkf_var_real_anual", best_fbkf_var.get("SERNOME", "")))

    # 6) Espelhos oficiais mensais: DBGG (% PIB) e Taxa de Câmbio Efetiva Real (IPCA)
    cands_dbgg = [
        r for r in catalogo
        if r.get("PERNOME") == "Mensal"
        and "bruta do governo geral" in normalize_text(r.get("SERNOME", ""))
        and ("pib" in normalize_text(r.get("UNINOME", "")) or "%" in normalize_text(r.get("UNINOME", "")) or "pib" in normalize_text(r.get("SERNOME", "")))
        and r.get("SERCODIGO") not in escolhidos
    ]
    best_dbgg = escolher_melhor(cands_dbgg)
    if best_dbgg:
        cod = best_dbgg["SERCODIGO"]
        escolhidos.add(cod)
        extras.append((cod, "dbgg_pct_pib_ipea", best_dbgg.get("SERNOME", "")))

    cands_tcer = [
        r for r in catalogo
        if r.get("PERNOME") == "Mensal"
        and "efetiva real" in normalize_text(r.get("SERNOME", ""))
        and "ipca" in normalize_text(r.get("SERNOME", ""))
        and r.get("SERCODIGO") not in escolhidos
    ]
    if not cands_tcer:
        cands_tcer = [
            r for r in catalogo
            if r.get("PERNOME") == "Mensal"
            and "efetiva real" in normalize_text(r.get("SERNOME", ""))
            and r.get("SERCODIGO") not in escolhidos
        ]
    best_tcer = escolher_melhor(cands_tcer)
    if best_tcer:
        cod = best_tcer["SERCODIGO"]
        escolhidos.add(cod)
        extras.append((cod, "cambio_efetivo_real_ipea", best_tcer.get("SERNOME", "")))

    return extras


def coletar_ipeadata() -> list[dict[str, Any]]:
    print("\n=== [2/3] Coletando Ipeadata (API OData v4) ===")
    registros_manifesto: list[dict[str, Any]] = []

    lista_final = list(IPEA_CANDIDATAS_DIRETAS)
    metadados_baixados: dict[str, Any] = {}

    for sercodigo, slug, desc_fallback in lista_final:
        out_file = RAW_DIR / f"ipeadata_{sercodigo}_{slug}.json"
        urls_consultadas: list[str] = []
        observacoes: list[str] = []
        try:
            meta_resp, meta_url = ipea_get_json(f"Metadados('{sercodigo}')", timeout=45)
            urls_consultadas.append(meta_url)
            meta_item = meta_resp.get("value", [meta_resp])[0] if isinstance(meta_resp, dict) else {}
            metadados_baixados[sercodigo] = meta_item

            val_resp, val_url = ipea_get_json(f"ValoresSerie(SERCODIGO='{sercodigo}')", timeout=60)
            urls_consultadas.append(val_url)
            valores = val_resp.get("value", []) if isinstance(val_resp, dict) else []

            if not valores:
                raise RuntimeError("Lista de valores vazia retornada pelo Ipeadata.")

            save_json(out_file, val_resp)

            datas = [str(v.get("VALDATA", ""))[:10] for v in valores if v.get("VALDATA")]
            d_ini = min(datas) if datas else None
            d_fim = max(datas) if datas else None
            nome_oficial = meta_item.get("SERNOME") or desc_fallback
            freq = meta_item.get("PERNOME") or "desconhecida"
            unidade = meta_item.get("UNINOME") or ""
            observacoes.append(
                f"Unidade: {unidade} | Frequência OData: {freq} | Fonte: {meta_item.get('FNTSIGLA')} | Status: {meta_item.get('SERSTATUS')}"
            )

            print(f"  [OK] Ipeadata {sercodigo} ({slug}): {len(valores)} obs ({d_ini} a {d_fim})")
            registros_manifesto.append(
                {
                    "fonte": "Ipeadata OData v4",
                    "codigo": sercodigo,
                    "slug": slug,
                    "descricao": nome_oficial,
                    "frequencia_esperada": freq,
                    "unidade": unidade,
                    "status": "ok",
                    "n_registros": len(valores),
                    "primeira_data_bruta": d_ini,
                    "ultima_data_bruta": d_fim,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": urls_consultadas,
                    "observacoes": observacoes,
                }
            )
            time.sleep(0.35)
        except Exception as exc:
            print(f"  [ERRO] Ipeadata {sercodigo} ({slug}): {exc}")
            registros_manifesto.append(
                {
                    "fonte": "Ipeadata OData v4",
                    "codigo": sercodigo,
                    "slug": slug,
                    "descricao": desc_fallback,
                    "status": "erro",
                    "erro": str(exc),
                    "urls": urls_consultadas,
                    "observacoes": observacoes,
                }
            )

    if metadados_baixados:
        save_json(RAW_DIR / "ipeadata_metadados_selecionados.json", metadados_baixados)

    return registros_manifesto


# =============================================================================
# 3. BANCO CENTRAL DO BRASIL — SGS
# =============================================================================

BCB_SERIES = [
    {
        "codigo": 432,
        "slug": "selic_meta",
        "descricao_catalogo": "Taxa de juros - Meta Selic definida pelo Copom (% a.a.)",
        "frequencia_esperada": "diaria",
        "ano_inicio_consulta": 1999,
        "fatiar": True,
        "passo_anos": 9,
    },
    {
        "codigo": 1178,
        "slug": "selic_efetiva_anualizada",
        "descricao_catalogo": "Taxa de juros - Selic anualizada base 252 (% a.a.)",
        "frequencia_esperada": "diaria",
        "ano_inicio_consulta": 1989,
        "fatiar": True,
        "passo_anos": 5,
    },
    {
        "codigo": 4390,
        "slug": "selic_acumulada_mes",
        "descricao_catalogo": "Taxa de juros - Selic acumulada no mês (% a.m.)",
        "frequencia_esperada": "mensal",
        "ano_inicio_consulta": 1989,
        "fatiar": False,
        "passo_anos": 10,
    },
    {
        "codigo": 433,
        "slug": "ipca_mensal",
        "descricao_catalogo": "Índice nacional de preços ao consumidor-amplo (IPCA) - var. % mensal",
        "frequencia_esperada": "mensal",
        "ano_inicio_consulta": 1989,
        "fatiar": False,
        "passo_anos": 10,
    },
    {
        "codigo": 1,
        "slug": "cambio_usd_brl_venda",
        "descricao_catalogo": "Taxa de câmbio - Livre - Dólar americano (venda) - diária",
        "frequencia_esperada": "diaria",
        "ano_inicio_consulta": 1989,
        "fatiar": True,
        "passo_anos": 9,
    },
    {
        "codigo": 11753,
        "slug": "cambio_real_ipca_usd",
        "descricao_catalogo": "Índice da taxa de câmbio real (IPCA) - Jun/1994=100 - Dólar americano (bilateral)",
        "frequencia_esperada": "mensal",
        "ano_inicio_consulta": 1989,
        "fatiar": False,
        "passo_anos": 10,
    },
    {
        "codigo": 11752,
        "slug": "cambio_efetivo_real_ipca_cesta",
        "descricao_catalogo": "Índice da taxa de câmbio efetiva real (IPCA) - Jun/1994=100 - Cesta de moedas",
        "frequencia_esperada": "mensal",
        "ano_inicio_consulta": 1989,
        "fatiar": False,
        "passo_anos": 10,
    },
    {
        "codigo": 13762,
        "slug": "dbgg_pct_pib",
        "descricao_catalogo": "Dívida bruta do governo geral (% PIB) - Metodologia utilizada a partir de 2008",
        "frequencia_esperada": "mensal",
        "ano_inicio_consulta": 2006,
        "fatiar": False,
        "passo_anos": 10,
    },
]


def gerar_janelas_bcb(ano_inicio: int, data_fim: date, passo_anos: int = 9) -> list[tuple[date, date]]:
    janelas: list[tuple[date, date]] = []
    cur_start = date(ano_inicio, 1, 1)
    while cur_start <= data_fim:
        cur_end = min(date(cur_start.year + passo_anos - 1, 12, 31), data_fim)
        janelas.append((cur_start, cur_end))
        cur_start = date(cur_end.year + 1, 1, 1)
    return janelas


def janela_ja_coberta(dados_existentes: list[dict[str, Any]], d_ini: date, d_fim: date) -> bool:
    """Verifica se os dados já baixados em raw cobrem substancialmente a janela [d_ini, d_fim]."""
    if not dados_existentes:
        return False
    datas_janela = [
        parse_br_date(r["data"])
        for r in dados_existentes
        if r.get("data") and d_ini <= parse_br_date(r["data"]) <= d_fim
    ]
    if not datas_janela:
        return False
    # Coberta se temos registros próximos ao início (ou após 1999-03-05 para 432) e próximos ao fim da janela
    min_d, max_d = min(datas_janela), max(datas_janela)
    margem_fim = (d_fim - max_d).days
    margem_ini = (min_d - d_ini).days
    if d_ini.year == 1999 and min_d == date(1999, 3, 5):
        margem_ini = 0
    return margem_ini <= 15 and margem_fim <= 15 and len(datas_janela) >= 200


def coletar_bcb() -> list[dict[str, Any]]:
    print("\n=== [3/3] Coletando Banco Central do Brasil (SGS) ===")
    registros_manifesto: list[dict[str, Any]] = []

    for item in BCB_SERIES:
        cod = item["codigo"]
        slug = item["slug"]
        out_file = RAW_DIR / f"bcb_sgs_{cod}_{slug}.json"
        urls_consultadas: list[str] = []
        observacoes: list[str] = []
        janelas_falhas_transitorias: list[str] = []

        existentes = load_json_if_exists(out_file)
        if not isinstance(existentes, list):
            existentes = []

        try:
            por_data: dict[str, dict[str, Any]] = {
                r["data"]: r for r in existentes if isinstance(r, dict) and r.get("data")
            }

            if item["fatiar"]:
                janelas = gerar_janelas_bcb(item["ano_inicio_consulta"], TODAY, passo_anos=item["passo_anos"])
            else:
                janelas = [(date(item["ano_inicio_consulta"], 1, 1), TODAY)]

            for d_ini, d_fim in janelas:
                s_ini = d_ini.strftime("%d/%m/%Y")
                s_fim = d_fim.strftime("%d/%m/%Y")
                url = (
                    f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados"
                    f"?formato=json&dataInicial={s_ini}&dataFinal={s_fim}"
                )
                urls_consultadas.append(url)

                if item["fatiar"] and janela_ja_coberta(existentes, d_ini, d_fim):
                    observacoes.append(f"Janela {s_ini}-{s_fim} reaproveitada de extração raw íntegra anterior.")
                    print(f"    -> BCB {cod} janela {s_ini}..{s_fim}: já presente em raw (reaproveitada)")
                    continue
                if (not item["fatiar"]) and len(existentes) >= 200:
                    # Série mensal já baixada integralmente nesta rodada
                    observacoes.append(f"Série mensal {s_ini}-{s_fim} reaproveitada de extração raw íntegra anterior ({len(existentes)} obs).")
                    print(f"    -> BCB {cod} ({s_ini}..{s_fim}): já presente em raw ({len(existentes)} obs, reaproveitada)")
                    continue

                print(f"    -> BCB {cod} consultando {s_ini}..{s_fim}...")
                try:
                    chunk = http_get_json(url, timeout=25, retries=3, sleep_base=3.0)
                    if isinstance(chunk, list):
                        for row in chunk:
                            if isinstance(row, dict) and row.get("data"):
                                por_data[row["data"]] = row
                        print(f"       OK ({len(chunk)} obs)")
                    elif isinstance(chunk, dict) and chunk.get("error"):
                        observacoes.append(f"Janela {s_ini}-{s_fim} aviso API: {chunk}")
                except urllib.error.HTTPError as exc_http:
                    if exc_http.code == 404:
                        observacoes.append(f"Janela {s_ini}-{s_fim} sem observações na série (HTTP 404).")
                        print("       HTTP 404 (sem dados nesta janela)")
                    elif exc_http.code == 400 and not item["fatiar"]:
                        # Fallback: fatiar série mensal em blocos de 10 anos se BCB exigir
                        observacoes.append(f"Consulta completa retornou HTTP 400; fatiando em blocos de {item['passo_anos']} anos.")
                        for sub_ini, sub_fim in gerar_janelas_bcb(item["ano_inicio_consulta"], TODAY, passo_anos=item["passo_anos"]):
                            ss_ini, ss_fim = sub_ini.strftime("%d/%m/%Y"), sub_fim.strftime("%d/%m/%Y")
                            sub_url = (
                                f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados"
                                f"?formato=json&dataInicial={ss_ini}&dataFinal={ss_fim}"
                            )
                            urls_consultadas.append(sub_url)
                            try:
                                sub_chunk = http_get_json(sub_url, timeout=25, retries=3, sleep_base=3.0)
                                if isinstance(sub_chunk, list):
                                    for row in sub_chunk:
                                        if isinstance(row, dict) and row.get("data"):
                                            por_data[row["data"]] = row
                            except Exception as exc_sub:
                                janelas_falhas_transitorias.append(f"{ss_ini}-{ss_fim} ({exc_sub})")
                            time.sleep(2.0)
                    else:
                        janelas_falhas_transitorias.append(f"{s_ini}-{s_fim} (HTTP {exc_http.code})")
                        observacoes.append(f"Janela {s_ini}-{s_fim} falhou: HTTP {exc_http.code}")
                        print(f"       FALHA HTTP {exc_http.code}")
                except Exception as exc_chunk:
                    janelas_falhas_transitorias.append(f"{s_ini}-{s_fim} ({exc_chunk})")
                    observacoes.append(f"Janela {s_ini}-{s_fim} falhou: {exc_chunk}")
                    print(f"       FALHA: {exc_chunk}")
                time.sleep(2.2)

            dados_ordenados = sorted(por_data.values(), key=lambda r: parse_br_date(r["data"]))
            if not dados_ordenados:
                raise RuntimeError("Nenhum registro disponível para a série BCB SGS.")

            save_json(out_file, dados_ordenados)
            status = "ok" if not janelas_falhas_transitorias else "parcial"
            tag = "OK" if status == "ok" else "PARCIAL"
            print(
                f"  [{tag}] BCB {cod} ({slug}): {len(dados_ordenados)} obs "
                f"({dados_ordenados[0].get('data')} a {dados_ordenados[-1].get('data')})"
            )

            registros_manifesto.append(
                {
                    "fonte": "BCB SGS",
                    "codigo": str(cod),
                    "slug": slug,
                    "descricao": item["descricao_catalogo"],
                    "frequencia_esperada": item["frequencia_esperada"],
                    "status": status,
                    "n_registros": len(dados_ordenados),
                    "primeira_data_bruta": dados_ordenados[0].get("data"),
                    "ultima_data_bruta": dados_ordenados[-1].get("data"),
                    "janelas_com_falha": janelas_falhas_transitorias,
                    "arquivo_raw": str(out_file.relative_to(SCRIPT_DIR.parent)),
                    "urls": urls_consultadas,
                    "observacoes": observacoes,
                }
            )
        except Exception as exc:
            print(f"  [ERRO] BCB {cod} ({slug}): {exc}")
            registros_manifesto.append(
                {
                    "fonte": "BCB SGS",
                    "codigo": str(cod),
                    "slug": slug,
                    "descricao": item["descricao_catalogo"],
                    "frequencia_esperada": item["frequencia_esperada"],
                    "status": "erro",
                    "erro": str(exc),
                    "urls": urls_consultadas,
                    "observacoes": observacoes,
                }
            )

    return registros_manifesto


def main() -> int:
    try:
        sys.stdout.reconfigure(line_buffering=True)
    except Exception:
        pass
    inicio = datetime.now(timezone.utc)
    print(f"Iniciando coleta do Painel Macroeconômico Base ({inicio.isoformat()})")
    print(f"Python: {sys.version.split()[0]} | Destino: {RAW_DIR}")

    series_manifesto: list[dict[str, Any]] = []
    series_manifesto.extend(coletar_ibge())
    series_manifesto.extend(coletar_ipeadata())
    series_manifesto.extend(coletar_bcb())

    fim = datetime.now(timezone.utc)
    n_ok = sum(1 for s in series_manifesto if s["status"] == "ok")
    n_parcial = sum(1 for s in series_manifesto if s["status"] == "parcial")
    n_err = sum(1 for s in series_manifesto if s["status"] == "erro")

    manifesto = {
        "projeto": "Brasil Economia — Painel Macroeconômico Base (1989–atual)",
        "data_extracao_utc": inicio.isoformat(),
        "conclusao_utc": fim.isoformat(),
        "duracao_segundos": round((fim - inicio).total_seconds(), 2),
        "python_versao": sys.version,
        "resumo": {
            "total_series": len(series_manifesto),
            "sucesso": n_ok,
            "parcial": n_parcial,
            "erro": n_err,
        },
        "series": series_manifesto,
    }

    manifesto_path = RAW_DIR / "manifesto_extracao.json"
    save_json(manifesto_path, manifesto)

    print("\n=== Resumo da Coleta ===")
    print(f"Sucesso: {n_ok}/{len(series_manifesto)} | Parciais: {n_parcial} | Erros: {n_err}")
    print(f"Manifesto salvo em: {manifesto_path}")
    return 0 if n_ok > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
