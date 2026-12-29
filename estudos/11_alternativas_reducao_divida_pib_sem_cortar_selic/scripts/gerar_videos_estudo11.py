# -*- coding: utf-8 -*-
"""
Estudo 11 v2 — Renderizador de Vídeos HD Narrados (Desktop 16:9 + Mobile 9:16)
100% offline usando Matplotlib + Pillow + imageio_ffmpeg a partir do áudio master
gerado por gerar_audio_estudo11.py e dos dados reais auditados do Estudo 11 v2.
"""
import json
import os
import subprocess
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import imageio_ffmpeg

plt.rcParams.update({
    "font.family": "sans-serif",
    "font.sans-serif": ["Segoe UI", "DejaVu Sans", "Arial"],
    "text.parse_math": False,
})

BUILD_DIR = r"c:\Users\reina\brasil_economia\estudos\11_alternativas_reducao_divida_pib_sem_cortar_selic\video_build"
MIDIA_DIR = r"c:\Users\reina\brasil_economia\saidas\simulador_web\midia"
os.makedirs(MIDIA_DIR, exist_ok=True)

# Paleta Editorial MBC (escura/elegante de altíssimo contraste para vídeo)
BG_DARK = "#0b1220"
BG_CARD = "#132038"
BG_CARD_ALT = "#1a2b49"
BORDER = "#294066"
TEXT_WHITE = "#f8fafc"
TEXT_MUTED = "#cbd5e1"
TEAL = "#14b8a6"
TEAL_BRIGHT = "#2dd4bf"
BLUE = "#3b82f6"
AMBER = "#f59e0b"
RED = "#ef4444"
GREEN = "#22c55e"


def draw_rounded_box(ax, x, y, w, h, fc=BG_CARD, ec=BORDER, lw=1.6, r=0.02, zorder=2, alpha=1.0):
    box = mpatches.FancyBboxPatch(
        (x, y), w, h,
        boxstyle=f"round,pad=0,rounding_size={r}",
        facecolor=fc, edgecolor=ec, linewidth=lw, zorder=zorder, alpha=alpha
    )
    ax.add_patch(box)


def setup_canvas(is_mobile: bool):
    if is_mobile:
        # 1080 x 1920 (9:16) @ 100 dpi -> 10.8 x 19.2 in
        fig = plt.figure(figsize=(10.8, 19.2), dpi=100, facecolor=BG_DARK)
    else:
        # 1280 x 720 (16:9) @ 100 dpi -> 12.8 x 7.2 in
        fig = plt.figure(figsize=(12.8, 7.2), dpi=100, facecolor=BG_DARK)
    ax = fig.add_axes([0, 0, 1, 1], facecolor=BG_DARK)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    # Faixa superior editorial MBC
    ax.add_patch(mpatches.Rectangle((0, 0.945 if is_mobile else 0.91), 1, 0.055 if is_mobile else 0.09, facecolor="#070d18", zorder=1))
    ax.add_patch(mpatches.Rectangle((0, 0.943 if is_mobile else 0.907), 1, 0.003, facecolor=TEAL, zorder=2))
    y_brand = 0.972 if is_mobile else 0.955
    fs_brand = 15 if is_mobile else 12.5
    ax.text(0.05, y_brand, "MOVIMENTO BRASIL CONHECE · ESTUDO 11 (REALIDADE MATERIAL)", color=TEAL_BRIGHT, fontsize=fs_brand, fontweight="bold", va="center", ha="left", zorder=3)
    ax.text(0.95, y_brand, "DADOS OFICIAIS 1995–2026*", color=TEXT_MUTED, fontsize=fs_brand - 2, va="center", ha="right", zorder=3)

    # Rodape discreto
    y_foot = 0.025 if is_mobile else 0.032
    fs_foot = 11.5 if is_mobile else 9.5
    ax.text(0.5, y_foot, "Fontes: BCB, STN, RFB, IBGE, FMI WEO, BIS & PWT 11.0 · 100% Apartidário e Reproduzível", color="#94a3b8", fontsize=fs_foot, va="center", ha="center", zorder=3)
    return fig, ax


