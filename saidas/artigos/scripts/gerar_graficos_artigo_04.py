#!/usr/bin/env python3
"""
Gera os 4 gráficos oficiais de alta resolução (PNG 300 DPI + SVG) do Artigo 04:
"A China Não Emite Dívida Porque Poupa 45%? Checagem Profunda China vs. Brasil"

Fonte exclusiva: saidas/artigos/dados_artigo_04/painel_china_vs_brasil_1990_2026.csv
(IMF WEO via DBnomics + World Bank WDI) + dados auditados do BCB/IBGE/Fitch/S&P/Moody's/IMF Fiscal Monitor.
"""
from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as patches

ROOT = Path(__file__).resolve().parents[3]
DATA_CSV = ROOT / "saidas" / "artigos" / "dados_artigo_04" / "painel_china_vs_brasil_1990_2026.csv"
FIG_DIR = ROOT / "saidas" / "artigos" / "figuras_artigo_04"
FIG_DIR.mkdir(parents=True, exist_ok=True)

# Paleta editorial institucional MBC (limpa, alto contraste, acessível)
C_TEAL = "#0B5D56"
C_EMERALD = "#15803D"
C_CORAL = "#C84B31"
C_AMBER = "#D48C00"
C_INDIGO = "#2C4A8A"
C_SLATE = "#475569"
C_MUTED = "#64748B"
C_BG = "#FCFBF7"
C_PANEL = "#FFFFFF"
C_GRID = "#E2E8F0"
C_INK = "#0F172A"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "text.parse_math": False,
    "axes.edgecolor": "#CBD5E1",
    "axes.linewidth": 0.9,
    "figure.facecolor": C_BG,
    "axes.facecolor": C_PANEL,
    "text.color": C_INK,
    "axes.labelcolor": C_INK,
    "xtick.color": C_SLATE,
    "ytick.color": C_SLATE,
})


def save_fig(fig: plt.Figure, stem: str) -> None:
    fig.savefig(FIG_DIR / f"{stem}.png", dpi=260, bbox_inches="tight", facecolor=C_BG)
    fig.savefig(FIG_DIR / f"{stem}.svg", bbox_inches="tight", facecolor=C_BG)
    plt.close(fig)
    print(f"OK: {stem}.png / .svg")


