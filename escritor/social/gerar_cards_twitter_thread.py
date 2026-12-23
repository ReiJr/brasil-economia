#!/usr/bin/env python3
"""
Gera 4 imagens editoriais 1200x675 (16:9) em alta nitidez para a Thread de 5 tweets no X/Twitter
(Tweet 1 = Vídeo de apresentação; Tweets 2..5 = 1 imagem explicativa por reply).
Salva em portal_mbc/social/twitter_thread/.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

from gerar_cards_artigo import (  # noqa: E402
    BORDER,
    CREAM,
    CREAM_MUTED,
    EMERALD,
    EMERALD_DARK,
    EMERALD_MID,
    EMERALD_SOFT,
    GOLD,
    GOLD_BRIGHT,
    GOLD_SOFT,
    INK,
    INK_SOFT,
    MUTED,
    ROOT,
    WHITE,
    draw_lines,
    draw_mbc_emblem,
    fit_lines,
    font,
)

TW, TH = 1200, 675
BLUE = (21, 83, 138)
BLUE_SOFT = (232, 241, 250)


def render_twitter_card(spec: dict[str, Any]) -> Image.Image:
    dark = spec.get("dark", False)
    img = Image.new("RGB", (TW, TH), EMERALD_DARK if dark else CREAM)
    draw = ImageDraw.Draw(img)
    accent = spec["accent"]

    # Header institucional
    draw.rectangle([0, 0, TW, 92], fill=EMERALD_DARK)
    draw.rectangle([0, 92, TW, 98], fill=accent)
    draw_mbc_emblem(draw, 54, 46, radius=24)
    draw.text((94, 21), spec["eyebrow"], font=font("sans_bold", 19), fill=GOLD_BRIGHT)
    draw.text((94, 49), "Movimento Brasil Conhece (MBC)  ·  brasilconhece.com.br", font=font("sans", 15), fill=CREAM_MUTED)
    step_txt = spec["step"]
    tw_s = draw.textlength(step_txt, font=font("sans_bold", 19))
    draw.text((TW - 36 - tw_s, 34), step_txt, font=font("sans_bold", 19), fill=WHITE)

    # Título e subtítulo
    f_t, l_t, sz_t = fit_lines(draw, spec["titulo"], "serif_bold", 34, 26, TW - 76, 2)
    cy = draw_lines(draw, 38, 118, l_t, f_t, WHITE if dark else EMERALD_DARK, int(sz_t * 1.18))
    f_s, l_s, _ = fit_lines(draw, spec["subtitulo"], "sans", 19, 16, TW - 76, 2)
    cy = draw_lines(draw, 38, cy + 6, l_s, f_s, CREAM_MUTED if dark else INK_SOFT, 25)

    # Corpo principal: esquerda (3 ações/recursos) + direita (2-3 métricas reais)
    body_top = max(cy + 18, 216)
    body_bot = TH - 54
    left_r = 760
    right_l = 782

    # Coluna esquerda: cards de ações práticas
    itens = spec["itens"]
    gap = 14
    card_h = ((body_bot - body_top) - gap * (len(itens) - 1)) // len(itens)
    for idx, (tit, desc) in enumerate(itens):
        top = body_top + idx * (card_h + gap)
        bot = top + card_h
        bg = (9, 66, 48) if dark else WHITE
        bd = GOLD_BRIGHT if (dark and idx == 0) else (accent if idx == 0 else BORDER)
        draw.rounded_rectangle([38, top, left_r, bot], radius=16, fill=bg, outline=bd, width=2)
        draw.ellipse([58, top + (card_h - 42) // 2, 100, top + (card_h - 42) // 2 + 42], fill=accent)
        draw.text((72, top + (card_h - 42) // 2 + 8), str(idx + 1), font=font("sans_bold", 21), fill=EMERALD_DARK if accent == GOLD_BRIGHT else WHITE)
        draw.text((118, top + 16), tit, font=font("sans_bold", 20), fill=GOLD_BRIGHT if dark else EMERALD_DARK)
        f_d, l_d, sz_d = fit_lines(draw, desc, "sans", 17, 14, left_r - 138, 3)
        draw_lines(draw, 118, top + 46, l_d, f_d, WHITE if dark else INK_SOFT, int(sz_d * 1.32))

    # Coluna direita: KPIs auditados
    kpis = spec["kpis"]
    kgap = 14
    kh = ((body_bot - body_top) - kgap * (len(kpis) - 1)) // len(kpis)
    for idx, (val, rot, fonte) in enumerate(kpis):
        kt = body_top + idx * (kh + kgap)
        kb = kt + kh
        is_first = idx == 0
        kbg = EMERALD_MID if (dark and is_first) else (EMERALD_DARK if is_first else (9, 66, 48) if dark else WHITE)
        kbd = GOLD_BRIGHT if is_first else ((56, 130, 104) if dark else BORDER)
        draw.rounded_rectangle([right_l, kt, TW - 38, kb], radius=16, fill=kbg, outline=kbd, width=2)
        f_v, l_v, _ = fit_lines(draw, val, "serif_bold", 34, 24, TW - 38 - right_l - 36, 1)
        draw.text((right_l + 20, kt + 18), l_v[0] if l_v else val, font=f_v, fill=GOLD_BRIGHT if (is_first or dark) else EMERALD)
        f_r, l_r, _ = fit_lines(draw, rot, "sans_bold", 17, 14, TW - 38 - right_l - 36, 2)
        ry = draw_lines(draw, right_l + 20, kt + 64, l_r, f_r, WHITE if (is_first or dark) else INK, 21)
        draw.text((right_l + 20, min(kb - 26, ry + 6)), fonte[:34], font=font("sans", 13), fill=CREAM_MUTED if (is_first or dark) else MUTED)

    # Rodapé
    draw.text((38, TH - 35), spec["rodape"], font=font("sans", 14), fill=CREAM_MUTED if dark else MUTED)
    return img


CARDS_SPEC = [
    {
        "arquivo": "tweet_02_economia.jpg",
        "eyebrow": "PILAR 1  |  ECONOMIA BRASILEIRA (1989–2026*)",
        "step": "2 / 5",
        "accent": GOLD_BRIGHT,
        "titulo": "Entenda a Economia do Brasil sem economês e sem viés",
        "subtitulo": "Dados oficiais do BCB, IBGE e Tesouro Nacional ouvindo as duas escolas econômicas (ortodoxa e heterodoxa).",
        "itens": [
            ("7 Estudos Oficiais + Banco Central", "Linha do tempo de 1989 a 2026: Selic, IPCA, Dívida Bruta, emprego, indústria e produtividade."),
            ("Simulador Interativo até 2036", "Teste cenários de juros, meta fiscal e investimento público e veja o impacto no PIB e na dívida."),
            ("Glossário Cidadão (46 termos)", "Selic, DBGG, Spread, IPCA e GND 4 explicados em português claro com exemplos práticos."),
        ],
        "kpis": [
            ("9,18%", "Juro real oficial (out/2026)", "Fonte: BCB SGS / IBGE"),
            ("83,7% PIB", "Dívida Bruta (DBGG) oficial", "Fonte: BCB / Tesouro RTN"),
            ("7 estudos", "Simulador + 46 termos no glossário", "brasilconhece.com.br/economia"),
        ],
        "rodape": "100% Dados Oficiais (BCB, IBGE, Tesouro, FMI, BIS) · Simetria econômica obrigatória",
    },
    {
        "arquivo": "tweet_03_emendas.jpg",
        "eyebrow": "PILAR 2  |  RADAR CONSULTIVO DE EMENDAS (27 UFs)",
        "step": "3 / 5",
        "accent": EMERALD,
        "titulo": "Rastreie as emendas da sua cidade e use a LAI em 5 minutos",
        "subtitulo": "Consulte repasses federais nos 27 estados, veja o que já foi executado e gere pedidos oficiais de transparência.",
        "itens": [
            ("Filtre seu Estado e Município", "Pesquise em 27 UFs e 729 cidades e clique em Inspecionar para ver conta, empenho e pagamentos."),
            ("Lacunas de Transparência", "Identifica automaticamente quando falta execução declarada, fornecedor ou contrato no PNCP."),
            ("Minutas Prontas da LAI (Fala.BR)", "Copie o pedido pronto com o código exato da emenda — prazo legal de resposta: 20 dias."),
        ],
        "kpis": [
            ("2.205", "Emendas rastreadas (27 UFs)", "Fonte: CGU / Transferegov"),
            ("729 cidades", "Municípios no Radar MBC", "R$ 13,69 bi monitorados"),
            ("2.391 LAI", "Minutas prontas para revisar", "brasilconhece.com.br/emendas"),
        ],
        "rodape": "Protocolo estrito de Não-Acusação · Ferramenta consultiva baseada na Lei nº 12.527/2011 (LAI)",
    },
    {
        "arquivo": "tweet_04_congresso.jpg",
        "eyebrow": "PILAR 3  |  DIA LEGISLATIVO FEDERAL (CONGRESSO)",
        "step": "4 / 5",
        "accent": BLUE,
        "titulo": "Acompanhe como deputados e senadores votam sem juridiquês",
        "subtitulo": "Votações nominais e simbólicas da Câmara e do Senado, pauta do dia e perfil completo de 596 parlamentares.",
        "itens": [
            ("Placar de Votações de Mérito", "Oculte requerimentos processuais em 1 clique e filtre projetos por Economia, Saúde ou Educação."),
            ("Parlamentares (Votos × Emendas)", "Veja os votos nominais individuais e as emendas do representante do seu estado lado a lado."),
            ("Glossário Legislativo (17 termos)", "Entenda a diferença real entre PL, PLP, PEC, destaque, obstrução e votação simbólica."),
        ],
        "kpis": [
            ("596", "Parlamentares ativos auditados", "Câmara dos Deputados + Senado"),
            ("2.136", "Votos nominais individuais", "Com link para a fonte oficial"),
            ("67 votações", "Na janela legislativa recente", "brasilconhece.com.br/congresso"),
        ],
        "rodape": "Fontes oficiais: Câmara dos Deputados (API v2) & Senado Dados Abertos · Auditável por SHA-256",
    },
    {
        "arquivo": "tweet_05_futuro_contribua.jpg",
        "eyebrow": "COMUNIDADE & FUTURO  |  O PORTAL VAI CRESCER AINDA MAIS",
        "step": "5 / 5",
        "accent": GOLD_BRIGHT,
        "dark": True,
        "titulo": "Aberto, gratuito, em crescimento — e aberto a contribuições!",
        "subtitulo": "Artigos com gráficos e Reels toda Seg, Qua e Sex + novas áreas públicas chegando. Venha construir junto!",
        "itens": [
            ("Artigos + Gráficos + Reels (Seg/Qua/Sex)", "Conteúdo profundo em linguagem simples para proteger seu bolso e exercer cidadania."),
            ("Portal em Expansão Contínua", "Arquitetura aberta pronta para novas análises, mais cidades e novas instituições públicas."),
            ("Contribua com o Movimento", "Envie sugestões, melhorias, correções auditáveis ou ideias: contato@brasilconhece.com.br"),
        ],
        "kpis": [
            ("100% Grátis", "Sem anúncios · Sem rastreadores", "Acesso aberto a todo cidadão"),
            ("@brasilconhece", "Instagram & Facebook oficiais", "Artigos, carrosséis e Reels"),
            ("brasilconhece", ".com.br · Acesse e compartilhe!", "Mande também no WhatsApp"),
        ],
        "rodape": "Movimento Brasil Conhece (MBC) · Código aberto · Dados públicos auditáveis · contato@brasilconhece.com.br",
    },
]


def main() -> None:
    out_dir = ROOT / "portal_mbc" / "social" / "twitter_thread"
    out_dir.mkdir(parents=True, exist_ok=True)
    for spec in CARDS_SPEC:
        img = render_twitter_card(spec)
        out = out_dir / spec["arquivo"]
        img.convert("RGB").save(out, format="JPEG", quality=92, optimize=True)
        print(f"OK : {out}")


if __name__ == "__main__":
    main()
