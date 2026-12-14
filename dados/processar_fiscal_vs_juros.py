"""
Processamento, Integração e Auditoria de Qualidade — Estudo 05
Superávit/Déficit Primário vs. Taxa de Juros (Brasil 1997–2026 e 16 Países 1995–2025)

Lê EXCLUSIVAMENTE os arquivos brutos salvos em `dados/raw/estudo05/` e, para
validação cruzada / enriquecimento doméstico do Brasil, os painéis auditados
das Fases 1–2 (`dados/processed/painel_anual_expandido.csv` e `painel_mensal_bcb.csv`).

Saídas em `dados/processed/`:
  1. `painel_fiscal_vs_juros_16paises.csv` (16 países × 1995–2025 = 496 linhas, formato tidy/long)
  2. `painel_brasil_juro_real_exante_mensal.csv` (2001-12 a 2026-12, Focus + Swap DI-Pré 360d + BCB)
  3. `resumo_fiscal_vs_juros_audit.json` (cobertura, validações cruzadas e descritivas factuais)

Uso (100% offline, dentro do sandbox):
    & "C:\\Users\\reina\\AppData\\Local\\Python\\bin\\python.exe" dados/processar_fiscal_vs_juros.py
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
RAW_DIR = ROOT / "dados" / "raw" / "estudo05"
PROC_DIR = ROOT / "dados" / "processed"
PROC_DIR.mkdir(parents=True, exist_ok=True)

ANOS = list(range(1995, 2026))  # 1995..2025 (31 anos)

PAISES: list[dict[str, str]] = [
    # Emergentes (9)
    {"iso3": "BRA", "iso2": "BR", "nome": "Brasil", "grupo": "Emergente"},
    {"iso3": "MEX", "iso2": "MX", "nome": "México", "grupo": "Emergente"},
    {"iso3": "CHL", "iso2": "CL", "nome": "Chile", "grupo": "Emergente"},
    {"iso3": "COL", "iso2": "CO", "nome": "Colômbia", "grupo": "Emergente"},
    {"iso3": "POL", "iso2": "PL", "nome": "Polônia", "grupo": "Emergente"},
    {"iso3": "IND", "iso2": "IN", "nome": "Índia", "grupo": "Emergente"},
    {"iso3": "IDN", "iso2": "ID", "nome": "Indonésia", "grupo": "Emergente"},
    {"iso3": "ZAF", "iso2": "ZA", "nome": "África do Sul", "grupo": "Emergente"},
    {"iso3": "TUR", "iso2": "TR", "nome": "Turquia", "grupo": "Emergente"},
    # Avançados (7)
    {"iso3": "USA", "iso2": "US", "nome": "Estados Unidos", "grupo": "Avançado"},
    {"iso3": "JPN", "iso2": "JP", "nome": "Japão", "grupo": "Avançado"},
    {"iso3": "DEU", "iso2": "DE", "nome": "Alemanha", "grupo": "Avançado"},
    {"iso3": "FRA", "iso2": "FR", "nome": "França", "grupo": "Avançado"},
    {"iso3": "GBR", "iso2": "GB", "nome": "Reino Unido", "grupo": "Avançado"},
    {"iso3": "ITA", "iso2": "IT", "nome": "Itália", "grupo": "Avançado"},
    {"iso3": "KOR", "iso2": "KR", "nome": "Coreia do Sul", "grupo": "Avançado"},
]

ISO2_TO_ISO3 = {p["iso2"]: p["iso3"] for p in PAISES}
EURO_ISO3 = {"DEU", "FRA", "ITA"}


def to_float(val: Any) -> float | None:
    if val is None:
        return None
    s = str(val).strip()
    if s in ("", ".", "NA", "NaN", "None", "null"):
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


def fisher_real(nominal_pct: float | None, inflation_pct: float | None) -> float | None:
    if nominal_pct is None or inflation_pct is None:
        return None
    denom = 1.0 + inflation_pct / 100.0
    if denom <= 0.0:
        return None
    return ((1.0 + nominal_pct / 100.0) / denom - 1.0) * 100.0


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
# 1. LEITURA IMF DATAMAPPER
# =============================================================================

IMF_FILES = {
    "resultado_primario_imf_pct_pib": ("imf_pb_resultado_primario_imf_pct_pib.json", "pb"),
    "resultado_nominal_imf_pct_pib": ("imf_GGXCNL_NGDP_resultado_nominal_imf_pct_pib.json", "GGXCNL_NGDP"),
    "divida_bruta_imf_pct_pib": ("imf_GGXWDG_NGDP_divida_bruta_imf_pct_pib.json", "GGXWDG_NGDP"),
    "inflacao_cpi_imf_pct": ("imf_PCPIPCH_inflacao_cpi_imf_pct.json", "PCPIPCH"),
    "pib_real_var_imf_pct": ("imf_NGDP_RPCH_pib_var_real_imf_pct.json", "NGDP_RPCH"),
    "despesa_juros_imf_pct_pib": ("imf_ie_juros_divida_imf_pct_pib.json", "ie"),
    "receita_geral_imf_pct_pib": ("imf_rev_receita_geral_imf_pct_pib.json", "rev"),
    "despesa_primaria_imf_pct_pib": ("imf_prim_exp_despesa_primaria_imf_pct_pib.json", "prim_exp"),
}


def load_imf() -> dict[tuple[str, int], dict[str, float | None]]:
    out: dict[tuple[str, int], dict[str, float | None]] = defaultdict(dict)
    for col, (fname, code) in IMF_FILES.items():
        path = RAW_DIR / fname
        data = json.loads(path.read_text(encoding="utf-8"))
        values = data.get("values", {}).get(code, {})
        for iso3, year_map in values.items():
            for y_str, val in year_map.items():
                try:
                    y = int(y_str)
                except ValueError:
                    continue
                if 1995 <= y <= 2025:
                    out[(iso3, y)][col] = to_float(val)
    return out


# =============================================================================
# 2. LEITURA BIS WS_CBPOL (mensal -> anual, com emenda XM para Euro 1999+)
# =============================================================================

def load_bis_policy() -> tuple[
    dict[tuple[str, int], dict[str, Any]],
    dict[str, dict[str, Any]],
]:
    path = RAW_DIR / "bis_ws_cbpol_mensal_16paises_xm.csv"
    # monthly_raw[(area_code, year)] = list of (month_int, val)
    monthly_raw: dict[tuple[str, int], list[tuple[int, float]]] = defaultdict(list)
    meta_area: dict[str, dict[str, Any]] = {}

    with path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            area = row["REF_AREA"].strip()
            tp = row["TIME_PERIOD"].strip()  # YYYY-MM
            val = to_float(row["OBS_VALUE"])
            if val is None or len(tp) < 7:
                continue
            try:
                y = int(tp[:4])
                m = int(tp[5:7])
            except ValueError:
                continue
            monthly_raw[(area, y)].append((m, val))
            if area not in meta_area:
                meta_area[area] = {
                    "compilation": row.get("COMPILATION", "").strip(),
                    "source_ref": row.get("SOURCE_REF", "").strip(),
                    "supp_info_breaks": row.get("SUPP_INFO_BREAKS", "").strip(),
                    "min_period": tp,
                    "max_period": tp,
                    "n_obs_total": 0,
                }
            meta_area[area]["min_period"] = min(meta_area[area]["min_period"], tp)
            meta_area[area]["max_period"] = max(meta_area[area]["max_period"], tp)
            meta_area[area]["n_obs_total"] += 1

    out: dict[tuple[str, int], dict[str, Any]] = {}
    for p in PAISES:
        iso3 = p["iso3"]
        iso2 = p["iso2"]
        for y in ANOS:
            if iso3 in EURO_ISO3 and y >= 1999:
                pts = sorted(monthly_raw.get(("XM", y), []))
                splice = 1
            else:
                pts = sorted(monthly_raw.get((iso2, y), []))
                splice = 0
            if pts:
                vals = [v for _, v in pts]
                out[(iso3, y)] = {
                    "juro_politica_media_pct": mean(vals),
                    "juro_politica_fim_pct": pts[-1][1],
                    "n_meses_bis": len(pts),
                    "bis_euro_splice": splice,
                }
            else:
                out[(iso3, y)] = {
                    "juro_politica_media_pct": None,
                    "juro_politica_fim_pct": None,
                    "n_meses_bis": 0,
                    "bis_euro_splice": splice if (iso3 in EURO_ISO3 and y >= 1999) else 0,
                }
    return out, meta_area


# =============================================================================
# 3. LEITURA FRED / OECD MEI 10Y SOVEREIGN YIELDS
# =============================================================================

def load_fred_10y() -> tuple[dict[tuple[str, int], dict[str, Any]], list[str]]:
    out: dict[tuple[str, int], dict[str, Any]] = {}
    avail_iso3: list[str] = []
    for p in PAISES:
        iso3 = p["iso3"]
        matches = list(RAW_DIR.glob(f"fred_IRLTLT01*_bond10y_{iso3}.csv"))
        if not matches:
            continue
        avail_iso3.append(iso3)
        path = matches[0]
        by_year: dict[int, list[tuple[int, float]]] = defaultdict(list)
        with path.open("r", encoding="utf-8", newline="") as f:
            reader = csv.reader(f)
            header = next(reader, None)
            if not header:
                continue
            for row in reader:
                if len(row) < 2:
                    continue
                dt = row[0].strip()
                val = to_float(row[1])
                if val is None or len(dt) < 7:
                    continue
                try:
                    y = int(dt[:4])
                    m = int(dt[5:7])
                except ValueError:
                    continue
                if 1995 <= y <= 2025:
                    by_year[y].append((m, val))
        for y in ANOS:
            pts = sorted(by_year.get(y, []))
            if pts:
                out[(iso3, y)] = {
                    "juro_10y_nominal_pct": mean([v for _, v in pts]),
                    "juro_10y_fim_pct": pts[-1][1],
                    "n_meses_10y": len(pts),
                }
    return out, avail_iso3


# =============================================================================
# 4. LEITURA WORLD BANK WDI
# =============================================================================

WDI_FILES = {
    "juro_real_wdi_pct": "wdi_FR_INR_RINR_juro_real_wdi_pct.json",
    "juro_emprestimo_wdi_pct": "wdi_FR_INR_LEND_juro_emprestimo_wdi_pct.json",
    "juro_deposito_wdi_pct": "wdi_FR_INR_DPST_juro_deposito_wdi_pct.json",
    "poupanca_bruta_wdi_pct_pib": "wdi_NY_GNS_ICTR_ZS_poupanca_bruta_pct_pib.json",
    "reer_wdi_idx": "wdi_PX_REX_REER_reer_idx.json",
    "inflacao_cpi_wdi_pct": "wdi_FP_CPI_TOTL_ZG_inflacao_cpi_wdi_pct.json",
}


def load_wdi() -> dict[tuple[str, int], dict[str, float | None]]:
    out: dict[tuple[str, int], dict[str, float | None]] = defaultdict(dict)
    for col, fname in WDI_FILES.items():
        path = RAW_DIR / fname
        raw = json.loads(path.read_text(encoding="utf-8"))
        records: list[dict[str, Any]] = []
        if isinstance(raw, list):
            for elem in raw:
                if isinstance(elem, list):
                    records.extend(r for r in elem if isinstance(r, dict))
                elif isinstance(elem, dict) and "countryiso3code" in elem:
                    records.append(elem)
        elif isinstance(raw, dict):
            records = raw.get("records", raw.get("data", []))
        for rec in records:
            iso3 = rec.get("countryiso3code")
            y_str = rec.get("date")
            val = to_float(rec.get("value"))
            if not iso3 or not y_str:
                continue
            try:
                y = int(y_str)
            except ValueError:
                continue
            if 1995 <= y <= 2025:
                out[(iso3, y)][col] = val
    return out


# =============================================================================
# 5. LEITURA BRASIL EX-ANTE (BCB OLINDA FOCUS + IPEADATA SWAP DI-PRÉ 360D)
#    + ENRIQUECIMENTO COM PAINEL MENSAL E ANUAL BRASIL (FASES 1–2)
# =============================================================================

def process_brazil_exante() -> tuple[
    list[dict[str, Any]],
    dict[int, dict[str, float | None]],
    dict[str, Any],
]:
    # 5.1 Focus IPCA 12m suavizada (diária)
    focus_path = RAW_DIR / "bcb_olinda_focus_ipca_12m_suavizada.json"
    focus_raw = json.loads(focus_path.read_text(encoding="utf-8"))
    focus_rows = focus_raw.get("value", [])

    # Agrupar por Data para auditar múltiplas linhas (baseCalculo 0 vs 1 pós-2021)
    by_day: dict[str, list[tuple[float, float | None]]] = defaultdict(list)
    for r in focus_rows:
        dt = r.get("Data", "")
        med = to_float(r.get("Mediana"))
        avg = to_float(r.get("Media"))
        if len(dt) >= 10 and med is not None:
            by_day[dt[:10]].append((med, avg))

    dup_days = 0
    dup_diffs: list[float] = []
    by_month_focus_med: dict[str, list[float]] = defaultdict(list)
    by_month_focus_avg: dict[str, list[float]] = defaultdict(list)

    for dt, items in sorted(by_day.items()):
        ym = dt[:7]
        if len(items) > 1:
            dup_days += 1
            meds = [x[0] for x in items]
            dup_diffs.append(max(meds) - min(meds))
            day_med = sum(meds) / len(meds)
        else:
            day_med = items[0][0]
        by_month_focus_med[ym].append(day_med)
        avgs = [x[1] for x in items if x[1] is not None]
        if avgs:
            by_month_focus_avg[ym].append(sum(avgs) / len(avgs))

    focus_audit = {
        "n_registros_brutos": len(focus_rows),
        "n_datas_unicas": len(by_day),
        "n_datas_com_multiplas_bases_calculo": dup_days,
        "dispersao_media_pp_entre_bases": round(mean(dup_diffs), 4) if dup_diffs else 0.0,
        "dispersao_max_pp_entre_bases": round(max(dup_diffs), 4) if dup_diffs else 0.0,
        "nota": (
            "A partir de 2021, a API Olinda do Focus passou a publicar duas entradas por dia "
            "(baseCalculo=0 últimos 30 dias e baseCalculo=1 últimos 5 dias úteis). "
            "Foi adotada a média das bases no dia antes da agregação mensal; a dispersão média "
            "entre bases é residual."
        ),
    }

    # 5.2 Swap DI-Pré 360d mensal (Ipeadata BMF12_SWAPDI36012)
    swap_path = RAW_DIR / "ipeadata_BMF12_SWAPDI36012_swap_di_pre_360d.json"
    swap_raw = json.loads(swap_path.read_text(encoding="utf-8"))
    swap_by_month: dict[str, float] = {}
    for r in swap_raw.get("value", []):
        dt = r.get("VALDATA", "")
        val = to_float(r.get("VALVALOR"))
        if len(dt) >= 7 and val is not None:
            swap_by_month[dt[:7]] = val

    # 5.3 Painel mensal BCB (Fase 1)
    bcb_mensal: dict[str, dict[str, float | None]] = {}
    bcb_path = PROC_DIR / "painel_mensal_bcb.csv"
    with bcb_path.open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            ym = row["ano_mes"]
            bcb_mensal[ym] = {
                "ipca_12m_pct": to_float(row.get("ipca_12m_pct")),
                "selic_12m_pct": to_float(row.get("selic_12m_pct")),
                "selic_meta_media_pct_aa": to_float(row.get("selic_meta_media_pct_aa")),
                "juro_real_expost_12m_pct": to_float(row.get("juro_real_expost_12m_pct")),
                "dbgg_pct_pib": to_float(row.get("dbgg_pct_pib")),
            }

    all_months = sorted(
        m for m in (set(by_month_focus_med.keys()) | set(swap_by_month.keys()))
        if m >= "1999-09"
    )

    monthly_rows: list[dict[str, Any]] = []
    annual_agg: dict[int, dict[str, list[float]]] = defaultdict(lambda: defaultdict(list))

    for ym in all_months:
        y = int(ym[:4])
        m = int(ym[5:7])
        f_med = mean(by_month_focus_med.get(ym, []))
        f_avg = mean(by_month_focus_avg.get(ym, []))
        sw = swap_by_month.get(ym)
        bcb = bcb_mensal.get(ym, {})
        selic_meta = bcb.get("selic_meta_media_pct_aa")
        ex_post = bcb.get("juro_real_expost_12m_pct")

        ex_ante_swap = fisher_real(sw, f_med)
        ex_ante_selic = fisher_real(selic_meta, f_med)

        monthly_rows.append({
            "ano_mes": ym,
            "ano": y,
            "mes": m,
            "focus_ipca_12m_mediana_pct": f_med,
            "focus_ipca_12m_media_pct": f_avg,
            "n_dias_focus": len(by_month_focus_med.get(ym, [])),
            "swap_di_pre_360d_pct_aa": sw,
            "selic_meta_media_pct_aa": selic_meta,
            "ipca_12m_realizado_pct": bcb.get("ipca_12m_pct"),
            "juro_real_exante_swap_focus_pct": ex_ante_swap,
            "juro_real_exante_selic_focus_pct": ex_ante_selic,
            "juro_real_expost_12m_bcb_pct": ex_post,
            "spread_exante_expost_pp": (
                (ex_ante_swap - ex_post)
                if (ex_ante_swap is not None and ex_post is not None)
                else None
            ),
            "dbgg_pct_pib": bcb.get("dbgg_pct_pib"),
        })

        for key, val in [
            ("focus_ipca_12m_mediana_pct", f_med),
            ("swap_di_pre_360d_pct_aa", sw),
            ("juro_real_exante_swap_focus_pct", ex_ante_swap),
            ("juro_real_exante_selic_focus_pct", ex_ante_selic),
        ]:
            if val is not None:
                annual_agg[y][key].append(val)

    annual_bra_exante: dict[int, dict[str, float | None]] = {}
    for y, bucket in annual_agg.items():
        # Só considerar média anual se houver >= 6 meses (2001 tem apenas dez/2001 no Focus)
        annual_bra_exante[y] = {
            k: (mean(v) if len(v) >= 6 else None)
            for k, v in bucket.items()
        }

    return monthly_rows, annual_bra_exante, focus_audit


def load_brazil_domestic_annual() -> dict[int, dict[str, float | None]]:
    out: dict[int, dict[str, float | None]] = {}
    path = PROC_DIR / "painel_anual_expandido.csv"
    with path.open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            y = int(row["ano"])
            out[y] = {
                "bra_resultado_primario_bcb_pct_pib": to_float(row.get("resultado_primario_conv_dez_pct_pib")),
                "bra_rtn_resultado_prim_pct_pib": to_float(row.get("rtn_resultado_prim_pct_pib")),
                "bra_nfsp_juros_bcb_pct_pib": to_float(row.get("nfsp_juros_dez_pct_pib")),
                "bra_nfsp_nominal_bcb_pct_pib": to_float(row.get("nfsp_nominal_dez_pct_pib")),
                "bra_dbgg_bcb_pct_pib": to_float(row.get("dbgg_pct_pib_dez")),
                "bra_dlsp_bcb_pct_pib": to_float(row.get("dlsp_dez_pct_pib")),
                "bra_selic_meta_media_pct": to_float(row.get("selic_meta_media_anual_pct")),
                "bra_juro_real_expost_bcb_pct": to_float(row.get("juro_real_expost_anual_pct")),
                "bra_embi_media_bps": to_float(row.get("embi_brasil_media_bps")),
            }
    return out


# =============================================================================
# 6. CONSOLIDAÇÃO DO PAINEL 16 PAÍSES × 1995–2025 E AUDITORIA
# =============================================================================

def main() -> None:
    print("Processando Estudo 05 — Fiscal vs. Juros (16 Países 1995–2025 + Brasil Ex-Ante)...")

    imf = load_imf()
    bis, bis_meta = load_bis_policy()
    fred10, fred10_avail = load_fred_10y()
    wdi = load_wdi()
    bra_exante_monthly, bra_exante_annual, focus_audit = process_brazil_exante()
    bra_dom = load_brazil_domestic_annual()

    # 6.1 Salvar painel mensal Brasil Ex-Ante
    bra_monthly_path = PROC_DIR / "painel_brasil_juro_real_exante_mensal.csv"
    bra_m_cols = [
        "ano_mes", "ano", "mes",
        "focus_ipca_12m_mediana_pct", "focus_ipca_12m_media_pct", "n_dias_focus",
        "swap_di_pre_360d_pct_aa", "selic_meta_media_pct_aa", "ipca_12m_realizado_pct",
        "juro_real_exante_swap_focus_pct", "juro_real_exante_selic_focus_pct",
        "juro_real_expost_12m_bcb_pct", "spread_exante_expost_pp", "dbgg_pct_pib",
    ]
    with bra_monthly_path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=bra_m_cols)
        w.writeheader()
        for r in bra_exante_monthly:
            out_r = {}
            for c in bra_m_cols:
                v = r[c]
                if isinstance(v, float):
                    out_r[c] = fmt(v, 4)
                elif v is None:
                    out_r[c] = ""
                else:
                    out_r[c] = str(v)
            w.writerow(out_r)

    # 6.2 Montar painel 16 países × 1995–2025
    panel_rows: list[dict[str, Any]] = []
    for p in PAISES:
        iso3 = p["iso3"]
        for y in ANOS:
            imf_y = imf.get((iso3, y), {})
            bis_y = bis.get((iso3, y), {})
            f10_y = fred10.get((iso3, y), {})
            wdi_y = wdi.get((iso3, y), {})

            cpi_imf = imf_y.get("inflacao_cpi_imf_pct")
            cpi_wdi = wdi_y.get("inflacao_cpi_wdi_pct")
            pol_nom = bis_y.get("juro_politica_media_pct")
            b10_nom = f10_y.get("juro_10y_nominal_pct")
            ie_imf = imf_y.get("despesa_juros_imf_pct_pib")
            debt_imf = imf_y.get("divida_bruta_imf_pct_pib")

            pol_real_imf = fisher_real(pol_nom, cpi_imf)
            pol_real_wdi = fisher_real(pol_nom, cpi_wdi)
            b10_real_imf = fisher_real(b10_nom, cpi_imf)

            spread_10y_pol = (
                (b10_nom - pol_nom)
                if (b10_nom is not None and pol_nom is not None)
                else None
            )
            juro_impl_divida = (
                (ie_imf / debt_imf * 100.0)
                if (ie_imf is not None and debt_imf is not None and debt_imf > 0)
                else None
            )

            # Colunas domésticas oficiais do Brasil (apenas quando iso3 == 'BRA')
            bd = bra_dom.get(y, {}) if iso3 == "BRA" else {}
            be = bra_exante_annual.get(y, {}) if iso3 == "BRA" else {}

            row = {
                "pais_iso3": iso3,
                "pais_nome": p["nome"],
                "grupo": p["grupo"],
                "ano": y,
                # Fiscal IMF (WEO + PFMH)
                "resultado_primario_imf_pct_pib": imf_y.get("resultado_primario_imf_pct_pib"),
                "resultado_nominal_imf_pct_pib": imf_y.get("resultado_nominal_imf_pct_pib"),
                "divida_bruta_imf_pct_pib": debt_imf,
                "despesa_juros_imf_pct_pib": ie_imf,
                "receita_geral_imf_pct_pib": imf_y.get("receita_geral_imf_pct_pib"),
                "despesa_primaria_imf_pct_pib": imf_y.get("despesa_primaria_imf_pct_pib"),
                "juro_implicito_divida_imf_pct": juro_impl_divida,
                # Macro IMF
                "inflacao_cpi_imf_pct": cpi_imf,
                "pib_real_var_imf_pct": imf_y.get("pib_real_var_imf_pct"),
                # Taxas de Juros BIS + FRED 10Y
                "juro_politica_media_pct": pol_nom,
                "juro_politica_fim_pct": bis_y.get("juro_politica_fim_pct"),
                "n_meses_bis": bis_y.get("n_meses_bis", 0),
                "bis_euro_splice": bis_y.get("bis_euro_splice", 0),
                "juro_politica_real_imf_pct": pol_real_imf,
                "juro_politica_real_wdi_pct": pol_real_wdi,
                "juro_10y_nominal_pct": b10_nom,
                "juro_10y_fim_pct": f10_y.get("juro_10y_fim_pct"),
                "n_meses_10y": f10_y.get("n_meses_10y", 0),
                "juro_10y_real_imf_pct": b10_real_imf,
                "spread_10y_politica_pp": spread_10y_pol,
                # WDI
                "juro_real_wdi_pct": wdi_y.get("juro_real_wdi_pct"),
                "juro_emprestimo_wdi_pct": wdi_y.get("juro_emprestimo_wdi_pct"),
                "juro_deposito_wdi_pct": wdi_y.get("juro_deposito_wdi_pct"),
                "poupanca_bruta_wdi_pct_pib": wdi_y.get("poupanca_bruta_wdi_pct_pib"),
                "reer_wdi_idx": wdi_y.get("reer_wdi_idx"),
                "inflacao_cpi_wdi_pct": cpi_wdi,
                # Flag outlier Turquia 2021-2024 (inflação extrema com cortes não-ortodoxos)
                "flag_outlier_tur_2021_2024": 1 if (iso3 == "TUR" and 2021 <= y <= 2024) else 0,
                # Complemento oficial doméstico Brasil (BCB / RTN / Focus / Swap)
                "bra_resultado_primario_bcb_pct_pib": bd.get("bra_resultado_primario_bcb_pct_pib"),
                "bra_rtn_resultado_prim_pct_pib": bd.get("bra_rtn_resultado_prim_pct_pib"),
                "bra_nfsp_juros_bcb_pct_pib": bd.get("bra_nfsp_juros_bcb_pct_pib"),
                "bra_dbgg_bcb_pct_pib": bd.get("bra_dbgg_bcb_pct_pib"),
                "bra_juro_real_expost_bcb_pct": bd.get("bra_juro_real_expost_bcb_pct"),
                "bra_swap_360d_media_pct": be.get("swap_di_pre_360d_pct_aa"),
                "bra_focus_ipca_12m_media_pct": be.get("focus_ipca_12m_mediana_pct"),
                "bra_juro_real_exante_swap_focus_pct": be.get("juro_real_exante_swap_focus_pct"),
                "bra_juro_real_exante_selic_focus_pct": be.get("juro_real_exante_selic_focus_pct"),
                "bra_embi_media_bps": bd.get("bra_embi_media_bps"),
            }
            panel_rows.append(row)

    panel_path = PROC_DIR / "painel_fiscal_vs_juros_16paises.csv"
    panel_cols = list(panel_rows[0].keys())
    with panel_path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=panel_cols)
        w.writeheader()
        for r in panel_rows:
            out_r = {}
            for c in panel_cols:
                v = r[c]
                if isinstance(v, float):
                    out_r[c] = fmt(v, 4)
                elif v is None:
                    out_r[c] = ""
                else:
                    out_r[c] = str(v)
            w.writerow(out_r)

    # =========================================================================
    # 7. VALIDAÇÕES CRUZADAS E ESTATÍSTICAS DESCRITIVAS AUDITADAS
    # =========================================================================

    # 7.1 Cobertura por país
    key_vars = [
        "resultado_primario_imf_pct_pib",
        "resultado_nominal_imf_pct_pib",
        "divida_bruta_imf_pct_pib",
        "despesa_juros_imf_pct_pib",
        "juro_politica_media_pct",
        "juro_politica_real_imf_pct",
        "juro_10y_nominal_pct",
        "juro_10y_real_imf_pct",
        "juro_real_wdi_pct",
        "poupanca_bruta_wdi_pct_pib",
    ]
    cobertura_por_pais: dict[str, dict[str, Any]] = {}
    for p in PAISES:
        iso3 = p["iso3"]
        sub = [r for r in panel_rows if r["pais_iso3"] == iso3]
        cov = {"nome": p["nome"], "grupo": p["grupo"]}
        for v in key_vars:
            ys = [r["ano"] for r in sub if r[v] is not None]
            cov[v] = {
                "n": len(ys),
                "min_ano": min(ys) if ys else None,
                "max_ano": max(ys) if ys else None,
            }
        cobertura_por_pais[iso3] = cov

    # 7.2 Validação cruzada 1: Inflação IMF vs WDI
    cpi_pairs = [
        (r["inflacao_cpi_imf_pct"], r["inflacao_cpi_wdi_pct"])
        for r in panel_rows
        if r["inflacao_cpi_imf_pct"] is not None and r["inflacao_cpi_wdi_pct"] is not None
    ]
    cpi_mae = mean([abs(a - b) for a, b in cpi_pairs])
    cpi_corr = pearson_corr([a for a, _ in cpi_pairs], [b for _, b in cpi_pairs])

    # 7.3 Validação cruzada 2: Identidade contábil IMF PFMH pb == rev - prim_exp
    pb_diffs = [
        abs(r["resultado_primario_imf_pct_pib"] - (r["receita_geral_imf_pct_pib"] - r["despesa_primaria_imf_pct_pib"]))
        for r in panel_rows
        if all(
            r[k] is not None
            for k in ("resultado_primario_imf_pct_pib", "receita_geral_imf_pct_pib", "despesa_primaria_imf_pct_pib")
        )
    ]

    # 7.4 Validação cruzada 3: BIS Brasil vs BCB Selic Meta (1999–2025)
    bra_rows = [r for r in panel_rows if r["pais_iso3"] == "BRA"]
    bis_bcb_pairs = [
        (r["ano"], r["juro_politica_media_pct"], bra_dom.get(r["ano"], {}).get("bra_selic_meta_media_pct"))
        for r in bra_rows
        if r["juro_politica_media_pct"] is not None
        and bra_dom.get(r["ano"], {}).get("bra_selic_meta_media_pct") is not None
        and r["ano"] >= 2000
    ]
    bis_bcb_mae = mean([abs(a - b) for _, a, b in bis_bcb_pairs])
    bis_bcb_corr = pearson_corr([a for _, a, _ in bis_bcb_pairs], [b for _, _, b in bis_bcb_pairs])

    # 7.5 Validação cruzada 4: IMF pb Brasil vs BCB 5793 (juros brutos vs líquidos)
    imf_bcb_pb = [
        (r["ano"], r["resultado_primario_imf_pct_pib"], r["bra_resultado_primario_bcb_pct_pib"])
        for r in bra_rows
        if r["resultado_primario_imf_pct_pib"] is not None
        and r["bra_resultado_primario_bcb_pct_pib"] is not None
    ]
    imf_bcb_pb_diff_mean = mean([a - b for _, a, b in imf_bcb_pb])
    imf_bcb_pb_corr = pearson_corr([a for _, a, _ in imf_bcb_pb], [b for _, _, b in imf_bcb_pb])

    # 7.6 Validação cruzada 5: Brasil Ex-Ante (Swap/Focus) vs Ex-Post (BCB) + subperíodos fiscais
    bra_ex_pairs = [
        (r["ano"], r["bra_juro_real_exante_swap_focus_pct"], r["bra_juro_real_expost_bcb_pct"])
        for r in bra_rows
        if r["bra_juro_real_exante_swap_focus_pct"] is not None
        and r["bra_juro_real_expost_bcb_pct"] is not None
    ]
    exante_expost_corr = pearson_corr([a for _, a, _ in bra_ex_pairs], [b for _, _, b in bra_ex_pairs])
    exante_expost_diff = mean([a - b for _, a, b in bra_ex_pairs])

    # Médias por subperíodo fiscal do Brasil
    def bra_subperiod(y0: int, y1: int) -> dict[str, Any]:
        s = [r for r in bra_rows if y0 <= r["ano"] <= y1]
        return {
            "periodo": f"{y0}-{y1}",
            "n_anos": len(s),
            "primario_bcb_pct_pib_media": round(mean([r["bra_resultado_primario_bcb_pct_pib"] for r in s if r["bra_resultado_primario_bcb_pct_pib"] is not None]) or 0.0, 2)
            if any(r["bra_resultado_primario_bcb_pct_pib"] is not None for r in s) else None,
            "primario_imf_pct_pib_media": round(mean([r["resultado_primario_imf_pct_pib"] for r in s if r["resultado_primario_imf_pct_pib"] is not None]) or 0.0, 2)
            if any(r["resultado_primario_imf_pct_pib"] is not None for r in s) else None,
            "juros_nfsp_bcb_pct_pib_media": round(mean([r["bra_nfsp_juros_bcb_pct_pib"] for r in s if r["bra_nfsp_juros_bcb_pct_pib"] is not None]) or 0.0, 2)
            if any(r["bra_nfsp_juros_bcb_pct_pib"] is not None for r in s) else None,
            "juro_real_expost_bcb_media": round(mean([r["bra_juro_real_expost_bcb_pct"] for r in s if r["bra_juro_real_expost_bcb_pct"] is not None]) or 0.0, 2)
            if any(r["bra_juro_real_expost_bcb_pct"] is not None for r in s) else None,
            "juro_real_exante_swap_focus_media": round(mean([r["bra_juro_real_exante_swap_focus_pct"] for r in s if r["bra_juro_real_exante_swap_focus_pct"] is not None]) or 0.0, 2)
            if any(r["bra_juro_real_exante_swap_focus_pct"] is not None for r in s) else None,
            "juro_politica_real_bis_imf_media": round(mean([r["juro_politica_real_imf_pct"] for r in s if r["juro_politica_real_imf_pct"] is not None]) or 0.0, 2)
            if any(r["juro_politica_real_imf_pct"] is not None for r in s) else None,
            "dbgg_bcb_fim_pct_pib": next((round(r["bra_dbgg_bcb_pct_pib"], 2) for r in reversed(s) if r["bra_dbgg_bcb_pct_pib"] is not None), None),
        }

    # 7.7 Quadro descritivo por país (1995–2024 e 2000–2024 / 2015–2024)
    def country_summary(y0: int, y1: int) -> list[dict[str, Any]]:
        res = []
        for p in PAISES:
            iso3 = p["iso3"]
            sub = [r for r in panel_rows if r["pais_iso3"] == iso3 and y0 <= r["ano"] <= y1]
            def m(col: str) -> float | None:
                vals = [r[col] for r in sub if r[col] is not None]
                return round(mean(vals), 2) if vals else None
            res.append({
                "iso3": iso3,
                "nome": p["nome"],
                "grupo": p["grupo"],
                "primario_imf_pct_pib": m("resultado_primario_imf_pct_pib"),
                "nominal_imf_pct_pib": m("resultado_nominal_imf_pct_pib"),
                "divida_bruta_imf_pct_pib": m("divida_bruta_imf_pct_pib"),
                "despesa_juros_imf_pct_pib": m("despesa_juros_imf_pct_pib"),
                "inflacao_cpi_imf_pct": m("inflacao_cpi_imf_pct"),
                "juro_politica_nom_pct": m("juro_politica_media_pct"),
                "juro_politica_real_pct": m("juro_politica_real_imf_pct"),
                "juro_10y_real_pct": m("juro_10y_real_imf_pct"),
                "juro_real_wdi_pct": m("juro_real_wdi_pct"),
                "poupanca_bruta_pct_pib": m("poupanca_bruta_wdi_pct_pib"),
            })
        return res

    resumo_2000_2024 = country_summary(2000, 2024)
    resumo_2015_2024 = country_summary(2015, 2024)
    resumo_1995_2024 = country_summary(1995, 2024)

    # 7.8 Correlações descritivas simples (NÃO causais)
    def calc_corr_set(rows: list[dict[str, Any]], x_col: str, y_col: str) -> dict[str, Any]:
        pairs = [(r[x_col], r[y_col]) for r in rows if r[x_col] is not None and r[y_col] is not None]
        c = pearson_corr([a for a, _ in pairs], [b for _, b in pairs])
        return {"n": len(pairs), "r": round(c, 4) if c is not None else None}

    rows_sem_tur_out = [r for r in panel_rows if r["flag_outlier_tur_2021_2024"] == 0]
    rows_em = [r for r in panel_rows if r["grupo"] == "Emergente"]
    rows_em_sem_tur = [r for r in rows_sem_tur_out if r["grupo"] == "Emergente"]
    rows_av = [r for r in panel_rows if r["grupo"] == "Avançado"]

    # Cross-section de médias por país (2000–2024)
    cs_all = [x for x in resumo_2000_2024 if x["primario_imf_pct_pib"] is not None and x["juro_politica_real_pct"] is not None]
    cs_no_tur = [x for x in cs_all if x["iso3"] != "TUR"]
    cs_10y = [x for x in resumo_2000_2024 if x["primario_imf_pct_pib"] is not None and x["juro_10y_real_pct"] is not None]

    correlacoes_descritivas = {
        "nota_metodologica": (
            "Correlações simples (Pearson) descritivas — NÃO implicam causalidade. "
            "Estão sujeitas a causalidade reversa, variáveis omitidas, regimes monetários "
            "e choques globais (a serem modelados econometricamente pelo Agente 2)."
        ),
        "pooled_1995_2024_primario_vs_juro_politica_real": {
            "todos_16_paises": calc_corr_set(panel_rows, "resultado_primario_imf_pct_pib", "juro_politica_real_imf_pct"),
            "todos_sem_tur_2021_2024": calc_corr_set(rows_sem_tur_out, "resultado_primario_imf_pct_pib", "juro_politica_real_imf_pct"),
            "emergentes_todos": calc_corr_set(rows_em, "resultado_primario_imf_pct_pib", "juro_politica_real_imf_pct"),
            "emergentes_sem_tur_2021_2024": calc_corr_set(rows_em_sem_tur, "resultado_primario_imf_pct_pib", "juro_politica_real_imf_pct"),
            "avancados": calc_corr_set(rows_av, "resultado_primario_imf_pct_pib", "juro_politica_real_imf_pct"),
        },
        "pooled_1995_2024_divida_vs_juro_politica_real": {
            "todos_sem_tur_2021_2024": calc_corr_set(rows_sem_tur_out, "divida_bruta_imf_pct_pib", "juro_politica_real_imf_pct"),
            "emergentes_sem_tur_2021_2024": calc_corr_set(rows_em_sem_tur, "divida_bruta_imf_pct_pib", "juro_politica_real_imf_pct"),
            "avancados": calc_corr_set(rows_av, "divida_bruta_imf_pct_pib", "juro_politica_real_imf_pct"),
        },
        "pooled_1995_2024_primario_vs_juro_10y_real": {
            "11_paises_com_10y": calc_corr_set(panel_rows, "resultado_primario_imf_pct_pib", "juro_10y_real_imf_pct"),
            "avancados_7": calc_corr_set(rows_av, "resultado_primario_imf_pct_pib", "juro_10y_real_imf_pct"),
            "emergentes_4_com_10y": calc_corr_set(rows_em, "resultado_primario_imf_pct_pib", "juro_10y_real_imf_pct"),
        },
        "cross_section_medias_2000_2024": {
            "primario_vs_juro_politica_real_16paises": {
                "n": len(cs_all),
                "r": round(pearson_corr([x["primario_imf_pct_pib"] for x in cs_all], [x["juro_politica_real_pct"] for x in cs_all]) or 0.0, 4),
            },
            "primario_vs_juro_politica_real_15paises_sem_tur": {
                "n": len(cs_no_tur),
                "r": round(pearson_corr([x["primario_imf_pct_pib"] for x in cs_no_tur], [x["juro_politica_real_pct"] for x in cs_no_tur]) or 0.0, 4),
            },
            "primario_vs_juro_10y_real_11paises": {
                "n": len(cs_10y),
                "r": round(pearson_corr([x["primario_imf_pct_pib"] for x in cs_10y], [x["juro_10y_real_pct"] for x in cs_10y]) or 0.0, 4),
            },
        },
    }

    # Identificar últimos valores 2025/2026 do Brasil ex-ante
    bra_ex_valid = [r for r in bra_exante_monthly if r["juro_real_exante_swap_focus_pct"] is not None]
    bra_ex_selic_valid = [r for r in bra_exante_monthly if r["juro_real_exante_selic_focus_pct"] is not None]

    audit = {
        "gerado_em_utc": datetime.now(timezone.utc).isoformat(),
        "arquivos_gerados": {
            "painel_16_paises": str(panel_path.relative_to(ROOT)),
            "painel_16_paises_dim": {"linhas": len(panel_rows), "colunas": len(panel_cols)},
            "painel_brasil_exante_mensal": str(bra_monthly_path.relative_to(ROOT)),
            "painel_brasil_exante_mensal_dim": {"linhas": len(bra_exante_monthly), "colunas": len(bra_m_cols)},
        },
        "fred_10y_paises_disponiveis": fred10_avail,
        "fred_10y_paises_indisponiveis_404": [p["iso3"] for p in PAISES if p["iso3"] not in fred10_avail],
        "bis_metadados_por_area": bis_meta,
        "focus_auditoria": focus_audit,
        "brasil_exante_cobertura": {
            "swap_focus_inicio": bra_ex_valid[0]["ano_mes"] if bra_ex_valid else None,
            "swap_focus_fim": bra_ex_valid[-1]["ano_mes"] if bra_ex_valid else None,
            "swap_focus_n_meses": len(bra_ex_valid),
            "selic_focus_inicio": bra_ex_selic_valid[0]["ano_mes"] if bra_ex_selic_valid else None,
            "selic_focus_fim": bra_ex_selic_valid[-1]["ano_mes"] if bra_ex_selic_valid else None,
            "selic_focus_n_meses": len(bra_ex_selic_valid),
            "ultimo_swap_focus": bra_ex_valid[-1] if bra_ex_valid else None,
            "ultimo_selic_focus": bra_ex_selic_valid[-1] if bra_ex_selic_valid else None,
        },
        "validacoes_cruzadas": {
            "imf_cpi_vs_wdi_cpi": {
                "n": len(cpi_pairs),
                "correlacao": round(cpi_corr, 5) if cpi_corr is not None else None,
                "mae_pp": round(cpi_mae, 4) if cpi_mae is not None else None,
            },
            "imf_pfmh_identidade_pb_igual_rev_menos_prim_exp": {
                "n": len(pb_diffs),
                "erro_maximo_pp": round(max(pb_diffs), 6) if pb_diffs else None,
                "erro_medio_pp": round(mean(pb_diffs), 6) if pb_diffs else None,
            },
            "bis_brasil_vs_bcb_selic_meta_2000_2025": {
                "n": len(bis_bcb_pairs),
                "correlacao": round(bis_bcb_corr, 5) if bis_bcb_corr is not None else None,
                "mae_pp": round(bis_bcb_mae, 4) if bis_bcb_mae is not None else None,
            },
            "imf_pb_brasil_vs_bcb_5793_primario": {
                "n": len(imf_bcb_pb),
                "correlacao": round(imf_bcb_pb_corr, 4) if imf_bcb_pb_corr is not None else None,
                "diferenca_media_imf_menos_bcb_pp": round(imf_bcb_pb_diff_mean, 4) if imf_bcb_pb_diff_mean is not None else None,
                "alerta": (
                    "IMF PFMH `pb` para o Brasil adiciona despesas de juros BRUTAS (sem abater "
                    "receitas financeiras do setor público/reservas), resultando em saldo primário "
                    "sistematicamente superior ao oficial BCB 5793 (critério abaixo da linha). "
                    "O Agente 2 deve reportar análises do Brasil usando BCB 5793 / RTN para série "
                    "doméstica e IMF `pb` apenas na comparação internacional padronizada (com teste de sensibilidade)."
                ),
            },
            "brasil_exante_swap_focus_vs_expost_bcb_2002_2025": {
                "n": len(bra_ex_pairs),
                "correlacao": round(exante_expost_corr, 4) if exante_expost_corr is not None else None,
                "diferenca_media_exante_menos_expost_pp": round(exante_expost_diff, 4) if exante_expost_diff is not None else None,
            },
        },
        "brasil_subperiodos_fiscais": [
            bra_subperiod(1999, 2002),
            bra_subperiod(2003, 2010),
            bra_subperiod(2011, 2013),
            bra_subperiod(1999, 2013),
            bra_subperiod(2014, 2019),
            bra_subperiod(2020, 2022),
            bra_subperiod(2023, 2025),
            bra_subperiod(2014, 2025),
        ],
        "cobertura_por_pais": cobertura_por_pais,
        "resumo_paises_1995_2024": resumo_1995_2024,
        "resumo_paises_2000_2024": resumo_2000_2024,
        "resumo_paises_2015_2024": resumo_2015_2024,
        "correlacoes_descritivas_nao_causais": correlacoes_descritivas,
    }

    audit_path = PROC_DIR / "resumo_fiscal_vs_juros_audit.json"
    audit_path.write_text(json.dumps(audit, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"[OK] {panel_path} ({len(panel_rows)} linhas × {len(panel_cols)} colunas)")
    print(f"[OK] {bra_monthly_path} ({len(bra_exante_monthly)} linhas × {len(bra_m_cols)} colunas)")
    print(f"[OK] {audit_path}")
    print("\n--- Validações Cruzadas ---")
    print(f"  IMF CPI vs WDI CPI: n={len(cpi_pairs)}, r={cpi_corr:.5f}, MAE={cpi_mae:.4f} p.p.")
    print(f"  IMF PFMH pb == rev - prim_exp: n={len(pb_diffs)}, erro máx={max(pb_diffs):.6f} p.p.")
    print(f"  BIS Brasil vs BCB Selic Meta (2000-2025): n={len(bis_bcb_pairs)}, r={bis_bcb_corr:.5f}, MAE={bis_bcb_mae:.4f} p.p.")
    print(f"  IMF pb Brasil vs BCB 5793: n={len(imf_bcb_pb)}, r={imf_bcb_pb_corr:.4f}, diff média (IMF-BCB)={imf_bcb_pb_diff_mean:+.2f} p.p.")
    print(f"  Brasil Ex-Ante (Swap/Focus) vs Ex-Post (BCB): n={len(bra_ex_pairs)}, r={exante_expost_corr:.4f}, diff média={exante_expost_diff:+.2f} p.p.")
    print(f"  Focus duplicatas (baseCalculo 0 vs 1): {focus_audit['n_datas_com_multiplas_bases_calculo']} datas, dispersão média={focus_audit['dispersao_media_pp_entre_bases']:.4f} p.p.")

    print("\n--- Resumo Países (Médias 2000–2024) ---")
    print(f"{'ISO3':<5} {'Grupo':<10} {'Prim IMF':>9} {'Dívida':>8} {'Juros %PIB':>10} {'Pol Real':>9} {'10Y Real':>9} {'Poup %PIB':>10}")
    for r in sorted(resumo_2000_2024, key=lambda x: (x["juro_politica_real_pct"] is None, -(x["juro_politica_real_pct"] or -999))):
        def f2(v: float | None) -> str:
            return f"{v:8.2f}" if v is not None else f"{'—':>8}"
        print(
            f"{r['iso3']:<5} {r['grupo']:<10} {f2(r['primario_imf_pct_pib']):>9} "
            f"{f2(r['divida_bruta_imf_pct_pib']):>8} {f2(r['despesa_juros_imf_pct_pib']):>10} "
            f"{f2(r['juro_politica_real_pct']):>9} {f2(r['juro_10y_real_pct']):>9} "
            f"{f2(r['poupanca_bruta_pct_pib']):>10}"
        )


if __name__ == "__main__":
    main()
