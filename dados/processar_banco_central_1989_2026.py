"""
Processamento, Integração e Auditoria de Qualidade — Estudo 07:
Banco Central do Brasil (1989–2026): Decisões, Metas de Inflação,
Decomposição do IPCA, Reservas, Crédito/Inadimplência e Agregados Monetários.

Lê exclusivamente os arquivos brutos em `dados/raw/estudo07/` (e spread mensal
`bcb_20783_*` em `dados/raw/fase2/`), integrando com os painéis auditados
`painel_mensal_bcb.csv`, `painel_brasil_juro_real_exante_mensal.csv` e
`painel_anual_expandido.csv` em `dados/processed/`.

Saídas em `dados/processed/`:
  1. `painel_bcb_mensal_1989_2026.csv` (456 linhas = 1989-01 a 2026-12)
  2. `painel_bcb_anual_metas_1989_2026.csv` (38 linhas = 1989 a 2026)
  3. `resumo_estudo07_audit.json` (validações, cartas abertas e estatísticas por gestão)

Uso (100% offline, dentro do sandbox):
    & "C:\\Users\\reina\\AppData\\Local\\Python\\bin\\python.exe" dados/processar_banco_central_1989_2026.py
"""

from __future__ import annotations

import csv
import json
import math
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "dados" / "raw" / "estudo07"
RAW_F2_DIR = ROOT / "dados" / "raw" / "fase2"
PROC_DIR = ROOT / "dados" / "processed"
PROC_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# 1. TABELAS INSTITUCIONAIS OFICIAIS (CMN METAS & MANDATOS PRESIDENTES BCB)
# =============================================================================

