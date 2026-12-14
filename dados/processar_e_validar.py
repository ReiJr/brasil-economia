#!/usr/bin/env python3
"""
Processamento, Validação de Qualidade e Consolidação do Painel Macroeconômico Base (1989–atual)
Projeto: Brasil Economia — Agente 1 (Curador de Bibliografia e Dados)

Lê EXCLUSIVAMENTE os arquivos brutos em `dados/raw/` (sem acessar a rede),
valida integridade/cobertura/quebras metodológicas, executa checagens cruzadas
entre fontes oficiais e salva em `dados/processed/`:
  - painel_mensal_bcb.csv
  - painel_trimestral_ibge.csv
  - painel_anual_consolidado.csv
  - resumo_validacao.json
"""

from __future__ import annotations

import csv
import json
import math
import statistics
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
RAW_DIR = SCRIPT_DIR / "raw"
PROC_DIR = SCRIPT_DIR / "processed"
PROC_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITÁRIOS DE LEITURA E CONVERSÃO
# =============================================================================

def load_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def to_float(val: Any) -> float | None:
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return None if math.isnan(val) else float(val)
    s = str(val).strip()
    if s in ("", "-", "...", "..", "X", "null", "None", "NaN"):
        return None
    # Trata vírgula decimal se existir sem ponto de milhar
    if "," in s and "." not in s:
        s = s.replace(",", ".")
    try:
        v = float(s)
        return None if math.isnan(v) else v
    except ValueError:
        return None


def fmt(val: float | None, decimals: int = 4) -> str:
    if val is None or (isinstance(val, float) and math.isnan(val)):
        return ""
    return f"{val:.{decimals}f}"


def mean_safe(vals: list[float]) -> float | None:
    return statistics.fmean(vals) if vals else None


def compound_pct(pct_list: list[float]) -> float | None:
    """Composição geométrica de taxas percentuais: prod(1 + r/100) - 1, em %."""
    if not pct_list:
        return None
    acc = 1.0
    for r in pct_list:
        acc *= 1.0 + (r / 100.0)
    return (acc - 1.0) * 100.0


def parse_br_date(s: str) -> date:
    return datetime.strptime(s, "%d/%m/%Y").date()


def ym_str(y: int, m: int) -> str:
    return f"{y:04d}-{m:02d}"


def iter_ym(start_ym: str, end_ym: str) -> list[str]:
    sy, sm = map(int, start_ym.split("-"))
    ey, em = map(int, end_ym.split("-"))
    out: list[str] = []
    y, m = sy, sm
    while (y, m) <= (ey, em):
        out.append(ym_str(y, m))
        m += 1
        if m == 13:
            m = 1
            y += 1
    return out


def iter_quarters(start_q: str, end_q: str) -> list[str]:
    sy, sq = int(start_q[:4]), int(start_q[4:])
    ey, eq = int(end_q[:4]), int(end_q[4:])
    out: list[str] = []
    y, q = sy, sq
    while (y, q) <= (ey, eq):
        out.append(f"{y:04d}{q:02d}")
        q += 1
        if q == 5:
            q = 1
            y += 1
    return out


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, Any]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


# =============================================================================
# 1. CARREGAMENTO E AUDITORIA DAS SÉRIES BRUTAS
# =============================================================================

def audit_bcb_series(
    filepath: Path,
    codigo: str,
    nome: str,
    freq: str,
) -> tuple[list[tuple[date, float]], dict[str, Any]]:
    raw = load_json(filepath)
    valid: list[tuple[date, float]] = []
    n_missing = 0
    for row in raw:
        dt_s = row.get("data")
        val = to_float(row.get("valor"))
        if not dt_s or val is None:
            n_missing += 1
            continue
        valid.append((parse_br_date(dt_s), val))
    valid.sort(key=lambda x: x[0])

    datas = [d for d, _ in valid]
    vals = [v for _, v in valid]

    # Checar lacunas mensais/anuais
    lacunas: list[str] = []
    if freq == "mensal" and datas:
        yms_presentes = {ym_str(d.year, d.month) for d in datas}
        esperados = iter_ym(ym_str(datas[0].year, datas[0].month), ym_str(datas[-1].year, datas[-1].month))
        lacunas = [ym for ym in esperados if ym not in yms_presentes]
    elif freq == "diaria" and datas:
        # Verificar lacunas maiores que 15 dias corridos (além de feriados/fins de semana)
        for i in range(1, len(datas)):
            gap = (datas[i] - datas[i - 1]).days
            if gap > 15:
                lacunas.append(f"{datas[i-1].isoformat()} -> {datas[i].isoformat()} ({gap} dias)")

    info = {
        "fonte": "BCB SGS",
        "codigo": codigo,
        "nome": nome,
        "frequencia": freq,
        "n_raw": len(raw),
        "n_validos": len(valid),
        "n_invalidos_ou_nulos": n_missing,
        "primeira_data": datas[0].isoformat() if datas else None,
        "ultima_data": datas[-1].isoformat() if datas else None,
        "minimo": round(min(vals), 4) if vals else None,
        "maximo": round(max(vals), 4) if vals else None,
        "n_lacunas": len(lacunas),
        "lacunas_amostra": lacunas[:10],
    }
    return valid, info