def render_cena01(is_mobile: bool):
    fig, ax = setup_canvas(is_mobile)
    if is_mobile:
        ax.text(0.06, 0.885, "PERGUNTA CENTRAL", color=AMBER, fontsize=16, fontweight="bold")
        ax.text(0.06, 0.80, "Dá para baixar a\nDívida/PIB sem cortar\na Selic na canetada?", color=TEXT_WHITE, fontsize=34, fontweight="bold", linespacing=1.22, va="top")
        ax.text(0.06, 0.655, "Sob juros altos nos EUA (Fed 4,75%) e conta\nde capitais aberta — o que funciona de verdade?", color=TEXT_MUTED, fontsize=18.5, linespacing=1.35, va="top")

        cards = [
            ("83,7% PIB", "Dívida Bruta (DBGG · out/2026*)", "R$ 11,27 trilhões (DLSP = 69,3%)", RED),
            ("8,99% PIB", "Conta de Juros em 12 meses", "Mais de R$ 1 trilhão por ano (BCB)", AMBER),
            ("4,75% a.a.", "Restrição Externa (US 10Y)", "Juros dos EUA pressionam dólar e inflação", BLUE),
        ]
        y0 = 0.48
        for val, tit, sub, col in cards:
            draw_rounded_box(ax, 0.06, y0, 0.88, 0.125, fc=BG_CARD, ec=col, lw=2.2, r=0.022)
            ax.text(0.10, y0 + 0.075, val, color=col, fontsize=30, fontweight="bold", va="center")
            ax.text(0.10, y0 + 0.032, f"{tit} — {sub}", color=TEXT_MUTED, fontsize=13.5, va="center")
            y0 -= 0.155
    else:
        ax.text(0.05, 0.83, "PERGUNTA CENTRAL · SOB RESTRIÇÃO EXTERNA DURA (FED 4,75%)", color=AMBER, fontsize=12.5, fontweight="bold")
        ax.text(0.05, 0.77, "Dá para conter a Dívida/PIB do Brasil\nsem cortar a Selic na canetada?", color=TEXT_WHITE, fontsize=30, fontweight="bold", linespacing=1.18, va="top")
        ax.text(0.05, 0.56, "Testamos 9 hipóteses econômicas com 114 regressões reais e 300.000 simulações sem dogma.", color=TEXT_MUTED, fontsize=14.5, va="top")

        cards = [
            ("83,7% PIB", "Dívida Bruta (DBGG)", "DLSP: 69,3% PIB (out/2026*)", RED),
            ("8,99% PIB", "Conta de Juros (12m)", "> R$ 1 trilhão/ano (NFSP BCB)", AMBER),
            ("4,75% a.a.", "Juro EUA (US 10Y)", "Trava externa + câmbio sensível", BLUE),
        ]
        x0 = 0.05
        for val, tit, sub, col in cards:
            draw_rounded_box(ax, x0, 0.15, 0.285, 0.32, fc=BG_CARD, ec=col, lw=2.2, r=0.022)
            ax.text(x0 + 0.025, 0.37, val, color=col, fontsize=27, fontweight="bold", va="center")
            ax.text(x0 + 0.025, 0.275, tit, color=TEXT_WHITE, fontsize=14, fontweight="bold", va="center")
            ax.text(x0 + 0.025, 0.21, sub, color=TEXT_MUTED, fontsize=11.5, va="center")
            x0 += 0.307
    return fig


