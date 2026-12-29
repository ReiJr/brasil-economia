# -*- coding: utf-8 -*-
"""
Estudo 11 v2 — Geração de 2 Figuras de Alta Resolução (PNG 260 DPI + SVG)
fig5: Econometria Direta do Risco Fiscal (Onde Aparece vs. Onde NÃO Aparece)
fig6: Auditoria Anti-Viés v1 vs. v2 (A3 sem mágica + Placar dos Pacotes com A8/A9)
Lê exclusivamente os CSVs/JSON auditados do Estudo 11 v2.
"""

import json
import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.lines import Line2D

plt.rcParams.update({
    "font.family": "sans-serif",
    "font.sans-serif": ["Segoe UI", "DejaVu Sans", "Arial"],
    "axes.edgecolor": "#cbd5e1",
    "axes.linewidth": 0.9,
    "axes.facecolor": "#ffffff",
    "figure.facecolor": "#f8fafc",
    "grid.color": "#e2e8f0",
    "grid.linestyle": "--",
    "grid.linewidth": 0.7,
    "text.parse_math": False,
    "svg.fonttype": "none",
})

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES_DIR = os.path.join(BASE_DIR, "resultados")
FIG_DIR = os.path.join(BASE_DIR, "figuras")
os.makedirs(FIG_DIR, exist_ok=True)

NAVY = "#0f172a"
BLUE = "#1d4ed8"
TEAL = "#0f766e"
TEAL_LIGHT = "#14b8a6"
AMBER = "#d97706"
RED = "#dc2626"
SLATE = "#64748b"
GREEN = "#15803d"


def save_fig(fig, stem):
    png_path = os.path.join(FIG_DIR, f"{stem}.png")
    svg_path = os.path.join(FIG_DIR, f"{stem}.svg")
    fig.savefig(png_path, dpi=260, bbox_inches="tight", facecolor=fig.get_facecolor())
    fig.savefig(svg_path, bbox_inches="tight", facecolor=fig.get_facecolor())
    plt.close(fig)
    print(f"Salvo: {png_path} e {svg_path}")