def audit_ibge_simple(
    filepath: Path,
    tabela: str,
    nome: str,
    freq: str,
) -> tuple[dict[str, float], dict[str, Any]]:
    raw = load_json(filepath)
    header = raw[0] if raw else {}
    serie: dict[str, float] = {}
    n_missing = 0
    for row in raw[1:]:
        p = str(row.get("D3C", "")).strip()
        v = to_float(row.get("V"))
        if not p or v is None:
            n_missing += 1
            continue
        serie[p] = v

    periodos = sorted(serie.keys())
    vals = [serie[p] for p in periodos]

    # Verificar lacunas de YYYYMM
    lacunas: list[str] = []
    if periodos and len(periodos[0]) == 6:
        esperados = [
            ym.replace("-", "")
            for ym in iter_ym(f"{periodos[0][:4]}-{periodos[0][4:]}", f"{periodos[-1][:4]}-{periodos[-1][4:]}")
        ]
        lacunas = [p for p in esperados if p not in serie]

    info = {
        "fonte": "IBGE SIDRA",
        "codigo": tabela,
        "nome": nome,
        "variavel_cabecalho": header.get("D2N"),
        "frequencia": freq,
        "n_raw": max(0, len(raw) - 1),
        "n_validos": len(serie),
        "n_invalidos_ou_nulos": n_missing,
        "primeira_data": f"{periodos[0][:4]}-{periodos[0][4:]}" if periodos else None,
        "ultima_data": f"{periodos[-1][:4]}-{periodos[-1][4:]}" if periodos else None,
        "minimo": round(min(vals), 4) if vals else None,
        "maximo": round(max(vals), 4) if vals else None,
        "n_lacunas": len(lacunas),
        "lacunas_amostra": lacunas[:10],
    }
    return serie, info


def audit_ibge_cnt(
    filepath: Path,
    tabela: str,
    nome: str,
) -> tuple[dict[str, dict[str, float]], dict[str, Any]]:
    """Retorna mapa {periodo_YYYYQQ: {codigo_categoria: valor}}."""
    raw = load_json(filepath)
    por_tri: dict[str, dict[str, float]] = defaultdict(dict)
    n_missing = 0
    categorias: dict[str, str] = {}

    for row in raw[1:]:
        p = str(row.get("D3C", "")).strip()
        cat_c = str(row.get("D4C", "")).strip()
        cat_n = str(row.get("D4N", "")).strip()
        v = to_float(row.get("V"))
        if cat_c:
            categorias[cat_c] = cat_n
        if not p or not cat_c or v is None:
            n_missing += 1
            continue
        por_tri[p][cat_c] = v

    periodos = sorted(por_tri.keys())
    lacunas: list[str] = []
    if periodos:
        esperados = iter_quarters(periodos[0], periodos[-1])
        lacunas = [q for q in esperados if q not in por_tri]

    info = {
        "fonte": "IBGE SIDRA",
        "codigo": tabela,
        "nome": nome,
        "frequencia": "trimestral",
        "n_raw": max(0, len(raw) - 1),
        "n_trimestres": len(periodos),
        "n_categorias": len(categorias),
        "n_invalidos_ou_nulos": n_missing,
        "primeira_data": f"{periodos[0][:4]}Q{int(periodos[0][4:])}" if periodos else None,
        "ultima_data": f"{periodos[-1][:4]}Q{int(periodos[-1][4:])}" if periodos else None,
        "n_lacunas_trimestres": len(lacunas),
        "lacunas_amostra": lacunas[:10],
    }
    return dict(por_tri), info


def audit_ipeadata(
    filepath: Path,
    sercodigo: str,
    nome: str,
    freq: str,
) -> tuple[dict[str, float], dict[str, Any]]:
    raw = load_json(filepath)
    valores = raw.get("value", [])
    serie: dict[str, float] = {}
    n_missing = 0
    for row in valores:
        dt = str(row.get("VALDATA", ""))[:10]
        v = to_float(row.get("VALVALOR"))
        if not dt or v is None:
            n_missing += 1
            continue
        chave = dt[:4] if freq == "anual" else dt[:7]
        serie[chave] = v

    chaves = sorted(serie.keys())
    vals = [serie[k] for k in chaves]
    lacunas: list[str] = []
    if freq == "anual" and chaves:
        for y in range(int(chaves[0]), int(chaves[-1]) + 1):
            if str(y) not in serie:
                lacunas.append(str(y))
    elif freq == "mensal" and chaves:
        for ym in iter_ym(chaves[0], chaves[-1]):
            if ym not in serie:
                lacunas.append(ym)

    # Recorte 1989+ para estatística de cobertura útil do projeto
    chaves_89 = [k for k in chaves if int(k[:4]) >= 1989]

    info = {
        "fonte": "Ipeadata OData v4",
        "codigo": sercodigo,
        "nome": nome,
        "frequencia": freq,
        "n_raw": len(valores),
        "n_validos_total": len(serie),
        "n_validos_1989_atual": len(chaves_89),
        "n_invalidos_ou_nulos": n_missing,
        "primeira_data_total": chaves[0] if chaves else None,
        "primeira_data_1989_atual": chaves_89[0] if chaves_89 else None,
        "ultima_data": chaves[-1] if chaves else None,
        "minimo_1989_atual": round(min(serie[k] for k in chaves_89), 4) if chaves_89 else None,
        "maximo_1989_atual": round(max(serie[k] for k in chaves_89), 4) if chaves_89 else None,
        "n_lacunas": len(lacunas),
        "lacunas_amostra": lacunas[:10],
    }
    return serie, info


# =============================================================================
# 2. CONSTRUÇÃO DOS PAINÉIS TRATADOS
# =============================================================================