def render_cena02(is_mobile: bool):
    fig, ax = setup_canvas(is_mobile)
    if is_mobile:
        ax.text(0.06, 0.895, "FATO 1 · ECONOMETRIA DIRETA (114 REGRESSÕES)", color=TEAL_BRIGHT, fontsize=15, fontweight="bold")
        ax.text(0.06, 0.825, 'O que os dados provam\nsobre o "Risco Fiscal"?', color=TEXT_WHITE, fontsize=30, fontweight="bold", linespacing=1.18, va="top")

        draw_rounded_box(ax, 0.06, 0.49, 0.88, 0.23, fc="#162235", ec="#64748b", lw=2.0, r=0.022)
        ax.text(0.10, 0.675, "ONDE NÃO APARECE (Taxa Básica / Selic)", color="#94a3b8", fontsize=16, fontweight="bold")
        ax.text(0.10, 0.615, "Superávit → Selic Curta:  0,00 (p = 0,965)", color=TEXT_WHITE, fontsize=20, fontweight="bold")
        ax.text(0.10, 0.56, "Dívida → Policy 16 países:  Não significativo", color=TEXT_MUTED, fontsize=16)
        ax.text(0.10, 0.515, "Quem manda no curto prazo: Fed (+2,11***) + Resíduo BR", color=TEAL_BRIGHT, fontsize=14.5, fontweight="bold")

        draw_rounded_box(ax, 0.06, 0.14, 0.88, 0.31, fc="#241a18", ec=AMBER, lw=2.2, r=0.022)
        ax.text(0.10, 0.405, "ONDE EXISTE DE VERDADE (Emergentes)", color=AMBER, fontsize=16, fontweight="bold")
        items = [
            ("+0,23 p.p.***", "Juro longo de 10 anos (por +10 p.p. dívida)"),
            ("+0,26 a +1,04", "Risco-País EMBI+ Brasil (p < 0,012)"),
            ("-2,00%***", "Depreciação do Câmbio Real (conta aberta)"),
            ("+0,10% (zero)", "Câmbio em países avançados NÃO reage!"),
        ]
        yy = 0.345
        for v, desc in items:
            ax.text(0.10, yy, v, color=AMBER if "zero" not in v else TEAL_BRIGHT, fontsize=18.5, fontweight="bold")
            ax.text(0.41, yy, desc, color=TEXT_WHITE, fontsize=13.5, va="center")
            yy -= 0.056
    else:
        ax.text(0.05, 0.84, "BLOCO E1 · ECONOMETRIA DIRETA (BRASIL 2003–2026 & 16 PAÍSES 1995–2024)", color=TEAL_BRIGHT, fontsize=12, fontweight="bold")
        ax.text(0.05, 0.77, 'O "Risco Fiscal" existe? Os dois extremos erram nos dados.', color=TEXT_WHITE, fontsize=24, fontweight="bold", va="top")

        # Card Esquerdo: Onde NAO existe
        draw_rounded_box(ax, 0.05, 0.14, 0.43, 0.54, fc=BG_CARD, ec="#64748b", lw=2.0, r=0.022)
        ax.text(0.08, 0.62, "ONDE NÃO APARECE (Taxa Curta / Selic)", color="#94a3b8", fontsize=13.5, fontweight="bold")
        ax.text(0.08, 0.52, "Primário → Swap/Selic Brasil", color=TEXT_MUTED, fontsize=12.5)
        ax.text(0.08, 0.46, "β = -0,01  (p = 0,965 · ZERO)", color=TEXT_WHITE, fontsize=18, fontweight="bold")
        ax.text(0.08, 0.37, "Primário → Taxa Básica 16 Países (TWFE)", color=TEXT_MUTED, fontsize=12.5)
        ax.text(0.08, 0.31, "β = +0,02  (p = 0,725 · ZERO)", color=TEXT_WHITE, fontsize=18, fontweight="bold")
        ax.text(0.08, 0.21, "Quem manda na taxa curta: US10Y (+2,11***)\ne o Resíduo Brasil (+4,05 p.p. domésticos).", color=TEAL_BRIGHT, fontsize=12.5, fontweight="bold", linespacing=1.35)

        # Card Direito: Onde EXISTE
        draw_rounded_box(ax, 0.52, 0.14, 0.43, 0.54, fc="#231a16", ec=AMBER, lw=2.2, r=0.022)
        ax.text(0.55, 0.62, "ONDE EXISTE DE VERDADE (+10 p.p. Dívida)", color=AMBER, fontsize=13.5, fontweight="bold")
        rows = [
            ("+0,23 p.p.***", "Título Soberano 10 Anos (11 países)", AMBER),
            ("+0,26** a +1,04***", "Risco-País EMBI+ Brasil", RED),
            ("-2,00%***", "Deprecia Câmbio Real (Emergentes)", RED),
            ("+0,10% (ns)", "Câmbio em Avançados NÃO reage", TEAL_BRIGHT),
        ]
        yy = 0.52
        for v, l, c in rows:
            ax.text(0.55, yy, v, color=c, fontsize=16.5, fontweight="bold")
            ax.text(0.55, yy - 0.042, l, color=TEXT_MUTED, fontsize=11.5)
            yy -= 0.105
    return fig