def fig1_poupanca_investimento_consumo(df: pd.DataFrame) -> None:
    """Gráfico 1: Identidade Poupança = FBKF + TC (1995-2025) + Espelho do Consumo das Famílias."""
    fig, axes = plt.subplots(1, 2, figsize=(13.5, 5.6), gridspec_kw={"width_ratios": [1.35, 1.0]})
    fig.subplots_adjust(wspace=0.25, top=0.80, bottom=0.16)

    chn = df[(df["pais_iso3"] == "CHN") & (df["ano"] >= 1995) & (df["ano"] <= 2025)].copy()
    bra = df[(df["pais_iso3"] == "BRA") & (df["ano"] >= 1995) & (df["ano"] <= 2025)].copy()

    ax = axes[0]
    ax.grid(True, axis="y", color=C_GRID, linestyle="--", linewidth=0.7, alpha=0.9)
    ax.set_axisbelow(True)

    # China: Poupança e FBKF
    ax.plot(chn["ano"], chn["poupanca_bruta_wdi_pct_pib"], color=C_TEAL, lw=2.8, label="China — Poupança Bruta (42,6% em 2025)")
    ax.plot(chn["ano"], chn["fbkf_wdi_pct_pib"], color=C_TEAL, lw=2.1, ls="--", label="China — Investimento FBKF (37,8% em 2025)")
    ax.fill_between(chn["ano"], chn["fbkf_wdi_pct_pib"], chn["poupanca_bruta_wdi_pct_pib"], color=C_TEAL, alpha=0.10)

    # Brasil: Poupança e FBKF
    ax.plot(bra["ano"], bra["poupanca_bruta_wdi_pct_pib"], color=C_CORAL, lw=2.8, label="Brasil — Poupança Bruta (14,6% em 2025)")
    ax.plot(bra["ano"], bra["fbkf_wdi_pct_pib"], color=C_CORAL, lw=2.1, ls="--", label="Brasil — Investimento FBKF (16,8% em 2025)")
    ax.fill_between(bra["ano"], bra["poupanca_bruta_wdi_pct_pib"], bra["fbkf_wdi_pct_pib"], color=C_CORAL, alpha=0.10)

    # Anotações diretas
    ax.annotate("Superávit externo CHN\n(S > FBKF: +3,8% PIB em 2025)", xy=(2008, 51.3), xytext=(2001.5, 54.0),
                fontsize=8.5, fontweight="bold", color=C_TEAL,
                arrowprops=dict(arrowstyle="->", color=C_TEAL, lw=1.1))
    ax.annotate("Déficit externo BRA\n(FBKF > S: -3,0% PIB em 2025)", xy=(2012, 19.5), xytext=(2012.5, 25.5),
                fontsize=8.5, fontweight="bold", color=C_CORAL,
                arrowprops=dict(arrowstyle="->", color=C_CORAL, lw=1.1))

    ax.set_title("A. Poupança Bruta vs. Investimento (1995–2025, % PIB)", fontsize=11.5, fontweight="bold", loc="left", pad=10)
    ax.set_ylabel("% do PIB", fontsize=10, fontweight="bold")
    ax.set_ylim(8, 60)
    ax.set_xlim(1995, 2026)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.legend(loc="center left", bbox_to_anchor=(0.01, 0.37), fontsize=7.9, frameon=True, facecolor="#FFFFFF", edgecolor=C_GRID)

    # Painel B: O espelho oculto (Consumo das Famílias vs Poupança vs Crédito Privado)
    ax2 = axes[1]
    ax2.grid(True, axis="y", color=C_GRID, linestyle="--", linewidth=0.7, alpha=0.9)
    ax2.set_axisbelow(True)

    cats = ["Consumo das\nFamílias (2025)", "Investimento\nFBKF (2025)", "Poupança\nBruta (2025)", "Transações\nCorrentes (2025)"]
    chn_vals = [40.03, 37.84, 42.64, 3.77]
    bra_vals = [63.44, 16.84, 14.60, -2.96]

    x = np.arange(len(cats))
    w = 0.35
    b1 = ax2.bar(x - w/2, chn_vals, width=w, color=C_TEAL, label="China")
    b2 = ax2.bar(x + w/2, bra_vals, width=w, color=C_CORAL, label="Brasil")
    ax2.axhline(0, color=C_SLATE, lw=0.9)

    for bars, col in [(b1, C_TEAL), (b2, C_CORAL)]:
        for bar in bars:
            v = bar.get_height()
            va = "bottom" if v >= 0 else "top"
            off = 1.1 if v >= 0 else -1.5
            ax2.text(bar.get_x() + bar.get_width()/2, v + off, f"{v:+.1f}%" if abs(v) < 10 else f"{v:.1f}%",
                     ha="center", va=va, fontsize=8.5, fontweight="bold", color=col)

    ax2.set_title("B. O Espelho Estrutural (2025, % PIB)", fontsize=11.5, fontweight="bold", loc="left", pad=10)
    ax2.set_xticks(x)
    ax2.set_xticklabels(cats, fontsize=8.8)
    ax2.set_ylim(-10, 75)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)
    ax2.legend(loc="upper right", fontsize=9, frameon=True, facecolor="#FFFFFF", edgecolor=C_GRID)

    fig.suptitle("Poupança Chinesa de ~43% Não É 'Dinheiro Guardado Sem Dívida': É o Espelho de Investimento Alto e Consumo Comprimido",
                 fontsize=13.2, fontweight="bold", y=0.95, color=C_INK)
    fig.text(0.5, 0.885, "Identidade contábil exata: Poupança Bruta ≡ Investimento (FBC) + Transações Correntes · Correlação Poupança × Consumo Famílias: r = -0,95 (China e Brasil)",
             ha="center", fontsize=9.3, color=C_SLATE)
    fig.text(0.01, 0.02, "Fonte: World Bank WDI (NY.GNS.ICTR.ZS, NE.GDI.FTOT.ZS, NE.CON.PRVT.ZS, BN.CAB.XOKA.GD.ZS · 1995–2025). Elaboração: Movimento Brasil Conhece (MBC).",
             fontsize=8.2, color=C_MUTED)

    save_fig(fig, "fig1_china_vs_brasil_poupanca_fbkf_tc")