def main() -> int:
    auditoria: list[dict[str, Any]] = []

    # --- Carregar BCB SGS ---
    s432, a432 = audit_bcb_series(RAW_DIR / "bcb_sgs_432_selic_meta.json", "432", "Selic Meta (% a.a.)", "diaria")
    s1178, a1178 = audit_bcb_series(RAW_DIR / "bcb_sgs_1178_selic_efetiva_anualizada.json", "1178", "Selic Efetiva anualizada base 252 (% a.a.)", "diaria")
    s4390, a4390 = audit_bcb_series(RAW_DIR / "bcb_sgs_4390_selic_acumulada_mes.json", "4390", "Selic acumulada no mês (% a.m.)", "mensal")
    s433, a433 = audit_bcb_series(RAW_DIR / "bcb_sgs_433_ipca_mensal.json", "433", "IPCA variação mensal (%)", "mensal")
    s1, a1 = audit_bcb_series(RAW_DIR / "bcb_sgs_1_cambio_usd_brl_venda.json", "1", "Câmbio nominal USD/BRL venda", "diaria")
    s11753, a11753 = audit_bcb_series(RAW_DIR / "bcb_sgs_11753_cambio_real_ipca_usd.json", "11753", "Índice câmbio real bilateral USD (IPCA, Jun/1994=100)", "mensal")
    s11752, a11752 = audit_bcb_series(RAW_DIR / "bcb_sgs_11752_cambio_efetivo_real_ipca_cesta.json", "11752", "Índice câmbio efetivo real cesta (IPCA, Jun/1994=100)", "mensal")
    s13762, a13762 = audit_bcb_series(RAW_DIR / "bcb_sgs_13762_dbgg_pct_pib.json", "13762", "DBGG (% PIB, met. 2008)", "mensal")
    auditoria.extend([a432, a1178, a4390, a433, a1, a11753, a11752, a13762])

    # --- Carregar IBGE SIDRA ---
    cnt1846, a1846 = audit_ibge_cnt(RAW_DIR / "ibge_sidra_1846_cnt_valores_correntes.json", "1846", "CNT - Valores correntes (R$ milhões)")
    cnt1621, a1621 = audit_ibge_cnt(RAW_DIR / "ibge_sidra_1621_cnt_volume_dessazonalizado.json", "1621", "CNT - Índice de volume dessazonalizado (1995=100)")
    pnad6381, a6381 = audit_ibge_simple(RAW_DIR / "ibge_sidra_6381_pnadc_taxa_desocupacao.json", "6381", "PNAD Contínua - Taxa de desocupação (%)", "mensal_trimestre_movel")
    pnad6387, a6387 = audit_ibge_simple(RAW_DIR / "ibge_sidra_6387_pnadc_rendimento_medio_real_efetivo.json", "6387", "PNAD Contínua - Rendimento médio real efetivo (R$)", "mensal_trimestre_movel")
    pnad6390, a6390 = audit_ibge_simple(RAW_DIR / "ibge_sidra_6390_pnadc_rendimento_medio_real_habitual.json", "6390", "PNAD Contínua - Rendimento médio real habitual (R$)", "mensal_trimestre_movel")
    ipca1737, a1737 = audit_ibge_simple(RAW_DIR / "ibge_sidra_1737_ipca_variacao_mensal.json", "1737", "IPCA - Variação mensal (%) [Fonte primária IBGE]", "mensal")
    auditoria.extend([a1846, a1621, a6381, a6387, a6390, a1737])

    # --- Carregar Ipeadata ---
    ip_pibg, a_pibg = audit_ipeadata(RAW_DIR / "ipeadata_SCN10_PIBG10_pib_var_real_anual.json", "SCN10_PIBG10", "PIB preços de mercado - var. real anual (%)", "anual")
    ip_vaitg, a_vaitg = audit_ipeadata(RAW_DIR / "ipeadata_SCN10_VAITG10_industria_transf_var_real_anual.json", "SCN10_VAITG10", "Indústria de transformação - var. real anual (%)", "anual")
    ip_pibpbg, a_pibpbg = audit_ipeadata(RAW_DIR / "ipeadata_SCN10_PIBPBG10_pib_precos_basicos_var_real_anual.json", "SCN10_PIBPBG10", "PIB preços básicos - var. real anual (%)", "anual")
    ip_fbkfg, a_fbkfg = audit_ipeadata(RAW_DIR / "ipeadata_SCN10_FBKFG10_fbkf_var_real_anual.json", "SCN10_FBKFG10", "FBKF - var. real anual (%)", "anual")
    ip_txinv, a_txinv = audit_ipeadata(RAW_DIR / "ipeadata_SCN10_FBKFPIBV10_taxa_investimento_anual_scn10.json", "SCN10_FBKFPIBV10", "Taxa de investimento anual SCN10 (% PIB)", "anual")
    ip_sm, a_sm = audit_ipeadata(RAW_DIR / "ipeadata_GAC12_SALMINRE12_salario_minimo_real_mensal.json", "GAC12_SALMINRE12", "Salário mínimo real (R$ constantes)", "mensal")
    ip_selicm, a_selicm = audit_ipeadata(RAW_DIR / "ipeadata_BM12_TJOVER12_selic_over_mensal_ipea.json", "BM12_TJOVER12", "Selic Over acumulada no mês (% a.m.)", "mensal")
    ip_erc, a_erc = audit_ipeadata(RAW_DIR / "ipeadata_BM12_ERC12_cambio_comercial_mensal_ipea.json", "BM12_ERC12", "Câmbio comercial médio mensal (R$/US$)", "mensal")
    auditoria.extend([a_pibg, a_vaitg, a_pibpbg, a_fbkfg, a_txinv, a_sm, a_selicm, a_erc])

    # =========================================================================
    # AGREGAÇÃO MENSAL DE SÉRIES DIÁRIAS DO BCB
    # =========================================================================
    def map_mensal_bcb(serie_mensal: list[tuple[date, float]]) -> dict[str, float]:
        return {ym_str(d.year, d.month): v for d, v in serie_mensal}

    def media_mensal_diaria(serie_diaria: list[tuple[date, float]]) -> dict[str, float]:
        buckets: dict[str, list[float]] = defaultdict(list)
        for d, v in serie_diaria:
            buckets[ym_str(d.year, d.month)].append(v)
        return {k: statistics.fmean(vs) for k, vs in buckets.items()}

    def fim_mes_diaria(serie_diaria: list[tuple[date, float]]) -> dict[str, float]:
        out: dict[str, float] = {}
        for d, v in serie_diaria:
            out[ym_str(d.year, d.month)] = v
        return out

    ipca_m = map_mensal_bcb(s433)
    selic_acum_m = map_mensal_bcb(s4390)
    selic_meta_m = media_mensal_diaria(s432)
    selic_meta_fim_m = fim_mes_diaria(s432)
    selic_1178_m = media_mensal_diaria(s1178)
    cambio_nom_m = media_mensal_diaria(s1)
    cambio_real_usd_m = map_mensal_bcb(s11753)
    cambio_efet_real_m = map_mensal_bcb(s11752)
    dbgg_m = map_mensal_bcb(s13762)

    # Normalizar chaves IBGE YYYYMM -> YYYY-MM
    desoc_m = {f"{k[:4]}-{k[4:]}": v for k, v in pnad6381.items()}
    rend_efet_m = {f"{k[:4]}-{k[4:]}": v for k, v in pnad6387.items()}
    rend_hab_m = {f"{k[:4]}-{k[4:]}": v for k, v in pnad6390.items()}
    ipca_ibge_m = {f"{k[:4]}-{k[4:]}": v for k, v in ipca1737.items()}

    # =========================================================================
    # VALIDAÇÕES CRUZADAS ENTRE FONTES OFICIAIS
    # =========================================================================
    # 1) IPCA BCB 433 vs IBGE SIDRA 1737
    comuns_ipca = sorted(set(ipca_m.keys()) & set(ipca_ibge_m.keys()))
    diffs_ipca = [abs(ipca_m[k] - ipca_ibge_m[k]) for k in comuns_ipca]
    max_diff_ipca = max(diffs_ipca) if diffs_ipca else None

    # 2) Selic acumulada mês BCB 4390 vs Ipeadata BM12_TJOVER12
    comuns_selic = sorted(set(selic_acum_m.keys()) & set(ip_selicm.keys()))
    diffs_selic = [abs(selic_acum_m[k] - ip_selicm[k]) for k in comuns_selic]
    max_diff_selic = max(diffs_selic) if diffs_selic else None

    # =========================================================================
    # PAINEL 1: MENSAL (dados/processed/painel_mensal_bcb.csv)
    # =========================================================================
    todos_yms = iter_ym("1989-01", "2026-12")
    rows_mensal: list[dict[str, Any]] = []
    # Guardar séries 12m para estatísticas posteriores
    ipca_12m_map: dict[str, float] = {}
    selic_12m_map: dict[str, float] = {}
    juro_real_12m_map: dict[str, float] = {}

    for idx, ym in enumerate(todos_yms):
        y, m = int(ym[:4]), int(ym[5:])
        # Só incluir meses que tenham ao menos uma série observada
        if not any(
            ym in mp
            for mp in (ipca_m, selic_acum_m, selic_meta_m, cambio_nom_m, cambio_real_usd_m, dbgg_m, desoc_m, ip_sm)
        ):
            continue

        pos_real = 1 if (y, m) >= (1994, 7) else 0

        # Acumulado 12 meses (requer 12 meses contíguos)
        ipca_12m = None
        selic_12m = None
        juro_real_12m = None
        if idx >= 11:
            janela_12 = todos_yms[idx - 11 : idx + 1]
            if all(k in ipca_m for k in janela_12):
                ipca_12m = compound_pct([ipca_m[k] for k in janela_12])
                if ipca_12m is not None:
                    ipca_12m_map[ym] = ipca_12m
            if all(k in selic_acum_m for k in janela_12):
                selic_12m = compound_pct([selic_acum_m[k] for k in janela_12])
                if selic_12m is not None:
                    selic_12m_map[ym] = selic_12m
            # Juro real ex-post 12m calculado estritamente a partir de 1995-07 (12 meses inteiramente pós-Plano Real)
            if (y, m) >= (1995, 7) and ipca_12m is not None and selic_12m is not None:
                juro_real_12m = (((1.0 + selic_12m / 100.0) / (1.0 + ipca_12m / 100.0)) - 1.0) * 100.0
                juro_real_12m_map[ym] = juro_real_12m

        # Câmbio nominal em BRL apenas pós-jul/1994 (antes disso eram moedas anteriores ao Real!)
        cambio_brl = cambio_nom_m.get(ym) if pos_real == 1 else None

        rows_mensal.append(
            {
                "ano_mes": ym,
                "ano": y,
                "mes": m,
                "pos_plano_real": pos_real,
                "ipca_mensal_pct": fmt(ipca_m.get(ym), 4),
                "ipca_12m_pct": fmt(ipca_12m, 4),
                "selic_acum_mes_pct": fmt(selic_acum_m.get(ym), 4),
                "selic_12m_pct": fmt(selic_12m, 4),
                "selic_meta_media_pct_aa": fmt(selic_meta_m.get(ym), 4),
                "selic_meta_fim_pct_aa": fmt(selic_meta_fim_m.get(ym), 4),
                "selic_efetiva_1178_media_pct_aa": fmt(selic_1178_m.get(ym), 4),
                "juro_real_expost_12m_pct": fmt(juro_real_12m, 4),
                "cambio_usd_brl_media": fmt(cambio_brl, 4),
                "cambio_real_ipca_usd_idx": fmt(cambio_real_usd_m.get(ym), 4),
                "cambio_efetivo_real_ipca_idx": fmt(cambio_efet_real_m.get(ym), 4),
                "dbgg_pct_pib": fmt(dbgg_m.get(ym), 4),
                "taxa_desocupacao_pct": fmt(desoc_m.get(ym), 2),
                "rendimento_real_habitual_brl": fmt(rend_hab_m.get(ym), 2),
                "rendimento_real_efetivo_brl": fmt(rend_efet_m.get(ym), 2),
                "salario_minimo_real_brl": fmt(ip_sm.get(ym), 2),
            }
        )

    write_csv(
        PROC_DIR / "painel_mensal_bcb.csv",
        list(rows_mensal[0].keys()),
        rows_mensal,
    )

    # =========================================================================
    # PAINEL 2: TRIMESTRAL IBGE (dados/processed/painel_trimestral_ibge.csv)
    # =========================================================================
    # Códigos oficiais verificados nos metadados da classificação c11255:
    CAT_PIB = "90707"
    CAT_VA = "90705"
    CAT_IND_TOT = "90691"
    CAT_IND_TRANSF = "90693"
    CAT_AGRO = "90687"
    CAT_SERV = "90696"
    CAT_FBKF = "93406"
    CAT_CONS_FAM = "93404"
    CAT_CONS_GOV = "93405"
    CAT_EXP = "93407"
    CAT_IMP = "93408"

    trimestres = sorted(set(cnt1846.keys()) | set(cnt1621.keys()))
    rows_tri: list[dict[str, Any]] = []

    for i, qcode in enumerate(trimestres):
        y = int(qcode[:4])
        q = int(qcode[4:])
        c_corr = cnt1846.get(qcode, {})
        c_vol = cnt1621.get(qcode, {})

        pib = c_corr.get(CAT_PIB)
        va = c_corr.get(CAT_VA)
        ind_tot = c_corr.get(CAT_IND_TOT)
        ind_tr = c_corr.get(CAT_IND_TRANSF)
        agro = c_corr.get(CAT_AGRO)
        serv = c_corr.get(CAT_SERV)
        fbkf = c_corr.get(CAT_FBKF)

        tx_inv = (100.0 * fbkf / pib) if (fbkf is not None and pib) else None
        part_ind_va = (100.0 * ind_tr / va) if (ind_tr is not None and va) else None
        part_ind_pib = (100.0 * ind_tr / pib) if (ind_tr is not None and pib) else None

        # Acumulado em 4 trimestres (elimina sazonalidade nas razões correntes)
        tx_inv_4t = None
        part_ind_va_4t = None
        if i >= 3:
            win = trimestres[i - 3 : i + 1]
            pibs = [cnt1846.get(w, {}).get(CAT_PIB) for w in win]
            fbkfs = [cnt1846.get(w, {}).get(CAT_FBKF) for w in win]
            vas = [cnt1846.get(w, {}).get(CAT_VA) for w in win]
            inds = [cnt1846.get(w, {}).get(CAT_IND_TRANSF) for w in win]
            if all(v is not None for v in pibs) and all(v is not None for v in fbkfs):
                tx_inv_4t = 100.0 * sum(fbkfs) / sum(pibs)  # type: ignore[arg-type]
            if all(v is not None for v in vas) and all(v is not None for v in inds):
                part_ind_va_4t = 100.0 * sum(inds) / sum(vas)  # type: ignore[arg-type]

        # Variação QoQ dessazonalizada
        def qoq(cat_id: str) -> float | None:
            if i == 0:
                return None
            cur = cnt1621.get(qcode, {}).get(cat_id)
            prev = cnt1621.get(trimestres[i - 1], {}).get(cat_id)
            if cur is None or prev is None or prev == 0:
                return None
            return ((cur / prev) - 1.0) * 100.0

        rows_tri.append(
            {
                "trimestre": f"{y:04d}Q{q}",
                "codigo_sidra": qcode,
                "ano": y,
                "tri": q,
                "pib_corrente_mi": fmt(pib, 2),
                "va_total_corrente_mi": fmt(va, 2),
                "ind_total_corrente_mi": fmt(ind_tot, 2),
                "ind_transf_corrente_mi": fmt(ind_tr, 2),
                "agro_corrente_mi": fmt(agro, 2),
                "servicos_corrente_mi": fmt(serv, 2),
                "fbkf_corrente_mi": fmt(fbkf, 2),
                "consumo_familias_corrente_mi": fmt(c_corr.get(CAT_CONS_FAM), 2),
                "consumo_gov_corrente_mi": fmt(c_corr.get(CAT_CONS_GOV), 2),
                "exportacoes_corrente_mi": fmt(c_corr.get(CAT_EXP), 2),
                "importacoes_corrente_mi": fmt(c_corr.get(CAT_IMP), 2),
                "taxa_investimento_fbkf_pib_pct": fmt(tx_inv, 4),
                "taxa_investimento_4tri_pct": fmt(tx_inv_4t, 4),
                "part_ind_transf_va_pct": fmt(part_ind_va, 4),
                "part_ind_transf_va_4tri_pct": fmt(part_ind_va_4t, 4),
                "part_ind_transf_pib_pct": fmt(part_ind_pib, 4),
                "pib_vol_dessaz_idx": fmt(c_vol.get(CAT_PIB), 4),
                "ind_transf_vol_dessaz_idx": fmt(c_vol.get(CAT_IND_TRANSF), 4),
                "fbkf_vol_dessaz_idx": fmt(c_vol.get(CAT_FBKF), 4),
                "agro_vol_dessaz_idx": fmt(c_vol.get(CAT_AGRO), 4),
                "servicos_vol_dessaz_idx": fmt(c_vol.get(CAT_SERV), 4),
                "pib_qoq_dessaz_pct": fmt(qoq(CAT_PIB), 4),
                "ind_transf_qoq_dessaz_pct": fmt(qoq(CAT_IND_TRANSF), 4),
                "fbkf_qoq_dessaz_pct": fmt(qoq(CAT_FBKF), 4),
            }
        )

    write_csv(
        PROC_DIR / "painel_trimestral_ibge.csv",
        list(rows_tri[0].keys()),
        rows_tri,
    )

    # =========================================================================
    # PAINEL 3: ANUAL CONSOLIDADO (dados/processed/painel_anual_consolidado.csv)
    # =========================================================================
    # Agregar CNT 1846 por ano (apenas anos com 4 trimestres completos!)
    cnt_anual_tx_inv: dict[int, float] = {}
    cnt_anual_ind_va: dict[int, float] = {}
    cnt_anual_ind_pib: dict[int, float] = {}
    cnt_anual_pib_corr: dict[int, float] = {}

    for y in range(1996, 2027):
        qs = [f"{y:04d}0{q}" for q in (1, 2, 3, 4)]
        if all(q in cnt1846 for q in qs):
            pib_y = sum(cnt1846[q][CAT_PIB] for q in qs)
            va_y = sum(cnt1846[q][CAT_VA] for q in qs)
            fbkf_y = sum(cnt1846[q][CAT_FBKF] for q in qs)
            ind_y = sum(cnt1846[q][CAT_IND_TRANSF] for q in qs)
            cnt_anual_pib_corr[y] = pib_y
            cnt_anual_tx_inv[y] = 100.0 * fbkf_y / pib_y
            cnt_anual_ind_va[y] = 100.0 * ind_y / va_y
            cnt_anual_ind_pib[y] = 100.0 * ind_y / pib_y

    # Validação cruzada: Taxa de investimento IBGE 1846 anual vs Ipeadata SCN10_FBKFPIBV10
    comuns_txinv = sorted(y for y in cnt_anual_tx_inv if str(y) in ip_txinv)
    diffs_txinv = [abs(cnt_anual_tx_inv[y] - ip_txinv[str(y)]) for y in comuns_txinv]
    max_diff_txinv = max(diffs_txinv) if diffs_txinv else None

    rows_anual: list[dict[str, Any]] = []
    anual_num: dict[int, dict[str, float | None]] = {}

    for y in range(1989, 2027):
        sy = str(y)
        meses_y = [ym_str(y, m) for m in range(1, 13)]

        # IPCA e Selic compostos no ano civil (exige 12 meses completos)
        ipca_y = compound_pct([ipca_m[k] for k in meses_y]) if all(k in ipca_m for k in meses_y) else None
        selic_y = compound_pct([selic_acum_m[k] for k in meses_y]) if all(k in selic_acum_m for k in meses_y) else None

        # Juro real ex-post anual (estritamente pós-Plano Real: >= 1995)
        juro_real_y = None
        if y >= 1995 and ipca_y is not None and selic_y is not None:
            juro_real_y = (((1.0 + selic_y / 100.0) / (1.0 + ipca_y / 100.0)) - 1.0) * 100.0

        selic_meta_y = mean_safe([selic_meta_m[k] for k in meses_y if k in selic_meta_m])
        # Selic 1178 média anual (exige pelo menos 10 meses presentes no ano)
        m_1178 = [selic_1178_m[k] for k in meses_y if k in selic_1178_m]
        selic_1178_y = mean_safe(m_1178) if len(m_1178) >= 10 else None

        # Câmbio nominal USD/BRL anual apenas a partir de 1995 (1994 tem quebra monetária em julho)
        cambio_nom_y = mean_safe([cambio_nom_m[k] for k in meses_y if k in cambio_nom_m]) if y >= 1995 else None
        cambio_real_usd_y = mean_safe([cambio_real_usd_m[k] for k in meses_y if k in cambio_real_usd_m])
        cambio_efet_real_y = mean_safe([cambio_efet_real_m[k] for k in meses_y if k in cambio_efet_real_m])

        # DBGG: posição de dezembro (padrão fiscal de estoque) e média anual
        dbgg_dez = dbgg_m.get(ym_str(y, 12))
        dbgg_vals_y = [dbgg_m[k] for k in meses_y if k in dbgg_m]
        dbgg_ult = dbgg_vals_y[-1] if dbgg_vals_y else None
        dbgg_med = mean_safe(dbgg_vals_y) if len(dbgg_vals_y) >= 10 else None

        # PNAD Contínua (2012 começa em março -> 10 meses; demais anos 12 meses; 2026 até out -> 10 meses)
        desoc_vals = [desoc_m[k] for k in meses_y if k in desoc_m]
        desoc_y = mean_safe(desoc_vals) if len(desoc_vals) >= 10 else None
        rend_hab_vals = [rend_hab_m[k] for k in meses_y if k in rend_hab_m]
        rend_hab_y = mean_safe(rend_hab_vals) if len(rend_hab_vals) >= 10 else None
        rend_efet_vals = [rend_efet_m[k] for k in meses_y if k in rend_efet_m]
        rend_efet_y = mean_safe(rend_efet_vals) if len(rend_efet_vals) >= 10 else None

        sm_vals = [ip_sm[k] for k in meses_y if k in ip_sm]
        sm_y = mean_safe(sm_vals) if len(sm_vals) >= 10 else None

        anual_num[y] = {
            "pib_var_real": ip_pibg.get(sy),
            "ind_transf_var_real": ip_vaitg.get(sy),
            "fbkf_var_real": ip_fbkfg.get(sy),
            "taxa_investimento": cnt_anual_tx_inv.get(y),
            "part_ind_transf_va": cnt_anual_ind_va.get(y),
            "part_ind_transf_pib": cnt_anual_ind_pib.get(y),
            "ipca_anual": ipca_y,
            "selic_anual": selic_y,
            "juro_real_expost": juro_real_y,
            "selic_meta_media": selic_meta_y,
            "selic_1178_media": selic_1178_y,
            "cambio_usd_brl": cambio_nom_y,
            "cambio_real_usd_idx": cambio_real_usd_y,
            "cambio_efetivo_real_idx": cambio_efet_real_y,
            "dbgg_dez": dbgg_dez,
            "dbgg_ultimo_mes_ano": dbgg_ult,
            "dbgg_media": dbgg_med,
            "desocupacao_media": desoc_y,
            "rendimento_real_habitual": rend_hab_y,
            "rendimento_real_efetivo": rend_efet_y,
            "salario_minimo_real": sm_y,
        }

        rows_anual.append(
            {
                "ano": y,
                "ano_completo_cnt": 1 if y in cnt_anual_pib_corr else 0,
                "pib_var_real_anual_pct": fmt(ip_pibg.get(sy), 4),
                "ind_transf_var_real_anual_pct": fmt(ip_vaitg.get(sy), 4),
                "fbkf_var_real_anual_pct": fmt(ip_fbkfg.get(sy), 4),
                "pib_corrente_anual_mi": fmt(cnt_anual_pib_corr.get(y), 2),
                "taxa_investimento_ibge_pct": fmt(cnt_anual_tx_inv.get(y), 4),
                "taxa_investimento_scn10_ipea_pct": fmt(ip_txinv.get(sy), 4),
                "part_ind_transf_va_pct": fmt(cnt_anual_ind_va.get(y), 4),
                "part_ind_transf_pib_pct": fmt(cnt_anual_ind_pib.get(y), 4),
                "ipca_anual_pct": fmt(ipca_y, 4),
                "selic_anual_pct": fmt(selic_y, 4),
                "juro_real_expost_anual_pct": fmt(juro_real_y, 4),
                "selic_meta_media_anual_pct": fmt(selic_meta_y, 4),
                "selic_1178_media_anual_pct": fmt(selic_1178_y, 4),
                "cambio_usd_brl_media_anual": fmt(cambio_nom_y, 4),
                "cambio_real_ipca_usd_media": fmt(cambio_real_usd_y, 4),
                "cambio_efetivo_real_ipca_media": fmt(cambio_efet_real_y, 4),
                "dbgg_pct_pib_dez": fmt(dbgg_dez, 4),
                "dbgg_pct_pib_ultimo_disp": fmt(dbgg_ult, 4),
                "dbgg_pct_pib_media": fmt(dbgg_med, 4),
                "taxa_desocupacao_media_pct": fmt(desoc_y, 2),
                "rendimento_real_habitual_media_brl": fmt(rend_hab_y, 2),
                "rendimento_real_efetivo_media_brl": fmt(rend_efet_y, 2),
                "salario_minimo_real_media_brl": fmt(sm_y, 2),
            }
        )

    write_csv(
        PROC_DIR / "painel_anual_consolidado.csv",
        list(rows_anual[0].keys()),
        rows_anual,
    )

    # =========================================================================
    # VALIDAÇÃO CRUZADA SELIC 4390 ANUAL vs SELIC 1178 MÉDIA ANUAL (1995-2023)
    # =========================================================================
    comuns_1178 = [
        y for y in range(1995, 2024)
        if anual_num[y]["selic_anual"] is not None and anual_num[y]["selic_1178_media"] is not None
    ]
    diffs_1178 = [abs(anual_num[y]["selic_anual"] - anual_num[y]["selic_1178_media"]) for y in comuns_1178]  # type: ignore[operator]

    # =========================================================================
    # ESTATÍSTICAS DESCRITIVAS POR PERÍODO HISTÓRICO E POR DÉCADA (ATÉ 2025 COMPLETO)
    # =========================================================================
    periodos_analise = [
        ("1989–1994 (Pré-Real / Estabilização)", 1989, 1994),
        ("1995–2002 (Pós-Real / Transição ao Tripé)", 1995, 2002),
        ("2003–2010 (Ciclo Commodities / Expansão)", 2003, 2010),
        ("2011–2014 (Desaceleração)", 2011, 2014),
        ("2015–2016 (Recessão)", 2015, 2016),
        ("2017–2019 (Recuperação Lenta)", 2017, 2019),
        ("2020–2025 (Pandemia e Pós-Pandemia)", 2020, 2025),
    ]

    decadas_analise = [
        ("1990–1999", 1990, 1999),
        ("2000–2009", 2000, 2009),
        ("2010–2019", 2010, 2019),
        ("2020–2025", 2020, 2025),
    ]

    metricas_tabela = [
        "pib_var_real",
        "ind_transf_var_real",
        "taxa_investimento",
        "part_ind_transf_va",
        "ipca_anual",
        "juro_real_expost",
        "cambio_efetivo_real_idx",
        "dbgg_dez",
        "desocupacao_media",
        "salario_minimo_real",
    ]

    def sumarizar_bloco(blocos: list[tuple[str, int, int]]) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        for label, y0, y1 in blocos:
            reg: dict[str, Any] = {"periodo": label, "inicio": y0, "fim": y1}
            for met in metricas_tabela:
                vals = [anual_num[y][met] for y in range(y0, y1 + 1) if anual_num[y][met] is not None]
                reg[met] = {
                    "media": round(statistics.fmean(vals), 2) if vals else None,  # type: ignore[arg-type]
                    "n_anos": len(vals),
                }
            out.append(reg)
        return out

    # Pontos extremos / marcos factuais verificados
    anos_96_25 = list(range(1996, 2026))
    part_ind_96 = anual_num[1996]["part_ind_transf_va"]
    part_ind_25 = anual_num[2025]["part_ind_transf_va"]
    pico_ind = max(((y, anual_num[y]["part_ind_transf_va"]) for y in anos_96_25 if anual_num[y]["part_ind_transf_va"] is not None), key=lambda t: t[1])  # type: ignore[arg-type]
    vale_ind = min(((y, anual_num[y]["part_ind_transf_va"]) for y in anos_96_25 if anual_num[y]["part_ind_transf_va"] is not None), key=lambda t: t[1])  # type: ignore[arg-type]

    pico_txinv = max(((y, anual_num[y]["taxa_investimento"]) for y in anos_96_25 if anual_num[y]["taxa_investimento"] is not None), key=lambda t: t[1])  # type: ignore[arg-type]
    vale_txinv = min(((y, anual_num[y]["taxa_investimento"]) for y in anos_96_25 if anual_num[y]["taxa_investimento"] is not None), key=lambda t: t[1])  # type: ignore[arg-type]

    dbgg_min_m = min(dbgg_m.items(), key=lambda kv: kv[1])
    dbgg_max_m = max(dbgg_m.items(), key=lambda kv: kv[1])
    dbgg_ult_m = max(dbgg_m.items(), key=lambda kv: kv[0])

    desoc_min_m = min(desoc_m.items(), key=lambda kv: kv[1])
    desoc_max_m = max(desoc_m.items(), key=lambda kv: kv[1])
    desoc_ult_m = max(desoc_m.items(), key=lambda kv: kv[0])

    ipca_pico_m = max(ipca_m.items(), key=lambda kv: kv[1])

    resumo = {
        "auditoria_series": auditoria,
        "validacoes_cruzadas": {
            "ipca_bcb433_vs_ibge1737": {
                "n_meses_comuns": len(comuns_ipca),
                "diff_max_abs_pp": round(max_diff_ipca, 6) if max_diff_ipca is not None else None,
            },
            "selic_bcb4390_vs_ipea_BM12_TJOVER12": {
                "n_meses_comuns": len(comuns_selic),
                "diff_max_abs_pp": round(max_diff_selic, 6) if max_diff_selic is not None else None,
            },
            "selic_anual_4390_vs_1178_media": {
                "n_anos_comuns_1995_2023": len(comuns_1178),
                "diff_media_abs_pp": round(statistics.fmean(diffs_1178), 4) if diffs_1178 else None,
                "diff_max_abs_pp": round(max(diffs_1178), 4) if diffs_1178 else None,
                "nota": "Pequenas diferenças entre Selic composta anual (4390) e média aritmética da taxa anualizada diária (1178) decorrem de juros compostos e variação intra-anual das taxas.",
            },
            "taxa_investimento_ibge1846_vs_ipea_SCN10_FBKFPIBV10": {
                "n_anos_comuns": len(comuns_txinv),
                "periodo_comum": f"{comuns_txinv[0]}–{comuns_txinv[-1]}" if comuns_txinv else None,
                "diff_max_abs_pp": round(max_diff_txinv, 4) if max_diff_txinv is not None else None,
                "nota": "Diferenças decimais pequenas (<= ~0.3 p.p.) refletem revisões definitivas das Contas Nacionais Anuais vs. Contas Nacionais Trimestrais.",
            },
        },
        "paineis_gerados": {
            "painel_mensal_bcb.csv": {"n_linhas": len(rows_mensal), "inicio": rows_mensal[0]["ano_mes"], "fim": rows_mensal[-1]["ano_mes"]},
            "painel_trimestral_ibge.csv": {"n_linhas": len(rows_tri), "inicio": rows_tri[0]["trimestre"], "fim": rows_tri[-1]["trimestre"]},
            "painel_anual_consolidado.csv": {"n_linhas": len(rows_anual), "inicio": rows_anual[0]["ano"], "fim": rows_anual[-1]["ano"]},
        },
        "estatisticas_por_periodo": sumarizar_bloco(periodos_analise),
        "estatisticas_por_decada": sumarizar_bloco(decadas_analise),
        "marcos_verificados": {
            "ipca_mensal_maximo_1989_2026": {"ano_mes": ipca_pico_m[0], "valor_pct": round(ipca_pico_m[1], 2)},
            "part_ind_transf_va_1996_pct": round(part_ind_96, 2) if part_ind_96 is not None else None,
            "part_ind_transf_va_2025_pct": round(part_ind_25, 2) if part_ind_25 is not None else None,
            "part_ind_transf_va_pico_1996_2025": {"ano": pico_ind[0], "valor_pct": round(pico_ind[1], 2)},
            "part_ind_transf_va_vale_1996_2025": {"ano": vale_ind[0], "valor_pct": round(vale_ind[1], 2)},
            "taxa_investimento_pico_1996_2025": {"ano": pico_txinv[0], "valor_pct": round(pico_txinv[1], 2)},
            "taxa_investimento_vale_1996_2025": {"ano": vale_txinv[0], "valor_pct": round(vale_txinv[1], 2)},
            "dbgg_minimo_mensal": {"ano_mes": dbgg_min_m[0], "valor_pct_pib": round(dbgg_min_m[1], 2)},
            "dbgg_maximo_mensal": {"ano_mes": dbgg_max_m[0], "valor_pct_pib": round(dbgg_max_m[1], 2)},
            "dbgg_ultimo_mensal": {"ano_mes": dbgg_ult_m[0], "valor_pct_pib": round(dbgg_ult_m[1], 2)},
            "desocupacao_minima_mensal": {"ano_mes": desoc_min_m[0], "valor_pct": round(desoc_min_m[1], 1)},
            "desocupacao_maxima_mensal": {"ano_mes": desoc_max_m[0], "valor_pct": round(desoc_max_m[1], 1)},
            "desocupacao_ultima_mensal": {"ano_mes": desoc_ult_m[0], "valor_pct": round(desoc_ult_m[1], 1)},
            "juro_real_expost_media_1995_2025_pct": round(
                statistics.fmean([anual_num[y]["juro_real_expost"] for y in range(1995, 2026) if anual_num[y]["juro_real_expost"] is not None]),  # type: ignore[arg-type]
                2,
            ),
            "pib_crescimento_medio_1989_2025_pct": round(
                statistics.fmean([anual_num[y]["pib_var_real"] for y in range(1989, 2026) if anual_num[y]["pib_var_real"] is not None]),  # type: ignore[arg-type]
                2,
            ),
            "pib_crescimento_medio_1995_2025_pct": round(
                statistics.fmean([anual_num[y]["pib_var_real"] for y in range(1995, 2026) if anual_num[y]["pib_var_real"] is not None]),  # type: ignore[arg-type]
                2,
            ),
        },
    }

    with (PROC_DIR / "resumo_validacao.json").open("w", encoding="utf-8") as f:
        json.dump(resumo, f, ensure_ascii=False, indent=2)

    print("=== Processamento e Validação Concluídos ===")
    for nome_csv, meta in resumo["paineis_gerados"].items():
        print(f"  [OK] {nome_csv}: {meta['n_linhas']} linhas ({meta['inicio']} a {meta['fim']})")
    print("\n=== Validações Cruzadas ===")
    for k, v in resumo["validacoes_cruzadas"].items():
        print(f"  - {k}: {v}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