def render_cena03(is_mobile: bool):
    fig, ax = setup_canvas(is_mobile)
    if is_mobile:
        ax.text(0.06, 0.895, "FATO 2 · ANATOMIA DA DÍVIDA BRASILEIRA", color=RED, fontsize=15, fontweight="bold")
        ax.text(0.06, 0.825, "2 Atalhos que FALHAM\nno Brasil", color=TEXT_WHITE, fontsize=32, fontweight="bold", linespacing=1.18, va="top")

        draw_rounded_box(ax, 0.06, 0.47, 0.88, 0.25, fc=BG_CARD, ec="#94a3b8", lw=2.0, r=0.022)
        ax.text(0.10, 0.675, "1. Maquiagem Contábil via DVR (Lei 14.185)", color=TEXT_WHITE, fontsize=18.5, fontweight="bold")
        ax.text(0.10, 0.61, "-6,0 a -9,8 p.p. na DBGG (só no papel!)", color=AMBER, fontsize=19, fontweight="bold")
        ax.text(0.10, 0.55, "0,00 p.p. na Dívida Líquida (DLSP)", color=TEXT_MUTED, fontsize=16.5)
        ax.text(0.10, 0.505, "R$ 0 de economia real de juros.", color=RED, fontsize=17, fontweight="bold")

        draw_rounded_box(ax, 0.06, 0.13, 0.88, 0.30, fc="#261318", ec=RED, lw=2.4, r=0.022)
        ax.text(0.10, 0.385, "2. Inflação Surpresa / Repressão (A6)", color=RED, fontsize=18.5, fontweight="bold")
        ax.text(0.10, 0.32, "77,9% da DBGG reajusta automático\n(51,5% LFT + 9,8% BCB + 23,5% NTN-B)", color=TEXT_WHITE, fontsize=16, linespacing=1.3)
        ax.text(0.10, 0.225, "OCDE (84% pré): -5,0 p.p. em 3 anos", color=TEAL_BRIGHT, fontsize=16, fontweight="bold")
        ax.text(0.10, 0.165, "BRASIL: DLSP explode 224% | Renda -32%!", color=RED, fontsize=17.5, fontweight="bold")
    else:
        ax.text(0.05, 0.84, "BLOCO 2 · AUDITORIA DO BALANÇO PÚBLICO BRASILEIRO (2026*)", color=RED, fontsize=12, fontweight="bold")
        ax.text(0.05, 0.77, "Por que 2 atalhos muito falados NÃO funcionam no Brasil", color=TEXT_WHITE, fontsize=24, fontweight="bold", va="top")

        draw_rounded_box(ax, 0.05, 0.15, 0.43, 0.53, fc=BG_CARD, ec="#94a3b8", lw=2.0, r=0.022)
        ax.text(0.08, 0.61, "1. Migrar Compromissadas → DVR", color=TEXT_WHITE, fontsize=16, fontweight="bold")
        ax.text(0.08, 0.50, "-6,0 a -9,8 p.p.", color=AMBER, fontsize=26, fontweight="bold")
        ax.text(0.08, 0.44, "Queda estatística na DBGG (padrão FMI)", color=TEXT_MUTED, fontsize=12.5)
        ax.text(0.08, 0.33, "0,00 p.p. na DLSP  |  R$ 0 em juros", color=RED, fontsize=16, fontweight="bold")
        ax.text(0.08, 0.22, "Melhora a estatística comparada, mas não\nreduz 1 centavo da conta de R$ 1 tri/ano.", color=TEXT_MUTED, fontsize=12, linespacing=1.35)

        draw_rounded_box(ax, 0.52, 0.15, 0.43, 0.53, fc="#261318", ec=RED, lw=2.2, r=0.022)
        ax.text(0.55, 0.61, "2. Inflação Surpresa / Repressão (A6)", color=RED, fontsize=16, fontweight="bold")
        ax.text(0.55, 0.50, "77,9% Indexada", color=TEXT_WHITE, fontsize=26, fontweight="bold")
        ax.text(0.55, 0.44, "LFT + BCB + NTN-B reajustam na hora", color=TEXT_MUTED, fontsize=12.5)
        ax.text(0.55, 0.33, "OCDE: -5,0 p.p. (3a)  vs.  Brasil: SOBE!", color=AMBER, fontsize=14.5, fontweight="bold")
        ax.text(0.55, 0.22, "No Brasil, gera DLSP 224%, IPCA 9% e\nqueda de -32,4% na renda dos mais pobres.", color="#fca5a5", fontsize=12.5, fontweight="bold", linespacing=1.35)
    return fig


