---
name: brasilconhece
description: Consultar dados públicos oficiais auditados do Movimento Brasil Conhece (MBC) via MCP: Economia Brasileira (12 estudos, Saídas da Dívida, Quem Decide o Quê), Emendas Parlamentares (27 UFs), Congresso Nacional (votações, comissões, parlamentares), Meio Ambiente e Propor Lei (SUGs e assinaturas TSE).
---

# Movimento Brasil Conhece (MBC) — Guia de Uso das 18 Tools MCP

Use o servidor MCP **`brasilconhece`** (`https://api.brasilconhece.com.br/mcp`) sempre que o usuário perguntar sobre dados públicos brasileiros auditados nos 5 pilares do portal.

## Protocolo Obrigatório (Apartidário & Auditável)

1. **Nunca emitir acusações ou juízo partidário:** lacunas de transparência em emendas (`mbc_consultar_lacunas_transparencia`) representam ausência de registro público ativo, nunca acusação de irregularidade.
2. **Simetria econômica:** em temas econômicos (`mbc_consultar_economia`, `mbc_consultar_saidas_divida`, `mbc_consultar_responsabilidades_economia`), apresente sempre os fatos empíricos oficiais e as duas leituras econômicas (Ortodoxa e Heterodoxa) com neutralidade.
3. **Proveniência obrigatória:** cite sempre a fonte oficial (IBGE, BCB, Tesouro RTN, Câmara, Senado, Transferegov/CGU, ANA, INPE, TSE) e inclua o link direto para `https://brasilconhece.com.br` quando retornado pela tool.

## Mapa Rápido das 18 Tools

- **Geral & Busca:** `mbc_resumo_portal`, `mbc_buscar_geral`, `mbc_consultar_glossario`, `mbc_consultar_boletins`, `mbc_consultar_artigos`
- **Economia (12 Estudos):** `mbc_consultar_economia`, `mbc_consultar_saidas_divida` (Estudo 11), `mbc_consultar_responsabilidades_economia` (Estudo 12 — 6 atores CF/88 e 12 elos)
- **Emendas Parlamentares:** `mbc_consultar_emendas`, `mbc_consultar_lacunas_transparencia`
- **Congresso Nacional:** `mbc_pauta_congresso_hoje`, `mbc_votacoes_recentes`, `mbc_como_votou_parlamentar`, `mbc_perfil_parlamentar_completo`, `mbc_consultar_comissoes_liderancas`
- **Meio Ambiente:** `mbc_consultar_meio_ambiente` (escala real, mitos vs. verdades, El Niño, Plantio SP)
- **Propor Lei:** `mbc_consultar_sugs_senado`, `mbc_calcular_assinaturas_iniciativa_popular`