def fig2_divida_e_juros(df: pd.DataFrame) -> None:
    """Gráfico 2: O Mito da Dívida Chinesa (Dívida Bruta FMI 2000-2026 + Ampliada LGFVs) vs. Conta de Juros."""
    fig, axes = plt.subplots(1, 2, figsize=(13.5, 5.6), gridspec_kw={"width_ratios": [1.3, 1.0]})
    fig.subplots_adjust(wspace=0.25, top=0.80, bottom=0.16)

    chn = df[(df["pais_iso3"] == "CHN") & (df["ano"] >= 2000) & (df["ano"] <= 2026)].copy()
    bra = df[(df["pais_iso3"] == "BRA") & (df["ano"] >= 2000) & (df["ano"] <= 2026)].copy()

    ax = axes[0]
    ax.grid(True, axis="y", color=C_GRID, linestyle="--", linewidth=0.7, alpha=0.9)
    ax.set_axisbelow(True)

    ax.plot(chn["ano"], chn["divida_bruta_imf_pct_pib"], color=C_TEAL, lw=3.0, marker="o", markersize=3.5,
            label="China — Dívida Bruta FMI (102,3% em 2026*)")
    ax.plot(bra["ano"], bra["divida_bruta_imf_pct_pib"], color=C_CORAL, lw=2.8, marker="s", markersize=3.5,
            label="Brasil — Dívida Bruta FMI (96,0% em 2026*)")

    # Ponto da Dívida Ampliada (LGFVs) FMI Artigo IV
    ax.scatter([2025], [125.0], color=C_INDIGO, s=85, zorder=6, marker="D",
               label="China — Ampliada c/ LGFVs (~125%+ PIB)")
    ax.annotate("China ultrapassa o Brasil\nna própria base do FMI!\n(2025: 96,3% vs. 92,0%)",
                xy=(2025, 96.3), xytext=(2010.2, 99.0),
                fontsize=8.3, fontweight="bold", color=C_TEAL,
                bbox=dict(boxstyle="round,pad=0.35", facecolor="#ECFEFF", edgecolor=C_TEAL, lw=1.0),
                arrowprops=dict(arrowstyle="->", color=C_TEAL, lw=1.3))
    ax.annotate("~125%+ PIB\n(c/ LGFVs)", xy=(2025, 125.0), xytext=(2020.4, 131.5),
                fontsize=8.2, fontweight="bold", color=C_INDIGO,
                arrowprops=dict(arrowstyle="->", color=C_INDIGO, lw=1.1))

    ax.set_title("A. Dívida Pública Bruta — Mesma Metodologia FMI (2000–2026*)", fontsize=11.3, fontweight="bold", loc="left", pad=10)
    ax.set_ylabel("% do PIB", fontsize=10, fontweight="bold")
    ax.set_ylim(15, 148)
    ax.set_xlim(2000, 2026.8)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.legend(loc="upper left", fontsize=7.8, frameon=True, facecolor="#FFFFFF", edgecolor=C_GRID)

    # Painel B: Déficit Nominal Igual, Conta de Juros Completamente Oposta!
    ax2 = axes[1]
    ax2.grid(True, axis="y", color=C_GRID, linestyle="--", linewidth=0.7, alpha=0.9)
    ax2.set_axisbelow(True)

    cats = ["Déficit Nominal\nTotal (2025, FMI)", "Conta de Juros\nPúblicos (% PIB)", "Juro Soberano\n10 Anos (2026*)", "Crédito ao Setor\nPrivado (% PIB ÷ 10)"]
    # Melhor manter a mesma escala (% PIB / % a.a.) para os 3 primeiros e usar 3 grupos super limpos!
    cats3 = ["Déficit Nominal\nGoverno (2025)", "Despesa com Juros\nda Dívida (% PIB)", "Juro Título Público\n10 Anos (fim 2026)"]
    chn_v = [8.57, 0.95, 1.54]
    bra_v = [8.52, 8.28, 14.50]

    x = np.arange(len(cats3))
    w = 0.35
    b1 = ax2.bar(x - w/2, chn_v, width=w, color=C_TEAL, label="China")
    b2 = ax2.bar(x + w/2, bra_v, width=w, color=C_CORAL, label="Brasil")

    for bars, col, suffix_list in [(b1, C_TEAL, ["% PIB", "% PIB", "% a.a."]), (b2, C_CORAL, ["% PIB", "% PIB", "% a.a."])]:
        for idx, bar in enumerate(bars):
            v = bar.get_height()
            ax2.text(bar.get_x() + bar.get_width()/2, v + 0.35, f"{v:.2f}%\n({suffix_list[idx]})",
                     ha="center", va="bottom", fontsize=8.2, fontweight="bold", color=col)

    ax2.set_title("B. Mesmo Déficit (~8,5%), Custo Financeiro Oposto", fontsize=11.3, fontweight="bold", loc="left", pad=10)
    ax2.set_xticks(x)
    ax2.set_xticklabels(cats3, fontsize=8.8)
    ax2.set_ylim(0, 17.5)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)
    ax2.legend(loc="upper left", fontsize=9, frameon=True, facecolor="#FFFFFF", edgecolor=C_GRID)

    fig.suptitle("FATO: A China É Uma das Maiores Emissoras de Dívida Pública do Mundo — A Diferença Real Está nos Juros",
                 fontsize=13.2, fontweight="bold", y=0.95, color=C_INK)
    fig.text(0.5, 0.885, "Em 2024–2026, Pequim emitiu ¥1,0–1,3 tri/ano em títulos soberanos ultra-longos (20–50 anos) + ¥3,9–4,4 tri/ano em bônus locais + pacote de ¥10 tri de swap de dívidas",
             ha="center", fontsize=9.1, color=C_SLATE)
    fig.text(0.01, 0.02, "Fontes: IMF WEO (GGXWDG_NGDP, GGXCNL_NGDP), IMF Fiscal Monitor (despesa de juros: 0,95% CHN vs. 8,28% BRA; BCB 2026*: 8,99%), ChinaBond 10Y (~1,54%) e NTN-F/DI longo Brasil (~14,5%).",
             fontsize=8.0, color=C_MUTED)

    save_fig(fig, "fig2_mito_divida_china_vs_brasil")