def render_cena04(is_mobile: bool):
    fig, ax = setup_canvas(is_mobile)
    if is_mobile:
        ax.text(0.06, 0.895, "FATO 3 · 24 PAÍSES NA HISTÓRIA (1995–2025)", color=TEAL_BRIGHT, fontsize=15, fontweight="bold")
        ax.text(0.06, 0.825, "Como outros países\nderrubaram a dívida?", color=TEXT_WHITE, fontsize=31, fontweight="bold", linespacing=1.18, va="top")

        draw_rounded_box(ax, 0.06, 0.46, 0.88, 0.27, fc="#0f292b", ec=TEAL, lw=2.2, r=0.022)
        ax.text(0.10, 0.685, "ROTA B · Emergentes que Cresceram", color=TEAL_BRIGHT, fontsize=17.5, fontweight="bold")
        ax.text(0.10, 0.64, "(Índia, Indonésia, Polônia, Turquia 01–13, Colômbia)", color=TEXT_MUTED, fontsize=12.5)
        ax.text(0.10, 0.575, "Queda Dívida: -26,2 p.p.   |   PIB: +5,4%/a", color=TEXT_WHITE, fontsize=18.5, fontweight="bold")
        ax.text(0.10, 0.515, "Investimento: 24,1% PIB  ·  Indústria: 16,2%", color=TEAL_BRIGHT, fontsize=15.5)
        ax.text(0.10, 0.48, "Primário moderado (+1,46%) · Juro real +0,72%", color=TEXT_MUTED, fontsize=14)

        draw_rounded_box(ax, 0.06, 0.14, 0.88, 0.28, fc="#251d14", ec=AMBER, lw=2.2, r=0.022)
        ax.text(0.10, 0.375, "ROTA C · Brasil (2002–2013)", color=AMBER, fontsize=17.5, fontweight="bold")
        ax.text(0.10, 0.315, "Queda Dívida: -16,5 p.p.   |   PIB: +3,8%/a", color=TEXT_WHITE, fontsize=18.5, fontweight="bold")
        ax.text(0.10, 0.255, "Fez o TRIPLO de superávit: +4,37% PIB/a!", color=AMBER, fontsize=16, fontweight="bold")
        ax.text(0.10, 0.20, "Mas pagou o MAIOR juro real da amostra (+5,25%)", color=RED, fontsize=15.5, fontweight="bold")
        ax.text(0.10, 0.16, "Investimento baixo (18,9%) · Câmbio +42% aprec.", color=TEXT_MUTED, fontsize=14)
    else:
        ax.text(0.05, 0.84, "BLOCO E2 · EVIDÊNCIA MATERIAL DE 24 PAÍSES (1995–2025)", color=TEAL_BRIGHT, fontsize=12, fontweight="bold")
        ax.text(0.05, 0.77, "Emergentes derrubaram mais dívida crescendo — com 1/3 do superávit do Brasil", color=TEXT_WHITE, fontsize=22, fontweight="bold", va="top")

        # Barras comparativas limpas dentro de um sub-eixo
        ax_b = fig.add_axes([0.08, 0.18, 0.86, 0.47], facecolor=BG_CARD)
        metrics = ["Queda Dívida\n(|Δd|, p.p.)", "PIB Real\n(% a.a. × 4)", "Investimento\nFBKF (% PIB)", "Primário\n(% PIB × 4)", "Juro Real Impl.\n(% a.a. × 4)"]
        # Mostrar barras agrupadas reais em 2 paineis lado a lado em vez de escalar!
        ax_b.remove()

        # Dois cards comparativos super claros no Desktop
        draw_rounded_box(ax, 0.05, 0.14, 0.43, 0.54, fc="#0f292b", ec=TEAL, lw=2.2, r=0.022)
        ax.text(0.08, 0.62, "ROTA B · Emergentes Produtivos (N=7)", color=TEAL_BRIGHT, fontsize=15, fontweight="bold")
        ax.text(0.08, 0.57, "Índia, Indonésia, Polônia, Turquia 01–13, Colômbia...", color=TEXT_MUTED, fontsize=10.5)
        stats_b = [
            ("-26,2 p.p.", "Queda da Dívida/PIB"),
            ("+5,42% a.a.", "Crescimento Real do PIB"),
            ("24,1% PIB", "Investimento (FBKF) | Indústria 16,2%"),
            ("+1,46% PIB", "Superávit Primário moderado"),
            ("+0,72% a.a.", "Juro Real Implícito baixo"),
        ]
        yy = 0.49
        for v, l in stats_b:
            ax.text(0.08, yy, v, color=TEAL_BRIGHT, fontsize=16, fontweight="bold")
            ax.text(0.22, yy, l, color=TEXT_WHITE, fontsize=12, va="center")
            yy -= 0.075

        draw_rounded_box(ax, 0.52, 0.14, 0.43, 0.54, fc="#251d14", ec=AMBER, lw=2.2, r=0.022)
        ax.text(0.55, 0.62, "ROTA C · Brasil (2002–2013)", color=AMBER, fontsize=15, fontweight="bold")
        ax.text(0.55, 0.57, "Superávit pesado derrotado pelo juro extremo", color=TEXT_MUTED, fontsize=10.5)
        stats_c = [
            ("-16,5 p.p.", "Queda menor da Dívida/PIB", TEXT_WHITE),
            ("+3,78% a.a.", "Crescimento Real do PIB", TEXT_WHITE),
            ("18,9% PIB", "FBKF menor | Indústria 13,2%", AMBER),
            ("+4,37% PIB", "TRIPLO do superávit primário!", AMBER),
            ("+5,25% a.a.", "MAIOR juro real da amostra!", RED),
        ]
        yy = 0.49
        for v, l, col in stats_c:
            ax.text(0.55, yy, v, color=col, fontsize=16, fontweight="bold")
            ax.text(0.69, yy, l, color=TEXT_WHITE, fontsize=12, va="center")
            yy -= 0.075
    return fig