# (centro, banda_pp, regime_meta) — validado contra BCB SGS 13521
METAS_CMN: dict[int, tuple[float, float, str]] = {
    1999: (8.00, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2000: (6.00, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2001: (4.00, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2002: (3.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2003: (4.00, 2.50, "Ano-Calendario (Meta ajustada operac. 8,5% via Carta)"),
    2004: (5.50, 2.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2005: (4.50, 2.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2006: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2007: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2008: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2009: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2010: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2011: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2012: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2013: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2014: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2015: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2016: (4.50, 2.00, "Ano-Calendario (Decreto 3.088/1999)"),
    2017: (4.50, 1.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2018: (4.50, 1.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2019: (4.25, 1.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2020: (4.00, 1.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2021: (3.75, 1.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2022: (3.50, 1.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2023: (3.25, 1.50, "Ano-Calendario (Decreto 3.088/1999)"),
    2024: (3.00, 1.50, "Ano-Calendario (Ultimo ano Decreto 3.088/1999)"),
    2025: (3.00, 1.50, "Meta Continua (Decreto 12.079/2024 - 6m fora banda)"),
    2026: (3.00, 1.50, "Meta Continua (Decreto 12.079/2024 - 6m fora banda)"),
}

# Cartas abertas oficiais por ano de referência (2025 = descumprimento 6m consecutivos em jun/2025 -> carta jul/2025)
CARTAS_ABERTAS_OFICIAIS = {
    2001: "Acima do teto (IPCA 7,67% vs teto 6,00%) — Armínio Fraga",
    2002: "Acima do teto (IPCA 12,53% vs teto 5,50%) — Henrique Meirelles (ref. 2002)",
    2003: "Acima do teto (IPCA 9,30% vs teto 6,50% e meta ajustada 8,50%) — Henrique Meirelles",
    2015: "Acima do teto (IPCA 10,67% vs teto 6,50%) — Alexandre Tombini",
    2017: "Abaixo do piso (IPCA 2,95% vs piso 3,00%) — Ilan Goldfajn",
    2021: "Acima do teto (IPCA 10,06% vs teto 5,25%) — Roberto Campos Neto",
    2022: "Acima do teto (IPCA 5,79% vs teto 5,00%) — Roberto Campos Neto",
    2024: "Acima do teto (IPCA 4,83% vs teto 4,50%) — Gabriel Galípolo (ref. 2024)",
    2025: "Meta Contínua: 6 meses consecutivos acima do teto 4,50% (jan–jun/2025, 5,35% em jun) — Carta em jul/2025, Gabriel Galípolo",
}

# Mandatos mensais dos presidentes do BCB (mês de referência predominante)
# (ym_inicio, ym_fim, presidente, fase_institucional, regime_monetario)
MANDATOS_BCB: list[tuple[str, str, str, str, str]] = [
    ("1989-01", "1989-06", "Elmo Camoes", "Fase 1: Pre-Real / Hiperinflacao (1989-1994)", "Hiperinflacao / Planos Heterodoxos"),
    ("1989-07", "1990-02", "Wadico Bucchi", "Fase 1: Pre-Real / Hiperinflacao (1989-1994)", "Hiperinflacao / Planos Heterodoxos"),
    ("1990-03", "1991-04", "Ibrahim Eris", "Fase 1: Pre-Real / Hiperinflacao (1989-1994)", "Hiperinflacao / Planos Collor"),
    ("1991-05", "1992-10", "Francisco Gros", "Fase 1: Pre-Real / Hiperinflacao (1989-1994)", "Hiperinflacao / Pre-Real"),
    ("1992-11", "1993-03", "Gustavo Loyola I", "Fase 1: Pre-Real / Hiperinflacao (1989-1994)", "Hiperinflacao / Pre-Real"),
    ("1993-04", "1993-08", "Paulo Cesar Ximenes", "Fase 1: Pre-Real / Hiperinflacao (1989-1994)", "Hiperinflacao / Pre-Real"),
    ("1993-09", "1994-06", "Pedro Malan", "Fase 1: Pre-Real / Hiperinflacao (1989-1994)", "Transicao URV / Pre-Real"),
    ("1994-07", "1994-12", "Pedro Malan", "Fase 2: Plano Real e Ancora Cambial (1994-1998)", "Ancora Cambial / Bandas Cambiais"),
    ("1995-01", "1995-05", "Persio Arida", "Fase 2: Plano Real e Ancora Cambial (1994-1998)", "Ancora Cambial / Bandas Cambiais"),
    ("1995-06", "1997-07", "Gustavo Loyola II", "Fase 2: Plano Real e Ancora Cambial (1994-1998)", "Ancora Cambial / PROER"),
    ("1997-08", "1999-02", "Gustavo Franco", "Fase 2: Plano Real e Ancora Cambial (1994-1998)", "Ancora Cambial / Crises Emergentes"),
    ("1999-03", "2002-12", "Arminio Fraga", "Fase 3: Tripe e Metas de Inflacao (1999-2002)", "Metas de Inflacao (Ano-Calendario)"),
    ("2003-01", "2010-12", "Henrique Meirelles", "Fase 4: Consolidacao e Reservas (2003-2010)", "Metas de Inflacao (Ano-Calendario)"),
    ("2011-01", "2016-05", "Alexandre Tombini", "Fase 5: Juro Baixo 11-12 e Crise 15-16 (2011-2016)", "Metas de Inflacao (Ano-Calendario)"),
    ("2016-06", "2019-02", "Ilan Goldfajn", "Fase 6: Reancoragem e Agenda BC+ (2016-2019)", "Metas de Inflacao (Ano-Calendario)"),
    ("2019-03", "2024-12", "Roberto Campos Neto", "Fase 7: Pandemia, Autonomia LC 179 e Pix (2019-2024)", "Metas de Inflacao (Autonomia LC 179/2021)"),
    ("2025-01", "2026-12", "Gabriel Galipolo", "Fase 8: Meta Continua e Autonomia (2025-2026)", "Meta Continua (Decreto 12.079/2024)"),
]


def get_gestao(ym: str) -> tuple[str, str, str]:
    for ini, fim, pres, fase, reg in MANDATOS_BCB:
        if ini <= ym <= fim:
            return pres, fase, reg
    return "", "", ""


def to_float(val: Any) -> float | None:
    if val is None:
        return None
    s = str(val).strip()
    if s in ("", ".", "-", "NA", "NaN", "None", "null"):
        return None
    try:
        x = float(s)
        return None if (math.isnan(x) or math.isinf(x)) else x
    except ValueError:
        return None


def fmt(val: float | None, decimals: int = 4) -> str:
    if val is None:
        return ""
    return f"{val:.{decimals}f}"


def mean(vals: list[float]) -> float | None:
    return sum(vals) / len(vals) if vals else None


def load_bcb_monthly_json(path: Path) -> dict[str, float]:
    out: dict[str, float] = {}
    if not path.exists():
        return out
    data = json.loads(path.read_text(encoding="utf-8"))
    for r in data:
        dt = r.get("data", "")  # dd/mm/yyyy
        val = to_float(r.get("valor"))
        if len(dt) == 10 and val is not None:
            ym = f"{dt[6:10]}-{dt[3:5]}"
            out[ym] = val
    return out


def calc_acum_12m(monthly_pct: dict[str, float], months_all: list[str]) -> dict[str, float]:
    """Acumulado composto exato em 12 meses: prod_{k=0..11}(1 + r_{t-k}/100) - 1."""
    out: dict[str, float] = {}
    idx = {m: i for i, m in enumerate(months_all)}
    for m in months_all:
        i = idx[m]
        if i < 11:
            continue
        window = months_all[i - 11 : i + 1]
        if all(w in monthly_pct for w in window):
            prod = 1.0
            for w in window:
                prod *= 1.0 + monthly_pct[w] / 100.0
            out[m] = (prod - 1.0) * 100.0
    return out


def main() -> None:
    print("Processando Estudo 07 — Banco Central do Brasil (1989–2026)...")

    # 1. Carregar séries raw do Estudo 07
    s_meta_raw = load_bcb_monthly_json(RAW_DIR / "bcb_13521_meta_inflacao_cmn_centro.json")
    s_reservas = load_bcb_monthly_json(RAW_DIR / "bcb_3546_reservas_internacionais_liquidez_usd_mi.json")
    s_inad_tot = load_bcb_monthly_json(RAW_DIR / "bcb_21082_inadimplencia_credito_total_pct.json")
    s_inad_pj = load_bcb_monthly_json(RAW_DIR / "bcb_21083_inadimplencia_credito_pj_pct.json")
    s_inad_pf = load_bcb_monthly_json(RAW_DIR / "bcb_21084_inadimplencia_credito_pf_pct.json")
    s_inad_liv = load_bcb_monthly_json(RAW_DIR / "bcb_21085_inadimplencia_credito_livre_pct.json")
    s_nucleo_m = load_bcb_monthly_json(RAW_DIR / "bcb_4466_ipca_nucleo_medias_aparadas_suav.json")
    s_serv_m = load_bcb_monthly_json(RAW_DIR / "bcb_10844_ipca_servicos_mensal.json")
    s_liv_m = load_bcb_monthly_json(RAW_DIR / "bcb_11428_ipca_livres_mensal.json")
    s_mon_m = load_bcb_monthly_json(RAW_DIR / "bcb_4449_ipca_monitorados_mensal.json")
    s_base = load_bcb_monthly_json(RAW_DIR / "bcb_1788_base_monetaria_restrita_fim.json")
    s_m4 = load_bcb_monthly_json(RAW_DIR / "bcb_27815_m4_meios_pagamento_amplos_novo.json")
    s_comp_m3 = load_bcb_monthly_json(RAW_DIR / "bcb_1839_operacoes_compromissadas_selic_fim.json")
    s_pib_12m = load_bcb_monthly_json(RAW_DIR / "bcb_4382_pib_acum_12m_corrente_mi_bcb.json")

    # Spread mensal da Fase 2 (se presente)
    spread_files = list(RAW_F2_DIR.glob("*20783*.json"))
    s_spread = load_bcb_monthly_json(spread_files[0]) if spread_files else {}

    # 2. Validar BCB 13521 contra tabela METAS_CMN
    meta_diffs: list[float] = []
    for y in range(1999, 2027):
        v_api = s_meta_raw.get(f"{y}-01")
        v_tab = METAS_CMN[y][0]
        if v_api is not None:
            meta_diffs.append(abs(v_api - v_tab))

    # 3. Carregar painéis auditados das Fases 1–2 e Estudo 05
    p_mensal_bcb: dict[str, dict[str, float | None]] = {}
    with (PROC_DIR / "painel_mensal_bcb.csv").open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            p_mensal_bcb[row["ano_mes"]] = {k: to_float(v) for k, v in row.items() if k != "ano_mes"}

    p_exante: dict[str, dict[str, float | None]] = {}
    with (PROC_DIR / "painel_brasil_juro_real_exante_mensal.csv").open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            p_exante[row["ano_mes"]] = {k: to_float(v) for k, v in row.items() if k != "ano_mes"}

    p_anual_exp: dict[int, dict[str, float | None]] = {}
    with (PROC_DIR / "painel_anual_expandido.csv").open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            p_anual_exp[int(row["ano"])] = {k: to_float(v) for k, v in row.items() if k != "ano"}

    # 4. Lista completa de meses 1989-01 a 2026-12 (456 meses)
    months_all = [f"{y:04d}-{m:02d}" for y in range(1989, 2027) for m in range(1, 13)]

    # Acumulados em 12 meses para decomposição do IPCA
    s_nucleo_12m = calc_acum_12m(s_nucleo_m, months_all)
    s_serv_12m = calc_acum_12m(s_serv_m, months_all)
    s_liv_12m = calc_acum_12m(s_liv_m, months_all)
    s_mon_12m = calc_acum_12m(s_mon_m, months_all)

    # 5. Montar Painel Mensal Completo (1989-01 a 2026-12)
    monthly_rows: list[dict[str, Any]] = []
    consec_fora = 0
    meta_continua_breaches: list[dict[str, Any]] = []

    for ym in months_all:
        y = int(ym[:4])
        m = int(ym[5:7])
        pres, fase, reg = get_gestao(ym)
        mb = p_mensal_bcb.get(ym, {})
        ex = p_exante.get(ym, {})

        ipca_12m = mb.get("ipca_12m_pct")
        focus_12m = ex.get("focus_ipca_12m_mediana_pct")

        meta_c = meta_p = meta_t = None
        desv_ipca = desv_focus = None
        fora_flag: int | None = None
        if y in METAS_CMN:
            c, b, _ = METAS_CMN[y]
            meta_c, meta_p, meta_t = c, c - b, c + b
            if ipca_12m is not None:
                desv_ipca = ipca_12m - meta_c
                fora_flag = 1 if (ipca_12m > meta_t or ipca_12m < meta_p) else 0
            if focus_12m is not None:
                desv_focus = focus_12m - meta_c

        # Contador oficial da Meta Contínua (vigente a partir de 2025-01, Decreto 12.079/2024)
        mc_consec: int | None = None
        if y >= 2025 and fora_flag is not None:
            if fora_flag == 1:
                consec_fora += 1
            else:
                consec_fora = 0
            mc_consec = consec_fora
            if consec_fora == 6:
                meta_continua_breaches.append({
                    "ano_mes_6o_mes": ym,
                    "ipca_12m_pct": round(ipca_12m, 2) if ipca_12m is not None else None,
                    "teto_pct": meta_t,
                })

        # Agregados monetários em R$ bi e % PIB (1788, 27815, 1839 em R$ mil; 4382 em R$ mi)
        pib12 = s_pib_12m.get(ym)
        base_mil = s_base.get(ym)
        m4_mil = s_m4.get(ym)
        comp_mil = s_comp_m3.get(ym)

        base_bi = (base_mil / 1e6) if base_mil is not None else None
        base_pib = ((base_mil / 1e3) / pib12 * 100.0) if (base_mil is not None and pib12 and pib12 > 0) else None
        m4_bi = (m4_mil / 1e6) if m4_mil is not None else None
        m4_pib = ((m4_mil / 1e3) / pib12 * 100.0) if (m4_mil is not None and pib12 and pib12 > 0) else None
        comp_bi = (comp_mil / 1e6) if comp_mil is not None else None
        comp_pib = ((comp_mil / 1e3) / pib12 * 100.0) if (comp_mil is not None and pib12 and pib12 > 0) else None

        res_mi = s_reservas.get(ym)
        res_bi = (res_mi / 1e3) if res_mi is not None else None

        liv_12 = s_liv_12m.get(ym)
        mon_12 = s_mon_12m.get(ym)
        diff_mon_liv = (mon_12 - liv_12) if (mon_12 is not None and liv_12 is not None) else None

        monthly_rows.append({
            "ano_mes": ym,
            "ano": y,
            "mes": m,
            "presidente_bcb": pres,
            "fase_institucional": fase,
            "regime_monetario": reg,
            "selic_meta_media_pct": mb.get("selic_meta_media_pct_aa"),
            "selic_meta_fim_pct": mb.get("selic_meta_fim_pct_aa"),
            "selic_12m_pct": mb.get("selic_12m_pct"),
            "juro_real_expost_12m_pct": mb.get("juro_real_expost_12m_pct"),
            "focus_ipca_12m_mediana_pct": focus_12m,
            "swap_di_pre_360d_pct": ex.get("swap_di_pre_360d_pct_aa"),
            "juro_real_exante_swap_focus_pct": ex.get("juro_real_exante_swap_focus_pct"),
            "juro_real_exante_selic_focus_pct": ex.get("juro_real_exante_selic_focus_pct"),
            "ipca_mensal_pct": mb.get("ipca_mensal_pct"),
            "ipca_12m_pct": ipca_12m,
            "ipca_nucleo_ma_suav_12m_pct": s_nucleo_12m.get(ym),
            "ipca_servicos_12m_pct": s_serv_12m.get(ym),
            "ipca_livres_12m_pct": liv_12,
            "ipca_monitorados_12m_pct": mon_12,
            "diff_monitorados_menos_livres_pp": diff_mon_liv,
            "meta_cmn_centro_pct": meta_c,
            "meta_cmn_piso_pct": meta_p,
            "meta_cmn_teto_pct": meta_t,
            "desvio_ipca_12m_meta_pp": desv_ipca,
            "desvio_focus_12m_meta_pp": desv_focus,
            "fora_banda_flag": fora_flag,
            "meses_consec_fora_banda_meta_continua": mc_consec,
            "cambio_usd_brl_media": mb.get("cambio_usd_brl_media"),
            "cambio_efetivo_real_idx": mb.get("cambio_efetivo_real_ipca_idx"),
            "reservas_internacionais_usd_bi": res_bi,
            "dbgg_pct_pib": mb.get("dbgg_pct_pib"),
            "taxa_desocupacao_pct": mb.get("taxa_desocupacao_pct"),
            "spread_credito_total_pp": s_spread.get(ym),
            "inadimplencia_total_pct": s_inad_tot.get(ym),
            "inadimplencia_pj_pct": s_inad_pj.get(ym),
            "inadimplencia_pf_pct": s_inad_pf.get(ym),
            "inadimplencia_livre_pct": s_inad_liv.get(ym),
            "base_monetaria_bi": base_bi,
            "base_monetaria_pct_pib": base_pib,
            "m4_bi": m4_bi,
            "m4_pct_pib": m4_pib,
            "compromissadas_m3_bi": comp_bi,
            "compromissadas_m3_pct_pib": comp_pib,
        })

    mensal_path = PROC_DIR / "painel_bcb_mensal_1989_2026.csv"
    mensal_cols = list(monthly_rows[0].keys())
    with mensal_path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=mensal_cols)
        w.writeheader()
        for r in monthly_rows:
            w.writerow({
                c: (fmt(r[c], 4) if isinstance(r[c], float) else ("" if r[c] is None else str(r[c])))
                for c in mensal_cols
            })

    # 6. Montar Painel Anual de Metas e Indicadores (1989–2026)
    annual_rows: list[dict[str, Any]] = []
    by_year: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for r in monthly_rows:
        by_year[r["ano"]].append(r)

    for y in range(1989, 2027):
        sub = by_year[y]
        an_exp = p_anual_exp.get(y, {})
        # Presidente predominante no ano (moda)
        pres_counts: dict[str, int] = defaultdict(int)
        for r in sub:
            pres_counts[r["presidente_bcb"]] += 1
        pres_dom = max(pres_counts.items(), key=lambda x: x[1])[0]
        fase_dom = next(r["fase_institucional"] for r in sub if r["presidente_bcb"] == pres_dom)

        # Leituras de fechamento do ano (dezembro, ou último mês disponível em 2026)
        def last_non_null(col: str) -> float | None:
            for r in reversed(sub):
                if r[col] is not None:
                    return r[col]
            return None

        def mean_col(col: str) -> float | None:
            vals = [r[col] for r in sub if r[col] is not None]
            return mean(vals)

        ipca_efet = an_exp.get("ipca_anual_pct") if y <= 2025 else last_non_null("ipca_12m_pct")
        serv_efet = last_non_null("ipca_servicos_12m_pct")
        liv_efet = last_non_null("ipca_livres_12m_pct")
        mon_efet = last_non_null("ipca_monitorados_12m_pct")
        nuc_efet = last_non_null("ipca_nucleo_ma_suav_12m_pct")

        meta_c = meta_p = meta_t = dist_centro = None
        regime_meta = "Pre-Metas"
        status_meta = "Pre-Metas"
        if y in METAS_CMN:
            c, b, rmeta = METAS_CMN[y]
            meta_c, meta_p, meta_t, regime_meta = c, c - b, c + b, rmeta
            if ipca_efet is not None:
                dist_centro = ipca_efet - meta_c
                ipca_of_2d = round(ipca_efet, 2)
                if y <= 2024:
                    if ipca_of_2d > meta_t:
                        status_meta = "Descumprida_Acima_Teto"
                    elif ipca_of_2d < meta_p:
                        status_meta = "Descumprida_Abaixo_Piso"
                    else:
                        status_meta = "Cumprida_Dentro_Banda"
                elif y == 2025:
                    # Sob meta contínua: descumpriu em jun/2025 (6m fora), mas fechou dez/2025 dentro (4,26%)
                    status_meta = "MetaContinua_Descumprida_Jun2025_Retorno_Dez2025"
                else:
                    # 2026: verificar máximo de meses consecutivos fora da banda
                    max_c = max((r["meses_consec_fora_banda_meta_continua"] or 0) for r in sub)
                    status_meta = (
                        f"MetaContinua_SemDescumprimento_Max{max_c}m_AteNov2026"
                        if max_c < 6
                        else "MetaContinua_Descumprida_6m"
                    )

        annual_rows.append({
            "ano": y,
            "ano_fechado": 0 if y == 2026 else 1,
            "presidente_predominante": pres_dom,
            "fase_institucional": fase_dom,
            "regime_meta": regime_meta,
            "meta_centro_pct": meta_c,
            "meta_piso_pct": meta_p,
            "meta_teto_pct": meta_t,
            "ipca_efetivo_pct": ipca_efet,
            "distancia_ao_centro_pp": dist_centro,
            "status_meta": status_meta,
            "carta_aberta_flag": 1 if y in CARTAS_ABERTAS_OFICIAIS else 0,
            "ipca_servicos_efetivo_pct": serv_efet,
            "ipca_livres_efetivo_pct": liv_efet,
            "ipca_monitorados_efetivo_pct": mon_efet,
            "ipca_nucleo_efetivo_pct": nuc_efet,
            "focus_ipca_12m_media_pct": mean_col("focus_ipca_12m_mediana_pct"),
            "desvio_focus_meta_media_pp": mean_col("desvio_focus_12m_meta_pp"),
            "selic_meta_media_pct": mean_col("selic_meta_media_pct"),
            "selic_meta_fim_pct": last_non_null("selic_meta_fim_pct"),
            "juro_real_expost_anual_pct": an_exp.get("juro_real_expost_anual_pct") if y <= 2025 else mean_col("juro_real_expost_12m_pct"),
            "juro_real_exante_swap_focus_media_pct": mean_col("juro_real_exante_swap_focus_pct"),
            "juro_real_exante_selic_focus_media_pct": mean_col("juro_real_exante_selic_focus_pct"),
            "cambio_usd_brl_media": mean_col("cambio_usd_brl_media"),
            "reservas_usd_bi_fim": last_non_null("reservas_internacionais_usd_bi"),
            "pib_var_real_pct": an_exp.get("pib_var_real_anual_pct"),
            "taxa_desocupacao_media_pct": mean_col("taxa_desocupacao_pct"),
            "dbgg_pct_pib_fim": last_non_null("dbgg_pct_pib"),
            "spread_credito_media_pp": mean_col("spread_credito_total_pp"),
            "inadimplencia_total_media_pct": mean_col("inadimplencia_total_pct"),
            "inadimplencia_pf_media_pct": mean_col("inadimplencia_pf_pct"),
            "inadimplencia_pj_media_pct": mean_col("inadimplencia_pj_pct"),
            "base_monetaria_pct_pib_fim": last_non_null("base_monetaria_pct_pib"),
            "m4_pct_pib_fim": last_non_null("m4_pct_pib"),
            "compromissadas_m3_pct_pib_fim": last_non_null("compromissadas_m3_pct_pib"),
        })

    anual_path = PROC_DIR / "painel_bcb_anual_metas_1989_2026.csv"
    anual_cols = list(annual_rows[0].keys())
    with anual_path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=anual_cols)
        w.writeheader()
        for r in annual_rows:
            w.writerow({
                c: (fmt(r[c], 4) if isinstance(r[c], float) else ("" if r[c] is None else str(r[c])))
                for c in anual_cols
            })

    # 7. Estatísticas Factualizadas por Gestão (Regime de Metas 1999–2026)
    gestoes_metas = [
        ("Arminio Fraga", "1999-03", "2002-12"),
        ("Henrique Meirelles", "2003-01", "2010-12"),
        ("Alexandre Tombini", "2011-01", "2016-05"),
        ("Ilan Goldfajn", "2016-06", "2019-02"),
        ("Roberto Campos Neto", "2019-03", "2024-12"),
        ("Gabriel Galipolo", "2025-01", "2026-12"),
    ]
    resumo_gestoes: list[dict[str, Any]] = []
    for nome, ini, fim in gestoes_metas:
        sub = [r for r in monthly_rows if ini <= r["ano_mes"] <= fim]
        def mc(col: str) -> float | None:
            vals = [r[col] for r in sub if r[col] is not None]
            return round(mean(vals), 2) if vals else None
        res_vals = [r["reservas_internacionais_usd_bi"] for r in sub if r["reservas_internacionais_usd_bi"] is not None]
        fora_vals = [r["fora_banda_flag"] for r in sub if r["fora_banda_flag"] is not None]
        resumo_gestoes.append({
            "presidente": nome,
            "periodo": f"{ini} a {fim}",
            "n_meses": len(sub),
            "ipca_12m_media_pct": mc("ipca_12m_pct"),
            "ipca_servicos_12m_media_pct": mc("ipca_servicos_12m_pct"),
            "ipca_monitorados_12m_media_pct": mc("ipca_monitorados_12m_pct"),
            "ipca_nucleo_12m_media_pct": mc("ipca_nucleo_ma_suav_12m_pct"),
            "desvio_ipca_meta_media_pp": mc("desvio_ipca_12m_meta_pp"),
            "desvio_focus_meta_media_pp": mc("desvio_focus_12m_meta_pp"),
            "pct_meses_fora_banda": round(sum(fora_vals) / len(fora_vals) * 100.0, 1) if fora_vals else None,
            "selic_meta_media_pct": mc("selic_meta_media_pct"),
            "juro_real_expost_12m_media_pct": mc("juro_real_expost_12m_pct"),
            "juro_real_exante_swap_media_pct": mc("juro_real_exante_swap_focus_pct"),
            "juro_real_exante_selic_media_pct": mc("juro_real_exante_selic_focus_pct"),
            "reservas_inicio_usd_bi": round(res_vals[0], 1) if res_vals else None,
            "reservas_fim_usd_bi": round(res_vals[-1], 1) if res_vals else None,
            "inadimplencia_total_media_pct": mc("inadimplencia_total_pct"),
            "spread_credito_media_pp": mc("spread_credito_total_pp"),
        })

    # Verificação dos anos de descumprimento ano-calendário (1999–2024)
    anos_calendario = [r for r in annual_rows if 1999 <= r["ano"] <= 2024]
    n_cumpridos = sum(1 for r in anos_calendario if r["status_meta"] == "Cumprida_Dentro_Banda")
    n_acima = sum(1 for r in anos_calendario if r["status_meta"] == "Descumprida_Acima_Teto")
    n_abaixo = sum(1 for r in anos_calendario if r["status_meta"] == "Descumprida_Abaixo_Piso")

    # Mês a mês 2025-2026 (Meta Contínua)
    mc_2025_2026 = [
        {
            "ano_mes": r["ano_mes"],
            "ipca_12m": round(r["ipca_12m_pct"], 2) if r["ipca_12m_pct"] is not None else None,
            "servicos_12m": round(r["ipca_servicos_12m_pct"], 2) if r["ipca_servicos_12m_pct"] is not None else None,
            "monitorados_12m": round(r["ipca_monitorados_12m_pct"], 2) if r["ipca_monitorados_12m_pct"] is not None else None,
            "focus_12m": round(r["focus_ipca_12m_mediana_pct"], 2) if r["focus_ipca_12m_mediana_pct"] is not None else None,
            "selic_fim": round(r["selic_meta_fim_pct"], 2) if r["selic_meta_fim_pct"] is not None else None,
            "fora_banda": r["fora_banda_flag"],
            "consec_fora": r["meses_consec_fora_banda_meta_continua"],
        }
        for r in monthly_rows
        if r["ano"] >= 2025
    ]

    audit = {
        "gerado_em_utc": datetime.now(timezone.utc).isoformat(),
        "arquivos_gerados": {
            "painel_bcb_mensal": {"path": str(mensal_path.relative_to(ROOT)), "linhas": len(monthly_rows), "colunas": len(mensal_cols)},
            "painel_bcb_anual_metas": {"path": str(anual_path.relative_to(ROOT)), "linhas": len(annual_rows), "colunas": len(anual_cols)},
        },
        "validacoes": {
            "bcb_13521_vs_tabela_cmn_1999_2026": {
                "n_anos": len(meta_diffs),
                "erro_maximo_pp": round(max(meta_diffs), 6) if meta_diffs else None,
            },
            "metas_ano_calendario_1999_2024": {
                "total_anos": len(anos_calendario),
                "cumpridas_dentro_banda": n_cumpridos,
                "descumpridas_acima_teto": n_acima,
                "descumpridas_abaixo_piso": n_abaixo,
                "anos_descumpridos": [r["ano"] for r in anos_calendario if r["status_meta"] != "Cumprida_Dentro_Banda"],
            },
            "meta_continua_2025_2026_gatilhos_6m": meta_continua_breaches,
            "alerta_operacoes_compromissadas_1839": (
                "A série BCB SGS 1839 mede operações compromissadas/Selic computadas nos Meios de Pagamento Amplos "
                "(M3/M4 — detidas pelo público não-financeiro, R$ 161,2 bi / 1,19% do PIB em out/2026), NÃO o estoque "
                "total de compromissadas de enxugamento de liquidez do BCB com bancos (que compõe a DBGG BCB 13762)."
            ),
        },
        "cartas_abertas_oficiais": CARTAS_ABERTAS_OFICIAIS,
        "resumo_por_gestao_1999_2026": resumo_gestoes,
        "trajetoria_meta_continua_2025_2026": mc_2025_2026,
    }

    audit_path = PROC_DIR / "resumo_estudo07_audit.json"
    audit_path.write_text(json.dumps(audit, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"[OK] {mensal_path} ({len(monthly_rows)} linhas × {len(mensal_cols)} colunas)")
    print(f"[OK] {anual_path} ({len(annual_rows)} linhas × {len(anual_cols)} colunas)")
    print(f"[OK] {audit_path}")
    print("\n--- Validações ---")
    print(f"  BCB 13521 vs Tabela CMN (1999-2026): n={len(meta_diffs)}, erro máx={max(meta_diffs):.6f} p.p.")
    print(f"  Regime Ano-Calendário (1999-2024): {n_cumpridos}/26 cumpridas | {n_acima} acima teto | {n_abaixo} abaixo piso")
    print(f"  Anos descumpridos (1999-2024): {audit['validacoes']['metas_ano_calendario_1999_2024']['anos_descumpridos']}")
    print(f"  Meta Contínua (2025-2026) gatilho 6m consecutivos: {meta_continua_breaches}")

    print("\n--- Resumo por Gestão do BCB (1999–2026) ---")
    print(f"{'Presidente':<20} {'IPCA':>6} {'Serv':>6} {'Monit':>6} {'DesvM':>6} {'DesvF':>6} {'Selic':>6} {'ExPost':>7} {'ExAnte':>7} {'ResFim':>7}")
    for g in resumo_gestoes:
        def f2(v: float | None) -> str:
            return f"{v:6.2f}" if v is not None else f"{'—':>6}"
        print(
            f"{g['presidente']:<20} {f2(g['ipca_12m_media_pct']):>6} {f2(g['ipca_servicos_12m_media_pct']):>6} "
            f"{f2(g['ipca_monitorados_12m_media_pct']):>6} {f2(g['desvio_ipca_meta_media_pp']):>6} "
            f"{f2(g['desvio_focus_meta_media_pp']):>6} {f2(g['selic_meta_media_pct']):>6} "
            f"{f2(g['juro_real_expost_12m_media_pct']):>7} {f2(g['juro_real_exante_selic_media_pct']):>7} "
            f"{f2(g['reservas_fim_usd_bi']):>7}"
        )


if __name__ == "__main__":
    main()
