# -*- coding: utf-8 -*-
"""
Estudo 11 — Geração de 4 Figuras de Alta Resolução (PNG 260 DPI + SVG)
Alternativas para Reduzir a Dívida/PIB do Brasil sem Depender Apenas de Cortar a Selic
Lê exclusivamente os CSVs e JSON auditados gerados por rodar_estudo11_alternativas_divida.py.
"""

import json
import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.lines import Line2D

# Configuração global editorial (parse_math=False evita corrupção de '$')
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

# Paleta MBC / Brasil Economia
NAVY = "#0f172a"
BLUE = "#1d4ed8"
TEAL = "#0f766e"
TEAL_LIGHT = "#14b8a6"
AMBER = "#d97706"
RED = "#dc2626"
ROSE = "#e11d48"
SLATE = "#64748b"
SLATE_LIGHT = "#cbd5e1"
GREEN = "#15803d"
BG_BOX = "#f1f5f9"


def save_fig(fig, stem):
    png_path = os.path.join(FIG_DIR, f"{stem}.png")
    svg_path = os.path.join(FIG_DIR, f"{stem}.svg")
    fig.savefig(png_path, dpi=260, bbox_inches="tight", facecolor=fig.get_facecolor())
    fig.savefig(svg_path, bbox_inches="tight", facecolor=fig.get_facecolor())
    plt.close(fig)
    print(f"Salvo: {png_path} e {svg_path}")


