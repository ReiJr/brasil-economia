#!/usr/bin/env python3
"""
Estudo 03 — Processamento, Validação Cruzada e Estruturação de Episódios de Austeridade (1985–2025)
Projeto: Brasil Economia — Agente 1 (Curador de Bibliografia e Dados)

Lê EXCLUSIVAMENTE os arquivos brutos em `dados/raw/estudo03/` (sem acesso à rede).
Gera em `dados/processed/`:
  1. painel_austeridade_internacional.csv  (451 linhas: 11 países × 41 anos, 1985–2025)
  2. painel_event_study_episodios.csv      (13 episódios × janela t0-3 até t0+10, pronto para o Agente 2)
  3. resumo_episodios_austeridade.json     (auditoria, checagens cruzadas e tabela de fatos dos 13 episódios)
"""

from __future__ import annotations

import csv
import json
import math
import statistics
from collections import defaultdict
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
RAW_E3 = SCRIPT_DIR / "raw" / "estudo03"
PROC_DIR = SCRIPT_DIR / "processed"
PROC_DIR.mkdir(parents=True, exist_ok=True)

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
PAISES_MAP = {iso3: nome for iso3, _, nome in PAISES}

# 13 episódios históricos definidos no escopo do Estudo 03
EPISODIOS = [
    {"id": "SWE_1993_1998", "pais": "SWE", "nome": "Suécia (1993–1998)", "t0": 1993, "tf": 1998, "regime_monetario": "Moeda própria / câmbio flutuante (pós-nov/1992)", "literatura_ref": "Ortodoxa (Alesina et al.)"},
    {"id": "CAN_1994_1999", "pais": "CAN", "nome": "Canadá (1994–1999)", "t0": 1994, "tf": 1999, "regime_monetario": "Moeda própria / câmbio flutuante", "literatura_ref": "Ortodoxa (Alesina et al.)"},
    {"id": "IRL_1987_1990", "pais": "IRL", "nome": "Irlanda (1987–1990)", "t0": 1987, "tf": 1990, "regime_monetario": "SME / realinhamento cambial (1986) + abertura UE", "literatura_ref": "Ortodoxa (Giavazzi & Pagano 1990)"},
    {"id": "IRL_2010_2014", "pais": "IRL", "nome": "Irlanda (2010–2014)", "t0": 2010, "tf": 2014, "regime_monetario": "Zona do Euro (sem moeda própria)", "literatura_ref": "Debate misto (alerta PIB pós-2015)"},
    {"id": "LVA_2009_2012", "pais": "LVA", "nome": "Letônia (2009–2012)", "t0": 2009, "tf": 2012, "regime_monetario": "Câmbio fixo ao Euro (desvalorização interna)", "literatura_ref": "Ortodoxa / Debate Báltico"},
    {"id": "EST_2009_2011", "pais": "EST", "nome": "Estônia (2009–2011)", "t0": 2009, "tf": 2011, "regime_monetario": "Currency board / entrada no Euro (2011)", "literatura_ref": "Ortodoxa / Debate Báltico"},
    {"id": "PRT_2011_2014", "pais": "PRT", "nome": "Portugal (2011–2014)", "t0": 2011, "tf": 2014, "regime_monetario": "Zona do Euro (programa Troika → reversão parcial pós-2015)", "literatura_ref": "Mista / Heterodoxa (pós-2015)"},
    {"id": "GRC_2010_2018", "pais": "GRC", "nome": "Grécia (2010–2018)", "t0": 2010, "tf": 2018, "regime_monetario": "Zona do Euro (sem moeda própria)", "literatura_ref": "Heterodoxa / Novo-Keynesiana crítica"},
    {"id": "ITA_2011_2019", "pais": "ITA", "nome": "Itália (2011–2019)", "t0": 2011, "tf": 2019, "regime_monetario": "Zona do Euro (sem moeda própria)", "literatura_ref": "Heterodoxa / Histerese (Fatás & Summers)"},
    {"id": "GBR_2010_2016", "pais": "GBR", "nome": "Reino Unido (2010–2016)", "t0": 2010, "tf": 2016, "regime_monetario": "Moeda própria / câmbio flutuante + QE BoE", "literatura_ref": "Debate intenso (Blyth / Wren-Lewis vs. Alesina)"},
    {"id": "ARG_1998_2001", "pais": "ARG", "nome": "Argentina (1998–2001)", "t0": 1998, "tf": 2001, "regime_monetario": "Conversibilidade / câmbio fixo ao USD (colapso 2002)", "literatura_ref": "Heterodoxa / Crise de câmbio fixo"},
    {"id": "ARG_2018_2019", "pais": "ARG", "nome": "Argentina (2018–2019)", "t0": 2018, "tf": 2019, "regime_monetario": "Moeda própria / acordo FMI + desvalorização", "literatura_ref": "Heterodoxa / Restrição externa"},
    {"id": "BRA_1999_2002", "pais": "BRA", "nome": "Brasil (1999–2002)", "t0": 1999, "tf": 2002, "regime_monetario": "Moeda própria / câmbio flutuante (Tripé Macro)", "literatura_ref": "Ortodoxa moderada / Transição"},
    {"id": "BRA_2015_2019", "pais": "BRA", "nome": "Brasil (2015–2019)", "t0": 2015, "tf": 2019, "regime_monetario": "Moeda própria / câmbio flutuante + Teto de Gastos (2016)", "literatura_ref": "Debate central brasileiro (Lisboa/Barbosa vs. Carvalho/Dweck)"},
]