def gerar_fig5():
    df = pd.read_csv(os.path.join(RES_DIR, "v2_blocoE1_econometria_risco_fiscal_real.csv"))

    def pick(amostra, espec, dep, reg):
        m = df[
            (df["amostra"] == amostra)
            & (df["especificacao"] == espec)
            & (df["variavel_dependente"] == dep)
            & (df["regressor_chave"] == reg)
        ]
        if len(m) == 0:
            raise ValueError(f"Nao encontrado: {amostra} | {espec} | {dep} | {reg}")
        return m.iloc[0]

    # Painel A: Taxa Basica Real Curta (impacto por +1 p.p. de regressor; para divida, por +10 p.p. para comparabilidade visual)
    rows_a = [
        ("Primário Brasil (+1 p.p.) → Swap-Focus", pick("Brasil_Mensal", "Nivel_DBGG_US10Y", "Juro Real Curto Ex-Ante (Swap 360d - Focus)", "Primario_12m (% PIB)"), 1.0),
        ("DBGG Brasil (+10 p.p.) → Swap-Focus", pick("Brasil_Mensal", "Nivel_DBGG_US10Y", "Juro Real Curto Ex-Ante (Swap 360d - Focus)", "DBGG (% PIB)"), 10.0),
        ("Primário 16 Países TWFE (+1 p.p.) → Policy", pick("Internacional_16p_SemTUR21", "Primario_Divida_CPI_g_FEpais_FEano", "Taxa Básica Real Curto Prazo (%)", "Primario (% PIB)"), 1.0),
        ("Primário Emergentes TWFE (+1 p.p.) → Policy", pick("Internacional_Emergentes_SemTUR21", "Primario_Divida_CPI_g_FEpais_FEano", "Taxa Básica Real Curto Prazo (%)", "Primario (% PIB)"), 1.0),
        ("Dívida Emergentes TWFE (+10 p.p.) → Policy", pick("Internacional_Emergentes_SemTUR21", "Primario_Divida_CPI_g_FEpais_FEano", "Taxa Básica Real Curto Prazo (%)", "Divida_Bruta (% PIB)"), 10.0),
        ("Juro EUA US10Y (+1 p.p.) → Swap-Focus BR", pick("Brasil_Mensal", "Nivel_DBGG_US10Y", "Juro Real Curto Ex-Ante (Swap 360d - Focus)", "US10Y (%)"), 1.0),
    ]

    # Painel B: Onde o Fiscal Aparece (Curva Longa 10Y, EMBI+, Cambio Real — tudo padronizado por +10 p.p. de divida)
    rows_b = [
        ("Dívida (+10 p.p.) → Título 10Y Real (11 Países)", pick("Internacional_16p_SemTUR21", "Primario_Divida_CPI_g_FEpais_FEano", "Título Soberano Longo 10Y Real (%)", "Divida_Bruta (% PIB)"), 10.0),
        ("DBGG (+10 p.p.) → EMBI+ Brasil (p.p.)", pick("Brasil_Mensal", "Nivel_DBGG_US10Y", "Risco-País (EMBI+ Brasil, p.p.)", "DBGG (% PIB)"), 10.0),
        ("DLSP (+10 p.p.) → EMBI+ Brasil (p.p.)", pick("Brasil_Mensal", "Robustez_2002_2026_DLSP_FED", "Risco-País (EMBI+ Brasil, p.p.)", "DLSP (% PIB)"), 10.0),
        ("Dívida (+10 p.p.) → Câmbio Real Emerg. (%)", pick("Internacional_Emergentes_SemTUR21", "Primario_Divida_CPI_g_FEpais_FEano", "Variação Câmbio Real Efetivo (REER %)", "Divida_Bruta (% PIB)"), 10.0),
        ("Dívida (+10 p.p.) → Câmbio Real Avanç. (%)", pick("Internacional_Avancados", "Primario_Divida_CPI_g_FEpais_FEano", "Variação Câmbio Real Efetivo (REER %)", "Divida_Bruta (% PIB)"), 10.0),
    ]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(16.5, 6.9), gridspec_kw={"wspace": 0.72})

    def plot_forest(ax, rows, title, xlabel, xlim, force_right=False):
        y = np.arange(len(rows))
        ax.axvline(0, color=NAVY, linestyle="--", linewidth=1.1, zorder=2)
        for i, (lbl, r, mult) in enumerate(rows):
            b = float(r["beta"]) * mult
            se = float(r["se"]) * mult
            sig = str(r["sig"])
            pval = float(r["p_valor"])
            ci = 1.96 * se
            is_sig = sig in ("*", "**", "***")
            col = RED if (is_sig and ("US10Y" in lbl or "Câmbio" in lbl or "EMBI" in lbl or "10Y" in lbl)) else SLATE
            if is_sig and "10Y" in lbl and "US10Y" not in lbl:
                col = AMBER
            ax.errorbar(
                b, y[i], xerr=ci, fmt="o", color=col, ecolor=col,
                elinewidth=2.4, capsize=4.5, markersize=8.5, markeredgecolor="white", markeredgewidth=0.9, zorder=4
            )
            sig_txt = f"{b:+.2f}{sig} (p={pval:.3f})" if pval >= 0.001 else f"{b:+.2f}{sig} (p<0,001)"
            if force_right or b >= 0:
                ax.text(b + ci + 0.025 * (xlim[1] - xlim[0]), y[i], sig_txt, va="center", ha="left", fontsize=8.3, fontweight="bold" if is_sig else "normal", color=col)
            else:
                ax.text(b - ci - 0.025 * (xlim[1] - xlim[0]), y[i], sig_txt, va="center", ha="right", fontsize=8.3, fontweight="bold" if is_sig else "normal", color=col)

        ax.set_yticks(y)
        ax.set_yticklabels([r[0] for r in rows], fontsize=8.9, color=NAVY)
        ax.invert_yaxis()
        ax.set_xlim(xlim)
        ax.set_xlabel(xlabel, fontsize=9.2, fontweight="semibold", color=NAVY, labelpad=8)
        ax.set_title(title, fontsize=10.8, fontweight="bold", color=NAVY, loc="left", pad=12)
        ax.grid(axis="x")
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)

    plot_forest(
        ax1, rows_a,
        "A. Onde o Risco Fiscal NÃO Aparece: Taxa Básica Curta (Selic)",
        "Impacto estimado na taxa básica real (p.p., IC 95%)",
        (-1.2, 4.35),
        force_right=True,
    )
    ax1.text(
        0.97, 0.96,
        "TODOS os coeficientes fiscais sobre a\ntaxa curta cruzam ZERO (ns)!\nQuem manda no curto prazo é o Fed\n(US10Y: +2,11***) e o Resíduo Brasil.",
        transform=ax1.transAxes, ha="right", va="top", fontsize=8.1, color=NAVY,
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#f1f5f9", edgecolor="#94a3b8")
    )

    plot_forest(
        ax2, rows_b,
        "B. Onde o Fiscal Aparece de Verdade: 10 Anos, EMBI+ e Câmbio",
        "Impacto por +10 p.p. de Dívida/PIB (p.p. ou %, IC 95%)",
        (-5.25, 3.15),
        force_right=False,
    )
    ax2.text(
        0.03, 0.96,
        "Em EMERGENTES (conta aberta), +10 p.p. de dívida\nsobe curva longa (+0,23 p.p.***), EMBI+ (+0,26 a +1,04)\ne deprecia o câmbio (-2,00%***).\nEm AVANÇADOS, câmbio não reage (+0,10% ns).",
        transform=ax2.transAxes, ha="left", va="top", fontsize=8.0, color="#7c2d12",
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#fff7ed", edgecolor="#fb923c")
    )

    fig.suptitle(
        'Auditoria Econométrica Direta: O "Risco Fiscal" Existe na Realidade? (Brasil 2003–2026 & 16 Países 1995–2024)',
        fontsize=14.2, fontweight="bold", color=NAVY, x=0.04, ha="left", y=0.995
    )
    fig.text(
        0.04, 0.935,
        "Estimativas diretas nos dados reais (OLS Newey-West HAC 12m para Brasil; TWFE país+ano com erros clusterizados por país no painel de 16 países). Cinza = não significativo (ns).",
        fontsize=9.3, color="#475569", ha="left"
    )
    fig.text(
        0.04, -0.025,
        "Fonte: Estudo 11 v2 (Bloco E1 — 114 regressões sobre dados oficiais BCB, IMF WEO, BIS, FRED e WDI). Nota: em Câmbio Real Efetivo (REER), valor negativo significa depreciação da moeda local.",
        fontsize=8.0, color="#64748b", ha="left"
    )
    save_fig(fig, "fig5_econometria_risco_fiscal_real")