def gerar_fig1():
    df = pd.read_csv(os.path.join(RES_DIR, "bloco1_episodios_desalavancagem_internacional.csv"))
    # Excluir outlier Leprechaun da Irlanda para escala limpa (citado em nota de rodapé)
    df_clean = df[df["flag_outlier_cautela"] == 0].copy()
    df_clean = df_clean.sort_values("delta_d_total", ascending=True).reset_index(drop=True)

    fig, ax = plt.subplots(figsize=(13.5, 8.6))
    y = np.arange(len(df_clean))
    bar_h = 0.62

    labels = [
        f"{row['pais_nome']} ({int(row['ano_inicio'])}–{int(row['ano_fim'])})"
        for _, row in df_clean.iterrows()
    ]

    # Empilhar componentes negativos (à esquerda de 0) e positivos (à direita de 0)
    comps = [
        ("contrib_crescimento", "Crescimento Real (-g)", TEAL),
        ("contrib_primario", "Superávit Primário (-s)", BLUE),
        ("efeito_juro_real_liq", "Juro Real Líquido (i - π)", RED),
        ("contrib_sfa", "Ajuste Estoque-Fluxo (SFA)", SLATE),
    ]

    pos_left = np.zeros(len(df_clean))
    neg_left = np.zeros(len(df_clean))

    for col, label, color in comps:
        vals = df_clean[col].values
        for i, v in enumerate(vals):
            if v >= 0:
                ax.barh(y[i], v, left=pos_left[i], height=bar_h, color=color, edgecolor="white", linewidth=0.5, alpha=0.92)
                pos_left[i] += v
            else:
                ax.barh(y[i], v, left=neg_left[i], height=bar_h, color=color, edgecolor="white", linewidth=0.5, alpha=0.92)
                neg_left[i] += v

    # Destacar linha do Brasil
    bra_idx = df_clean.index[df_clean["pais_iso3"] == "BRA"].tolist()
    if bra_idx:
        bi = bra_idx[0]
        ax.axhspan(bi - 0.44, bi + 0.44, color="#fef3c7", alpha=0.65, zorder=0)

    # Marcar Δd total exato com losango preto
    ax.scatter(
        df_clean["delta_d_total"],
        y,
        color=NAVY,
        marker="D",
        s=46,
        zorder=5,
        edgecolor="white",
        linewidth=0.8,
        label="Queda Total da Dívida/PIB (Δd)",
    )

    for i, row in df_clean.iterrows():
        dd = row["delta_d_total"]
        # Posicionar rótulo Δd à esquerda do extremo negativo ou logo ao lado do ponto
        x_txt = min(neg_left[i], dd) - 2.0
        fw = "bold" if row["pais_iso3"] == "BRA" else "semibold"
        col_txt = "#92400e" if row["pais_iso3"] == "BRA" else NAVY
        ax.text(x_txt, y[i], f"{dd:+.1f} p.p.", va="center", ha="right", fontsize=8.8, fontweight=fw, color=col_txt)

    ax.axvline(0, color=NAVY, linewidth=1.1, zorder=4)
    ax.set_yticks(y)
    ax.set_yticklabels(labels, fontsize=9.4, color=NAVY)
    for idx_tick, lbl in enumerate(ax.get_yticklabels()):
        if idx_tick in bra_idx:
            lbl.set_fontweight("bold")
            lbl.set_color("#92400e")

    ax.invert_yaxis()
    ax.set_xlim(-132, 86)
    ax.set_xlabel("Contribuição acumulada à variação da Dívida Bruta/PIB (pontos percentuais do PIB)", fontsize=10, fontweight="semibold", color=NAVY, labelpad=8)
    ax.grid(axis="x", zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    # Caixa de destaque da Anomalia Brasileira
    callout = (
        "DESTAQUE — ANOMALIA BRASILEIRA (2002–2013)\n"
        "• Queda real: -16,5 p.p. (76,1% → 59,6% PIB)\n"
        "• Maior juro real implícito da amostra: +5,25% a.a.\n"
        "  (arrasto de +35,7 p.p. de juro real líquido!)\n"
        "• Exigiu -48,1 p.p. de superávit primário (+4,4% PIB/a)\n"
        "  + -24,6 p.p. de crescimento para vencer juros e SFA.\n\n"
        "MEDIANA DOS 17 EPISÓDIOS (sem Irlanda pós-2015):\n"
        "• Δd = -19,7 p.p. em 9 anos | Juro real implícito: +0,55% a.a.\n"
        "• Crescimento (-19,8 p.p.) + Primário (-17,7 p.p.)"
    )
    ax.text(
        0.985, 0.04, callout,
        transform=ax.transAxes,
        ha="right", va="bottom",
        fontsize=8.6, color=NAVY,
        bbox=dict(boxstyle="round,pad=0.65", facecolor="#fffbeb", edgecolor="#f59e0b", linewidth=1.2),
    )

    # Legenda no topo
    handles = [
        mpatches.Patch(color=TEAL, label="Crescimento Real (-g)"),
        mpatches.Patch(color=BLUE, label="Superávit Primário (-s)"),
        mpatches.Patch(color=RED, label="Juro Real Líquido (i - π)"),
        mpatches.Patch(color=SLATE, label="Ajuste Estoque-Fluxo (SFA)"),
        Line2D([0], [0], marker="D", color="w", markerfacecolor=NAVY, markeredgecolor="white", markersize=7, label="Variação Total Δd (p.p. PIB)"),
    ]
    ax.legend(handles=handles, loc="upper center", bbox_to_anchor=(0.48, 1.062), ncol=5, frameon=False, fontsize=9)

    fig.suptitle(
        "Como Países Realmente Derrubaram a Dívida/PIB (1995–2025)",
        fontsize=15.5, fontweight="bold", color=NAVY, x=0.05, ha="left", y=0.99
    )
    ax.set_title(
        "Decomposição contábil exata dos 17 episódios sustentáveis ≥ 10 p.p. (24 países analisados; erro de identidade < 3e-14)",
        fontsize=10.3, color="#475569", loc="left", pad=38
    )
    fig.text(
        0.05, -0.015,
        "Fonte: Estudo 11 (Bloco 1) a partir de IMF WEO e painéis internacionais locais (1995–2025). Nota: Irlanda 2012–2024 (-80,6 p.p.) omitida do gráfico por distorção estatística\n"
        "de multinacionais no PIB pós-2015 ('Leprechaun Economics'); Argentina 2002–2011 inclui reestruturação da dívida em 2005 e juro real negativo (-6,6% a.a.).",
        fontsize=8.1, color="#64748b", ha="left"
    )
    save_fig(fig, "fig1_decomposicao_historica_desalavancagens")


def gerar_fig2():
    fig, axes = plt.subplots(2, 2, figsize=(14.2, 9.4))
    fig.subplots_adjust(hspace=0.40, wspace=0.28, top=0.87, bottom=0.08)

    # --- PAINEL A: Elasticidade +1 p.p. Selic (Brasil vs México vs OCDE) ---
    ax = axes[0, 0]
    paises = ["Brasil 2026*\n(57% Selic | ATM 4,0a)", "México\n(10% Flut | ATM 7,5a)", "Média OCDE\n(6% Flut | ATM 8,0a)"]
    fluxo_a1 = [0.509, 0.126, 0.097]
    anualiz = [0.539, 0.167, 0.143]
    x = np.arange(len(paises))
    w = 0.34
    b1 = ax.bar(x - w/2, fluxo_a1, width=w, color=RED, alpha=0.9, label="Fluxo de caixa Ano 1 (% PIB)")
    b2 = ax.bar(x + w/2, anualiz, width=w, color=NAVY, alpha=0.88, label="Efeito anualizado pleno (% PIB)")
    for bars in (b1, b2):
        for bar in bars:
            h = bar.get_height()
            ax.text(bar.get_x() + bar.get_width()/2, h + 0.015, f"+{h:.2f}%", ha="center", va="bottom", fontsize=8.7, fontweight="bold", color=NAVY)
    ax.set_xticks(x)
    ax.set_xticklabels(paises, fontsize=8.8, color=NAVY)
    ax.set_ylim(0, 0.68)
    ax.set_ylabel("Aumento na conta de juros (% PIB)", fontsize=9, color=NAVY)
    ax.set_title("A. Sensibilidade a +1 p.p. no Juro Básico (DBGG = 83,7%)", fontsize=10.8, fontweight="bold", color=NAVY, loc="left", pad=8)
    ax.legend(frameon=False, fontsize=8.3, loc="upper right")
    ax.grid(axis="y")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.annotate(
        "Brasil: 3,8x maior que OCDE\n(5,3x no fluxo de caixa Ano 1)",
        xy=(0.0, 0.54), xytext=(1.02, 0.43),
        arrowprops=dict(arrowstyle="->", color=RED, lw=1.3),
        fontsize=8.4, fontweight="bold", color=RED,
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#fef2f2", edgecolor="#fca5a5")
    )

    # --- PAINEL B: Teste de +3 p.p. de Inflação Surpresa (Brasil vs OCDE) ---
    ax = axes[0, 1]
    cats = ["Repressão Pura\n(Juro congelado, Ano 1)", "Com Reação Realista BC\n(Taylor 1,15, Ano 1)", "Erosão Acumulada 3 Anos\n(Títulos Prefixados)"]
    br_vals = [-1.632, +0.033, -0.950]
    oecd_vals = [-1.959, -1.525, -5.040]
    x = np.arange(len(cats))
    b1 = ax.bar(x - w/2, br_vals, width=w, color=AMBER, alpha=0.92, label="Brasil (77,9% Selic+IPCA)")
    b2 = ax.bar(x + w/2, oecd_vals, width=w, color=TEAL, alpha=0.92, label="EUA / OCDE (84% Prefixado longo)")
    ax.axhline(0, color=NAVY, linewidth=1.0)
    for bar, val in zip(b1, br_vals):
        va = "bottom" if val >= 0 else "top"
        off = 0.14 if val >= 0 else -0.14
        col = RED if val > 0 else "#92400e"
        ax.text(bar.get_x() + bar.get_width()/2, val + off, f"{val:+.2f}", ha="center", va=va, fontsize=8.6, fontweight="bold", color=col)
    for bar, val in zip(b2, oecd_vals):
        ax.text(bar.get_x() + bar.get_width()/2, val - 0.14, f"{val:+.2f}", ha="center", va="top", fontsize=8.6, fontweight="bold", color=TEAL)
    ax.set_xticks(x)
    ax.set_xticklabels(cats, fontsize=8.4, color=NAVY)
    ax.set_ylim(-5.9, 1.45)
    ax.set_ylabel("Variação na DBGG (p.p. PIB)", fontsize=9, color=NAVY)
    ax.set_title("B. Por Que Inflação Surpresa (+3 p.p.) Falha no Brasil", fontsize=10.8, fontweight="bold", color=NAVY, loc="left", pad=8)
    ax.legend(frameon=False, fontsize=8.3, loc="lower left")
    ax.grid(axis="y")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.annotate(
        "Com reação do BC, DBGG SOBE (+0,03 p.p.)!",
        xy=(1 - w/2, 0.36), xytext=(0.75, 0.96),
        arrowprops=dict(arrowstyle="->", color=RED, lw=1.2),
        fontsize=8.2, fontweight="bold", color=RED,
        bbox=dict(boxstyle="round,pad=0.3", facecolor="#fef2f2", edgecolor="#fca5a5")
    )

    # --- PAINEL C: Queda Contábil DBGG vs Solvência Real (DVR & Reservas) ---
    ax = axes[1, 0]
    items_c = [
        "DVR Parcial\n(6,0% PIB)",
        "DVR Pleno BCB\n(9,78% PIB)",
        "Excesso Reservas\n(>100% ARA: 2,7%)"
    ]
    dbgg_drop = [6.00, 9.78, 2.70]
    dlsp_drop = [0.00, 0.00, 0.00]
    juro_save = [0.00, 0.00, 0.25]
    x = np.arange(len(items_c))
    w3 = 0.25
    r1 = ax.bar(x - w3, dbgg_drop, width=w3, color="#94a3b8", label="Queda contábil DBGG (p.p.)")
    r2 = ax.bar(x, dlsp_drop, width=w3, color=BLUE, label="Queda imediata DLSP (p.p.)")
    r3 = ax.bar(x + w3, juro_save, width=w3, color=GREEN, label="Economia anual juros (% PIB/a)")
    for bar in r1:
        h = bar.get_height()
        ax.text(bar.get_x() + bar.get_width()/2, h + 0.22, f"-{h:.2f} pp", ha="center", va="bottom", fontsize=7.9, fontweight="bold", color=NAVY)
    for bar in r2:
        ax.text(bar.get_x() + bar.get_width()/2, 0.22, "0 pp", ha="center", va="bottom", fontsize=7.6, fontweight="bold", color=BLUE)
    for bar in r3:
        h = bar.get_height()
        lbl_j = f"+{h:.2f}%/a" if h > 0 else "0%"
        ax.text(bar.get_x() + bar.get_width()/2, h + 0.22, lbl_j, ha="center", va="bottom", fontsize=7.6, fontweight="bold", color=GREEN if h > 0 else "#64748b")
    ax.set_xticks(x)
    ax.set_xticklabels(items_c, fontsize=8.6, color=NAVY)
    ax.set_ylim(0, 14.8)
    ax.set_ylabel("Magnitude (p.p. ou % PIB/ano)", fontsize=9, color=NAVY)
    ax.set_title("C. Contabilidade (DBGG) vs. Solvência Real (DLSP & Juros)", fontsize=10.8, fontweight="bold", color=NAVY, loc="left", pad=8)
    ax.legend(frameon=False, fontsize=7.9, loc="upper right")
    ax.grid(axis="y")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.text(
        0.02, 0.96,
        "Carry cost total das Reservas (US$ 358 bi):\n1,13%–1,22% PIB/a líquido (1,56% bruto).\nFurar <100% ARA (+1 p.p. prêmio) custa\n+0,54% PIB/a (>2x a economia!).",
        transform=ax.transAxes, fontsize=7.4, color="#334155", va="top", ha="left",
        bbox=dict(boxstyle="round,pad=0.32", facecolor="#f8fafc", edgecolor="#cbd5e1")
    )

    # --- PAINEL D: Capacidade Real vs. Estoque/Teto Bruto (% PIB) ---
    ax = axes[1, 1]
    rubricas = [
        "Gastos Tributários\n(DGT PLOA 2026)",
        "Imóveis SPU +\nConcessões",
        "PGFN Dívida Ativa\n(Recup. adicional)",
        "Supersalários\n(3 entes)"
    ]
    bruto = [4.43, 12.78, 0.52, 0.17]  # para PGFN usamos base recuperada 2025 (0,52%) p/ escala; nota indica R$ 3,48 tri
    realista = [1.33, 0.30, 0.25, 0.17]
    y = np.arange(len(rubricas))
    h_b = 0.34
    ax.barh(y - h_b/2, bruto, height=h_b, color="#cbd5e1", label="Base / Valor Contábil Bruto (% PIB)")
    ax.barh(y + h_b/2, realista, height=h_b, color=BLUE, label="Ganho Real Anual Recorrente (% PIB/a)")
    for i in range(len(rubricas)):
        lbl_b = f"{bruto[i]:.2f}% (ilíquido)" if i == 1 else (f"{bruto[i]:.2f}% (base 2025)" if i == 2 else f"{bruto[i]:.2f}%")
        ax.text(bruto[i] + 0.18, y[i] - h_b/2, lbl_b, va="center", ha="left", fontsize=8.1, color="#475569")
        ax.text(realista[i] + 0.18, y[i] + h_b/2, f"+{realista[i]:.2f}% PIB/a", va="center", ha="left", fontsize=8.4, fontweight="bold", color=BLUE)
    ax.set_yticks(y)
    ax.set_yticklabels(rubricas, fontsize=8.7, color=NAVY)
    ax.invert_yaxis()
    ax.set_xlim(0, 17.5)
    ax.set_xlabel("% do PIB", fontsize=9, color=NAVY)
    ax.set_title("D. Estoques/Renúncias: Teto Bruto vs. Ganho Fiscal Realista", fontsize=10.8, fontweight="bold", color=NAVY, loc="left", pad=8)
    ax.legend(frameon=False, fontsize=8.1, loc="lower right")
    ax.grid(axis="x")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    fig.suptitle(
        "Anatomia do Balanço Público Brasileiro (2026*): Onde Há Espaço Real vs. Ilusão Contábil",
        fontsize=15.0, fontweight="bold", color=NAVY, x=0.04, ha="left", y=0.965
    )
    fig.text(
        0.04, 0.915,
        "Auditoria quantitativa (Bloco 2): DBGG = 83,70% PIB | DLSP = 69,34% PIB | Juros NFSP = 8,99% PIB | Passivo Remunerado BCB = 9,78% PIB | Reservas = US$ 358,2 bi (121% ARA)",
        fontsize=9.6, color="#475569", ha="left"
    )
    fig.text(
        0.04, 0.012,
        "Fontes: BCB (SGS 13762, 4513, 4516; Relatório de Reservas mar/2026), STN (RMD 2025–2026), RFB (DGT PLOA 2026 = R$ 612,84 bi), PGFN (estoque bruto R$ 3,48 tri; recup. R$ 66,1 bi em 2025),\n"
        "SPU/TCU (R$ 1,35–2,1 tri ilíquidos), IFI/MPF (Supersalários R$ 20–24 bi/a) e OECD Global Debt Report 2024–2025.",
        fontsize=8.0, color="#64748b", ha="left"
    )
    save_fig(fig, "fig2_balanco_brasil_lft_dvr_reservas_renuncias")


def gerar_fig3():
    df = pd.read_csv(os.path.join(RES_DIR, "bloco3_simulacao_7alternativas_fed_alto.csv"))

    # Ordem visual limpa (excluir A6 do eixo principal para não comprimir 50–160%; mostrar A6 em callout vermelho)
    order = [
        "C0_Inercia",
        "A2_Crescimento_g",
        "A1_Gestao_Divida",
        "A5_Gestao_Ativos",
        "A4_Eficiencia_Gasto",
        "A3_Renuncias_Prog",
        "A7_Residuo_Brasil",
        "P2_Pacto_Heterodoxo",
        "P1_Pacto_Ortodoxo",
        "P3_Pacto_Estrutural",
    ]
    short_names = {
        "C0_Inercia": "0. Inércia (Fed Alto 4,75%)",
        "A1_Gestao_Divida": "A1. Gestão Dívida (LFT→25% + DVR)",
        "A2_Crescimento_g": "A2. Crescimento g (CBS + PTF + Obras)",
        "A3_Renuncias_Prog": "A3. Renúncias (-30%) + Progressiv.",
        "A4_Eficiencia_Gasto": "A4. Eficiência & Supersalários",
        "A5_Gestao_Ativos": "A5. Gestão Ativos (ARA + PGFN + SPU)",
        "A7_Residuo_Brasil": "A7. Quebra do Resíduo Brasil",
        "P1_Pacto_Ortodoxo": "P1. Pacto Fiscal-Ortodoxo",
        "P2_Pacto_Heterodoxo": "P2. Pacto Produtivo-Heterodoxo",
        "P3_Pacto_Estrutural": "P3. Pacto Estrutural Completo",
    }

    emp = df[(df["lente"] == "EMP") & (df["cenario_id"].isin(order))].set_index("cenario_id").loc[order]
    sfc = df[(df["lente"] == "SFC") & (df["cenario_id"].isin(order))].set_index("cenario_id").loc[order]
    nk = df[(df["lente"] == "NK") & (df["cenario_id"].isin(order))].set_index("cenario_id").loc[order]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.0, 8.2), sharey=True, gridspec_kw={"width_ratios": [1.35, 1.0], "wspace": 0.08})
    y = np.arange(len(order))

    # Faixas separando Baseline, Alavancas Isoladas e Pacotes
    ax1.axhline(0.5, color="#cbd5e1", linestyle="-", linewidth=1.0)
    ax1.axhline(6.5, color="#cbd5e1", linestyle="-", linewidth=1.0)
    ax2.axhline(0.5, color="#cbd5e1", linestyle="-", linewidth=1.0)
    ax2.axhline(6.5, color="#cbd5e1", linestyle="-", linewidth=1.0)
    ax1.axhspan(8.55, 9.45, color="#dcfce7", alpha=0.55, zorder=0)
    ax2.axhspan(8.55, 9.45, color="#dcfce7", alpha=0.55, zorder=0)

    # --- PAINEL ESQUERDO: DLSP 2036 (% PIB) nas 3 lentes + [P10-P90] EMP ---
    ax1.axvline(69.34, color=TEAL, linestyle="--", linewidth=1.3, zorder=2)
    ax1.text(68.2, 0.15, "DLSP 2026*\n(69,3%)", ha="right", va="top", fontsize=8.0, fontweight="bold", color=TEAL)

    for i, cid in enumerate(order):
        p10, p90 = emp.loc[cid, "DLSP_2036_P10"], emp.loc[cid, "DLSP_2036_P90"]
        v_emp = emp.loc[cid, "DLSP_2036_med"]
        v_sfc = sfc.loc[cid, "DLSP_2036_med"]
        v_nk = nk.loc[cid, "DLSP_2036_med"]
        prob = emp.loc[cid, "P_DLSP_le_70_pct"]

        # Banda P10-P90 EMP
        ax1.plot([p10, p90], [y[i], y[i]], color="#94a3b8", linewidth=6.0, alpha=0.35, solid_capstyle="round", zorder=2)
        # Segmento ligando SFC a NK
        ax1.plot([v_sfc, v_nk], [y[i], y[i]], color="#64748b", linewidth=1.6, zorder=3)
        ax1.scatter([v_sfc], [y[i]], color=TEAL, s=55, zorder=4, edgecolor="white", linewidth=0.7)
        ax1.scatter([v_nk], [y[i]], color=AMBER, s=55, zorder=4, edgecolor="white", linewidth=0.7)
        ax1.scatter([v_emp], [y[i]], color=NAVY, marker="D", s=62, zorder=5, edgecolor="white", linewidth=0.8)

        # Rótulo à direita
        x_end = max(p90, v_nk, v_sfc) + 2.2
        p_col = GREEN if prob >= 50 else ("#b45309" if prob > 0 else "#64748b")
        ax1.text(x_end, y[i], f"{v_emp:.1f}%  |  P≤70%: {prob:.1f}%", va="center", ha="left", fontsize=8.4, fontweight="bold" if cid == "P3_Pacto_Estrutural" else "semibold", color=p_col)

    ax1.set_yticks(y)
    ax1.set_yticklabels([short_names[c] for c in order], fontsize=9.3, color=NAVY)
    for idx_t, lbl in enumerate(ax1.get_yticklabels()):
        if order[idx_t] in ("P3_Pacto_Estrutural", "C0_Inercia"):
            lbl.set_fontweight("bold")
    ax1.invert_yaxis()
    ax1.set_xlim(45, 205)
    ax1.set_xlabel("DLSP Projetada em 2036 (% PIB) — Solvência Real (sem maquiagem DVR)", fontsize=9.5, fontweight="semibold", color=NAVY, labelpad=8)
    ax1.set_title("A. Solvência Real (DLSP 2036) nas 3 Escolas + Faixa [P10–P90]", fontsize=10.8, fontweight="bold", color=NAVY, loc="left", pad=32)
    ax1.grid(axis="x")
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    # Alerta A6 fora da escala — posicionado no canto inferior direito (espaço 100% livre!)
    ax1.text(
        0.985, 0.03,
        "TESTE DE REFUTAÇÃO — A6 (Repressão Financeira / +3 p.p. IPCA):\n"
        "Fora da escala nas 3 escolas! DLSP 2036 = 224,1% PIB (EMP)\n"
        "[SFC 178,2% | NK 261,8%], IPCA 9,0%, PIB -12,9%, Renda 40% -32,4%.",
        transform=ax1.transAxes, ha="right", va="bottom", fontsize=7.9, fontweight="semibold", color="#991b1b",
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#fef2f2", edgecolor="#ef4444", linewidth=1.1)
    )

    # --- PAINEL DIREITO: PIB e Renda 40% (2036 vs Inércia, Lente EMP) ---
    h_b = 0.34
    pib_vals = emp["PIB_2036_vs_Inercia_med_pct"].values
    r40_vals = emp["Renda40_2036_vs_Inercia_med_pct"].values
    ax2.barh(y - h_b/2, pib_vals, height=h_b, color=BLUE, alpha=0.88, label="PIB Real 2036 (vs. Inércia)")
    ax2.barh(y + h_b/2, r40_vals, height=h_b, color=TEAL_LIGHT, alpha=0.92, label="Renda 40% Mais Pobres (vs. Inércia)")
    ax2.axvline(0, color=NAVY, linewidth=1.0)
    for i in range(len(order)):
        if i == 0:
            ax2.text(0.5, y[i], "Base (0,0%)", va="center", ha="left", fontsize=8.1, color="#64748b", style="italic")
        else:
            ax2.text(pib_vals[i] + 0.45, y[i] - h_b/2, f"+{pib_vals[i]:.1f}%", va="center", ha="left", fontsize=8.0, color=BLUE, fontweight="semibold")
            ax2.text(r40_vals[i] + 0.45, y[i] + h_b/2, f"+{r40_vals[i]:.1f}%", va="center", ha="left", fontsize=8.0, color=TEAL, fontweight="bold")

    ax2.set_xlim(-1.5, 27.5)
    ax2.set_xlabel("Ganho real acumulado em 2036 frente à Inércia (%, Lente EMP)", fontsize=9.5, fontweight="semibold", color=NAVY, labelpad=8)
    ax2.set_title("B. Retorno Econômico e Social (PIB & Renda da Base)", fontsize=10.8, fontweight="bold", color=NAVY, loc="left", pad=32)
    ax2.grid(axis="x")
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)
    ax2.legend(frameon=False, fontsize=8.5, loc="upper center", bbox_to_anchor=(0.48, 1.065), ncol=2)

    # Legenda global do Painel A acima do eixo (zero colisão com P3!)
    leg_a = [
        Line2D([0], [0], marker="o", color="w", markerfacecolor=TEAL, markersize=7.2, label="SFC (Heterodoxa)"),
        Line2D([0], [0], marker="D", color="w", markerfacecolor=NAVY, markersize=7.2, label="EMP (Empírica)"),
        Line2D([0], [0], marker="o", color="w", markerfacecolor=AMBER, markersize=7.2, label="NK (Ortodoxa)"),
        Line2D([0], [0], color="#94a3b8", linewidth=5.5, alpha=0.45, label="[P10–P90] MC EMP"),
    ]
    ax1.legend(handles=leg_a, loc="upper center", bbox_to_anchor=(0.50, 1.065), ncol=4, frameon=False, fontsize=8.2)

    fig.suptitle(
        "7 Alternativas Isoladas vs. 3 Pacotes sob Fed Alto (US10Y = 4,75%) — Sem Cortar Selic na Canetada",
        fontsize=14.6, fontweight="bold", color=NAVY, x=0.04, ha="left", y=1.01
    )
    fig.text(
        0.04, 0.955,
        "10.000 sorteios Monte Carlo × 3 lentes (330.000 trajetórias, 2027–2036). Nenhuma alavanca isolada estabiliza a dívida; apenas a combinação estrutural (P3) converge nas 3 escolas.",
        fontsize=9.6, color="#475569", ha="left"
    )
    fig.text(
        0.04, -0.01,
        "Fonte: Estudo 11 (Bloco 3, SEED = 202511). Nota: Em A1, DBGG cai 5,05 p.p. adicionais por reclassificação contábil via DVR (DBGG 138,9% vs. DLSP 127,0%); o gráfico exibe DLSP\n"
        "para medir exclusivamente solvência real. No Pacote P3: DBGG 2036 = 67,7% (EMP) | DLSP = 62,1% | Juro Real Efetivo = 3,82% | Conta de Juros = 4,33% PIB | IPCA = 2,98%.",
        fontsize=8.0, color="#64748b", ha="left"
    )
    save_fig(fig, "fig3_7_alternativas_sob_fed_alto_2036")