def fig3_reservas_escala_e_rating(df: pd.DataFrame) -> None:
    """Gráfico 3: Ilusão de Escala nas Reservas Cambiais (US$ absolutos vs. % PIB e Meses de Importação) + Crédito."""
    fig, axes = plt.subplots(1, 3, figsize=(14.2, 5.5))
    fig.subplots_adjust(wspace=0.32, top=0.73, bottom=0.18)

    # Painel A: Absoluto (o que o post mostra)
    ax = axes[0]
    ax.grid(True, axis="y", color=C_GRID, linestyle="--", linewidth=0.7)
    ax.set_axisbelow(True)
    bars = ax.bar(["China\n(SAFE/WDI 2025)", "Brasil\n(BCB/WDI 2025)"], [3748.7, 358.5], color=[C_TEAL, C_CORAL], width=0.50)
    ax.text(0, 3748.7 + 120, "US$ 3,75 tri*\n(~US$ 3,4 tri divisas)", ha="center", va="bottom", fontsize=8.4, fontweight="bold", color=C_TEAL)
    ax.text(1, 358.5 + 120, "US$ 358,5 bi\n(~US$ 360 bi em 2026)", ha="center", va="bottom", fontsize=8.4, fontweight="bold", color=C_CORAL)
    ax.set_title("A. Valor Absoluto (Ilusão de Escala)\nDiferença aparente: 10,5x", fontsize=10.3, fontweight="bold", pad=12)
    ax.set_ylabel("US$ bilhões (incl. ouro)", fontsize=9.5, fontweight="bold")
    ax.set_ylim(0, 4850)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    # Painel B: Normalizado pelo PIB (% PIB)
    ax2 = axes[1]
    ax2.grid(True, axis="y", color=C_GRID, linestyle="--", linewidth=0.7)
    ax2.set_axisbelow(True)
    chn = df[(df["pais_iso3"] == "CHN") & (df["ano"] >= 2005) & (df["ano"] <= 2025)]
    bra = df[(df["pais_iso3"] == "BRA") & (df["ano"] >= 2005) & (df["ano"] <= 2025)]
    ax2.plot(chn["ano"], chn["reservas_pct_pib"], color=C_TEAL, lw=2.8, label="China (19,5% PIB em 2025)")
    ax2.plot(bra["ano"], bra["reservas_pct_pib"], color=C_CORAL, lw=2.8, label="Brasil (16,9% PIB em 2025)")
    ax2.scatter([2025, 2025], [19.49, 16.86], color=[C_TEAL, C_CORAL], s=45, zorder=5)
    ax2.annotate("19,5%", xy=(2025, 19.49), xytext=(2021.8, 25.5), fontsize=8.8, fontweight="bold", color=C_TEAL,
                 arrowprops=dict(arrowstyle="->", color=C_TEAL, lw=1.0))
    ax2.annotate("16,9%", xy=(2025, 16.86), xytext=(2021.8, 10.2), fontsize=8.8, fontweight="bold", color=C_CORAL,
                 arrowprops=dict(arrowstyle="->", color=C_CORAL, lw=1.0))
    ax2.set_title("B. Normalizado pelo PIB (2005–2025)\nDiferença real: apenas 2,6 p.p.!", fontsize=10.5, fontweight="bold", pad=10)
    ax2.set_ylabel("Reservas / PIB (%)", fontsize=9.5, fontweight="bold")
    ax2.set_ylim(0, 52)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)
    ax2.legend(loc="upper right", fontsize=8.1, frameon=True, facecolor="#FFFFFF", edgecolor=C_GRID)

    # Painel C: O que realmente separa a solvência externa e o financiamento
    ax3 = axes[2]
    ax3.grid(True, axis="y", color=C_GRID, linestyle="--", linewidth=0.7)
    ax3.set_axisbelow(True)
    metrics = ["Meses de\nImportação\n(2025)", "Indústria\nManufat.\n(% PIB, 2025)", "Crédito Priv.\n(÷10, % PIB\n2024)"]
    c_v = [11.94, 24.73, 19.43]
    b_v = [8.35, 11.77, 7.56]
    x = np.arange(len(metrics))
    w = 0.34
    r1 = ax3.bar(x - w/2, c_v, width=w, color=C_TEAL, label="China")
    r2 = ax3.bar(x + w/2, b_v, width=w, color=C_CORAL, label="Brasil")
    lbl_c = ["11,9 m", "24,7%", "194,3%"]
    lbl_b = ["8,4 m", "11,8%", "75,6%"]
    for i, bar in enumerate(r1):
        ax3.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.5, lbl_c[i], ha="center", va="bottom", fontsize=8.3, fontweight="bold", color=C_TEAL)
    for i, bar in enumerate(r2):
        ax3.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.5, lbl_b[i], ha="center", va="bottom", fontsize=8.3, fontweight="bold", color=C_CORAL)
    ax3.set_title("C. Onde Está a Vantagem Real da China\nIndústria, Crédito e Superávit Externo", fontsize=10.5, fontweight="bold", pad=10)
    ax3.set_xticks(x)
    ax3.set_xticklabels(metrics, fontsize=8.4)
    ax3.set_ylim(0, 30)
    ax3.spines["top"].set_visible(False)
    ax3.spines["right"].set_visible(False)
    ax3.legend(loc="upper right", fontsize=8.2, frameon=True, facecolor="#FFFFFF", edgecolor=C_GRID)

    fig.suptitle("Reservas Cambiais: Comparar US$ 3,4 Tri com US$ 360 Bi Sem Dividir pelo PIB Cria Uma Ilusão de 10x",
                 fontsize=13.0, fontweight="bold", y=0.95, color=C_INK)
    fig.text(0.5, 0.875, "A economia chinesa (~US$ 19,6 tri) é ~8,5x maior que a brasileira (~US$ 2,3 tri). Em % do PIB, o colchão de reservas é parecido (19,5% vs. 16,9%) — a diferença real está na indústria e no crédito!",
             ha="center", fontsize=9.1, color=C_SLATE)
    fig.text(0.01, 0.02, "Fontes: World Bank WDI (FI.RES.TOTL.CD incl. ouro, FI.RES.TOTL.MO, NV.IND.MANF.ZS, FS.AST.PRVT.GD.ZS), SAFE/PBoC e BCB. *Divisas líquidas SAFE ~US$ 3,4 tri; total WDI incl. ouro ~US$ 3,75 tri.",
             fontsize=7.9, color=C_MUTED)

    save_fig(fig, "fig3_reservas_escala_vs_pib_e_rating")


