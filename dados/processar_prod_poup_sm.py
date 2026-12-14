"""
Processamento, Integração e Auditoria de Qualidade — Estudo 06:
Produtividade (PTF & Growth Accounting), Poupança Doméstica (Pública vs. Privada)
e Salário Mínimo (Mercado de Trabalho & Efeito Fiscal)

Lê exclusivamente os arquivos brutos em `dados/raw/estudo06/` e, para integração
doméstica do Brasil, os painéis auditados das Fases 1–2 e Estudo 04 em `dados/processed/`.

Saídas em `dados/processed/`:
  1. `painel_estudo06_produtividade_poupanca_11paises.csv` (11 países × 1990–2025 = 396 linhas)
  2. `painel_estudo06_brasil_poupanca_sm_1995_2026.csv` (Brasil 1995–2026 = 32 linhas)
  3. `resumo_estudo06_audit.json` (cobertura, validações contábeis, Growth Accounting, produtividade setorial e descritivas)

Uso (100% offline, dentro do sandbox):
    & "C:\\Users\\reina\\AppData\\Local\\Python\\bin\\python.exe" dados/processar_prod_poup_sm.py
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
RAW_DIR = ROOT / "dados" / "raw" / "estudo06"
PROC_DIR = ROOT / "dados" / "processed"
PROC_DIR.mkdir(parents=True, exist_ok=True)

ANOS_INT = list(range(1990, 2026))  # 1990..2025 (36 anos)
ANOS_BRA = list(range(1995, 2027))  # 1995..2026 (32 anos)

PAISES = [
    {"iso3": "BRA", "nome": "Brasil", "grupo": "Emergente_LatAm"},
    {"iso3": "KOR", "nome": "Coreia do Sul", "grupo": "Avancado_Asia"},
    {"iso3": "CHN", "nome": "China", "grupo": "Emergente_Asia"},
    {"iso3": "POL", "nome": "Polônia", "grupo": "Emergente_Europa"},
    {"iso3": "CHL", "nome": "Chile", "grupo": "Emergente_LatAm"},
    {"iso3": "MEX", "nome": "México", "grupo": "Emergente_LatAm"},
    {"iso3": "USA", "nome": "Estados Unidos", "grupo": "Avancado_OCDE"},
    {"iso3": "DEU", "nome": "Alemanha", "grupo": "Avancado_OCDE"},
    {"iso3": "JPN", "nome": "Japão", "grupo": "Avancado_Asia"},
    {"iso3": "IND", "nome": "Índia", "grupo": "Emergente_Asia"},
    {"iso3": "ZAF", "nome": "África do Sul", "grupo": "Emergente_Africa"},
]


def to_float(val: Any) -> float | None:
    if val is None:
        return None
    s = str(val).strip()
    if s in ("", ".", "-", "...", "..", "NA", "NaN", "None", "null"):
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


def pearson_corr(xs: list[float], ys: list[float]) -> float | None:
    n = len(xs)
    if n < 3 or len(ys) != n:
        return None
    mx = sum(xs) / n
    my = sum(ys) / n
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    dx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    dy = math.sqrt(sum((y - my) ** 2 for y in ys))
    if dx == 0.0 or dy == 0.0:
        return None
    return num / (dx * dy)


# =============================================================================
# 1. LEITURA FRED / PWT 11.0 (11 PAÍSES × 6 VARIÁVEIS)
# =============================================================================

PWT_VARS = ["rgdpna", "rkna", "rtfpna", "emp", "hc", "labsh"]


def load_pwt() -> dict[tuple[str, int], dict[str, float | None]]:
    out: dict[tuple[str, int], dict[str, float | None]] = defaultdict(dict)
    for p in PAISES:
        iso3 = p["iso3"]
        for var in PWT_VARS:
            path = RAW_DIR / f"fred_pwt_{var}_{iso3}.csv"
            if not path.exists():
                continue
            with path.open("r", encoding="utf-8", newline="") as f:
                reader = csv.reader(f)
                next(reader, None)
                for row in reader:
                    if len(row) < 2:
                        continue
                    dt = row[0].strip()
                    val = to_float(row[1])
                    if val is None or len(dt) < 4:
                        continue
                    try:
                        y = int(dt[:4])
                    except ValueError:
                        continue
                    if 1989 <= y <= 2025:
                        out[(iso3, y)][var] = val
    return out


# =============================================================================
# 2. LEITURA WORLD BANK WDI (17 INDICADORES)
# =============================================================================

WDI_FILES = {
    "wdi_produtividade_trabalho_ppc": "wdi_SL_GDP_PCAP_EM_KD_produtividade_trabalho_ppc.json",
    "wdi_patentes_residentes": "wdi_IP_PAT_RESD_patentes_residentes.json",
    "wdi_gasto_pd_pct_pib": "wdi_GB_XPD_RSDV_GD_ZS_gasto_pd_pct_pib.json",
    "wdi_populacao_total": "wdi_SP_POP_TOTL_populacao_total.json",
    "wdi_gasto_educacao_pct_pib": "wdi_SE_XPD_TOTL_GD_ZS_gasto_educacao_pct_pib.json",
    "wdi_matricula_superior_bruta_pct": "wdi_SE_TER_ENRR_matricula_superior_bruta_pct.json",
    "wdi_va_agro_pct_pib": "wdi_NV_AGR_TOTL_ZS_va_agro_pct_pib.json",
    "wdi_va_ind_total_pct_pib": "wdi_NV_IND_TOTL_ZS_va_ind_total_pct_pib.json",
    "wdi_va_ind_transf_pct_pib": "wdi_NV_IND_MANF_ZS_va_ind_transf_pct_pib.json",
    "wdi_va_servicos_pct_pib": "wdi_NV_SRV_TOTL_ZS_va_servicos_pct_pib.json",
    "wdi_emp_agro_pct": "wdi_SL_AGR_EMPL_ZS_emp_agro_pct.json",
    "wdi_emp_ind_total_pct": "wdi_SL_IND_EMPL_ZS_emp_ind_total_pct.json",
    "wdi_emp_servicos_pct": "wdi_SL_SRV_EMPL_ZS_emp_servicos_pct.json",
    "wdi_transacoes_correntes_pct_pib": "wdi_BN_CAB_XOKA_GD_ZS_transacoes_correntes_pct_pib.json",
    "wdi_poupanca_bruta_pct_pib": "wdi_NY_GNS_ICTR_ZS_poupanca_bruta_pct_pib.json",
    "wdi_fbkf_pct_pib": "wdi_NE_GDI_FTOT_ZS_fbkf_pct_pib.json",
    "wdi_indice_gini": "wdi_SI_POV_GINI_indice_gini.json",
}


def load_wdi() -> dict[tuple[str, int], dict[str, float | None]]:
    out: dict[tuple[str, int], dict[str, float | None]] = defaultdict(dict)
    for col, fname in WDI_FILES.items():
        path = RAW_DIR / fname
        raw = json.loads(path.read_text(encoding="utf-8"))
        recs: list[dict[str, Any]] = []
        if isinstance(raw, list):
            for elem in raw:
                if isinstance(elem, list):
                    recs.extend(r for r in elem if isinstance(r, dict))
                elif isinstance(elem, dict) and "countryiso3code" in elem:
                    recs.append(elem)
        for rec in recs:
            iso3 = rec.get("countryiso3code")
            y_str = rec.get("date")
            val = to_float(rec.get("value"))
            if not iso3 or not y_str:
                continue
            try:
                y = int(y_str)
            except ValueError:
                continue
            if 1989 <= y <= 2025:
                out[(iso3, y)][col] = val
    return out


# =============================================================================
# 3. LEITURA IBGE SIDRA 2072 (CONTAS ECONÔMICAS TRIMESTRAIS — POUPANÇA BRUTA)
# =============================================================================

IBGE_2072_MAP = {
    "933": "pib_mi",
    "936": "rnb_mi",
    "938": "rndb_mi",
    "939": "consumo_final_mi",
    "940": "poupanca_bruta_mi",
    "941": "fbc_mi",
    "6596": "cessao_ativos_mi",
    "942": "transf_cap_liq_mi",
    "943": "cap_nec_fin_mi",
}


def load_ibge_2072_annual() -> tuple[dict[int, dict[str, float | None]], dict[str, Any]]:
    path = RAW_DIR / "ibge_sidra_2072_contas_economicas_trimestrais.json"
    raw = json.loads(path.read_text(encoding="utf-8"))
    # qdata[period_str YYYY0Q][var_slug] = float
    qdata: dict[str, dict[str, float]] = defaultdict(dict)
    for row in raw[1:]:
        vcod = str(row.get("D2C", "")).strip()
        per = str(row.get("D3C", "")).strip()
        val = to_float(row.get("V"))
        if vcod in IBGE_2072_MAP and len(per) == 6 and val is not None:
            qdata[per][IBGE_2072_MAP[vcod]] = val

    # Validar identidade trimestral das Contas Econômicas:
    # (1) RNDB - Consumo Final == Poupança Bruta
    # (2) Poupança Bruta - FBC + Cessao + TransfCap == Cap/Nec Financiamento
    err_sav: list[float] = []
    err_fin: list[float] = []
    for per, d in qdata.items():
        if all(k in d for k in ("rndb_mi", "consumo_final_mi", "poupanca_bruta_mi")):
            err_sav.append(abs((d["rndb_mi"] - d["consumo_final_mi"]) - d["poupanca_bruta_mi"]))
        if all(k in d for k in ("poupanca_bruta_mi", "fbc_mi", "cessao_ativos_mi", "transf_cap_liq_mi", "cap_nec_fin_mi")):
            calc = d["poupanca_bruta_mi"] - d["fbc_mi"] + d["cessao_ativos_mi"] + d["transf_cap_liq_mi"]
            err_fin.append(abs(calc - d["cap_nec_fin_mi"]))

    # Agregar anual (4 trimestres fechados para 2000..2025; para 2026 somar 4T móveis 2025Q4..2026Q3)
    ann: dict[int, dict[str, float | None]] = {}
    for y in range(2000, 2026):
        qs = [f"{y}0{q}" for q in (1, 2, 3, 4)]
        if all(q in qdata for q in qs):
            agg: dict[str, float | None] = {}
            for slug in IBGE_2072_MAP.values():
                vals = [qdata[q][slug] for q in qs if slug in qdata[q]]
                agg[slug] = sum(vals) if len(vals) == 4 else None
            pib = agg.get("pib_mi")
            if pib and pib > 0:
                agg["poupanca_bruta_pct_pib"] = (agg["poupanca_bruta_mi"] / pib) * 100.0 if agg.get("poupanca_bruta_mi") is not None else None
                agg["fbc_pct_pib"] = (agg["fbc_mi"] / pib) * 100.0 if agg.get("fbc_mi") is not None else None
                agg["cap_nec_fin_pct_pib"] = (agg["cap_nec_fin_mi"] / pib) * 100.0 if agg.get("cap_nec_fin_mi") is not None else None
                agg["poupanca_externa_impl_pct_pib"] = (-agg["cap_nec_fin_mi"] / pib) * 100.0 if agg.get("cap_nec_fin_mi") is not None else None
            ann[y] = agg

    # 2026 acumulado 4 trimestres até 2026Q3 (202504, 202601, 202602, 202603)
    qs_26 = ["202504", "202601", "202602", "202603"]
    if all(q in qdata for q in qs_26):
        agg26: dict[str, float | None] = {}
        for slug in IBGE_2072_MAP.values():
            vals = [qdata[q][slug] for q in qs_26 if slug in qdata[q]]
            agg26[slug] = sum(vals) if len(vals) == 4 else None
        pib = agg26.get("pib_mi")
        if pib and pib > 0:
            agg26["poupanca_bruta_pct_pib"] = (agg26["poupanca_bruta_mi"] / pib) * 100.0 if agg26.get("poupanca_bruta_mi") is not None else None
            agg26["fbc_pct_pib"] = (agg26["fbc_mi"] / pib) * 100.0 if agg26.get("fbc_mi") is not None else None
            agg26["cap_nec_fin_pct_pib"] = (agg26["cap_nec_fin_mi"] / pib) * 100.0 if agg26.get("cap_nec_fin_mi") is not None else None
            agg26["poupanca_externa_impl_pct_pib"] = (-agg26["cap_nec_fin_mi"] / pib) * 100.0 if agg26.get("cap_nec_fin_mi") is not None else None
        ann[2026] = agg26

    audit = {
        "n_trimestres": len(qdata),
        "inicio": min(qdata.keys()) if qdata else None,
        "fim": max(qdata.keys()) if qdata else None,
        "erro_max_identidade_poupanca_mi": round(max(err_sav), 4) if err_sav else None,
        "erro_max_identidade_financiamento_mi": round(max(err_fin), 4) if err_fin else None,
        "nota_2026": "2026 consolidado como acumulado 4 trimestres (2025Q4–2026Q3).",
    }
    return ann, audit


# =============================================================================
# 4. LEITURA SALÁRIO MÍNIMO NOMINAL (IPEADATA MTE12_SALMIN12)
# =============================================================================

def load_sm_nominal() -> dict[int, dict[str, float | None]]:
    path = RAW_DIR / "ipeadata_MTE12_SALMIN12_salario_minimo_nominal.json"
    raw = json.loads(path.read_text(encoding="utf-8"))
    by_year: dict[int, list[tuple[int, float]]] = defaultdict(list)
    for r in raw.get("value", []):
        dt = str(r.get("VALDATA", ""))
        val = to_float(r.get("VALVALOR"))
        if len(dt) >= 7 and val is not None:
            y = int(dt[:4])
            m = int(dt[5:7])
            if 1995 <= y <= 2026:
                by_year[y].append((m, val))
    out: dict[int, dict[str, float | None]] = {}
    for y, pts in by_year.items():
        pts.sort()
        out[y] = {
            "sm_nominal_media_brl": mean([v for _, v in pts]),
            "sm_nominal_dez_brl": pts[-1][1],
            "sm_n_meses": len(pts),
        }
    return out


# =============================================================================
# 5. LEITURA PAINÉIS EXISTENTES DO BRASIL (FASES 1–2 E ESTUDO 04)
# =============================================================================

def load_brasil_base() -> tuple[
    dict[int, dict[str, float | None]],
    dict[int, dict[str, float | None]],
    dict[int, dict[str, float | None]],
]:
    # painel_anual_expandido.csv (1989..2025)
    anual: dict[int, dict[str, float | None]] = {}
    with (PROC_DIR / "painel_anual_expandido.csv").open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            y = int(row["ano"])
            anual[y] = {k: to_float(v) for k, v in row.items() if k != "ano"}

    # painel_mensal_bcb.csv (para médias de 2026: SM real, rendimento real, desocupação, IPCA)
    m2026: dict[str, list[float]] = defaultdict(list)
    with (PROC_DIR / "painel_mensal_bcb.csv").open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            if int(row["ano"]) == 2026:
                for col in ("salario_minimo_real_brl", "rendimento_real_habitual_brl", "taxa_desocupacao_pct", "dbgg_pct_pib"):
                    v = to_float(row.get(col))
                    if v is not None:
                        m2026[col].append(v)

    # painel_trabalho_estrutural_ibge.csv (para 2026 Q1–Q3 formalidade/informalidade)
    t2026: dict[str, list[float]] = defaultdict(list)
    with (PROC_DIR / "painel_trabalho_estrutural_ibge.csv").open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            if int(row["ano"]) == 2026:
                for col in (
                    "privado_com_carteira_pct",
                    "sem_carteira_priv_dom_pct",
                    "conta_propria_pct",
                    "taxa_informalidade_oficial_ibge_pct",
                ):
                    v = to_float(row.get(col))
                    if v is not None:
                        t2026[col].append(v)

    agg2026: dict[int, dict[str, float | None]] = {
        2026: {
            "salario_minimo_real_media_brl": mean(m2026["salario_minimo_real_brl"]),
            "rendimento_real_habitual_media_brl": mean(m2026["rendimento_real_habitual_brl"]),
            "taxa_desocupacao_media_pct": mean(m2026["taxa_desocupacao_pct"]),
            "dbgg_pct_pib_ultimo": m2026["dbgg_pct_pib"][-1] if m2026["dbgg_pct_pib"] else None,
            "privado_com_carteira_media_pct": mean(t2026["privado_com_carteira_pct"]),
            "sem_carteira_priv_dom_media_pct": mean(t2026["sem_carteira_priv_dom_pct"]),
            "conta_propria_media_pct": mean(t2026["conta_propria_pct"]),
            "taxa_informalidade_oficial_ibge_media_pct": mean(t2026["taxa_informalidade_oficial_ibge_pct"]),
        }
    }

    # painel_regimes_fiscais_rtn_2015_2026.csv (2015..2026_12m_out)
    rtn: dict[int, dict[str, float | None]] = {}
    with (PROC_DIR / "painel_regimes_fiscais_rtn_2015_2026.csv").open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            y = int(row["ano_ref"])
            rtn[y] = {k: to_float(v) for k, v in row.items() if k not in ("periodo", "ano_ref", "regime_fiscal")}

    return anual, agg2026, rtn


# =============================================================================
# 6. CONSOLIDAÇÃO E AUDITORIA
# =============================================================================

def main() -> None:
    print("Processando Estudo 06 — Produtividade, Poupança e Salário Mínimo...")

    pwt = load_pwt()
    wdi = load_wdi()
    ibge2072, ibge2072_audit = load_ibge_2072_annual()
    sm_nom = load_sm_nominal()
    bra_anual, bra_2026_m, bra_rtn = load_brasil_base()

    # -------------------------------------------------------------------------
    # PAINEL 1: 11 PAÍSES × 1990–2025 (PRODUTIVIDADE, GROWTH ACCOUNTING, POUPANÇA)
    # -------------------------------------------------------------------------
    rows_int: list[dict[str, Any]] = []
    prod_rel_ident_errs: list[float] = []
    ga_ptf_pairs: list[tuple[float, float]] = []

    for p in PAISES:
        iso3 = p["iso3"]
        tfp_1990 = pwt.get((iso3, 1990), {}).get("rtfpna")
        prod_1991 = wdi.get((iso3, 1991), {}).get("wdi_produtividade_trabalho_ppc")

        for y in ANOS_INT:
            pw = pwt.get((iso3, y), {})
            pw_prev = pwt.get((iso3, y - 1), {})
            wd = wdi.get((iso3, y), {})

            rgdp = pw.get("rgdpna")
            rk = pw.get("rkna")
            rtfp = pw.get("rtfpna")
            emp = pw.get("emp")
            hc = pw.get("hc")
            labsh = pw.get("labsh")

            pib_por_oc_pwt = (rgdp / emp) if (rgdp and emp and emp > 0) else None
            cap_por_oc_pwt = (rk / emp) if (rk and emp and emp > 0) else None
            cap_prod_ratio = (rk / rgdp) if (rk and rgdp and rgdp > 0) else None
            tfp_base90 = (rtfp / tfp_1990 * 100.0) if (rtfp and tfp_1990 and tfp_1990 > 0) else None

            # Growth Accounting (Törnqvist anual em %)
            ga_y = ga_emp = ga_hc = ga_k = ga_ptf_res = ga_ptf_of = None
            rgdp_p, rk_p, emp_p, hc_p, lab_p, rtfp_p = (
                pw_prev.get("rgdpna"), pw_prev.get("rkna"), pw_prev.get("emp"),
                pw_prev.get("hc"), pw_prev.get("labsh"), pw_prev.get("rtfpna"),
            )
            if all(v is not None and v > 0 for v in (rgdp, rgdp_p, rk, rk_p, emp, emp_p, hc, hc_p)) and labsh is not None and lab_p is not None:
                l_bar = 0.5 * (labsh + lab_p)
                a_bar = 1.0 - l_bar
                ga_y = 100.0 * math.log(rgdp / rgdp_p)
                ga_emp = l_bar * 100.0 * math.log(emp / emp_p)
                ga_hc = l_bar * 100.0 * math.log(hc / hc_p)
                ga_k = a_bar * 100.0 * math.log(rk / rk_p)
                ga_ptf_res = ga_y - ga_emp - ga_hc - ga_k
            if rtfp and rtfp_p and rtfp > 0 and rtfp_p > 0:
                ga_ptf_of = 100.0 * math.log(rtfp / rtfp_p)
            if ga_ptf_res is not None and ga_ptf_of is not None:
                ga_ptf_pairs.append((ga_ptf_res, ga_ptf_of))

            # Produtividade do trabalho WDI e patentes per capita
            prod_wdi = wd.get("wdi_produtividade_trabalho_ppc")
            prod_wdi_b91 = (prod_wdi / prod_1991 * 100.0) if (prod_wdi and prod_1991 and prod_1991 > 0) else None
            pat = wd.get("wdi_patentes_residentes")
            pop = wd.get("wdi_populacao_total")
            pat_pm = (pat / pop * 1_000_000.0) if (pat is not None and pop and pop > 0) else None

            # Produtividade Relativa Setorial (normalizada sobre VA total = Agro + Ind + Srv)
            va_ag = wd.get("wdi_va_agro_pct_pib")
            va_in = wd.get("wdi_va_ind_total_pct_pib")
            va_sr = wd.get("wdi_va_servicos_pct_pib")
            em_ag = wd.get("wdi_emp_agro_pct")
            em_in = wd.get("wdi_emp_ind_total_pct")
            em_sr = wd.get("wdi_emp_servicos_pct")

            pr_ag = pr_in = pr_sr = None
            p_ag_usd = p_in_usd = p_sr_usd = None
            raz_in_ag = raz_in_sr = None
            if all(v is not None and v > 0 for v in (va_ag, va_in, va_sr, em_ag, em_in, em_sr)):
                va_tot = va_ag + va_in + va_sr
                em_tot = em_ag + em_in + em_sr
                sh_va_ag, sh_va_in, sh_va_sr = va_ag / va_tot, va_in / va_tot, va_sr / va_tot
                sh_em_ag, sh_em_in, sh_em_sr = em_ag / em_tot, em_in / em_tot, em_sr / em_tot
                pr_ag = sh_va_ag / sh_em_ag
                pr_in = sh_va_in / sh_em_in
                pr_sr = sh_va_sr / sh_em_sr
                # Checar identidade: soma(sh_em_s * pr_s) == 1.0
                ident = sh_em_ag * pr_ag + sh_em_in * pr_in + sh_em_sr * pr_sr
                prod_rel_ident_errs.append(abs(ident - 1.0))
                raz_in_ag = pr_in / pr_ag
                raz_in_sr = pr_in / pr_sr
                if prod_wdi is not None:
                    p_ag_usd = pr_ag * prod_wdi
                    p_in_usd = pr_in * prod_wdi
                    p_sr_usd = pr_sr * prod_wdi

            ca = wd.get("wdi_transacoes_correntes_pct_pib")
            poup_ext = (-ca) if ca is not None else None

            rows_int.append({
                "pais_iso3": iso3,
                "pais_nome": p["nome"],
                "grupo": p["grupo"],
                "ano": y,
                # PWT 11.0
                "pwt_rgdpna_mi_usd": rgdp,
                "pwt_rkna_mi_usd": rk,
                "pwt_rtfpna_idx": rtfp,
                "pwt_rtfpna_base1990": tfp_base90,
                "pwt_emp_mi": emp,
                "pwt_hc_idx": hc,
                "pwt_labsh": labsh,
                "pwt_pib_por_ocupado_usd": pib_por_oc_pwt,
                "pwt_capital_por_ocupado_usd": cap_por_oc_pwt,
                "pwt_capital_produto_ratio": cap_prod_ratio,
                "ga_dln_y_pct": ga_y,
                "ga_contrib_emp_pct": ga_emp,
                "ga_contrib_hc_pct": ga_hc,
                "ga_contrib_k_pct": ga_k,
                "ga_residuo_ptf_calc_pct": ga_ptf_res,
                "ga_dln_rtfpna_oficial_pct": ga_ptf_of,
                # WDI Produtividade, Inovação e Educação
                "wdi_produtividade_trabalho_ppc": prod_wdi,
                "wdi_produtividade_base1991": prod_wdi_b91,
                "wdi_patentes_residentes": pat,
                "wdi_populacao_total": pop,
                "patentes_por_milhao_hab": pat_pm,
                "wdi_gasto_pd_pct_pib": wd.get("wdi_gasto_pd_pct_pib"),
                "wdi_gasto_educacao_pct_pib": wd.get("wdi_gasto_educacao_pct_pib"),
                "wdi_matricula_superior_bruta_pct": wd.get("wdi_matricula_superior_bruta_pct"),
                # Estrutura Setorial & Produtividade Relativa
                "wdi_va_agro_pct_pib": va_ag,
                "wdi_va_ind_total_pct_pib": va_in,
                "wdi_va_ind_transf_pct_pib": wd.get("wdi_va_ind_transf_pct_pib"),
                "wdi_va_servicos_pct_pib": va_sr,
                "wdi_emp_agro_pct": em_ag,
                "wdi_emp_ind_total_pct": em_in,
                "wdi_emp_servicos_pct": em_sr,
                "prod_rel_agro": pr_ag,
                "prod_rel_ind_total": pr_in,
                "prod_rel_servicos": pr_sr,
                "prod_agro_usd_ppc": p_ag_usd,
                "prod_ind_total_usd_ppc": p_in_usd,
                "prod_servicos_usd_ppc": p_sr_usd,
                "razao_prod_ind_sobre_agro": raz_in_ag,
                "razao_prod_ind_sobre_servicos": raz_in_sr,
                # Poupança, Investimento, Externo, Gini
                "wdi_poupanca_bruta_pct_pib": wd.get("wdi_poupanca_bruta_pct_pib"),
                "wdi_fbkf_pct_pib": wd.get("wdi_fbkf_pct_pib"),
                "wdi_transacoes_correntes_pct_pib": ca,
                "wdi_poupanca_externa_pct_pib": poup_ext,
                "wdi_indice_gini": wd.get("wdi_indice_gini"),
            })

    int_path = PROC_DIR / "painel_estudo06_produtividade_poupanca_11paises.csv"
    int_cols = list(rows_int[0].keys())
    with int_path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=int_cols)
        w.writeheader()
        for r in rows_int:
            w.writerow({
                c: (fmt(r[c], 4) if isinstance(r[c], float) else ("" if r[c] is None else str(r[c])))
                for c in int_cols
            })

    # -------------------------------------------------------------------------
    # PAINEL 2: BRASIL 1995–2026 (POUPANÇA PÚBLICA/PRIVADA/EXTERNA + SALÁRIO MÍNIMO)
    # -------------------------------------------------------------------------
    rows_bra: list[dict[str, Any]] = []
    sm_real_1995 = bra_anual.get(1995, {}).get("salario_minimo_real_media_brl")
    prod_bra_1995 = wdi.get(("BRA", 1995), {}).get("wdi_produtividade_trabalho_ppc")
    prev_sm_real: float | None = None
    prev_prod_bra: float | None = None

    poup_ibge_wdi_pairs: list[tuple[float, float]] = []

    for y in ANOS_BRA:
        is_2026 = (y == 2026)
        an = bra_anual.get(y, {})
        m26 = bra_2026_m.get(y, {})
        rt = bra_rtn.get(y, {})
        ib = ibge2072.get(y, {})
        wd = wdi.get(("BRA", y), {})
        smn = sm_nom.get(y, {})

        # Poupança IBGE 2072 vs WDI
        poup_ibge = ib.get("poupanca_bruta_pct_pib")
        poup_wdi = wd.get("wdi_poupanca_bruta_pct_pib")
        if poup_ibge is not None and poup_wdi is not None and not is_2026:
            poup_ibge_wdi_pairs.append((poup_ibge, poup_wdi))

        # Fiscal BCB consolidado (convenção: + = superávit, - = déficit)
        if not is_2026:
            prim_bcb = an.get("resultado_primario_conv_dez_pct_pib")
            juros_bcb = an.get("nfsp_juros_dez_pct_pib")
            nfsp_nom = an.get("nfsp_nominal_dez_pct_pib")
            nom_conv_bcb = (-nfsp_nom) if nfsp_nom is not None else None
            gnd4_pct = an.get("rtn_investimento_gnd4_pct_pib")
            inv_rtn_tot = an.get("rtn_investimento_pub_pct_pib")
            fbkf_ibge = an.get("taxa_investimento_ibge_pct")
            tc_bcb = an.get("transacoes_correntes_dez_pct_pib")
            dbgg_bcb = an.get("dbgg_pct_pib_dez")
        else:
            prim_bcb = rt.get("resultado_primario_consol_bcb_pct_pib")
            juros_bcb = rt.get("juros_nominais_consol_bcb_pct_pib")
            nom_conv_bcb = (prim_bcb - juros_bcb) if (prim_bcb is not None and juros_bcb is not None) else None
            gnd4_pct = rt.get("investimento_gnd4_pct_pib")
            inv_rtn_tot = rt.get("investimento_total_rtn_pct_pib")
            fbkf_ibge = rt.get("taxa_investimento_fbkf_pct_pib")
            tc_bcb = None
            dbgg_bcb = rt.get("dbgg_bcb_pct_pib") or m26.get("dbgg_pct_pib_ultimo")

        poup_ext_bcb = (-tc_bcb) if tc_bcb is not None else None

        # Decomposição Poupança Pública vs Privada (% PIB)
        poup_pub_gnd4 = (nom_conv_bcb + gnd4_pct) if (nom_conv_bcb is not None and gnd4_pct is not None) else None
        poup_pub_rtn_tot = (nom_conv_bcb + inv_rtn_tot) if (nom_conv_bcb is not None and inv_rtn_tot is not None) else None
        poup_base = poup_ibge if poup_ibge is not None else poup_wdi
        poup_priv_gnd4 = (poup_base - poup_pub_gnd4) if (poup_base is not None and poup_pub_gnd4 is not None) else None
        poup_priv_rtn_tot = (poup_base - poup_pub_rtn_tot) if (poup_base is not None and poup_pub_rtn_tot is not None) else None

        # Salário Mínimo, Kaitz e Produtividade
        sm_real = m26.get("salario_minimo_real_media_brl") if is_2026 else an.get("salario_minimo_real_media_brl")
        sm_real_var = ((sm_real / prev_sm_real - 1.0) * 100.0) if (sm_real and prev_sm_real and prev_sm_real > 0) else None
        sm_real_idx95 = (sm_real / sm_real_1995 * 100.0) if (sm_real and sm_real_1995 and sm_real_1995 > 0) else None
        if sm_real is not None:
            prev_sm_real = sm_real

        prod_bra = wd.get("wdi_produtividade_trabalho_ppc")
        prod_var = ((prod_bra / prev_prod_bra - 1.0) * 100.0) if (prod_bra and prev_prod_bra and prev_prod_bra > 0) else None
        prod_idx95 = (prod_bra / prod_bra_1995 * 100.0) if (prod_bra and prod_bra_1995 and prod_bra_1995 > 0) else None
        if prod_bra is not None:
            prev_prod_bra = prod_bra

        sm_sobre_prod_idx = (sm_real_idx95 / prod_idx95 * 100.0) if (sm_real_idx95 and prod_idx95 and prod_idx95 > 0) else None

        rend_real = m26.get("rendimento_real_habitual_media_brl") if is_2026 else an.get("rendimento_real_habitual_media_brl")
        kaitz_pct = (sm_real / rend_real * 100.0) if (sm_real and rend_real and rend_real > 0) else None

        # Mercado de trabalho
        desoc = m26.get("taxa_desocupacao_media_pct") if is_2026 else an.get("taxa_desocupacao_media_pct")
        clt = m26.get("privado_com_carteira_media_pct") if is_2026 else an.get("privado_com_carteira_media_pct")
        sem_cart = m26.get("sem_carteira_priv_dom_media_pct") if is_2026 else an.get("sem_carteira_priv_dom_media_pct")
        c_prop = m26.get("conta_propria_media_pct") if is_2026 else an.get("conta_propria_media_pct")
        inform = m26.get("taxa_informalidade_oficial_ibge_media_pct") if is_2026 else an.get("taxa_informalidade_oficial_ibge_media_pct")

        # Despesas RTN indexadas ao SM (2015–2026)
        rgps_pct = rt.get("rgps_pct_pib")
        bpc_pct = rt.get("bpc_loas_pct_pib")
        abono_pct = rt.get("abono_seguro_pct_pib")
        soma_sm_fisc = (
            rgps_pct + bpc_pct + abono_pct
            if all(v is not None for v in (rgps_pct, bpc_pct, abono_pct))
            else None
        )

        rows_bra.append({
            "periodo": "2026_parcial_Q3_out" if is_2026 else str(y),
            "ano": y,
            "ano_fechado": 0 if is_2026 else 1,
            # Poupança & Investimento
            "ibge2072_poupanca_bruta_pct_pib": poup_ibge,
            "ibge2072_fbc_pct_pib": ib.get("fbc_pct_pib"),
            "ibge2072_poupanca_externa_impl_pct_pib": ib.get("poupanca_externa_impl_pct_pib"),
            "wdi_poupanca_bruta_pct_pib": poup_wdi,
            "fbkf_ibge_1846_pct_pib": fbkf_ibge,
            "transacoes_correntes_bcb_pct_pib": tc_bcb,
            "poupanca_externa_bcb_pct_pib": poup_ext_bcb,
            "resultado_primario_conv_bcb_pct_pib": prim_bcb,
            "juros_nominais_bcb_pct_pib": juros_bcb,
            "resultado_nominal_conv_bcb_pct_pib": nom_conv_bcb,
            "rtn_investimento_gnd4_pct_pib": gnd4_pct,
            "rtn_investimento_total_pct_pib": inv_rtn_tot,
            "poupanca_publica_est_gnd4_pct_pib": poup_pub_gnd4,
            "poupanca_privada_impl_gnd4_pct_pib": poup_priv_gnd4,
            "poupanca_publica_est_rtn_tot_pct_pib": poup_pub_rtn_tot,
            "poupanca_privada_impl_rtn_tot_pct_pib": poup_priv_rtn_tot,
            "dbgg_bcb_pct_pib": dbgg_bcb,
            # Salário Mínimo, Produtividade & Desigualdade
            "sm_nominal_media_brl": smn.get("sm_nominal_media_brl"),
            "sm_nominal_dez_brl": smn.get("sm_nominal_dez_brl"),
            "sm_real_media_brl": sm_real,
            "sm_real_var_anual_pct": sm_real_var,
            "sm_real_indice_1995_100": sm_real_idx95,
            "produtividade_trabalho_ppc_wdi": prod_bra,
            "produtividade_trabalho_var_pct": prod_var,
            "produtividade_indice_1995_100": prod_idx95,
            "razao_sm_real_sobre_produtividade_idx95": sm_sobre_prod_idx,
            "rendimento_real_habitual_ibge_brl": rend_real,
            "indice_kaitz_real_pct": kaitz_pct,
            "gini_wdi": wd.get("wdi_indice_gini"),
            # Mercado de Trabalho
            "taxa_desocupacao_pct": desoc,
            "privado_com_carteira_pct": clt,
            "sem_carteira_priv_dom_pct": sem_cart,
            "conta_propria_pct": c_prop,
            "taxa_informalidade_oficial_ibge_pct": inform,
            # Efeito Fiscal (RTN 2015–2026)
            "rgps_real_bi": rt.get("rgps_real_bi"),
            "rgps_pct_pib": rgps_pct,
            "bpc_loas_real_bi": rt.get("bpc_loas_real_bi"),
            "bpc_loas_pct_pib": bpc_pct,
            "abono_seguro_real_bi": rt.get("abono_seguro_real_bi"),
            "abono_seguro_pct_pib": abono_pct,
            "soma_beneficios_indexados_sm_pct_pib": soma_sm_fisc,
        })

    bra_path = PROC_DIR / "painel_estudo06_brasil_poupanca_sm_1995_2026.csv"
    bra_cols = list(rows_bra[0].keys())
    with bra_path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=bra_cols)
        w.writeheader()
        for r in rows_bra:
            w.writerow({
                c: (fmt(r[c], 4) if isinstance(r[c], float) else ("" if r[c] is None else str(r[c])))
                for c in bra_cols
            })

    # =========================================================================
    # 7. RESUMO ESTATÍSTICO AUDITADO PARA JSON
    # =========================================================================

    # 7.1 Growth Accounting médio 1990–2023 (e subperíodos 1991–2003, 2004–2013, 2014–2023)
    def ga_summary(y0: int, y1: int) -> list[dict[str, Any]]:
        res = []
        for p in PAISES:
            iso3 = p["iso3"]
            sub = [r for r in rows_int if r["pais_iso3"] == iso3 and y0 <= r["ano"] <= y1 and r["ga_dln_y_pct"] is not None]
            if not sub:
                continue
            res.append({
                "iso3": iso3,
                "nome": p["nome"],
                "n_anos": len(sub),
                "cresc_pib_log_aa_pct": round(mean([r["ga_dln_y_pct"] for r in sub]) or 0.0, 2),
                "contrib_emprego_pp": round(mean([r["ga_contrib_emp_pct"] for r in sub]) or 0.0, 2),
                "contrib_cap_humano_pp": round(mean([r["ga_contrib_hc_pct"] for r in sub]) or 0.0, 2),
                "contrib_capital_pp": round(mean([r["ga_contrib_k_pct"] for r in sub]) or 0.0, 2),
                "residuo_ptf_calc_pp": round(mean([r["ga_residuo_ptf_calc_pct"] for r in sub]) or 0.0, 2),
                "ptf_oficial_pwt_aa_pct": round(mean([r["ga_dln_rtfpna_oficial_pct"] for r in sub if r["ga_dln_rtfpna_oficial_pct"] is not None]) or 0.0, 2),
                "labsh_medio": round(mean([r["pwt_labsh"] for r in sub if r["pwt_labsh"] is not None]) or 0.0, 3),
            })
        return res

    # 7.2 Produtividade Setorial, Inovação e Poupança — snapshot 2023/2024 por país
    def latest_val(iso3: str, col: str, max_y: int = 2025) -> tuple[int | None, float | None]:
        sub = [r for r in rows_int if r["pais_iso3"] == iso3 and r["ano"] <= max_y and r[col] is not None]
        if not sub:
            return None, None
        last = max(sub, key=lambda x: x["ano"])
        return last["ano"], round(last[col], 2)

    snap_11: list[dict[str, Any]] = []
    for p in PAISES:
        iso3 = p["iso3"]
        y_pr, pr_val = latest_val(iso3, "wdi_produtividade_trabalho_ppc")
        _, pr_b91 = latest_val(iso3, "wdi_produtividade_base1991")
        _, tfp_b90 = latest_val(iso3, "pwt_rtfpna_base1990", 2023)
        y_pat, pat_pm = latest_val(iso3, "patentes_por_milhao_hab")
        y_pd, pd_val = latest_val(iso3, "wdi_gasto_pd_pct_pib")
        y_sec, pr_ag = latest_val(iso3, "prod_rel_agro")
        _, pr_in = latest_val(iso3, "prod_rel_ind_total")
        _, pr_sr = latest_val(iso3, "prod_rel_servicos")
        _, va_manf = latest_val(iso3, "wdi_va_ind_transf_pct_pib")
        _, poup = latest_val(iso3, "wdi_poupanca_bruta_pct_pib")
        _, fbkf = latest_val(iso3, "wdi_fbkf_pct_pib")
        _, tc = latest_val(iso3, "wdi_transacoes_correntes_pct_pib")
        snap_11.append({
            "iso3": iso3,
            "nome": p["nome"],
            "prod_trabalho_ppc_ult": pr_val,
            "prod_trabalho_ano": y_pr,
            "prod_trabalho_idx1991": pr_b91,
            "pwt_tfp_idx1990_em_2023": tfp_b90,
            "patentes_por_milhao_ult": pat_pm,
            "patentes_ano": y_pat,
            "pd_pct_pib_ult": pd_val,
            "pd_ano": y_pd,
            "prod_rel_agro": pr_ag,
            "prod_rel_ind_total": pr_in,
            "prod_rel_servicos": pr_sr,
            "prod_rel_ano": y_sec,
            "ind_transf_pct_pib_ult": va_manf,
            "poupanca_bruta_pct_pib_ult": poup,
            "fbkf_pct_pib_ult": fbkf,
            "transacoes_correntes_pct_pib_ult": tc,
        })

    # 7.3 Evolução da Produtividade Setorial no Brasil (1991, 2000, 2010, 2015, 2023/24)
    bra_setorial_hist = []
    for y_ref in (1991, 1995, 2000, 2005, 2010, 2015, 2019, 2023, 2024):
        r = next((x for x in rows_int if x["pais_iso3"] == "BRA" and x["ano"] == y_ref), None)
        if r:
            bra_setorial_hist.append({
                "ano": y_ref,
                "va_agro_pct": round(r["wdi_va_agro_pct_pib"], 2) if r["wdi_va_agro_pct_pib"] else None,
                "va_ind_tot_pct": round(r["wdi_va_ind_total_pct_pib"], 2) if r["wdi_va_ind_total_pct_pib"] else None,
                "va_ind_transf_pct": round(r["wdi_va_ind_transf_pct_pib"], 2) if r["wdi_va_ind_transf_pct_pib"] else None,
                "va_srv_pct": round(r["wdi_va_servicos_pct_pib"], 2) if r["wdi_va_servicos_pct_pib"] else None,
                "emp_agro_pct": round(r["wdi_emp_agro_pct"], 2) if r["wdi_emp_agro_pct"] else None,
                "emp_ind_tot_pct": round(r["wdi_emp_ind_total_pct"], 2) if r["wdi_emp_ind_total_pct"] else None,
                "emp_srv_pct": round(r["wdi_emp_servicos_pct"], 2) if r["wdi_emp_servicos_pct"] else None,
                "prod_rel_agro": round(r["prod_rel_agro"], 3) if r["prod_rel_agro"] else None,
                "prod_rel_ind_total": round(r["prod_rel_ind_total"], 3) if r["prod_rel_ind_total"] else None,
                "prod_rel_servicos": round(r["prod_rel_servicos"], 3) if r["prod_rel_servicos"] else None,
                "prod_agro_usd": round(r["prod_agro_usd_ppc"], 0) if r["prod_agro_usd_ppc"] else None,
                "prod_ind_usd": round(r["prod_ind_total_usd_ppc"], 0) if r["prod_ind_total_usd_ppc"] else None,
                "prod_srv_usd": round(r["prod_servicos_usd_ppc"], 0) if r["prod_servicos_usd_ppc"] else None,
            })

    # 7.4 Subperíodos Brasil: Poupança Pública vs Privada + Salário Mínimo
    def bra_period_summary(y0: int, y1: int) -> dict[str, Any]:
        sub = [r for r in rows_bra if y0 <= r["ano"] <= y1]
        def m(col: str) -> float | None:
            vals = [r[col] for r in sub if r[col] is not None]
            return round(mean(vals), 2) if vals else None
        return {
            "periodo": f"{y0}-{y1}",
            "poupanca_bruta_ibge_pct_pib": m("ibge2072_poupanca_bruta_pct_pib"),
            "poupanca_publica_gnd4_pct_pib": m("poupanca_publica_est_gnd4_pct_pib"),
            "poupanca_privada_gnd4_pct_pib": m("poupanca_privada_impl_gnd4_pct_pib"),
            "poupanca_externa_bcb_pct_pib": m("poupanca_externa_bcb_pct_pib"),
            "fbc_ibge_pct_pib": m("ibge2072_fbc_pct_pib"),
            "fbkf_ibge_pct_pib": m("fbkf_ibge_1846_pct_pib"),
            "sm_real_media_brl": m("sm_real_media_brl"),
            "sm_real_var_media_aa_pct": m("sm_real_var_anual_pct"),
            "produtividade_var_media_aa_pct": m("produtividade_trabalho_var_pct"),
            "indice_kaitz_real_pct": m("indice_kaitz_real_pct"),
            "gini_wdi": m("gini_wdi"),
            "desocupacao_pct": m("taxa_desocupacao_pct"),
            "informalidade_pct": m("taxa_informalidade_oficial_ibge_pct"),
            "soma_beneficios_sm_pct_pib": m("soma_beneficios_indexados_sm_pct_pib"),
        }

    # Validações cruzadas
    ibge_wdi_corr = pearson_corr([a for a, _ in poup_ibge_wdi_pairs], [b for _, b in poup_ibge_wdi_pairs])
    ibge_wdi_mae = mean([abs(a - b) for a, b in poup_ibge_wdi_pairs])
    ga_ptf_corr = pearson_corr([a for a, _ in ga_ptf_pairs], [b for _, b in ga_ptf_pairs])
    ga_ptf_mae = mean([abs(a - b) for a, b in ga_ptf_pairs])

    audit = {
        "gerado_em_utc": datetime.now(timezone.utc).isoformat(),
        "arquivos_gerados": {
            "painel_11_paises": {
                "path": str(int_path.relative_to(ROOT)),
                "linhas": len(rows_int),
                "colunas": len(int_cols),
            },
            "painel_brasil_poupanca_sm": {
                "path": str(bra_path.relative_to(ROOT)),
                "linhas": len(rows_bra),
                "colunas": len(bra_cols),
            },
        },
        "validacoes": {
            "ibge_2072_auditoria": ibge2072_audit,
            "ibge_2072_vs_wdi_poupanca_bruta_2000_2025": {
                "n": len(poup_ibge_wdi_pairs),
                "correlacao": round(ibge_wdi_corr, 5) if ibge_wdi_corr is not None else None,
                "mae_pp": round(ibge_wdi_mae, 4) if ibge_wdi_mae is not None else None,
            },
            "produtividade_setorial_identidade_media_ponderada_igual_1": {
                "n": len(prod_rel_ident_errs),
                "erro_maximo": round(max(prod_rel_ident_errs), 12) if prod_rel_ident_errs else None,
            },
            "growth_accounting_residuo_vs_pwt_rtfpna_oficial": {
                "n": len(ga_ptf_pairs),
                "correlacao": round(ga_ptf_corr, 4) if ga_ptf_corr is not None else None,
                "mae_pp": round(ga_ptf_mae, 4) if ga_ptf_mae is not None else None,
                "nota": "Diferença residual decorre do ajuste de horas médias trabalhadas (avh) incorporado pela PWT na série RTFPNA oficial para países com dados de horas.",
            },
        },
        "growth_accounting_1991_2023": ga_summary(1991, 2023),
        "growth_accounting_2014_2023": ga_summary(2014, 2023),
        "snapshot_11_paises_ultimo_ano": snap_11,
        "brasil_produtividade_setorial_historico": bra_setorial_hist,
        "brasil_subperiodos_poupanca_sm": [
            bra_period_summary(1995, 2002),
            bra_period_summary(2003, 2010),
            bra_period_summary(2011, 2014),
            bra_period_summary(2015, 2019),
            bra_period_summary(2020, 2022),
            bra_period_summary(2023, 2025),
            bra_period_summary(2026, 2026),
        ],
        "brasil_marcos_sm_produtividade": [
            {
                "ano": r["ano"],
                "sm_nominal_dez_brl": round(r["sm_nominal_dez_brl"], 2) if r["sm_nominal_dez_brl"] else None,
                "sm_real_media_brl": round(r["sm_real_media_brl"], 2) if r["sm_real_media_brl"] else None,
                "sm_real_idx95": round(r["sm_real_indice_1995_100"], 1) if r["sm_real_indice_1995_100"] else None,
                "prod_idx95": round(r["produtividade_indice_1995_100"], 1) if r["produtividade_indice_1995_100"] else None,
                "razao_sm_prod_idx95": round(r["razao_sm_real_sobre_produtividade_idx95"], 1) if r["razao_sm_real_sobre_produtividade_idx95"] else None,
                "kaitz_pct": round(r["indice_kaitz_real_pct"], 1) if r["indice_kaitz_real_pct"] else None,
                "gini_wdi": round(r["gini_wdi"], 1) if r["gini_wdi"] else None,
                "soma_benef_sm_pct_pib": round(r["soma_beneficios_indexados_sm_pct_pib"], 2) if r["soma_beneficios_indexados_sm_pct_pib"] else None,
            }
            for r in rows_bra
            if r["ano"] in (1995, 2000, 2005, 2010, 2014, 2015, 2019, 2022, 2024, 2025, 2026)
        ],
    }

    audit_path = PROC_DIR / "resumo_estudo06_audit.json"
    audit_path.write_text(json.dumps(audit, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"[OK] {int_path} ({len(rows_int)} linhas × {len(int_cols)} colunas)")
    print(f"[OK] {bra_path} ({len(rows_bra)} linhas × {len(bra_cols)} colunas)")
    print(f"[OK] {audit_path}")
    print("\n--- Validações ---")
    print(f"  IBGE 2072 identidade poupança erro máx: R$ {ibge2072_audit['erro_max_identidade_poupanca_mi']} mi")
    print(f"  IBGE 2072 identidade financiamento erro máx: R$ {ibge2072_audit['erro_max_identidade_financiamento_mi']} mi")
    print(f"  IBGE 2072 vs WDI Poupança Bruta (2000-2025): n={len(poup_ibge_wdi_pairs)}, r={ibge_wdi_corr:.5f}, MAE={ibge_wdi_mae:.4f} p.p.")
    print(f"  Identidade Produtividade Relativa Setorial (média ponderada == 1): erro máx={max(prod_rel_ident_errs):.12f}")
    print(f"  Growth Accounting resíduo vs PWT RTFPNA oficial: n={len(ga_ptf_pairs)}, r={ga_ptf_corr:.4f}, MAE={ga_ptf_mae:.4f} p.p.")

    print("\n--- Growth Accounting 1991–2023 (Média % a.a., Törnqvist PWT 11.0) ---")
    print(f"{'ISO3':<5} {'PIB%':>6} {'Emp':>6} {'HC':>6} {'Cap':>6} {'PTF_c':>6} {'PTF_of':>7} {'LabSh':>6}")
    for g in sorted(audit["growth_accounting_1991_2023"], key=lambda x: -x["cresc_pib_log_aa_pct"]):
        print(
            f"{g['iso3']:<5} {g['cresc_pib_log_aa_pct']:6.2f} {g['contrib_emprego_pp']:6.2f} "
            f"{g['contrib_cap_humano_pp']:6.2f} {g['contrib_capital_pp']:6.2f} "
            f"{g['residuo_ptf_calc_pp']:6.2f} {g['ptf_oficial_pwt_aa_pct']:7.2f} {g['labsh_medio']:6.3f}"
        )


if __name__ == "__main__":
    main()