def render_cena05(is_mobile: bool):
    fig, ax = setup_canvas(is_mobile)
    pilares = [
        ("A7", "Quebrar o Resíduo Brasil", "Spread, garantias e mercado longo → -23,6 p.p. DLSP", TEAL_BRIGHT),
        ("A8", "Arquitetura Monetária & Crédito Produtivo", "Compulsório produtivo + crédito gargalos → -8,8 a -13 p.p.", BLUE),
        ("A2", "Crescimento do Denominador (g)", "Reforma Tributária + PTF + obras → +6,2% a +7,0% PIB", GREEN),
        ("A3", "Renúncias (-30%) + Justiça Tributária", "Aritmética real (-s) sem taxar base → -15,7 p.p. DLSP", AMBER),
        ("A1 + A9", "Sair das LFTs + Escudo do Dólar", "Menos Selic diária + IOF prudencial + exportações", "#a78bfa"),
    ]
    if is_mobile:
        ax.text(0.06, 0.895, "AS 5 FRENTES QUE FUNCIONAM SEM MÁGICA", color=TEAL_BRIGHT, fontsize=15, fontweight="bold")
        ax.text(0.06, 0.825, "Nenhuma alavanca resolve\nsozinha — o combo resolve", color=TEXT_WHITE, fontsize=29, fontweight="bold", linespacing=1.18, va="top")
        y0 = 0.62
        for code, tit, sub, col in pilares:
            draw_rounded_box(ax, 0.06, y0, 0.88, 0.105, fc=BG_CARD, ec=col, lw=2.0, r=0.02)
            draw_rounded_box(ax, 0.08, y0 + 0.022, 0.17, 0.062, fc=col, ec=col, lw=1.0, r=0.014)
            ax.text(0.165, y0 + 0.053, code, color=BG_DARK, fontsize=16, fontweight="bold", ha="center", va="center")
            ax.text(0.275, y0 + 0.068, tit, color=TEXT_WHITE, fontsize=16.5, fontweight="bold", va="center")
            ax.text(0.275, y0 + 0.028, sub, color=TEXT_MUTED, fontsize=13, va="center")
            y0 -= 0.125
    else:
        ax.text(0.05, 0.84, "BLOCO E3 · AS 5 FRENTES REAIS (SEM VIÉS DE 'SELIC MÁGICA')", color=TEAL_BRIGHT, fontsize=12, fontweight="bold")
        ax.text(0.05, 0.77, "Nenhuma bala de prata resolve sob Fed 4,75% — o combo estrutural funciona", color=TEXT_WHITE, fontsize=22, fontweight="bold", va="top")
        y0 = 0.59
        for code, tit, sub, col in pilares:
            draw_rounded_box(ax, 0.05, y0, 0.90, 0.088, fc=BG_CARD, ec=col, lw=1.8, r=0.016)
            draw_rounded_box(ax, 0.065, y0 + 0.016, 0.10, 0.056, fc=col, ec=col, lw=1.0, r=0.012)
            ax.text(0.115, y0 + 0.044, code, color=BG_DARK, fontsize=13.5, fontweight="bold", ha="center", va="center")
            ax.text(0.185, y0 + 0.044, tit, color=TEXT_WHITE, fontsize=14.5, fontweight="bold", va="center")
            ax.text(0.93, y0 + 0.044, sub, color=TEXT_MUTED, fontsize=12, ha="right", va="center")
            y0 -= 0.108
    return fig