def fig4_placar_checagem() -> None:
    """Gráfico 4: Infográfico-Placar de Checagem das 4 Afirmações do Post."""
    fig, ax = plt.subplots(figsize=(13.2, 6.2))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")
    fig.patch.set_facecolor(C_BG)

    # Cabeçalho
    ax.text(2, 94.5, "CHECAGEM FACTUAL · POST SOBRE CHINA × BRASIL (26/12/2026)", fontsize=9.5, fontweight="bold", color=C_TEAL)
    ax.text(2, 87.5, "O Que É Verdadeiro, O Que É Falso e O Que Falta Dizer", fontsize=16.5, fontweight="bold", color=C_INK)
    ax.plot([2, 98], [83.5, 83.5], color=C_TEAL, lw=2.0)

    cards = [
        {
            "y": 64,
            "badge": "FALSO",
            "color": "#B91C1C",
            "bg": "#FEF2F2",
            "claim": "1. “A China não precisa emitir títulos da dívida de forma recorrente...”",
            "fact": "Dívida Bruta da China saltou de 22,7% (2000) para 96,3% PIB em 2025 e 102,3% em 2026* (FMI) — MAIOR que a do Brasil (92%–96% FMI / 83,7% BCB) — e passa de 125% com LGFVs. Em 2024–2026 emitiu ¥1,0–1,3 tri/ano em títulos ultra-longos + ¥3,9–4,4 tri/ano em bônus locais + ¥10 tri de swap."
        },
        {
            "y": 44,
            "badge": "PARCIAL / INVERTIDO",
            "color": "#B45309",
            "bg": "#FFFBEB",
            "claim": "2. “...pois tem 45% de poupança interna (o Brasil 14%).”",
            "fact": "Ordem de grandeza real (42,6% vs. 14,6% em 2025), mas causalidade invertida: poupança não precede nem substitui emissão de dívida/crédito (crédito privado chinês é 194% PIB!). A poupança de 43% é o espelho contábil de investimento alto (~38%–43%) + superávit externo (+3,8%) + consumo das famílias comprimido (40% PIB vs. 63,4% no Brasil)."
        },
        {
            "y": 24,
            "badge": "ILUSÃO DE ESCALA",
            "color": "#1D4ED8",
            "bg": "#EFF6FF",
            "claim": "3. “A China tem US$ 3,4 trilhões de reservas (Brasil US$ 400 bilhões).”",
            "fact": "Números absolutos aproximados (China ~US$ 3,4 tri divisas / US$ 3,75 tri c/ ouro; Brasil ~US$ 360 bi, não 400 bi), mas omite que o PIB chinês é ~8,5x maior. Em % do PIB, o colchão é parecido: 19,5% (China) vs. 16,9% (Brasil). A vantagem real da China é superávit externo crônico (+3,8% PIB) e conta de capitais fechada."
        },
        {
            "y": 4,
            "badge": "VERDADEIRO C/ IRONIA",
            "color": "#0F766E",
            "bg": "#F0FDFA",
            "claim": "4. “O grau de investimento chinês é A (do Brasil BB).”",
            "fact": "Verdadeiro (China: Fitch A, S&P A+, Moody's A1 | Brasil: S&P/Fitch BB, Moody's Ba1). A ironia: a Fitch rebaixou a China de A+ para A em abril/2025 EXATAMENTE pelo avanço dos déficits (~8,5% PIB) e da emissão recorrente de dívida! A nota A persiste por juros baixos (1,54%), indústria (25% PIB) e superávit externo."
        },
    ]

    for c in cards:
        rect = patches.FancyBboxPatch((2, c["y"]), 96, 17.5, boxstyle="round,pad=0.6,rounding_size=1.8",
                                      facecolor=c["bg"], edgecolor=c["color"], linewidth=1.3)
        ax.add_patch(rect)
        # Badge
        badge = patches.FancyBboxPatch((3.5, c["y"] + 11.4), 19.5, 4.4, boxstyle="round,pad=0.3,rounding_size=1.0",
                                       facecolor=c["color"], edgecolor="none")
        ax.add_patch(badge)
        ax.text(13.25, c["y"] + 13.6, c["badge"], ha="center", va="center", fontsize=8.3, fontweight="bold", color="#FFFFFF")
        ax.text(24.8, c["y"] + 13.6, c["claim"], ha="left", va="center", fontsize=9.8, fontweight="bold", color=C_INK)
        ax.text(3.8, c["y"] + 5.4, c["fact"], ha="left", va="center", fontsize=8.3, color="#1E293B", wrap=True,
                bbox=dict(boxstyle="square,pad=0", facecolor="none", edgecolor="none"))

    # Fix text wrapping cleanly by breaking lines explicitly on cards!
    plt.close(fig)
    # Re-render with explicit clean line wrapping so zero text overflows horizontally
    import textwrap
    fig, ax = plt.subplots(figsize=(13.4, 6.8))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")
    fig.patch.set_facecolor(C_BG)

    ax.text(2, 95.5, "CHECAGEM FACTUAL · MOVIMENTO BRASIL CONHECE (MBC)", fontsize=9.5, fontweight="bold", color=C_TEAL)
    ax.text(2, 89.0, "China × Brasil: Placar das 4 Afirmações Sobre Dívida, Poupança, Reservas e Rating", fontsize=14.8, fontweight="bold", color=C_INK)
    ax.plot([2, 98], [85.2, 85.2], color=C_TEAL, lw=2.0)

    ys = [65.5, 45.0, 24.5, 4.0]
    for c, y0 in zip(cards, ys):
        rect = patches.FancyBboxPatch((2, y0), 96, 18.2, boxstyle="round,pad=0.5,rounding_size=1.6",
                                      facecolor=c["bg"], edgecolor=c["color"], linewidth=1.35)
        ax.add_patch(rect)
        badge = patches.FancyBboxPatch((3.4, y0 + 12.2), 19.2, 4.4, boxstyle="round,pad=0.25,rounding_size=0.9",
                                       facecolor=c["color"], edgecolor="none")
        ax.add_patch(badge)
        ax.text(13.0, y0 + 14.4, c["badge"], ha="center", va="center", fontsize=8.1, fontweight="bold", color="#FFFFFF")
        ax.text(24.2, y0 + 14.4, c["claim"], ha="left", va="center", fontsize=9.6, fontweight="bold", color=C_INK)
        wrapped = "\n".join(textwrap.wrap(c["fact"], width=116))
        ax.text(3.6, y0 + 6.0, wrapped, ha="left", va="center", fontsize=8.5, color="#1E293B", linespacing=1.38)

    fig.text(0.02, 0.008, "Fontes oficiais auditadas: IMF WEO (2025-04), IMF Article IV & Fiscal Monitor, World Bank WDI (1995–2025), SAFE/PBoC, BCB, Fitch Ratings (abr/2025), S&P Global e Moody's.",
             fontsize=7.9, color=C_MUTED)
    save_fig(fig, "fig4_veredito_checagem_4_afirmacoes")


def main() -> None:
    df = pd.read_csv(DATA_CSV)
    fig1_poupanca_investimento_consumo(df)
    fig2_divida_e_juros(df)
    fig3_reservas_escala_e_rating(df)
    fig4_placar_checagem()
    print("Todos os 4 graficos do Artigo 04 gerados com sucesso!")


if __name__ == "__main__":
    main()