def load_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def to_float(val: Any) -> float | None:
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return None if math.isnan(val) else float(val)
    s = str(val).strip()
    if s in ("", ".", "-", "...", "null", "None", "NaN"):
        return None
    try:
        v = float(s)
        return None if math.isnan(v) else v
    except ValueError:
        return None


def fmt(val: float | None, dec: int = 4) -> str:
    if val is None or (isinstance(val, float) and math.isnan(val)):
        return ""
    return f"{val:.{dec}f}"


def mean_safe(vals: list[float]) -> float | None:
    return statistics.fmean(vals) if vals else None


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, Any]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(rows)


def main() -> int:
    # Estrutura principal: data[(iso3, ano)][col] = float
    panel: dict[tuple[str, int], dict[str, float]] = defaultdict(dict)
    auditoria: list[dict[str, Any]] = []

    # =========================================================================
    # 1. CARREGAR WORLD BANK WDI (13 INDICADORES)
    # =========================================================================
    WDI_FILES = [
        ("NY.GDP.MKTP.KD.ZG", "wdi_NY_GDP_MKTP_KD_ZG_pib_var_real_pct.json", "pib_var_real_wdi_pct"),
        ("NY.GDP.PCAP.PP.KD", "wdi_NY_GDP_PCAP_PP_KD_pib_per_capita_ppc_const.json", "pib_per_capita_ppc_const"),
        ("NY.GDP.PCAP.KD", "wdi_NY_GDP_PCAP_KD_pib_per_capita_usd2015.json", "pib_per_capita_usd2015"),
        ("NE.GDI.FTOT.ZS", "wdi_NE_GDI_FTOT_ZS_fbkf_pct_pib.json", "fbkf_pct_pib"),
        ("NV.IND.MANF.ZS", "wdi_NV_IND_MANF_ZS_industria_transf_pct_pib.json", "industria_transf_pct_pib"),
        ("SL.UEM.TOTL.ZS", "wdi_SL_UEM_TOTL_ZS_desemprego_pct.json", "desemprego_wdi_pct"),
        ("NE.CON.GOVT.ZS", "wdi_NE_CON_GOVT_ZS_consumo_governo_pct_pib.json", "consumo_governo_pct_pib"),
        ("NE.EXP.GNFS.ZS", "wdi_NE_EXP_GNFS_ZS_exportacoes_pct_pib.json", "exportacoes_pct_pib"),
        ("FP.CPI.TOTL.ZG", "wdi_FP_CPI_TOTL_ZG_inflacao_cpi_pct.json", "inflacao_cpi_wdi_pct"),
        ("FR.INR.RINR", "wdi_FR_INR_RINR_juro_real_wdi_pct.json", "juro_real_wdi_pct"),
        ("PX.REX.REER", "wdi_PX_REX_REER_cambio_efetivo_real_reer.json", "reer_idx"),
        ("SI.POV.GINI", "wdi_SI_POV_GINI_gini_idx.json", "gini_idx"),
        ("GC.DOD.TOTL.GD.ZS", "wdi_GC_DOD_TOTL_GD_ZS_divida_gov_central_wdi_pct_pib.json", "divida_central_wdi_pct_pib"),
    ]
    for code, fname, col in WDI_FILES:
        payload = load_json(RAW_E3 / fname)
        rows = payload[1]
        n_ok = 0
        paises_v: set[str] = set()
        anos_v: list[int] = []
        for r in rows:
            iso = r.get("countryiso3code")
            yr_s = r.get("date")
            v = to_float(r.get("value"))
            if iso in PAISES_MAP and yr_s and yr_s.isdigit() and v is not None:
                yr = int(yr_s)
                if 1985 <= yr <= 2025:
                    panel[(iso, yr)][col] = v
                    n_ok += 1
                    paises_v.add(iso)
                    anos_v.append(yr)
        auditoria.append(
            {
                "fonte": "World Bank WDI",
                "codigo": code,
                "coluna": col,
                "n_validos": n_ok,
                "n_paises": len(paises_v),
                "inicio": min(anos_v) if anos_v else None,
                "fim": max(anos_v) if anos_v else None,
            }
        )

    # =========================================================================
    # 2. CARREGAR IMF DATAMAPPER (10 INDICADORES)
    # =========================================================================
    IMF_FILES = [
        ("GGXWDG_NGDP", "imf_GGXWDG_NGDP_divida_bruta_geral_imf_pct_pib.json", "divida_bruta_imf_pct_pib"),
        ("GGXCNL_NGDP", "imf_GGXCNL_NGDP_resultado_nominal_imf_pct_pib.json", "resultado_nominal_imf_pct_pib"),
        ("pb", "imf_pb_resultado_primario_imf_pct_pib.json", "resultado_primario_imf_pct_pib"),
        ("rev", "imf_rev_receita_geral_imf_pct_pib.json", "receita_geral_imf_pct_pib"),
        ("exp", "imf_exp_despesa_geral_imf_pct_pib.json", "despesa_geral_imf_pct_pib"),
        ("prim_exp", "imf_prim_exp_despesa_primaria_imf_pct_pib.json", "despesa_primaria_imf_pct_pib"),
        ("ie", "imf_ie_juros_divida_imf_pct_pib.json", "juros_divida_imf_pct_pib"),
        ("NGDP_RPCH", "imf_NGDP_RPCH_pib_var_real_imf_pct.json", "pib_var_real_imf_pct"),
        ("LUR", "imf_LUR_desemprego_imf_pct.json", "desemprego_imf_pct"),
        ("PCPIPCH", "imf_PCPIPCH_inflacao_cpi_imf_pct.json", "inflacao_cpi_imf_pct"),
    ]
    for code, fname, col in IMF_FILES:
        payload = load_json(RAW_E3 / fname)
        vroot = payload.get("values", {}).get(code, {})
        n_ok = 0
        paises_v = set()
        anos_v = []
        for iso, series_map in vroot.items():
            if iso not in PAISES_MAP or not isinstance(series_map, dict):
                continue
            for yr_s, val in series_map.items():
                v = to_float(val)
                if yr_s.isdigit() and v is not None:
                    yr = int(yr_s)
                    if 1985 <= yr <= 2025:
                        panel[(iso, yr)][col] = v
                        n_ok += 1
                        paises_v.add(iso)
                        anos_v.append(yr)
        auditoria.append(
            {
                "fonte": "IMF DataMapper (WEO/PFMH)",
                "codigo": code,
                "coluna": col,
                "n_validos": n_ok,
                "n_paises": len(paises_v),
                "inicio": min(anos_v) if anos_v else None,
                "fim": max(anos_v) if anos_v else None,
            }
        )

    # =========================================================================
    # 3. CARREGAR FRED PWT 11.0 (PTF, 11 PAÍSES) + FRED JUROS 10Y (7 PAÍSES)
    # =========================================================================
    for iso3, iso2, _ in PAISES:
        pwt_path = RAW_E3 / f"fred_RTFPNA{iso2}A632NRUG_pwt_tfp_{iso3}.csv"
        if not pwt_path.exists():
            pwt_path = RAW_E3 / f"fred_RTFPNA{iso3}632NRUG_pwt_tfp_{iso3}.csv"
        if pwt_path.exists():
            with pwt_path.open("r", encoding="utf-8") as f:
                rd = csv.reader(f)
                next(rd, None)
                for row in rd:
                    if len(row) >= 2:
                        yr_s = row[0][:4]
                        v = to_float(row[1])
                        if yr_s.isdigit() and v is not None:
                            yr = int(yr_s)
                            if 1985 <= yr <= 2025:
                                panel[(iso3, yr)]["pwt_tfp_idx"] = v

        b10_path = RAW_E3 / f"fred_IRLTLT01{iso2}M156N_bond10y_{iso3}.csv"
        if b10_path.exists():
            by_yr: dict[int, list[float]] = defaultdict(list)
            with b10_path.open("r", encoding="utf-8") as f:
                rd = csv.reader(f)
                next(rd, None)
                for row in rd:
                    if len(row) >= 2:
                        yr_s = row[0][:4]
                        v = to_float(row[1])
                        if yr_s.isdigit() and v is not None:
                            yr = int(yr_s)
                            if 1985 <= yr <= 2025:
                                by_yr[yr].append(v)
            for yr, vs in by_yr.items():
                if len(vs) >= 6:
                    panel[(iso3, yr)]["juro_soberano_10y_nom_pct"] = statistics.fmean(vs)

    # =========================================================================
    # 4. SÉRIES CONSOLIDADAS E VALIDAÇÕES CRUZADAS (WDI vs IMF)
    # =========================================================================
    diffs_pib: list[float] = []
    diffs_desemp: list[float] = []
    diffs_pb_id: list[float] = []

    rows_painel: list[dict[str, Any]] = []
    for iso3, _, nome in PAISES:
        for yr in range(1985, 2026):
            d = panel[(iso3, yr)]

            # Consolidados preferindo WDI e preenchendo lacunas pontuais (ex.: 1985-1990 desemprego) com IMF WEO
            pib_g = d.get("pib_var_real_wdi_pct") if "pib_var_real_wdi_pct" in d else d.get("pib_var_real_imf_pct")
            desemp = d.get("desemprego_wdi_pct") if "desemprego_wdi_pct" in d else d.get("desemprego_imf_pct")
            infl = d.get("inflacao_cpi_wdi_pct") if "inflacao_cpi_wdi_pct" in d else d.get("inflacao_cpi_imf_pct")

            # Juro real soberano 10Y ex-post aproximado (Fisher) para países OCDE
            juro_10y_real = None
            if "juro_soberano_10y_nom_pct" in d and infl is not None:
                juro_10y_real = (((1.0 + d["juro_soberano_10y_nom_pct"] / 100.0) / (1.0 + infl / 100.0)) - 1.0) * 100.0

            d["pib_var_real_cons_pct"] = pib_g  # type: ignore[assignment]
            d["desemprego_cons_pct"] = desemp  # type: ignore[assignment]
            d["inflacao_cons_pct"] = infl  # type: ignore[assignment]
            if juro_10y_real is not None:
                d["juro_soberano_10y_real_pct"] = juro_10y_real

            # Checagens cruzadas
            if "pib_var_real_wdi_pct" in d and "pib_var_real_imf_pct" in d:
                diffs_pib.append(abs(d["pib_var_real_wdi_pct"] - d["pib_var_real_imf_pct"]))
            if "desemprego_wdi_pct" in d and "desemprego_imf_pct" in d:
                diffs_desemp.append(abs(d["desemprego_wdi_pct"] - d["desemprego_imf_pct"]))
            if all(k in d for k in ("receita_geral_imf_pct_pib", "despesa_primaria_imf_pct_pib", "resultado_primario_imf_pct_pib")):
                diffs_pb_id.append(abs(d["resultado_primario_imf_pct_pib"] - (d["receita_geral_imf_pct_pib"] - d["despesa_primaria_imf_pct_pib"])))

            alerta_irl = 1 if (iso3 == "IRL" and yr >= 2015) else 0

            rows_painel.append(
                {
                    "pais_iso3": iso3,
                    "pais_nome": nome,
                    "ano": yr,
                    "alerta_irl_pos2015": alerta_irl,
                    "pib_var_real_wdi_pct": fmt(d.get("pib_var_real_wdi_pct"), 3),
                    "pib_var_real_imf_pct": fmt(d.get("pib_var_real_imf_pct"), 3),
                    "pib_var_real_cons_pct": fmt(pib_g, 3),
                    "pib_per_capita_ppc_const": fmt(d.get("pib_per_capita_ppc_const"), 2),
                    "pib_per_capita_usd2015": fmt(d.get("pib_per_capita_usd2015"), 2),
                    "fbkf_pct_pib": fmt(d.get("fbkf_pct_pib"), 3),
                    "industria_transf_pct_pib": fmt(d.get("industria_transf_pct_pib"), 3),
                    "desemprego_wdi_pct": fmt(d.get("desemprego_wdi_pct"), 3),
                    "desemprego_imf_pct": fmt(d.get("desemprego_imf_pct"), 3),
                    "desemprego_cons_pct": fmt(desemp, 3),
                    "consumo_governo_pct_pib": fmt(d.get("consumo_governo_pct_pib"), 3),
                    "exportacoes_pct_pib": fmt(d.get("exportacoes_pct_pib"), 3),
                    "inflacao_cpi_wdi_pct": fmt(d.get("inflacao_cpi_wdi_pct"), 3),
                    "inflacao_cpi_imf_pct": fmt(d.get("inflacao_cpi_imf_pct"), 3),
                    "juro_real_wdi_pct": fmt(d.get("juro_real_wdi_pct"), 3),
                    "juro_soberano_10y_nom_pct": fmt(d.get("juro_soberano_10y_nom_pct"), 3),
                    "juro_soberano_10y_real_pct": fmt(juro_10y_real, 3),
                    "reer_idx": fmt(d.get("reer_idx"), 3),
                    "gini_idx": fmt(d.get("gini_idx"), 2),
                    "pwt_tfp_idx": fmt(d.get("pwt_tfp_idx"), 4),
                    "divida_bruta_imf_pct_pib": fmt(d.get("divida_bruta_imf_pct_pib"), 3),
                    "divida_central_wdi_pct_pib": fmt(d.get("divida_central_wdi_pct_pib"), 3),
                    "resultado_nominal_imf_pct_pib": fmt(d.get("resultado_nominal_imf_pct_pib"), 3),
                    "resultado_primario_imf_pct_pib": fmt(d.get("resultado_primario_imf_pct_pib"), 3),
                    "receita_geral_imf_pct_pib": fmt(d.get("receita_geral_imf_pct_pib"), 3),
                    "despesa_geral_imf_pct_pib": fmt(d.get("despesa_geral_imf_pct_pib"), 3),
                    "despesa_primaria_imf_pct_pib": fmt(d.get("despesa_primaria_imf_pct_pib"), 3),
                    "juros_divida_imf_pct_pib": fmt(d.get("juros_divida_imf_pct_pib"), 3),
                }
            )

    write_csv(PROC_DIR / "painel_austeridade_internacional.csv", list(rows_painel[0].keys()), rows_painel)

    # =========================================================================
    # 5. PAINEL EVENT-STUDY (tau = t - t0 de -3 a +10) E RESUMO DOS 14 EPISÓDIOS
    # =========================================================================
    rows_event: list[dict[str, Any]] = []
    resumos_episodios: list[dict[str, Any]] = []

    for ep in EPISODIOS:
        iso = ep["pais"]
        t0, tf = ep["t0"], ep["tf"]
        base_yr = t0 - 1

        base_d = panel.get((iso, base_yr), {})
        base_pibpc = base_d.get("pib_per_capita_usd2015")
        base_tfp = base_d.get("pwt_tfp_idx")
        base_reer = base_d.get("reer_idx")

        # Construir event study tau = -3 .. +10
        for tau in range(-3, 11):
            yr = t0 + tau
            if yr < 1985 or yr > 2025:
                continue
            d = panel.get((iso, yr), {})
            pibpc_idx = (100.0 * d["pib_per_capita_usd2015"] / base_pibpc) if (base_pibpc and "pib_per_capita_usd2015" in d) else None
            tfp_idx = (100.0 * d["pwt_tfp_idx"] / base_tfp) if (base_tfp and "pwt_tfp_idx" in d) else None
            reer_norm = (100.0 * d["reer_idx"] / base_reer) if (base_reer and "reer_idx" in d) else None

            fase = "pre" if yr < t0 else ("ajuste" if yr <= tf else "pos")
            rows_event.append(
                {
                    "episodio_id": ep["id"],
                    "pais_iso3": iso,
                    "pais_nome": PAISES_MAP[iso],
                    "t0": t0,
                    "tf": tf,
                    "ano": yr,
                    "tau": tau,
                    "fase": fase,
                    "alerta_irl_pos2015": 1 if (iso == "IRL" and yr >= 2015) else 0,
                    "pib_var_real_pct": fmt(d.get("pib_var_real_cons_pct"), 3),
                    "pib_pc_base_t0m1_100": fmt(pibpc_idx, 2),
                    "pwt_tfp_base_t0m1_100": fmt(tfp_idx, 2),
                    "fbkf_pct_pib": fmt(d.get("fbkf_pct_pib"), 3),
                    "desemprego_pct": fmt(d.get("desemprego_cons_pct"), 3),
                    "divida_bruta_pct_pib": fmt(d.get("divida_bruta_imf_pct_pib"), 3),
                    "resultado_primario_pct_pib": fmt(d.get("resultado_primario_imf_pct_pib"), 3),
                    "despesa_primaria_pct_pib": fmt(d.get("despesa_primaria_imf_pct_pib"), 3),
                    "receita_geral_pct_pib": fmt(d.get("receita_geral_imf_pct_pib"), 3),
                    "juro_10y_nom_pct": fmt(d.get("juro_soberano_10y_nom_pct"), 3),
                    "reer_base_t0m1_100": fmt(reer_norm, 2),
                    "exportacoes_pct_pib": fmt(d.get("exportacoes_pct_pib"), 3),
                    "gini_idx": fmt(d.get("gini_idx"), 2),
                }
            )

        # Estatísticas-chave do episódio (estritamente factuais)
        def get_val(y: int, col: str) -> float | None:
            v = panel.get((iso, y), {}).get(col)
            return round(v, 2) if v is not None else None

        def avg_range(y1: int, y2: int, col: str) -> float | None:
            vs = [panel[(iso, y)][col] for y in range(y1, y2 + 1) if col in panel.get((iso, y), {})]
            return round(statistics.fmean(vs), 2) if vs else None

        # Mudança fiscal entre pré (t0-1) e fim do ajuste (tf)
        pb_pre = panel.get((iso, base_yr), {}).get("resultado_primario_imf_pct_pib")
        pb_tf = panel.get((iso, tf), {}).get("resultado_primario_imf_pct_pib")
        d_pb = round(pb_tf - pb_pre, 2) if (pb_pre is not None and pb_tf is not None) else None

        pexp_pre = panel.get((iso, base_yr), {}).get("despesa_primaria_imf_pct_pib")
        pexp_tf = panel.get((iso, tf), {}).get("despesa_primaria_imf_pct_pib")
        d_pexp = round(pexp_tf - pexp_pre, 2) if (pexp_pre is not None and pexp_tf is not None) else None

        rev_pre = panel.get((iso, base_yr), {}).get("receita_geral_imf_pct_pib")
        rev_tf = panel.get((iso, tf), {}).get("receita_geral_imf_pct_pib")
        d_rev = round(rev_tf - rev_pre, 2) if (rev_pre is not None and rev_tf is not None) else None

        # Dívida em t0-1, tf, t0+5 e t0+10 (ou último <= 2025)
        y_t5 = min(t0 + 5, 2025)
        y_t10 = min(t0 + 10, 2025)
        div_pre = get_val(base_yr, "divida_bruta_imf_pct_pib")
        div_tf = get_val(tf, "divida_bruta_imf_pct_pib")
        div_t10 = get_val(y_t10, "divida_bruta_imf_pct_pib")

        # PIB per capita base t0-1=100 em tf, t0+5 e t0+10
        def pc_idx(y: int) -> float | None:
            v = panel.get((iso, y), {}).get("pib_per_capita_usd2015")
            return round(100.0 * v / base_pibpc, 1) if (v is not None and base_pibpc) else None

        # PTF base t0-1=100 em tf e t0+10 (ou 2023)
        def tfp_idx_fn(y: int) -> float | None:
            v = panel.get((iso, y), {}).get("pwt_tfp_idx")
            return round(100.0 * v / base_tfp, 1) if (v is not None and base_tfp) else None

        y_tfp_pos = min(t0 + 10, 2023)

        resumos_episodios.append(
            {
                "id": ep["id"],
                "nome": ep["nome"],
                "pais": iso,
                "t0": t0,
                "tf": tf,
                "regime_monetario": ep["regime_monetario"],
                "literatura_ref": ep["literatura_ref"],
                "ajuste_fiscal_t0m1_a_tf": {
                    "delta_primario_pp": d_pb,
                    "delta_despesa_primaria_pp": d_pexp,
                    "delta_receita_pp": d_rev,
                    "primario_t0m1": round(pb_pre, 2) if pb_pre is not None else None,
                    "primario_tf": round(pb_tf, 2) if pb_tf is not None else None,
                },
                "divida_bruta_pct_pib": {
                    "t0m1": div_pre,
                    "tf": div_tf,
                    "t0_mais_5": get_val(y_t5, "divida_bruta_imf_pct_pib"),
                    "t0_mais_10_ou_ult": [div_t10, y_t10],
                },
                "crescimento_pib_medio_pct": {
                    "durante_ajuste": avg_range(t0, tf, "pib_var_real_cons_pct"),
                    "pos_ajuste_tfp1_a_tfp5": avg_range(tf + 1, min(tf + 5, 2025), "pib_var_real_cons_pct"),
                },
                "pib_pc_real_base_t0m1_100": {
                    "tf": pc_idx(tf),
                    "t0_mais_5": pc_idx(y_t5),
                    "t0_mais_10_ou_ult": [pc_idx(y_t10), y_t10],
                },
                "fbkf_pct_pib": {
                    "t0m1": get_val(base_yr, "fbkf_pct_pib"),
                    "durante_media": avg_range(t0, tf, "fbkf_pct_pib"),
                    "pos_tfp1_a_tfp5": avg_range(tf + 1, min(tf + 5, 2025), "fbkf_pct_pib"),
                },
                "desemprego_pct": {
                    "t0m1": get_val(base_yr, "desemprego_cons_pct"),
                    "pico_ajuste": round(max((panel[(iso, y)]["desemprego_cons_pct"] for y in range(t0, tf + 1) if "desemprego_cons_pct" in panel.get((iso, y), {})), default=float("nan")), 2)
                    if any("desemprego_cons_pct" in panel.get((iso, y), {}) for y in range(t0, tf + 1)) else None,
                    "t0_mais_10_ou_ult": [get_val(y_t10, "desemprego_cons_pct"), y_t10],
                },
                "juro_10y_nom_pct": {
                    "t0m1": get_val(base_yr, "juro_soberano_10y_nom_pct"),
                    "tf": get_val(tf, "juro_soberano_10y_nom_pct"),
                    "t0_mais_10_ou_ult": [get_val(y_t10, "juro_soberano_10y_nom_pct"), y_t10],
                },
                "pwt_tfp_base_t0m1_100": {
                    "tf": tfp_idx_fn(min(tf, 2023)),
                    "t0_mais_10_ou_2023": [tfp_idx_fn(y_tfp_pos), y_tfp_pos],
                },
            }
        )

    write_csv(PROC_DIR / "painel_event_study_episodios.csv", list(rows_event[0].keys()), rows_event)

    resumo_out = {
        "auditoria_fontes": auditoria,
        "validacoes_cruzadas": {
            "pib_real_wdi_vs_imf": {
                "n_obs_comuns": len(diffs_pib),
                "diff_media_abs_pp": round(statistics.fmean(diffs_pib), 4) if diffs_pib else None,
                "diff_mediana_abs_pp": round(statistics.median(diffs_pib), 4) if diffs_pib else None,
            },
            "desemprego_wdi_ilo_vs_imf_weo": {
                "n_obs_comuns": len(diffs_desemp),
                "diff_media_abs_pp": round(statistics.fmean(diffs_desemp), 4) if diffs_desemp else None,
                "diff_mediana_abs_pp": round(statistics.median(diffs_desemp), 4) if diffs_desemp else None,
            },
            "imf_identidade_pb_eq_rev_menos_prim_exp": {
                "n_obs_comuns": len(diffs_pb_id),
                "diff_max_abs_pp": round(max(diffs_pb_id), 4) if diffs_pb_id else None,
            },
        },
        "paineis_gerados": {
            "painel_austeridade_internacional.csv": {"n_linhas": len(rows_painel), "n_colunas": len(rows_painel[0]), "paises": 11, "anos": "1985–2025"},
            "painel_event_study_episodios.csv": {"n_linhas": len(rows_event), "n_colunas": len(rows_event[0]), "n_episodios": len(EPISODIOS)},
        },
        "episodios": resumos_episodios,
    }

    with (PROC_DIR / "resumo_episodios_austeridade.json").open("w", encoding="utf-8") as f:
        json.dump(resumo_out, f, ensure_ascii=False, indent=2)

    print("=== Processamento Estudo 03 Concluído ===")
    for k, v in resumo_out["paineis_gerados"].items():
        print(f"  [OK] {k}: {v}")
    print("\n=== Validações Cruzadas ===")
    for k, v in resumo_out["validacoes_cruzadas"].items():
        print(f"  - {k}: {v}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