def render_cena06(is_mobile: bool):
    fig, ax = setup_canvas(is_mobile)
    rows = [
        ("0. Inércia (Fed 4,75%)", 137.8, 0.0, 0.0, RED),
        ("1. Pacto Ortodoxo", 96.9, 5.2, 5.3, AMBER),
        ("2. Heterodoxo (A8+A9)", 97.0, 16.1, 20.9, TEAL_BRIGHT),
        ("3. Pacto Convergente", 84.7, 15.3, 18.1, GREEN),
    ]
    if is_mobile:
        ax.text(0.06, 0.895, "PLACAR 2036 · LENTE EMPÍRICA PURA (DADOS REAIS)", color=GREEN, fontsize=14.5, fontweight="bold")
        ax.text(0.06, 0.825, "3 Receitas Sem Mágica\n(sob Fed a 4,75%)", color=TEXT_WHITE, fontsize=30, fontweight="bold", linespacing=1.18, va="top")

        y0 = 0.60
        for nome, dbgg, pib, r40, col in rows:
            draw_rounded_box(ax, 0.06, y0, 0.88, 0.125, fc=BG_CARD, ec=col, lw=2.2, r=0.02)
            ax.text(0.095, y0 + 0.092, nome, color=TEXT_WHITE, fontsize=18, fontweight="bold", va="center")
            # Barra proporcional DBGG (max 150%)
            bw = 0.56 * (dbgg / 150.0)
            ax.add_patch(mpatches.Rectangle((0.095, y0 + 0.044), bw, 0.026, facecolor=col, zorder=3))
            ax.text(0.095 + bw + 0.02, y0 + 0.057, f"DBGG {dbgg:.1f}%", color=col, fontsize=16, fontweight="bold", va="center")
            sub = "Base de comparação (bola de neve)" if pib == 0 else f"PIB {pib:+.1f}%   ·   Renda 40% mais pobres {r40:+.1f}%"
            ax.text(0.095, y0 + 0.018, sub, color=TEXT_MUTED if pib == 0 else TEXT_WHITE, fontsize=14, va="center")
            y0 -= 0.145

        draw_rounded_box(ax, 0.06, 0.075, 0.88, 0.072, fc="#0f2920", ec=GREEN, lw=1.6, r=0.016)
        ax.text(0.50, 0.111, "Convergente estabiliza DBGG em ~84% (81% na HET) com +18% na base!", color=GREEN, fontsize=14, fontweight="bold", ha="center", va="center")
    else:
        ax.text(0.05, 0.84, "PLACAR 2036 · 300.000 SIMULAÇÕES MONTE CARLO SEM MÁGICA (LENTE EMPÍRICA PURA)", color=GREEN, fontsize=12, fontweight="bold")
        ax.text(0.05, 0.77, "Heterodoxo empata em dívida com 3× mais PIB; Convergente estabiliza em ~84%", color=TEXT_WHITE, fontsize=21.5, fontweight="bold", va="top")

        y0 = 0.57
        for nome, dbgg, pib, r40, col in rows:
            draw_rounded_box(ax, 0.05, y0, 0.90, 0.102, fc=BG_CARD, ec=col, lw=2.0, r=0.016)
            ax.text(0.075, y0 + 0.051, nome, color=TEXT_WHITE, fontsize=14.5, fontweight="bold", va="center")
            # Barra DBGG
            bx = 0.34
            bw = 0.30 * (dbgg / 150.0)
            ax.add_patch(mpatches.Rectangle((bx, y0 + 0.032), bw, 0.038, facecolor=col, zorder=3))
            ax.text(bx + bw + 0.012, y0 + 0.051, f"{dbgg:.1f}%", color=col, fontsize=14.5, fontweight="bold", va="center")
            if pib > 0:
                ax.text(0.75, y0 + 0.068, f"PIB: +{pib:.1f}%", color=TEXT_WHITE, fontsize=13.5, fontweight="bold", va="center")
                ax.text(0.75, y0 + 0.030, f"Renda 40%: +{r40:.1f}%", color=TEAL_BRIGHT, fontsize=13, fontweight="bold", va="center")
            else:
                ax.text(0.75, y0 + 0.051, "Linha de base (0%)", color=TEXT_MUTED, fontsize=12.5, va="center")
            y0 -= 0.122
    return fig