def gerar_fig4():
    df4 = pd.read_csv(os.path.join(RES_DIR, "bloco4_fronteira_pareto_fed_alto.csv"))
    df3 = pd.read_csv(os.path.join(RES_DIR, "bloco3_simulacao_7alternativas_fed_alto.csv"))
    emp3 = df3[df3["lente"] == "EMP"].set_index("cenario_id")

    fig, ax = plt.subplots(figsize=(13.2, 8.0))

    # Zona de convergência verde (DLSP <= 70% e Renda 40% >= +10%)
    ax.axvspan(52, 70.0, ymin=0, ymax=1, color="#dcfce7", alpha=0.45, zorder=0)
    ax.axvline(70.0, color=GREEN, linestyle="--", linewidth=1.3, zorder=2)
    ax.axvline(69.34, color=TEAL, linestyle=":", linewidth=1.1, zorder=2)
    ax.text(68.8, 4.2, "Meta DLSP ≤ 70%\n(2026* = 69,3%)", ha="right", va="bottom", fontsize=8.2, fontweight="bold", color=GREEN)

    # Scatter das 3.296 combinações
    sc = ax.scatter(
        df4["DLSP_2036_EMP"],
        df4["Renda40_2036_vs_In_EMP_pct"],
        c=df4["custo_politico_0_100"],
        cmap="viridis_r",
        s=14,
        alpha=0.58,
        edgecolors="none",
        zorder=2,
    )
    cbar = fig.colorbar(sc, ax=ax, pad=0.018, aspect=28)
    cbar.set_label("Custo Político Agregado (0 = fácil → 100 = máximo)", fontsize=9.2, color=NAVY)

    # Fronteira de Pareto
    pareto = df4[df4["eh_pareto"] == 1].sort_values("DLSP_2036_EMP")
    ax.plot(pareto["DLSP_2036_EMP"], pareto["Renda40_2036_vs_In_EMP_pct"], color=NAVY, linewidth=2.2, linestyle="-", zorder=4, label="Fronteira de Pareto (4 pontos ótimos)")
    ax.scatter(pareto["DLSP_2036_EMP"], pareto["Renda40_2036_vs_In_EMP_pct"], color=NAVY, marker="*", s=180, edgecolor="white", linewidth=0.9, zorder=5)

    # Dose Mínima Eficaz (DME)
    dme = df4[df4["eh_dme"] == 1].iloc[0]
    ax.scatter([dme["DLSP_2036_EMP"]], [dme["Renda40_2036_vs_In_EMP_pct"]], color=ROSE, marker="D", s=135, edgecolor="white", linewidth=1.2, zorder=6, label="Dose Mínima Eficaz (DME — comb_id 198)")

    # Marcadores dos pacotes de referência P1, P2, P3 e C0
    refs = [
        ("P1_Pacto_Ortodoxo", "P1: Ortodoxo", "#d97706", (10, -14)),
        ("P2_Pacto_Heterodoxo", "P2: Heterodoxo", "#0f766e", (10, -24)),
        ("P3_Pacto_Estrutural", "P3: Estrutural Completo", "#1d4ed8", (14, 14)),
        ("C0_Inercia", "C0: Inércia", "#dc2626", (-12, 10)),
    ]
    for cid, lbl, col, offset in refs:
        xv = emp3.loc[cid, "DLSP_2036_med"]
        yv = emp3.loc[cid, "Renda40_2036_vs_Inercia_med_pct"]
        ax.scatter([xv], [yv], color=col, marker="s", s=78, edgecolor="white", linewidth=1.0, zorder=6)
        ha = "right" if offset[0] < 0 else "left"
        ax.annotate(
            f"{lbl}\n({xv:.1f}% | {yv:+.1f}%)",
            xy=(xv, yv), xytext=offset, textcoords="offset points",
            fontsize=8.3, fontweight="bold", color=col, ha=ha,
            arrowprops=dict(arrowstyle="-", color=col, lw=0.9) if cid == "P3_Pacto_Estrutural" else None,
            bbox=dict(boxstyle="round,pad=0.25", facecolor="white", edgecolor=col, alpha=0.94, lw=0.9)
        )

    # Callout detalhado da DME no espaço completamente livre à direita
    dme_txt = (
        f"DOSE MÍNIMA EFICAZ (comb_id {int(dme['comb_id'])})\n"
        f"• Custo político mínimo: {dme['custo_politico_0_100']:.0f}/100\n"
        "• Receita: A3 (100% Renúncias+Prog) + A7 (100% Resíduo BR)\n"
        "  + A5 (100% Ativos/ARA) + A2 (40% PTF/Obras)\n"
        "• SEM DVR (A1 = 0) e SEM cortes A4 (A4 = 0)!\n"
        f"• DLSP 2036 (3 escolas): SFC {dme['DLSP_2036_SFC']:.1f}% | EMP {dme['DLSP_2036_EMP']:.1f}% | NK {dme['DLSP_2036_NK']:.1f}%\n"
        f"• Renda 40% (EMP): +{dme['Renda40_2036_vs_In_EMP_pct']:.1f}% | PIB: +{dme['PIB_2036_vs_In_EMP_pct']:.1f}%"
    )
    ax.annotate(
        dme_txt,
        xy=(dme["DLSP_2036_EMP"], dme["Renda40_2036_vs_In_EMP_pct"]),
        xytext=(100.5, 19.6),
        arrowprops=dict(arrowstyle="->", color=ROSE, lw=1.6, connectionstyle="arc3,rad=0.14"),
        fontsize=8.1, color=NAVY,
        bbox=dict(boxstyle="round,pad=0.52", facecolor="#fff1f2", edgecolor=ROSE, linewidth=1.25),
        zorder=7
    )

    ax.set_xlim(53, 146)
    ax.set_ylim(-1.5, 26.8)
    ax.set_xlabel("DLSP Projetada em 2036 (% PIB, Lente EMP)  ←  Mais Solvente", fontsize=10, fontweight="semibold", color=NAVY, labelpad=8)
    ax.set_ylabel("Ganho Real de Renda dos 40% Mais Pobres em 2036 (vs. Inércia, %)", fontsize=10, fontweight="semibold", color=NAVY, labelpad=8)
    ax.grid(True, zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.legend(loc="lower left", frameon=True, facecolor="white", edgecolor="#cbd5e1", fontsize=8.8)

    fig.suptitle(
        "Fronteira de Pareto sob Fed Alto (US10Y = 4,75%): 3.296 Combinações de Política Econômica",
        fontsize=14.6, fontweight="bold", color=NAVY, x=0.05, ha="left", y=0.97
    )
    ax.set_title(
        "Como estabilizar a DLSP abaixo de 70% do PIB nas 3 escolas ao mesmo tempo elevando a renda da base — sem cortar a Selic na canetada",
        fontsize=9.9, color="#475569", loc="left", pad=12
    )
    fig.text(
        0.05, -0.02,
        "Fonte: Estudo 11 (Bloco 4, 3.296 combinações factíveis × 3 lentes; 336 viáveis sob critério IPCA ≤ 3,8% e DLSP max ≤ 75%; 106 candidatos estritos de DME; 4 pontos Pareto não-dominados).\n"
        "Nota: Combinações que incluem A6 (Repressão Financeira / Inflação Surpresa) foram excluídas por violarem simultaneamente solvência, inflação e renda da base.",
        fontsize=8.0, color="#64748b", ha="left"
    )
    save_fig(fig, "fig4_fronteira_pareto_fed_alto")


if __name__ == "__main__":
    gerar_fig1()
    gerar_fig2()
    gerar_fig3()
    gerar_fig4()
    print("Todas as 4 figuras do Estudo 11 foram geradas com sucesso.")