def gerar_fig6():
    df = pd.read_csv(os.path.join(RES_DIR, "v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv"))

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.2, 7.5), gridspec_kw={"width_ratios": [1.0, 1.35], "wspace": 0.28})
    fig.subplots_adjust(top=0.80)

    # --- PAINEL A: Decomposicao do Vies em A3 (v1 vs v2) ---
    lentes = ["EMP_PURA\n(Dados Reais)", "HET_PURA\n(Heterodoxa Pura)", "ORT_PURA\n(Ortodoxa Pura)"]
    a3_emp = df[(df["lente_v2"] == "EMP_PURA") & (df["cenario_id"] == "A3_ARIT")].iloc[0]
    a3_het = df[(df["lente_v2"] == "HET_PURA") & (df["cenario_id"] == "A3_ARIT")].iloc[0]
    a3_ort = df[(df["lente_v2"] == "ORT_PURA") & (df["cenario_id"] == "A3_ARIT")].iloc[0]

    # Magnitude da reducao na DLSP vs Inercia (valores positivos para barra empilhada clara)
    arit_real = [abs(a3_emp["Delta_DLSP_vs_C0_v2"]), abs(a3_het["Delta_DLSP_vs_C0_v2"]), 15.85]
    vies_v1_ou_cred = [
        abs(a3_emp["v1_Delta_DLSP_vs_C0"]) - abs(a3_emp["Delta_DLSP_vs_C0_v2"]),
        abs(a3_het["v1_Delta_DLSP_vs_C0"]) - abs(a3_het["Delta_DLSP_vs_C0_v2"]),
        abs(a3_ort["Delta_DLSP_vs_C0_v2"]) - 15.85,
    ]
    x = np.arange(len(lentes))
    w = 0.50

    b1 = ax1.bar(x, arit_real, width=w, color=TEAL, alpha=0.92, label="Aritmética fiscal real (-s, sem baixar Selic)")
    b2 = ax1.bar(x[:2], vies_v1_ou_cred[:2], bottom=arit_real[:2], width=w, color="#fca5a5", edgecolor=RED, hatch="//", linewidth=1.0, label="Viés de 'Selic mágica' REMOVIDO na v2")
    b3 = ax1.bar(x[2:], vies_v1_ou_cred[2:], bottom=arit_real[2:], width=w, color="#fde68a", edgecolor=AMBER, linewidth=1.0, label="Canal de credibilidade fiscal (premissa NK)")

    ax1.text(0, arit_real[0]/2, f"-{arit_real[0]:.1f} p.p.\n(52,3% real)", ha="center", va="center", fontsize=8.4, fontweight="bold", color="white")
    ax1.text(0, arit_real[0] + vies_v1_ou_cred[0]/2, f"-{vies_v1_ou_cred[0]:.1f} p.p.\n(47,7% viés!)", ha="center", va="center", fontsize=8.1, fontweight="bold", color="#991b1b", bbox=dict(boxstyle="round,pad=0.18", facecolor="#fef2f2", edgecolor="none", alpha=0.88))
    ax1.text(0, arit_real[0] + vies_v1_ou_cred[0] + 1.2, "v1: -30,0 → v2: -15,7", ha="center", va="bottom", fontsize=8.3, fontweight="bold", color=NAVY)

    ax1.text(1, arit_real[1]/2, f"-{arit_real[1]:.1f} p.p.\n(77,1% real)", ha="center", va="center", fontsize=8.4, fontweight="bold", color="white")
    ax1.text(1, arit_real[1] + vies_v1_ou_cred[1]/2, f"-{vies_v1_ou_cred[1]:.1f} p.p.", ha="center", va="center", fontsize=7.9, fontweight="bold", color="#991b1b", bbox=dict(boxstyle="round,pad=0.14", facecolor="#fef2f2", edgecolor="none", alpha=0.88))
    ax1.text(1, arit_real[1] + vies_v1_ou_cred[1] + 1.2, "v1: -20,6 → v2: -15,9", ha="center", va="bottom", fontsize=8.3, fontweight="bold", color=NAVY)

    ax1.text(2, arit_real[2]/2, f"-{arit_real[2]:.1f} p.p.\n(aritmética)", ha="center", va="center", fontsize=8.2, fontweight="bold", color="white")
    ax1.text(2, arit_real[2] + vies_v1_ou_cred[2]/2, f"-{vies_v1_ou_cred[2]:.1f} p.p.\n(premissa NK:\nSelic -4,6 p.p.)", ha="center", va="center", fontsize=8.1, fontweight="bold", color="#92400e")
    ax1.text(2, arit_real[2] + vies_v1_ou_cred[2] + 1.2, "v2 NK: -51,0 p.p.", ha="center", va="bottom", fontsize=8.3, fontweight="bold", color=NAVY)

    ax1.set_xticks(x)
    ax1.set_xticklabels(lentes, fontsize=9.0, color=NAVY)
    ax1.set_ylim(0, 58)
    ax1.set_ylabel("Redução acumulada na DLSP em 2036 vs. Inércia (p.p.)", fontsize=9.2, fontweight="semibold", color=NAVY)
    ax1.set_title("A. Auditoria de A3 (Renúncias): Real vs. Viés de 'Selic Mágica'", fontsize=10.5, fontweight="bold", color=NAVY, loc="left", pad=12)
    ax1.legend(frameon=True, facecolor="white", edgecolor="#e2e8f0", fontsize=7.9, loc="upper left")
    ax1.grid(axis="y")
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    # --- PAINEL B: Placar Real Sem Vies (EMP_PURA & HET_PURA) — DBGG 2036 vs Renda 40% ---
    cen_ids = ["C0", "P_ORT", "P_HET_MAT", "P_CONV_V2"]
    cen_lbls = [
        "C0. Inércia\n(Fed 4,75%)",
        "P_ORT. Pacto\nOrtodoxo-Fiscal",
        "P_HET_MAT.\nHeterodoxo (A8+A9)",
        "P_CONV_V2.\nConvergente Material"
    ]
    emp_sub = df[(df["lente_v2"] == "EMP_PURA") & (df["cenario_id"].isin(cen_ids))].set_index("cenario_id").loc[cen_ids]
    het_sub = df[(df["lente_v2"] == "HET_PURA") & (df["cenario_id"].isin(cen_ids))].set_index("cenario_id").loc[cen_ids]

    y = np.arange(len(cen_ids))
    h = 0.34

    # Plotar DBGG 2036 (esquerda) e anotar PIB + Renda 40% à direita de cada barra!
    b_emp = ax2.barh(y - h/2, emp_sub["DBGG_2036_med"], height=h, color=NAVY, alpha=0.90, label="DBGG 2036 — EMP_PURA (sem mágica Selic)")
    b_het = ax2.barh(y + h/2, het_sub["DBGG_2036_med"], height=h, color=TEAL, alpha=0.90, label="DBGG 2036 — HET_PURA (sem contaminação NK)")

    ax2.axvline(83.70, color=RED, linestyle="--", linewidth=1.3, zorder=3)
    ax2.text(83.70, -0.58, "DBGG 2026* (83,7%)", ha="center", va="bottom", fontsize=8.1, fontweight="bold", color=RED, bbox=dict(boxstyle="round,pad=0.2", facecolor="#fef2f2", edgecolor="#fca5a5", lw=0.8))

    for i, cid in enumerate(cen_ids):
        ve = emp_sub.loc[cid, "DBGG_2036_med"]
        pe = emp_sub.loc[cid, "PIB_2036_vs_Inercia_med_pct"]
        re = emp_sub.loc[cid, "Renda40_2036_vs_Inercia_med_pct"]
        vh = het_sub.loc[cid, "DBGG_2036_med"]
        ph = het_sub.loc[cid, "PIB_2036_vs_Inercia_med_pct"]
        rh = het_sub.loc[cid, "Renda40_2036_vs_Inercia_med_pct"]

        txt_e = f"{ve:.1f}%" if cid == "C0" else f"{ve:.1f}%  |  PIB {pe:+.1f}% · R40 {re:+.1f}%"
        txt_h = f"{vh:.1f}%" if cid == "C0" else f"{vh:.1f}%  |  PIB {ph:+.1f}% · R40 {rh:+.1f}%"
        ax2.text(ve + 1.5, y[i] - h/2, txt_e, va="center", ha="left", fontsize=8.0, fontweight="bold" if cid in ("P_CONV_V2", "P_HET_MAT") else "normal", color=NAVY)
        ax2.text(vh + 1.5, y[i] + h/2, txt_h, va="center", ha="left", fontsize=8.0, fontweight="bold" if cid in ("P_CONV_V2", "P_HET_MAT") else "normal", color=TEAL)

    ax2.set_yticks(y)
    ax2.set_yticklabels(cen_lbls, fontsize=8.9, color=NAVY)
    ax2.set_ylim(3.55, -0.88)
    ax2.set_xlim(0, 178)
    ax2.set_xlabel("DBGG Projetada em 2036 (% PIB) + Ganhos Reais de PIB e Renda 40%", fontsize=9.2, fontweight="semibold", color=NAVY)
    ax2.set_title("B. Placar Real Sem Mágica (v2): Dívida Bruta, PIB e Renda da Base", fontsize=10.5, fontweight="bold", color=NAVY, loc="left", pad=26)
    ax2.legend(frameon=False, fontsize=8.1, loc="upper center", bbox_to_anchor=(0.48, 1.068), ncol=2)
    ax2.grid(axis="x")
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)

    fig.suptitle(
        "Estudo 11 v2 — O Que Muda Quando Removemos o Viés Mainstream das Simulações (10.000 MC sob Fed 4,75%)",
        fontsize=14.0, fontweight="bold", color=NAVY, x=0.04, ha="left", y=0.965
    )
    fig.text(
        0.04, 0.912,
        "Sem o bônus mágico de superávit derrubando a Selic, o Pacto Heterodoxo-Estrutural (A1+A2+A3+A8+A9) empata em DBGG com o Ortodoxo entregando 3,1x mais PIB; o Pacto Convergente estabiliza em 81%–85%.",
        fontsize=9.1, color="#475569", ha="left"
    )
    fig.text(
        0.04, -0.025,
        "Fonte: Estudo 11 v2 (Bloco E3, SEED = 202512, 300.000 trajetórias MC, erro contábil max 1,14e-13). Nota: na EMP_PURA, DLSP 2036 fica em 85,9% (P_ORT), 88,9% (P_HET_MAT) e 78,2% (P_CONV_V2).",
        fontsize=8.0, color="#64748b", ha="left"
    )
    save_fig(fig, "fig6_auditoria_v1_vs_v2_sem_vies")


if __name__ == "__main__":
    gerar_fig5()
    gerar_fig6()
    print("Figuras v2 (fig5 e fig6) geradas com sucesso.")