def render_cena07(is_mobile: bool):
    fig, ax = setup_canvas(is_mobile)
    if is_mobile:
        ax.text(0.50, 0.78, "SEM DOGMA.\nCOM DADOS ABERTOS.", color=TEAL_BRIGHT, fontsize=32, fontweight="bold", ha="center", va="center", linespacing=1.25)
        draw_rounded_box(ax, 0.08, 0.41, 0.84, 0.27, fc=BG_CARD, ec=TEAL, lw=2.2, r=0.025)
        ax.text(0.50, 0.62, "Explore agora neste subtópico:", color=TEXT_WHITE, fontsize=20, fontweight="bold", ha="center")
        ax.text(0.50, 0.54, "• As 9 hipóteses detalhadas sem economês\n• Gráfico interativo do Risco Fiscal Real\n• Placar nas 3 escolas (EMP / HET / ORT)\n• Links diretos para os estudos do Portal", color=TEXT_MUTED, fontsize=16, ha="center", va="center", linespacing=1.65)
        draw_rounded_box(ax, 0.16, 0.24, 0.68, 0.09, fc=TEAL, ec=TEAL, lw=1.0, r=0.022)
        ax.text(0.50, 0.285, "brasilconhece.com.br", color=BG_DARK, fontsize=22, fontweight="bold", ha="center", va="center")
    else:
        ax.text(0.50, 0.72, "Sem dogma único — uma saída produtiva e financeira sob medida", color=TEXT_WHITE, fontsize=25, fontweight="bold", ha="center", va="center")
        draw_rounded_box(ax, 0.12, 0.26, 0.76, 0.34, fc=BG_CARD, ec=TEAL, lw=2.2, r=0.022)
        ax.text(0.50, 0.51, "Explore abaixo nesta página:", color=TEAL_BRIGHT, fontsize=17, fontweight="bold", ha="center")
        ax.text(0.50, 0.38, "9 Hipóteses Interativas  ·  Gráfico do Risco Fiscal Real  ·  Placar 2036 nas 3 Escolas\nConexão direta com Fiscal vs. Juros, Banco Central, Projeções 2036 e Produtividade", color=TEXT_MUTED, fontsize=14, ha="center", va="center", linespacing=1.65)
        draw_rounded_box(ax, 0.34, 0.12, 0.32, 0.085, fc=TEAL, ec=TEAL, lw=1.0, r=0.018)
        ax.text(0.50, 0.162, "Movimento Brasil Conhece", color=BG_DARK, fontsize=16, fontweight="bold", ha="center", va="center")
    return fig


RENDERERS = [
    render_cena01,
    render_cena02,
    render_cena03,
    render_cena04,
    render_cena05,
    render_cena06,
    render_cena07,
]


def build_variant(is_mobile: bool, meta: dict):
    tag = "mobile_9x16" if is_mobile else "desktop_16x9"
    slides_dir = os.path.join(BUILD_DIR, f"slides_{tag}")
    os.makedirs(slides_dir, exist_ok=True)

    concat_txt = os.path.join(BUILD_DIR, f"slides_{tag}.txt")
    lines = []
    slide_paths = []
    for i, (cena, fn) in enumerate(zip(meta["cenas"], RENDERERS), start=1):
        fig = fn(is_mobile)
        png_p = os.path.join(slides_dir, f"slide_{i:02d}.png")
        fig.savefig(png_p, dpi=100, facecolor=BG_DARK)
        plt.close(fig)
        slide_paths.append(png_p)
        safe_p = png_p.replace("\\", "/")
        lines.append(f"file '{safe_p}'")
        lines.append(f"duration {cena['scene_dur']:.3f}")
    # Repetir ultimo frame conforme especificacao ffmpeg concat demuxer
    lines.append(f"file '{slide_paths[-1].replace(chr(92), '/')}'")

    with open(concat_txt, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    # Poster JPG a partir do Slide 1
    poster_name = "poster_estudo11_mobile.jpg" if is_mobile else "poster_estudo11_desktop.jpg"
    poster_out = os.path.join(MIDIA_DIR, poster_name)
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run(
        [ffmpeg, "-y", "-i", slide_paths[0], "-q:v", "3", poster_out],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )

    out_mp4 = os.path.join(MIDIA_DIR, f"video_estudo11_divida_{tag}.mp4")
    # Renderizar MP4 web-ready (H.264, yuv420p, +faststart, AAC)
    subprocess.run(
        [
            ffmpeg, "-y",
            "-f", "concat", "-safe", "0", "-i", concat_txt,
            "-i", meta["master_audio"],
            "-c:v", "libx264", "-tune", "stillimage", "-r", "24",
            "-pix_fmt", "yuv420p", "-crf", "23", "-preset", "medium",
            "-c:a", "copy", "-movflags", "+faststart", "-shortest",
            out_mp4,
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )
    sz_mb = os.path.getsize(out_mp4) / (1024 * 1024)
    print(f"OK [{tag}]: {out_mp4} ({sz_mb:.2f} MB) | Poster: {poster_out}")


def main():
    meta_path = os.path.join(BUILD_DIR, "cenas_audio_meta.json")
    with open(meta_path, "r", encoding="utf-8") as f:
        meta = json.load(f)
    build_variant(is_mobile=False, meta=meta)
    build_variant(is_mobile=True, meta=meta)
    print("Ambos os vídeos (Desktop 16:9 e Mobile 9:16) gerados com sucesso!")


if __name__ == "__main__":
    main()
