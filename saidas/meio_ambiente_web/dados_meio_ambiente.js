/* Gerado automaticamente pelo pipeline determinístico do Pilar Meio Ambiente (MBC) — Aprovado pelo Agente 2 */
window.MEIO_AMBIENTE_MBC_DATA = {
  "versao_schema": "1.0.0",
  "gerado_em_utc": "2026-12-26T05:18:59.681Z",
  "protocolo": "meio_ambiente/PROTOCOLO_AMBIENTAL.md",
  "resumo": {
    "total_fontes_oficiais": 6,
    "total_indicadores": 15,
    "total_mitos_verdades": 8,
    "total_comparativos": 4,
    "total_lacunas": 4,
    "total_minutas_lai": 4,
    "total_pautas_congresso": 17,
    "total_termos_glossario": 14,
    "kpis_destaque": {
      "agua_irrigacao_pct": 50.5,
      "agua_perdas_rede_pct": 39.5,
      "esgoto_tratado_pct": 52.2,
      "gee_uso_terra_agro_pct": 74,
      "reciclagem_secos_pct": 8.7,
      "lixoes_inadequado_pct": 40.3,
      "ibama_prescricao_bi": 1.65,
      "ibama_efetivo_pct": 52
    }
  },
  "fontes_oficiais": [
    {
      "fonte_id": "ABREMA_PNRS",
      "fonte_sistema": "ABREMA_SNIS_RSU",
      "orgao_publicador": "ABREMA (Panorama dos Resíduos Sólidos) & SINISA/PNRS",
      "titulo_base": "Panorama dos Resíduos Sólidos Urbanos no Brasil (Geração, Reciclagem e Lixões)",
      "periodo_referencia": "Ano-base 2024 (Panorama 2025)",
      "fonte_url": "https://www.abrema.org.br/panorama/",
      "arquivo_raw": "abrema_residuos_solidos.json",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "0761a73cfa92901e23272d11230b08b545e6885477830ae2172052980b9d2ee1"
    },
    {
      "fonte_id": "ANA_CONJUNTURA",
      "fonte_sistema": "ANA_CONJUNTURA",
      "orgao_publicador": "Agência Nacional de Águas e Saneamento Básico (ANA)",
      "titulo_base": "Conjuntura dos Recursos Hídricos no Brasil — Usos Consuntivos da Água",
      "periodo_referencia": "2024–2025 (Consolidado)",
      "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
      "arquivo_raw": "ana_conjuntura_recursos_hidricos.json",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "b03d48b9614e0cd107e6b7401427b04d29a65b28e07f3005788ef0c4ce077f31"
    },
    {
      "fonte_id": "IBAMA_SIOP_FISCALIZACAO",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "orgao_publicador": "IBAMA Dados Abertos · SIOP/Tesouro · Transparência Internacional Brasil",
      "titulo_base": "Arrecadação e Prescrição de Multas Ambientais, Efetivo IBAMA e Orçamento Gestão Ambiental",
      "periodo_referencia": "2020–2024",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "arquivo_raw": "ibama_multas_fiscalizacao_orcamento.json",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
    },
    {
      "fonte_id": "INPE_PRODES_MAPBIOMAS",
      "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
      "orgao_publicador": "INPE (PRODES/TerraBrasilis) & MapBiomas Alerta (RAD)",
      "titulo_base": "Taxas Oficiais de Desmatamento (Amazônia e Cerrado) e Vetores Econômicos",
      "periodo_referencia": "2024–2025",
      "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
      "arquivo_raw": "inpe_prodes_mapbiomas_desmatamento.json",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "7ea41ddf75d65a02cfae26ad6cf12ad6fda08aef34485983eba13388a09c5fed"
    },
    {
      "fonte_id": "SEEG_OBSERVATORIO_CLIMA",
      "fonte_sistema": "SEEG_OC_MCTI",
      "orgao_publicador": "SEEG / Observatório do Clima (metodologia IPCC/MCTI)",
      "titulo_base": "SEEG Coleção 12 — Emissões Brutas de Gases de Efeito Estufa no Brasil por Setor",
      "periodo_referencia": "Ano-base 2023 (Publicado 2024)",
      "fonte_url": "https://seeg.eco.br/",
      "arquivo_raw": "seeg_emissoes_gee_brasil.json",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "a08dcb60e4ee34f48bb5102116200f186127167c9f6991b7ff89a4fb8fb80a42"
    },
    {
      "fonte_id": "SINISA_SNIS",
      "fonte_sistema": "SINISA_SNIS",
      "orgao_publicador": "Ministério das Cidades — SINISA / SNIS",
      "titulo_base": "Sistema Nacional de Informações em Saneamento Básico (Água e Esgoto)",
      "periodo_referencia": "2023–2024 (Consolidado)",
      "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
      "arquivo_raw": "sinisa_snis_saneamento.json",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c95d59b892aa9abc0da239fea61a4ccd2dddbb240982d30a3f0f25aea463818a"
    }
  ],
  "indicadores": [
    {
      "indicador_id": "IND-AGUA-IRRIGACAO",
      "eixo": "agua_saneamento",
      "titulo": "Água retirada para Irrigação (Agricultura Irrigada)",
      "valor": 50.5,
      "unidade": "% da retirada total",
      "periodo": "2024–2025",
      "vetor_responsavel": "empresas_setores",
      "resumo_cidadao": "Mais da metade de toda a água retirada de rios e aquíferos no Brasil vai para a irrigação agrícola.",
      "nota_metodologica": "Média consolidada da faixa ANA (50,3% a 50,8%) na Conjuntura dos Recursos Hídricos.",
      "fonte_id": "ANA_CONJUNTURA",
      "fonte_sistema": "ANA_CONJUNTURA",
      "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "b03d48b9614e0cd107e6b7401427b04d29a65b28e07f3005788ef0c4ce077f31"
    },
    {
      "indicador_id": "IND-AGUA-PERDAS-REDE",
      "eixo": "agua_saneamento",
      "titulo": "Água tratada perdida na distribuição (vazamentos e falhas)",
      "valor": 39.5,
      "unidade": "% da água produzida",
      "periodo": "2023–2024",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "Quase 4 em cada 10 litros de água já tratada se perdem nas tubulações e redes antes de chegar ao cidadão.",
      "nota_metodologica": "SINISA/SNIS (faixa 39% a 40%). Meta do Marco Legal do Saneamento (Lei nº 14.026/2020): reduzir para até 25% até 2033.",
      "fonte_id": "SINISA_SNIS",
      "fonte_sistema": "SINISA_SNIS",
      "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c95d59b892aa9abc0da239fea61a4ccd2dddbb240982d30a3f0f25aea463818a"
    },
    {
      "indicador_id": "IND-AGUA-URBANO",
      "eixo": "agua_saneamento",
      "titulo": "Água retirada para Abastecimento Urbano",
      "valor": 23.8,
      "unidade": "% da retirada total",
      "periodo": "2024–2025",
      "vetor_responsavel": "misto",
      "resumo_cidadao": "O abastecimento urbano representa menos de um quarto da retirada — e inclui residências, comércio, serviços públicos e vazamentos na rede.",
      "nota_metodologica": "Consolidado ANA (22% a 23,9%). Não equivale ao consumo doméstico líquido, pois sofre ~39,5% de perdas na rede.",
      "fonte_id": "ANA_CONJUNTURA",
      "fonte_sistema": "ANA_CONJUNTURA",
      "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "b03d48b9614e0cd107e6b7401427b04d29a65b28e07f3005788ef0c4ce077f31"
    },
    {
      "indicador_id": "IND-ESGOTO-TRATADO",
      "eixo": "agua_saneamento",
      "titulo": "Esgoto tratado sobre o total gerado no Brasil",
      "valor": 52.2,
      "unidade": "% do esgoto gerado",
      "periodo": "2023–2024",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "Quase metade do esgoto gerado no Brasil (47,8%) ainda é despejada sem tratamento adequado em rios e corpos hídricos.",
      "nota_metodologica": "SINISA/SNIS (faixa 50% a 55%). Meta do Marco Legal do Saneamento: 90% de coleta e tratamento até 2033.",
      "fonte_id": "SINISA_SNIS",
      "fonte_sistema": "SINISA_SNIS",
      "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c95d59b892aa9abc0da239fea61a4ccd2dddbb240982d30a3f0f25aea463818a"
    },
    {
      "indicador_id": "IND-DESMAT-AMAZONIA-2025",
      "eixo": "clima_emissoes",
      "titulo": "Taxa oficial de desmatamento na Amazônia Legal (PRODES 2025)",
      "valor": 5796,
      "unidade": "km²/ano",
      "periodo": "2025",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "Queda de 11,08% frente a 2024 (6.288 km²) — evidência de que fiscalização estatal ativa derruba o desmatamento.",
      "nota_metodologica": "INPE PRODES 2025. Menor patamar em 11 anos, mas ainda exige fiscalização contínua e rastreabilidade.",
      "fonte_id": "INPE_PRODES_MAPBIOMAS",
      "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
      "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "7ea41ddf75d65a02cfae26ad6cf12ad6fda08aef34485983eba13388a09c5fed"
    },
    {
      "indicador_id": "IND-DESMAT-CERRADO-2025",
      "eixo": "clima_emissoes",
      "titulo": "Taxa oficial de desmatamento no Cerrado (PRODES 2025)",
      "valor": 7235,
      "unidade": "km²/ano",
      "periodo": "2025",
      "vetor_responsavel": "empresas_setores",
      "resumo_cidadao": "Mesmo com queda de 11,49% vs. 2024 (8.174 km²), o Cerrado superou a Amazônia em área desmatada — ameaçando nascentes e bacias hídricas.",
      "nota_metodologica": "INPE PRODES 2025 e MapBiomas Alerta (~97% dos alertas no país ligados à expansão agropecuária).",
      "fonte_id": "INPE_PRODES_MAPBIOMAS",
      "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
      "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "7ea41ddf75d65a02cfae26ad6cf12ad6fda08aef34485983eba13388a09c5fed"
    },
    {
      "indicador_id": "IND-GEE-AGROPECUARIA",
      "eixo": "clima_emissoes",
      "titulo": "Emissões brutas da Agropecuária",
      "valor": 28,
      "unidade": "% das emissões brutas",
      "periodo": "Ano-base 2023 (SEEG 12)",
      "vetor_responsavel": "empresas_setores",
      "resumo_cidadao": "Somada ao desmatamento (46%), a agropecuária (28%) eleva para 74% o peso estrutural da cadeia terra-alimento nas emissões brutas.",
      "nota_metodologica": "SEEG Coleção 12: 631 milhões de tCO₂e em 2023 (+2,2% vs. 2022). Nas emissões líquidas, lidera com ~38%.",
      "fonte_id": "SEEG_OBSERVATORIO_CLIMA",
      "fonte_sistema": "SEEG_OC_MCTI",
      "fonte_url": "https://seeg.eco.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "a08dcb60e4ee34f48bb5102116200f186127167c9f6991b7ff89a4fb8fb80a42"
    },
    {
      "indicador_id": "IND-GEE-ENERGIA",
      "eixo": "clima_emissoes",
      "titulo": "Emissões brutas do setor de Energia",
      "valor": 18,
      "unidade": "% das emissões brutas",
      "periodo": "Ano-base 2023 (SEEG 12)",
      "vetor_responsavel": "misto",
      "resumo_cidadao": "Inclui transporte rodoviário de cargas e passageiros, indústria energética e geração elétrica (420 milhões de tCO₂e).",
      "nota_metodologica": "SEEG Coleção 12. Diferente de países europeus ou dos EUA, energia não é o principal vetor bruto no Brasil.",
      "fonte_id": "SEEG_OBSERVATORIO_CLIMA",
      "fonte_sistema": "SEEG_OC_MCTI",
      "fonte_url": "https://seeg.eco.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "a08dcb60e4ee34f48bb5102116200f186127167c9f6991b7ff89a4fb8fb80a42"
    },
    {
      "indicador_id": "IND-GEE-USO-TERRA",
      "eixo": "clima_emissoes",
      "titulo": "Emissões brutas por Mudança de Uso da Terra (Desmatamento)",
      "valor": 46,
      "unidade": "% das emissões brutas",
      "periodo": "Ano-base 2023 (SEEG 12)",
      "vetor_responsavel": "empresas_setores",
      "resumo_cidadao": "Quase metade das emissões brutas de gases de efeito estufa do Brasil vem de desmatamento e queimadas.",
      "nota_metodologica": "SEEG Coleção 12 (Observatório do Clima): 1,062 bilhão de tCO₂e em 2023 (queda de 24% vs. 2022).",
      "fonte_id": "SEEG_OBSERVATORIO_CLIMA",
      "fonte_sistema": "SEEG_OC_MCTI",
      "fonte_url": "https://seeg.eco.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "a08dcb60e4ee34f48bb5102116200f186127167c9f6991b7ff89a4fb8fb80a42"
    },
    {
      "indicador_id": "IND-IBAMA-ARRECADACAO-2024",
      "eixo": "fiscalizacao_estado",
      "titulo": "Multas ambientais efetivamente arrecadadas sobre o aplicado (2024)",
      "valor": 18.3,
      "unidade": "% do valor aplicado",
      "periodo": "2024",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "Mesmo com recorde de R$ 729 milhões arrecadados em 2024, menos de 1/5 das multas aplicadas no ano entra efetivamente nos cofres públicos.",
      "nota_metodologica": "IBAMA Dados Abertos e Transparência Internacional Brasil. No acumulado histórico, ~24% prescrevem ou são canceladas.",
      "fonte_id": "IBAMA_SIOP_FISCALIZACAO",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
    },
    {
      "indicador_id": "IND-IBAMA-EFETIVO",
      "eixo": "fiscalizacao_estado",
      "titulo": "Preenchimento do quadro efetivo de servidores do IBAMA",
      "valor": 52,
      "unidade": "% dos cargos previstos em lei",
      "periodo": "2024",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "O principal órgão federal de fiscalização ambiental opera com pouco mais da metade dos servidores previstos em lei.",
      "nota_metodologica": "Dados públicos administrativos IBAMA (faixa 50% a 53%). Afeta diretamente a fiscalização em campo e o julgamento de autos.",
      "fonte_id": "IBAMA_SIOP_FISCALIZACAO",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
    },
    {
      "indicador_id": "IND-IBAMA-PRESCRICAO",
      "eixo": "fiscalizacao_estado",
      "titulo": "Multas ambientais prescritas (2020–2024)",
      "valor": 1.65,
      "unidade": "R$ bilhões",
      "periodo": "2020–2024",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "Entre 2020 e 2024, o Estado deixou prescrever R$ 1,65 bilhão em multas ambientais — mais do que os R$ 1,45 bilhão arrecadados no mesmo período.",
      "nota_metodologica": "Levantamento baseado em dados oficiais do IBAMA (Transparência Internacional Brasil). Ligado ao déficit de ~48% no quadro efetivo do órgão.",
      "fonte_id": "IBAMA_SIOP_FISCALIZACAO",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
    },
    {
      "indicador_id": "IND-ORCAMENTO-AMBIENTAL",
      "eixo": "fiscalizacao_estado",
      "titulo": "Participação da Função 18 (Gestão Ambiental) frente ao PIB",
      "valor": 0.3,
      "unidade": "% do PIB (teto histórico)",
      "periodo": "Série recente (SIOP)",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "O orçamento federal de Gestão Ambiental historicamente fica abaixo de 0,3% do PIB, com verbas discricionárias de fiscalização vulneráveis a cortes.",
      "nota_metodologica": "SIOP / Painel do Orçamento Federal. A cobrança cidadã do orçamento no Congresso define a capacidade real do Estado.",
      "fonte_id": "IBAMA_SIOP_FISCALIZACAO",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
    },
    {
      "indicador_id": "IND-RSU-LIXOES",
      "eixo": "lixo_reciclagem",
      "titulo": "Resíduos com destinação final inadequada (lixões/aterros irregulares)",
      "valor": 40.3,
      "unidade": "% do RSU gerado",
      "periodo": "Ano-base 2024 (Panorama 2025)",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "Mais de 40% do lixo brasileiro ainda vai para cerca de 3.000 lixões e áreas irregulares, mesmo após vencido o prazo legal (agosto/2024).",
      "nota_metodologica": "ABREMA Panorama 2025 vs. prazo da Lei nº 12.305/2010 (PNRS) e Lei nº 14.026/2020.",
      "fonte_id": "ABREMA_PNRS",
      "fonte_sistema": "ABREMA_SNIS_RSU",
      "fonte_url": "https://www.abrema.org.br/panorama/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "0761a73cfa92901e23272d11230b08b545e6885477830ae2172052980b9d2ee1"
    },
    {
      "indicador_id": "IND-RSU-RECICLAGEM",
      "eixo": "lixo_reciclagem",
      "titulo": "Resíduos sólidos secos enviados à reciclagem no Brasil",
      "valor": 8.7,
      "unidade": "% do RSU gerado",
      "periodo": "Ano-base 2024 (Panorama 2025)",
      "vetor_responsavel": "empresas_setores",
      "resumo_cidadao": "Apenas 8,7% (7,1 mi t) de 81,6 milhões de toneladas geradas chegam à reciclagem — e 65% disso depende de catadores informais, não de logística reversa ou coleta seletiva plena.",
      "nota_metodologica": "ABREMA Panorama 2025: 4,6 mi t vêm de coleta informal/catadores e apenas 2,5 mi t da coleta seletiva pública.",
      "fonte_id": "ABREMA_PNRS",
      "fonte_sistema": "ABREMA_SNIS_RSU",
      "fonte_url": "https://www.abrema.org.br/panorama/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "0761a73cfa92901e23272d11230b08b545e6885477830ae2172052980b9d2ee1"
    }
  ],
  "comparativos": [
    {
      "comparativo_id": "COMP-AGUA-RETIRADA",
      "eixo": "agua_saneamento",
      "titulo": "Quem realmente retira a água no Brasil? (Usos Consuntivos)",
      "subtitulo": "Percentual da retirada total de água em rios, lagos e aquíferos (ANA Conjuntura 2024–2025).",
      "unidade": "%",
      "soma_esperada_100": 1,
      "itens_json": "[{\"label\":\"Irrigação (Agro)\",\"valor\":50.5,\"categoria\":\"empresas_setores\"},{\"label\":\"Abastecimento Urbano*\",\"valor\":23.8,\"categoria\":\"misto\"},{\"label\":\"Indústria\",\"valor\":9.5,\"categoria\":\"empresas_setores\"},{\"label\":\"Pecuária (Uso Animal)\",\"valor\":8,\"categoria\":\"empresas_setores\"},{\"label\":\"Termelétricas\",\"valor\":5,\"categoria\":\"empresas_setores\"},{\"label\":\"Abastecimento Rural\",\"valor\":1.6,\"categoria\":\"individual\"},{\"label\":\"Mineração\",\"valor\":1.6,\"categoria\":\"empresas_setores\"}]",
      "conclusao_escala": "Setores produtivos respondem por ~74,6% da retirada direta; nos 23,8% urbanos, ainda se perdem ~39,5% na rede antes da torneira.",
      "fonte_sistema": "ANA_CONJUNTURA",
      "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "b03d48b9614e0cd107e6b7401427b04d29a65b28e07f3005788ef0c4ce077f31",
      "itens": [
        {
          "label": "Irrigação (Agro)",
          "valor": 50.5,
          "categoria": "empresas_setores"
        },
        {
          "label": "Abastecimento Urbano*",
          "valor": 23.8,
          "categoria": "misto"
        },
        {
          "label": "Indústria",
          "valor": 9.5,
          "categoria": "empresas_setores"
        },
        {
          "label": "Pecuária (Uso Animal)",
          "valor": 8,
          "categoria": "empresas_setores"
        },
        {
          "label": "Termelétricas",
          "valor": 5,
          "categoria": "empresas_setores"
        },
        {
          "label": "Abastecimento Rural",
          "valor": 1.6,
          "categoria": "individual"
        },
        {
          "label": "Mineração",
          "valor": 1.6,
          "categoria": "empresas_setores"
        }
      ]
    },
    {
      "comparativo_id": "COMP-CLIMA-EMISSOES",
      "eixo": "clima_emissoes",
      "titulo": "De onde vêm as emissões brutas de gases de efeito estufa no Brasil?",
      "subtitulo": "Distribuição setorial oficial das emissões brutas (SEEG 12 — ano-base 2023, total 2,296 GtCO₂e).",
      "unidade": "%",
      "soma_esperada_100": 1,
      "itens_json": "[{\"label\":\"Desmatamento / Uso da Terra\",\"valor\":46,\"categoria\":\"empresas_setores\"},{\"label\":\"Agropecuária\",\"valor\":28,\"categoria\":\"empresas_setores\"},{\"label\":\"Energia (Transp. & Ind.)\",\"valor\":18,\"categoria\":\"misto\"},{\"label\":\"Resíduos (Esgoto & Lixo)\",\"valor\":4,\"categoria\":\"estado\"},{\"label\":\"Processos Industriais\",\"valor\":4,\"categoria\":\"empresas_setores\"}]",
      "conclusao_escala": "74% das emissões brutas brasileiras vêm de desmatamento e agropecuária — exigindo fiscalização estatal e rastreabilidade empresarial.",
      "fonte_sistema": "SEEG_OC_MCTI",
      "fonte_url": "https://seeg.eco.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "a08dcb60e4ee34f48bb5102116200f186127167c9f6991b7ff89a4fb8fb80a42",
      "itens": [
        {
          "label": "Desmatamento / Uso da Terra",
          "valor": 46,
          "categoria": "empresas_setores"
        },
        {
          "label": "Agropecuária",
          "valor": 28,
          "categoria": "empresas_setores"
        },
        {
          "label": "Energia (Transp. & Ind.)",
          "valor": 18,
          "categoria": "misto"
        },
        {
          "label": "Resíduos (Esgoto & Lixo)",
          "valor": 4,
          "categoria": "estado"
        },
        {
          "label": "Processos Industriais",
          "valor": 4,
          "categoria": "empresas_setores"
        }
      ]
    },
    {
      "comparativo_id": "COMP-IBAMA-MULTAS",
      "eixo": "fiscalizacao_estado",
      "titulo": "O que acontece com as multas ambientais aplicadas pelo IBAMA?",
      "subtitulo": "Situação histórica consolidada das multas ambientais federais (IBAMA Dados Abertos / Transparência Internacional).",
      "unidade": "%",
      "soma_esperada_100": 1,
      "itens_json": "[{\"label\":\"Em aberto / disputa / dívida ativa\",\"valor\":39.1,\"categoria\":\"estado\"},{\"label\":\"Efetivamente pagas\",\"valor\":32,\"categoria\":\"estado\"},{\"label\":\"Prescritas ou canceladas\",\"valor\":24,\"categoria\":\"estado\"},{\"label\":\"Outros status processuais\",\"valor\":4.9,\"categoria\":\"estado\"}]",
      "conclusao_escala": "Com ~48% dos cargos do IBAMA vagos, R$ 1,65 bilhão em multas prescreveu entre 2020 e 2024 — premiando a morosidade quando o cidadão não cobra o Estado.",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7",
      "itens": [
        {
          "label": "Em aberto / disputa / dívida ativa",
          "valor": 39.1,
          "categoria": "estado"
        },
        {
          "label": "Efetivamente pagas",
          "valor": 32,
          "categoria": "estado"
        },
        {
          "label": "Prescritas ou canceladas",
          "valor": 24,
          "categoria": "estado"
        },
        {
          "label": "Outros status processuais",
          "valor": 4.9,
          "categoria": "estado"
        }
      ]
    },
    {
      "comparativo_id": "COMP-LIXO-DESTINO",
      "eixo": "lixo_reciclagem",
      "titulo": "Para onde vai o lixo urbano no Brasil e quem realmente recicla?",
      "subtitulo": "Destinação final dos 81,6 milhões de toneladas de RSU gerados (ABREMA Panorama 2025 / ano-base 2024).",
      "unidade": "%",
      "soma_esperada_100": 1,
      "itens_json": "[{\"label\":\"Aterros sanitários adequados\",\"valor\":59.7,\"categoria\":\"estado\"},{\"label\":\"Lixões e aterros irregulares\",\"valor\":40.3,\"categoria\":\"estado\"}]",
      "conclusao_escala": "Mesmo com prazo legal vencido em agosto/2024, 40,3% do lixo vai para destinação inadequada e apenas 8,7% dos secos vão à reciclagem (65% via catadores).",
      "fonte_sistema": "ABREMA_SNIS_RSU",
      "fonte_url": "https://www.abrema.org.br/panorama/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "0761a73cfa92901e23272d11230b08b545e6885477830ae2172052980b9d2ee1",
      "itens": [
        {
          "label": "Aterros sanitários adequados",
          "valor": 59.7,
          "categoria": "estado"
        },
        {
          "label": "Lixões e aterros irregulares",
          "valor": 40.3,
          "categoria": "estado"
        }
      ]
    }
  ],
  "mitos_verdades": [
    {
      "id": "mito-01-agua-banho",
      "eixo": "agua_saneamento",
      "eixo_label": "Água & Saneamento",
      "mito_comum": "“Se cada cidadão tomar banho de 5 minutos e fechar a torneira, a crise hídrica está resolvida.”",
      "veredito": "MEIA_VERDADE",
      "veredito_label": "Distorção de Escala",
      "verdade_curta": "Economizar em casa ajuda sua conta e cria cultura de cuidado, mas o abastecimento urbano soma 23.8% da retirada total de água no Brasil — e quase 39.5% dessa água tratada se perde nos vazamentos da rede antes de chegar à torneira.",
      "escala_individual_vs_vetores": "Segundo a ANA, a irrigação agrícola retira 50.5% de toda a água do país e a soma dos grandes setores produtivos (irrigação, indústria, pecuária, termelétricas e mineração) chega a 74,6%. Já dentro dos 23.8% urbanos, o SINISA/SNIS mostra que 39.5% se perdem na distribuição.",
      "papel_empresas": "Grandes empreendimentos agrícolas irrigados, indústrias de transformação e concessionárias de saneamento concentram o maior potencial de ganho real ao adotar irrigação eficiente, reúso industrial e redução drástica de vazamentos.",
      "papel_estado": "Cabe à ANA, às agências estaduais e às prefeituras fiscalizar outorgas de uso da água, cobrar eficiência das concessionárias e cumprir a meta do Marco Legal do Saneamento (reduzir perdas para 25% até 2033).",
      "contraponto_equilibrado": "Usar água sem desperdício em casa segue importante, especialmente em períodos de seca local e para reduzir a conta familiar. Por outro lado, a agricultura irrigada produz alimentos e exige crédito e assistência técnica para migrar a sistemas de gotejamento de alta eficiência.",
      "como_cobrar": [
        "Protocolar pedido via Lei de Acesso à Informação (LAI) na prefeitura ou agência reguladora exigindo o índice local de perdas na rede e o plano para atingir 25% até 2033.",
        "Consultar outorgas de grande porte e relatórios de qualidade da água na ANA e nos Comitês de Bacia Hidrográfica da sua região.",
        "Acompanhar no módulo Congresso do MBC projetos e emendas sobre infraestrutura hídrica e proteção de nascentes."
      ],
      "comparativo_id": "COMP-AGUA-RETIRADA",
      "indicador_ids": [
        "IND-AGUA-IRRIGACAO",
        "IND-AGUA-URBANO",
        "IND-AGUA-PERDAS-REDE"
      ],
      "proveniencia": [
        {
          "fonte_sistema": "ANA_CONJUNTURA",
          "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
          "periodo": "2024–2025",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "b03d48b9614e0cd107e6b7401427b04d29a65b28e07f3005788ef0c4ce077f31"
        },
        {
          "fonte_sistema": "SINISA_SNIS",
          "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
          "periodo": "2023–2024",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "c95d59b892aa9abc0da239fea61a4ccd2dddbb240982d30a3f0f25aea463818a"
        }
      ]
    },
    {
      "id": "mito-02-rios-esgoto",
      "eixo": "agua_saneamento",
      "eixo_label": "Água & Saneamento",
      "mito_comum": "“Rios urbanos poluídos são culpa principalmente da falta de educação ambiental dos moradores.”",
      "veredito": "MITO",
      "veredito_label": "Mito",
      "verdade_curta": "Quase metade de todo o esgoto gerado no Brasil (47,8%) não recebe tratamento adequado — apenas 52.2% é tratado segundo o SINISA/SNIS. Isso é um déficit histórico de infraestrutura pública e regulação, não de comportamento individual.",
      "escala_individual_vs_vetores": "Mesmo quando uma família cuida do lixo doméstico, se a rede pública não coleta e trata o esgoto (hoje apenas 52.2% tratado no país) ou se efluentes industriais não são fiscalizados, os rios continuam recebendo carga orgânica e química em larga escala.",
      "papel_empresas": "Indústrias que lançam efluentes em corpos hídricos têm dever legal de tratamento prévio e monitoramento contínuo; concessionárias privadas ou estatais respondem contratualmente pelas metas de coleta e tratamento.",
      "papel_estado": "O Estado (União, estados e municípios) tem obrigação legal sob o Marco Legal do Saneamento (Lei nº 14.026/2020) de garantir 90% de coleta e tratamento de esgoto até 2033, além de fiscalizar lançamentos irregulares.",
      "contraponto_equilibrado": "Não jogar óleo de cozinha ou lixo em bueiros evita entupimentos e alagamentos no bairro. E universalizar saneamento em 5.570 municípios exige planejamento federativo, investimento contínuo e tarifas sociais que protejam famílias de baixa renda.",
      "como_cobrar": [
        "Usar a minuta LAI de Saneamento deste módulo para exigir da prefeitura o percentual real de esgoto tratado e o cronograma até 2033.",
        "Acionar o Ministério Público Estadual ou o Tribunal de Contas (TCE) quando obras de saneamento estiverem paralisadas ou metas contratuais forem descumpridas.",
        "Verificar no Radar de Emendas do MBC se parlamentares do seu estado destinaram recursos para saneamento básico no seu município."
      ],
      "comparativo_id": "COMP-AGUA-RETIRADA",
      "indicador_ids": [
        "IND-ESGOTO-TRATADO",
        "IND-AGUA-PERDAS-REDE"
      ],
      "proveniencia": [
        {
          "fonte_sistema": "SINISA_SNIS",
          "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
          "periodo": "2023–2024",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "c95d59b892aa9abc0da239fea61a4ccd2dddbb240982d30a3f0f25aea463818a"
        }
      ]
    },
    {
      "id": "mito-03-emissoes-pegada",
      "eixo": "clima_emissoes",
      "eixo_label": "Clima & Emissões",
      "mito_comum": "“As emissões climáticas do Brasil vêm sobretudo do carro, do ar-condicionado e da rotina doméstica.”",
      "veredito": "MITO",
      "veredito_label": "Mito",
      "verdade_curta": "No Brasil, 46% das emissões brutas de gases de efeito estufa vêm de desmatamento/uso da terra e 28% da agropecuária — juntos somam 74%, frente a 18% de todo o setor de energia (SEEG 12).",
      "escala_individual_vs_vetores": "A “pegada de carbono pessoal” foi popularizada por campanhas corporativas em países onde energia fóssil domina. No Brasil, nossa matriz elétrica é majoritariamente renovável e o grosso das emissões está concentrado em cadeias de uso da terra (46%) e agropecuária (28%).",
      "papel_empresas": "Grandes frigoríficos, tradings de grãos, bancos financiadores e cadeias varejistas têm capacidade técnica de exigir rastreabilidade completa de fornecedores diretos e indiretos, bloqueando compras ligadas a desmatamento ilegal.",
      "papel_estado": "O Estado precisa manter fiscalização por satélite e em campo, cruzar o Cadastro Ambiental Rural (CAR) com crédito rural oficial (Plano Safra) e investir em transporte público limpo e ferrovia para reduzir os 18% da energia.",
      "contraponto_equilibrado": "Escolhas pessoais (transporte coletivo, eficiência energética, redução de desperdício de alimentos) ajudam a pressionar mercados e economizam dinheiro. Ao mesmo tempo, produtores rurais que cumprem o Código Florestal merecem incentivos e crédito diferenciado frente a quem desmata ilegalmente.",
      "como_cobrar": [
        "Exigir transparência de rastreabilidade socioambiental das grandes marcas e redes de supermercados e denunciar propaganda enganosa (greenwashing) no Procon/Senacon.",
        "Cobrar deputados e senadores para que o crédito público subsidiado exija conformidade ambiental comprovada.",
        "Acompanhar no Portal MBC as votações do Congresso ligadas a licenciamento ambiental, mercado de carbono e proteção de biomas."
      ],
      "comparativo_id": "COMP-CLIMA-EMISSOES",
      "indicador_ids": [
        "IND-GEE-USO-TERRA",
        "IND-GEE-AGROPECUARIA",
        "IND-GEE-ENERGIA"
      ],
      "proveniencia": [
        {
          "fonte_sistema": "SEEG_OC_MCTI",
          "fonte_url": "https://seeg.eco.br/",
          "periodo": "Ano-base 2023 (SEEG 12)",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "a08dcb60e4ee34f48bb5102116200f186127167c9f6991b7ff89a4fb8fb80a42"
        }
      ]
    },
    {
      "id": "mito-04-desmatamento-estado",
      "eixo": "clima_emissoes",
      "eixo_label": "Clima & Emissões",
      "mito_comum": "“Desmatamento é grande demais; não importa o que o Estado faça, nada muda na prática.”",
      "veredito": "MITO",
      "veredito_label": "Mito",
      "verdade_curta": "Os satélites do INPE (PRODES) comprovam que política pública funciona: a Amazônia caiu para 5.796 km² em 2025 (-11,08% após -28,09% em 2024). Mas o Cerrado ainda perdeu 7.235 km² no mesmo ano.",
      "escala_individual_vs_vetores": "Quando o Estado atua com monitoramento (INPE), embargos (IBAMA) e restrição de crédito a áreas irregulares, o desmatamento despenca rapidamente. Quando o Estado se omite ou afrouxa o controle, as taxas disparam — provando que o fator decisivo é governança pública e controle de cadeias econômicas.",
      "papel_empresas": "Cerca de 97% do desmatamento mapeado pelo MapBiomas Alerta conecta-se à expansão agropecuária. Empresas compradoras e instituições financeiras que auditam sua cadeia eliminam o incentivo econômico da derrubada ilegal.",
      "papel_estado": "A queda na Amazônia prova a força da atuação estatal, mas o volume de 7.235 km² no Cerrado — berço de grandes bacias hidrográficas brasileiras — mostra lacuna grave na proteção legal e na transparência das autorizações estaduais (ASVs).",
      "contraponto_equilibrado": "No Cerrado, o Código Florestal permite maior percentual de supressão legal do que na Amazônia, gerando debate econômico real sobre compensação financeira (Pagamento por Serviços Ambientais) para proprietários que preservam além do mínimo exigido em lei.",
      "como_cobrar": [
        "Consultar alertas públicos no TerraBrasilis (INPE) e no MapBiomas Alerta para monitorar seu estado e bioma.",
        "Protocolar pedido LAI nas Secretarias Estaduais de Meio Ambiente pedindo base aberta de Autorizações de Supressão Vegetal (ASV).",
        "Cobrar do Congresso políticas de Pagamento por Serviços Ambientais (PSA) e proteção reforçada ao Cerrado."
      ],
      "comparativo_id": "COMP-CLIMA-EMISSOES",
      "indicador_ids": [
        "IND-DESMAT-AMAZONIA-2025",
        "IND-DESMAT-CERRADO-2025"
      ],
      "proveniencia": [
        {
          "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
          "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
          "periodo": "2025",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "7ea41ddf75d65a02cfae26ad6cf12ad6fda08aef34485983eba13388a09c5fed"
        }
      ]
    },
    {
      "id": "mito-05-reciclagem-plastico",
      "eixo": "lixo_reciclagem",
      "eixo_label": "Lixo & Reciclagem",
      "mito_comum": "“O Brasil recicla pouco porque a população tem preguiça de separar o lixo em casa.”",
      "veredito": "MITO",
      "veredito_label": "Mito",
      "verdade_curta": "Apenas 8.7% dos resíduos secos chegam à reciclagem no Brasil — e 65% desse volume é salvo por catadores informais, não por logística reversa das grandes fabricantes nem por coleta seletiva pública. Além disso, 40.3% do lixo ainda vai para ~3.000 lixões.",
      "escala_individual_vs_vetores": "De 81,6 milhões de toneladas geradas em 2024 (ABREMA), a coleta seletiva pública recuperou só 2,5 milhões t (contra 4,6 milhões t dos catadores). Mesmo o cidadão que lava e separa tudo frequentemente vê o caminhão misturar os sacos ou faltar infraestrutura na cidade.",
      "papel_empresas": "A Política Nacional de Resíduos Sólidos (Lei nº 12.305/2010) obriga grandes fabricantes e embaladores a estruturar e financiar a **logística reversa** e redesenhar embalagens para serem realmente recicláveis — responsabilidade que ainda é cumprida muito abaixo do volume colocado no mercado.",
      "papel_estado": "O prazo legal para acabar com todos os lixões venceu em agosto de 2024, mas quase 3.000 continuam abertos. Prefeituras e Estados respondem pela coleta seletiva estruturada, consórcios de aterros sanitários e contratação remunerada de cooperativas de catadores.",
      "contraponto_equilibrado": "Separar recicláveis limpos em casa facilita muito o trabalho e aumenta a renda das cooperativas de catadores onde há coleta. Porém, sem redesenho industrial das embalagens e obrigação fiscalizada de logística reversa, o consumidor sozinho não consegue absorver o volume crescente de descartáveis.",
      "como_cobrar": [
        "Enviar a minuta LAI de Logística Reversa e Lixões ao MMA e à prefeitura cobrando o cumprimento da Lei nº 12.305/2010.",
        "Cobrar vereadores e prefeitura pela implantação de coleta seletiva com contratação formal de cooperativas de catadores.",
        "Questionar marcas de alimentos, bebidas e cosméticos sobre metas auditadas de reciclagem real e redução de plástico virgem."
      ],
      "comparativo_id": "COMP-LIXO-DESTINO",
      "indicador_ids": [
        "IND-RSU-RECICLAGEM",
        "IND-RSU-LIXOES"
      ],
      "proveniencia": [
        {
          "fonte_sistema": "ABREMA_SNIS_RSU",
          "fonte_url": "https://www.abrema.org.br/panorama/",
          "periodo": "Ano-base 2024 (Panorama 2025)",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "0761a73cfa92901e23272d11230b08b545e6885477830ae2172052980b9d2ee1"
        }
      ]
    },
    {
      "id": "mito-06-multas-ibama",
      "eixo": "fiscalizacao_estado",
      "eixo_label": "Fiscalização & Estado",
      "mito_comum": "“Quando uma grande infração ambiental é flagrada pelo IBAMA, a multa é cobrada e paga rapidamente.”",
      "veredito": "MITO",
      "veredito_label": "Mito",
      "verdade_curta": "Mesmo batendo recorde de arrecadação em 2024 (R$ 729 milhões), o IBAMA arrecadou só 18.3% do valor aplicado no ano. Entre 2020 e 2024, R$ 1,65 bilhão em multas prescreveu — mais do que foi pago.",
      "escala_individual_vs_vetores": "O cidadão comum paga uma multa de trânsito em semanas; já nos autos ambientais milionários, o estoque acumulado mostra 39,1% em aberto/disputa e ~24% prescritos ou cancelados, alimentado por um déficit de pessoal no IBAMA (52% dos cargos previstos preenchidos).",
      "papel_empresas": "Grandes infratores recorrem sistematicamente na esfera administrativa e judicial explorando a lentidão processual; empresas cumpridoras da lei sofrem concorrência desleal quando a punição a irregulares caduca sem cobrança.",
      "papel_estado": "A omissão estatal aparece claramente na falta de servidores para julgar autos de infração a tempo e na instabilidade do orçamento de fiscalização. Sem concursos, estrutura digital e cobrança efetiva na dívida ativa, a multa perde poder dissuasório.",
      "contraponto_equilibrado": "O direito à ampla defesa e ao contraditório é garantia constitucional e evita abusos contra pequenos produtores autuados indevidamente. O equilíbrio justo é agilizar o julgamento administrativo com equipe suficiente — punindo rápido quem infringiu e liberando rápido quem provou regularidade.",
      "como_cobrar": [
        "Consultar a base pública de autos de infração e áreas embargadas em dadosabertos.ibama.gov.br.",
        "Protocolar a minuta LAI do IBAMA pedindo transparência sobre processos próximos da prescrição e o plano de recomposição de servidores.",
        "Pressionar deputados e senadores na votação da Lei Orçamentária Anual (LOA) para proteger verbas de fiscalização ambiental contra cortes."
      ],
      "comparativo_id": "COMP-IBAMA-MULTAS",
      "indicador_ids": [
        "IND-IBAMA-ARRECADACAO-2024",
        "IND-IBAMA-PRESCRICAO",
        "IND-IBAMA-EFETIVO"
      ],
      "proveniencia": [
        {
          "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
          "fonte_url": "https://dadosabertos.ibama.gov.br/",
          "periodo": "2024",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
        }
      ]
    },
    {
      "id": "mito-07-orcamento-economia",
      "eixo": "fiscalizacao_estado",
      "eixo_label": "Fiscalização & Estado",
      "mito_comum": "“Proteger o meio ambiente custa caro demais para o Estado e trava o crescimento econômico do Brasil.”",
      "veredito": "MITO",
      "veredito_label": "Mito",
      "verdade_curta": "O gasto federal na Função 18 (Gestão Ambiental) historicamente fica abaixo de 0,3% do PIB — uma fração mínima do orçamento. Já a degradação ambiental gera prejuízos bilionários em secas, enchentes, saúde pública e barreiras comerciais.",
      "escala_individual_vs_vetores": "Enquanto o orçamento ambiental federal opera no limite e sujeito a contingenciamentos, o Brasil depende diretamente da estabilidade climática e hídrica para manter sua agricultura, sua matriz hidrelétrica e suas exportações livres de sanções comerciais.",
      "papel_empresas": "Setores exportadores modernos já percebem que desmatamento e passivos ambientais fecham mercados externos e encarecem crédito internacional; investir em eficiência e rastreabilidade protege competitividade de longo prazo.",
      "papel_estado": "O Estado define prioridades no Orçamento Geral da União (LOA) e nas emendas parlamentares. Subfinanciar prevenção climática e saneamento sai muito mais caro depois, na forma de reconstrução emergencial pós-desastre e gastos hospitalares no SUS.",
      "contraponto_equilibrado": "Na visão econômica mais cautelosa, licenciamento lento, burocracia redundante e insegurança jurídica realmente atrasam obras úteis (inclusive de energia limpa e saneamento). A resposta eficiente não é desmantelar o controle ambiental, mas modernizar e estruturar os órgãos técnicos com regras claras e prazos previsíveis.",
      "como_cobrar": [
        "Cruzar o orçamento ambiental e as prioridades fiscais no módulo Economia e no Radar de Emendas do MBC.",
        "Cobrar prefeituras e governos estaduais por planos públicos de adaptação climática (drenagem, encostas, ondas de calor).",
        "Acompanhar no módulo Congresso como cada bancada vota em matérias de orçamento, licenciamento e transição energética."
      ],
      "comparativo_id": "COMP-IBAMA-MULTAS",
      "indicador_ids": [
        "IND-ORCAMENTO-AMBIENTAL",
        "IND-DESMAT-CERRADO-2025",
        "IND-ESGOTO-TRATADO"
      ],
      "proveniencia": [
        {
          "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
          "fonte_url": "https://dadosabertos.ibama.gov.br/",
          "periodo": "Série recente (SIOP)",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
        },
        {
          "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
          "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
          "periodo": "2025",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "7ea41ddf75d65a02cfae26ad6cf12ad6fda08aef34485983eba13388a09c5fed"
        },
        {
          "fonte_sistema": "SINISA_SNIS",
          "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
          "periodo": "2023–2024",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "c95d59b892aa9abc0da239fea61a4ccd2dddbb240982d30a3f0f25aea463818a"
        }
      ]
    },
    {
      "id": "mito-08-poder-cidadao",
      "eixo": "fiscalizacao_estado",
      "eixo_label": "Cidadania & Cobrança",
      "mito_comum": "“Se empresas e Estado têm peso muito maior, então o cidadão comum não pode fazer nada.”",
      "veredito": "VERDADE_ESTRUTURAL",
      "veredito_label": "Verdade Estrutural",
      "verdade_curta": "O cidadão sozinho não resolve a crise fechando a torneira, mas como titular do direito constitucional ao meio ambiente equilibrado (Art. 225 CF/88) tem ferramentas reais para cobrar empresas, prefeituras, órgãos federais e parlamentares.",
      "escala_individual_vs_vetores": "Trocar “culpa individual” por “cobrança cívica informada” muda a escala do seu impacto: 1 pedido de LAI, 1 representação fundamentada ao Ministério Público ou 1 pressão organizada sobre deputados e marcas gera efeito coletivo muito maior do que ações domésticas isoladas.",
      "papel_empresas": "Empresas respondem à regulação, à fiscalização estatal, a ações civis públicas e à perda de reputação quando consumidores e investidores exigem provas verificáveis (e não apenas marketing verde).",
      "papel_estado": "O Art. 225 da Constituição Federal impõe ao Poder Público o dever jurídico — não um favor — de defender e preservar o meio ambiente. Quando o Estado se omite, cidadãos e associações podem acionar e-SIC/LAI, Tribunais de Contas, Ministério Público e até Ação Popular.",
      "contraponto_equilibrado": "Mudanças de hábito pessoal continuam úteis para reduzir desperdício local, educar filhos e dar coerência à cobrança pública. A chave é somar bons hábitos no dia a dia com cobrança estrutural sobre quem decide orçamentos, leis e cadeias produtivas.",
      "como_cobrar": [
        "Copiar uma das 4 minutas prontas de Lei de Acesso à Informação (LAI) na aba “Como Cobrar & LAI” e protocolar no Fala.BR ou e-SIC municipal.",
        "Denunciar queimadas, desmatamento ou despejo irregular com localização na Linha Verde do IBAMA ou no Ministério Público (MPF/MPE).",
        "Verificar na aba “Congresso & Ambiente” como os projetos ambientais tramitam e escrever diretamente aos parlamentares do seu estado."
      ],
      "comparativo_id": "COMP-CLIMA-EMISSOES",
      "indicador_ids": [
        "IND-AGUA-IRRIGACAO",
        "IND-GEE-USO-TERRA",
        "IND-RSU-RECICLAGEM",
        "IND-IBAMA-PRESCRICAO"
      ],
      "proveniencia": [
        {
          "fonte_sistema": "ANA_CONJUNTURA",
          "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
          "periodo": "2024–2025",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "b03d48b9614e0cd107e6b7401427b04d29a65b28e07f3005788ef0c4ce077f31"
        },
        {
          "fonte_sistema": "SEEG_OC_MCTI",
          "fonte_url": "https://seeg.eco.br/",
          "periodo": "Ano-base 2023 (SEEG 12)",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "a08dcb60e4ee34f48bb5102116200f186127167c9f6991b7ff89a4fb8fb80a42"
        },
        {
          "fonte_sistema": "ABREMA_SNIS_RSU",
          "fonte_url": "https://www.abrema.org.br/panorama/",
          "periodo": "Ano-base 2024 (Panorama 2025)",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "0761a73cfa92901e23272d11230b08b545e6885477830ae2172052980b9d2ee1"
        },
        {
          "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
          "fonte_url": "https://dadosabertos.ibama.gov.br/",
          "periodo": "2020–2024",
          "coletado_em": "2026-12-26T05:18:59.280Z",
          "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
        }
      ]
    }
  ],
  "guia_cobranca": [
    {
      "id": "rota-empresas",
      "alvo": "Grandes Empresas & Cadeias Produtivas",
      "badge": "Vetor Corporativo",
      "base_legal": "Lei nº 12.305/2010 (PNRS — Logística Reversa) · Código de Defesa do Consumidor (art. 37 — publicidade enganosa/greenwashing) · Lei nº 6.938/1981",
      "o_que_cobrar": [
        "Comprovação pública e auditada de logística reversa de embalagens colocadas no mercado;",
        "Rastreabilidade de fornecedores diretos e indiretos livre de desmatamento e áreas embargadas pelo IBAMA;",
        "Transparência sobre consumo de água, tratamento de efluentes industriais e metas reais (não promessas genéricas) de redução de emissões."
      ],
      "canais_oficiais": [
        {
          "nome": "Consumidor.gov.br / Procon (Greenwashing e informações enganosas)",
          "url": "https://www.consumidor.gov.br/"
        },
        {
          "nome": "Consulta Pública de Áreas Embargadas (IBAMA)",
          "url": "https://servicos.ibama.gov.br/ctf/publico/areasembargadas/ConsultaPublicaAreasEmbargadas.php"
        }
      ]
    },
    {
      "id": "rota-prefeitura",
      "alvo": "Prefeitura, Estado & Concessionárias (Água, Esgoto e Lixo)",
      "badge": "Dever Estatal Local",
      "base_legal": "Art. 225 CF/88 · Lei nº 14.026/2020 (Marco Legal do Saneamento) · Lei nº 12.305/2010 (Fim dos Lixões)",
      "o_que_cobrar": [
        "Redução real das perdas de água na distribuição (hoje ~39,5% no país; meta legal 25% até 2033);",
        "Expansão da coleta e do tratamento efetivo de esgoto (hoje 52,2%; meta legal 90% até 2033);",
        "Encerramento definitivo de lixões e implantação de coleta seletiva com contratação de cooperativas de catadores."
      ],
      "canais_oficiais": [
        {
          "nome": "Fala.BR — Plataforma Integrada de Ouvidoria e Acesso à Informação (LAI)",
          "url": "https://falabr.cgu.gov.br/"
        },
        {
          "nome": "SINISA — Painel Oficial de Saneamento (Ministério das Cidades)",
          "url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa"
        }
      ]
    },
    {
      "id": "rota-uniao",
      "alvo": "Governo Federal, IBAMA, ICMBio e ANA",
      "badge": "Dever Estatal Federal",
      "base_legal": "Art. 225 CF/88 · Lei nº 9.605/1998 · Lei nº 9.433/1997 (Águas) · Lei nº 12.527/2011 (LAI)",
      "o_que_cobrar": [
        "Recomposição do efetivo de fiscalização e julgamento no IBAMA/ICMBio para zerar prescrição bilionária de multas;",
        "Transparência ativa de outorgas hídricas de grande porte e de autorizações de supressão vegetal;",
        "Proteção e execução integral do orçamento da Função 18 (Gestão Ambiental) sem contingenciamentos em fiscalização."
      ],
      "canais_oficiais": [
        {
          "nome": "Linha Verde / Ouvidoria IBAMA (Denúncias e Consultas)",
          "url": "https://www.gov.br/ibama/pt-br/canais_atendimento/fale-conosco"
        },
        {
          "nome": "Sala de Atendimento ao Cidadão — Ministério Público Federal (MPF)",
          "url": "https://www.mpf.mp.br/mpfservicos"
        }
      ]
    },
    {
      "id": "rota-congresso",
      "alvo": "Congresso Nacional (Deputados e Senadores)",
      "badge": "Conexão Direta MBC",
      "base_legal": "Art. 48 e Art. 225 CF/88 · Regimentos Internos da Câmara e do Senado",
      "o_que_cobrar": [
        "Como seu deputado e senador votam em projetos de licenciamento ambiental, desmatamento, agrotóxicos, água e clima;",
        "Alocação de orçamento federal e emendas parlamentares para saneamento básico, prevenção de desastres e fiscalização ambiental;",
        "Exigência de audiências públicas e estimativas de impacto socioambiental antes de votações em regime de urgência."
      ],
      "canais_oficiais": [
        {
          "nome": "Abrir Pilar Congresso no Portal MBC (votos nominais)",
          "url": "../congresso/index.html"
        },
        {
          "nome": "Abrir Radar de Emendas no Portal MBC (repasses por cidade)",
          "url": "../emendas/index.html"
        }
      ]
    }
  ],
  "lacunas": [
    {
      "id": "LAC-AMB-01-PERDAS-ESGOTO",
      "eixo": "agua_saneamento",
      "vetor_cobrado": "estado",
      "severidade": "lacuna_critica",
      "titulo": "Perda de 39,5% da água tratada e 47,8% do esgoto sem tratamento",
      "descricao_objetiva": "Dados oficiais do SINISA/SNIS mostram que quase 40% da água tratada se perde na distribuição e quase metade do esgoto gerado não recebe tratamento, distante das metas legais de 2033.",
      "base_legal": "Art. 225 CF/88; Lei nº 14.026/2020 (Marco Legal do Saneamento); Lei nº 12.527/2011 (LAI)",
      "hipoteses_contexto": "Fatores estruturais incluem redes antigas, subinvestimento histórico de municípios pequenos e transição de contratos de concessão/regionalização.",
      "orgao_responsavel": "Prefeitura Municipal / Agência Reguladora Estadual de Saneamento",
      "canal_cobranca": "e-SIC Municipal / Fala.BR",
      "url_canal": "https://falabr.cgu.gov.br/",
      "fonte_sistema": "SINISA_SNIS",
      "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c95d59b892aa9abc0da239fea61a4ccd2dddbb240982d30a3f0f25aea463818a"
    },
    {
      "id": "LAC-AMB-02-LOGISTICA-REVERSA-LIXOES",
      "eixo": "lixo_reciclagem",
      "vetor_cobrado": "estado_e_empresas",
      "severidade": "lacuna_critica",
      "titulo": "Persistência de ~3.000 lixões e baixa comprovação pública de logística reversa",
      "descricao_objetiva": "Apesar de vencido em agosto/2024 o prazo legal de encerramento dos lixões, 40,3% dos resíduos ainda têm destinação inadequada e a reciclagem formal permanece em 8,7%.",
      "base_legal": "Lei nº 12.305/2010 (Política Nacional de Resíduos Sólidos — arts. 30 e 33); Decreto nº 10.936/2022; Lei nº 12.527/2011 (LAI)",
      "hipoteses_contexto": "Municípios de pequeno porte alegam restrição fiscal para consórcios intermunicipais de aterros sanitários, enquanto acordos setoriais de embalagens ainda têm fiscalização fragmentada.",
      "orgao_responsavel": "Ministério do Meio Ambiente e Mudança do Clima (MMA) / Secretaria Estadual de Meio Ambiente",
      "canal_cobranca": "Fala.BR (Governo Federal) / e-SIC Estadual",
      "url_canal": "https://falabr.cgu.gov.br/",
      "fonte_sistema": "ABREMA_SNIS_RSU",
      "fonte_url": "https://www.abrema.org.br/panorama/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "0761a73cfa92901e23272d11230b08b545e6885477830ae2172052980b9d2ee1"
    },
    {
      "id": "LAC-AMB-03-MULTAS-PRESCRICAO-IBAMA",
      "eixo": "fiscalizacao_estado",
      "vetor_cobrado": "estado",
      "severidade": "lacuna_critica",
      "titulo": "Prescrição de R$ 1,65 bilhão em multas ambientais e déficit de ~48% no quadro do IBAMA",
      "descricao_objetiva": "A lentidão no julgamento administrativo e o quadro reduzido de servidores (~52% preenchido) levam à prescrição bilionária de autos de infração e reduzem o efeito dissuasório da fiscalização.",
      "base_legal": "Art. 225 CF/88; Lei nº 9.605/1998 (Crimes e Infrações Ambientais); Lei nº 12.527/2011 (LAI)",
      "hipoteses_contexto": "A ampliação de efetivo depende de autorização orçamentária federal (LOA/MGI) e concursos públicos, além de modernização do contencioso administrativo ambiental.",
      "orgao_responsavel": "IBAMA / Ministério do Meio Ambiente (MMA)",
      "canal_cobranca": "Fala.BR (e-SIC Federal) e Linha Verde IBAMA",
      "url_canal": "https://falabr.cgu.gov.br/",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "c211183793c4dda7616766ecf724858a0e0798e5c09909b4bbc907c5d497f6b7"
    },
    {
      "id": "LAC-AMB-04-OUTORGAS-AGUA-DESMATAMENTO",
      "eixo": "clima_emissoes",
      "vetor_cobrado": "estado_e_empresas",
      "severidade": "atencao",
      "titulo": "Desmatamento no Cerrado (7.235 km² em 2025) e transparência de outorgas hídricas e embargos",
      "descricao_objetiva": "O Cerrado superou a Amazônia em área desmatada em 2025, pressionando nascentes que alimentam grandes bacias hidrográficas, com 19,9% de alertas históricos incidindo sobre Reservas Legais no CAR.",
      "base_legal": "Art. 225 CF/88; Lei nº 12.651/2012 (Código Florestal); Lei nº 9.433/1997 (Política Nacional de Recursos Hídricos)",
      "hipoteses_contexto": "No Cerrado, parte da supressão ocorre sob autorizações estaduais de supressão vegetal (ASV) previstas no Código Florestal, cuja publicidade integrada em base aberta ainda é desigual entre estados.",
      "orgao_responsavel": "Secretaria Estadual de Meio Ambiente / ANA / Ministério Público Federal",
      "canal_cobranca": "Fala.BR / Portal de Dados Abertos da ANA / Sala de Atendimento ao Cidadão do MPF",
      "url_canal": "https://www.mpf.mp.br/mpfservicos",
      "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
      "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
      "coletado_em": "2026-12-26T05:18:59.280Z",
      "raw_sha256": "7ea41ddf75d65a02cfae26ad6cf12ad6fda08aef34485983eba13388a09c5fed"
    }
  ],
  "minutas_lai": [
    {
      "id": "LAI-LAC-AMB-01-PERDAS-ESGOTO",
      "lacuna_id": "LAC-AMB-01-PERDAS-ESGOTO",
      "orgao_destino": "Prefeitura Municipal / Agência Reguladora Estadual de Saneamento",
      "canal": "e-SIC Municipal / Fala.BR",
      "url_canal": "https://falabr.cgu.gov.br/",
      "base_legal": "Art. 225 CF/88; Lei nº 14.026/2020 (Marco Legal do Saneamento); Lei nº 12.527/2011 (LAI)",
      "assunto": "Pedido de Acesso à Informação — Metas de redução de perdas de água e tratamento de esgoto (Lei nº 14.026/2020)",
      "minuta_texto": "Prezados(as),\n\nCom fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação) e na Lei nº 14.026/2020 (Marco Legal do Saneamento), solicito informações públicas e em formato aberto sobre:\n1. O índice atual de perdas na distribuição de água tratada e o percentual de esgoto coletado e efetivamente tratado no município no último ano-base consolidado;\n2. O cronograma de investimentos e metas anuais firmadas junto à prestadora/concessionária para atingir o limite de 25% de perdas e 90% de esgoto tratado até 2033;\n3. Eventuais penalidades ou termos de ajuste aplicados em caso de descumprimento de metas contratuais.\n\nAgradeço antecipadamente pela transparência ativa.",
      "status": "rascunho_pendente_revisao",
      "criado_em": "2026-12-26T05:18:59.290Z",
      "atualizado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "LAI-LAC-AMB-02-LOGISTICA-REVERSA-LIXOES",
      "lacuna_id": "LAC-AMB-02-LOGISTICA-REVERSA-LIXOES",
      "orgao_destino": "Ministério do Meio Ambiente e Mudança do Clima (MMA) / Secretaria Estadual de Meio Ambiente",
      "canal": "Fala.BR (Governo Federal) / e-SIC Estadual",
      "url_canal": "https://falabr.cgu.gov.br/",
      "base_legal": "Lei nº 12.305/2010 (Política Nacional de Resíduos Sólidos — arts. 30 e 33); Decreto nº 10.936/2022; Lei nº 12.527/2011 (LAI)",
      "assunto": "Pedido LAI — Fiscalização de Logística Reversa de Embalagens (PNRS) e encerramento de lixões",
      "minuta_texto": "Prezados(as),\n\nCom base na Lei nº 12.527/2011 (LAI) e na Lei nº 12.305/2010 (Política Nacional de Resíduos Sólidos), solicito acesso aos seguintes dados públicos:\n1. Relatório mais recente de cumprimento das metas obrigatórias de logística reversa de embalagens em geral pelos fabricantes, importadores, distribuidores e comerciantes (art. 33 da PNRS);\n2. Lista pública de municípios sob sua jurisdição que ainda operam lixões ou aterros controlados após o prazo de agosto/2024 e o plano/consórcio vigente para encerramento;\n3. Contratos ou repasses de remuneração por serviços ambientais prestados por cooperativas de catadores.\n\nAtenciosamente.",
      "status": "rascunho_pendente_revisao",
      "criado_em": "2026-12-26T05:18:59.290Z",
      "atualizado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "LAI-LAC-AMB-03-MULTAS-PRESCRICAO-IBAMA",
      "lacuna_id": "LAC-AMB-03-MULTAS-PRESCRICAO-IBAMA",
      "orgao_destino": "IBAMA / Ministério do Meio Ambiente (MMA)",
      "canal": "Fala.BR (e-SIC Federal) e Linha Verde IBAMA",
      "url_canal": "https://falabr.cgu.gov.br/",
      "base_legal": "Art. 225 CF/88; Lei nº 9.605/1998 (Crimes e Infrações Ambientais); Lei nº 12.527/2011 (LAI)",
      "assunto": "Pedido LAI — Estoque de processos sancionadores em risco de prescrição e efetivo de fiscalização do IBAMA",
      "minuta_texto": "Prezados(as),\n\nNos termos da Lei nº 12.527/2011 (LAI), solicito informações públicas agregadas (em formato aberto CSV/JSON, sem dados pessoais protegidos pela LGPD):\n1. Quantidade e valor total de autos de infração ambiental atualmente aguardando julgamento de 1ª e 2ª instância com prazo de prescrição inferior a 12 meses;\n2. Taxa de arrecadação efetiva de multas ambientais no último exercício encerrado, discriminada por bioma;\n3. Número atual de analistas ambientais em exercício efetivo na fiscalização e no julgamento administrativo frente aos cargos vagos previstos em lei.\n\nAgradeço pela atenção e transparência.",
      "status": "rascunho_pendente_revisao",
      "criado_em": "2026-12-26T05:18:59.290Z",
      "atualizado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "LAI-LAC-AMB-04-OUTORGAS-AGUA-DESMATAMENTO",
      "lacuna_id": "LAC-AMB-04-OUTORGAS-AGUA-DESMATAMENTO",
      "orgao_destino": "Secretaria Estadual de Meio Ambiente / ANA / Ministério Público Federal",
      "canal": "Fala.BR / Portal de Dados Abertos da ANA / Sala de Atendimento ao Cidadão do MPF",
      "url_canal": "https://www.mpf.mp.br/mpfservicos",
      "base_legal": "Art. 225 CF/88; Lei nº 12.651/2012 (Código Florestal); Lei nº 9.433/1997 (Política Nacional de Recursos Hídricos)",
      "assunto": "Pedido LAI — Transparência ativa de Autorizações de Supressão Vegetal (ASV) e Outorgas de Uso de Água",
      "minuta_texto": "Prezados(as),\n\nCom base na Lei nº 12.527/2011 (LAI) e na Lei nº 12.651/2012 (Código Florestal), solicito:\n1. Link público e base em formato aberto (CSV/GeoJSON) das Autorizações de Supressão Vegetal (ASV) emitidas no último ano, permitindo cruzar áreas autorizadas com alertas públicos de satélite (PRODES/MapBiomas);\n2. Relação pública das outorgas de direito de uso de recursos hídricos de grande porte (irrigação e indústria) vigentes na bacia hidrográfica local e seus respectivos relatórios de fiscalização.\n\nAtenciosamente.",
      "status": "rascunho_pendente_revisao",
      "criado_em": "2026-12-26T05:18:59.290Z",
      "atualizado_em": "2026-12-26T05:18:59.290Z"
    }
  ],
  "pautas_congresso": [
    {
      "proposicao_id": "camara_prop:2603342",
      "casa": "camara",
      "identificacao": "MSC 112/2026",
      "ano": 2026,
      "ementa": "Acordo sobre a 15ª Reunião da Conferência das Partes da Convenção sobre a Conservação das Espécies Migratórias de Animais Silvestres, assinado em Nairóbi, Quênia, em 21 de dezembro de 2025",
      "situacao": "Pronta para Pauta",
      "qtd_votacoes": 2,
      "ultima_data_votacao": "2026-02-25",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2603342",
      "link_mbc_congresso": "../congresso/index.html?q=MSC%20112%2F2026",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2603342",
      "coletado_em": "2026-12-23T11:30:22.503Z",
      "raw_sha256": "7c91aaa7c4d0c5f496d5efb2d46b3c3a6c0f3afe7ffdbaecfe684d5e279b2d5e"
    },
    {
      "proposicao_id": "camara_prop:2382675",
      "casa": "camara",
      "identificacao": "PL 4133/2023",
      "ano": 2023,
      "ementa": "Dispõe sobre diretrizes para a formulação da política industrial, tecnológica e de comércio exterior brasileira.",
      "situacao": "Aguardando Apreciação pelo Senado Federal",
      "qtd_votacoes": 2,
      "ultima_data_votacao": "2026-06-17",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2382675",
      "link_mbc_congresso": "../congresso/index.html?q=PL%204133%2F2023",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2382675",
      "coletado_em": "2026-12-23T11:30:22.381Z",
      "raw_sha256": "ec5a2430c3a27490fa016987a0893f0f7d72841559ed2000c508e50e17797806"
    },
    {
      "proposicao_id": "camara_prop:2601040",
      "casa": "camara",
      "identificacao": "PLP 14/2026",
      "ano": 2026,
      "ementa": "Dispõe sobre a redução de alíquotas da Contribuição para o PIS/Pasep e da Cofins incidentes sobre a indústria química e petroquímica, e altera a Lei nº 11.196, de 21 de novembro de 2005, e a Lei nº 10.865, de 30 de abril de 2004.",
      "situacao": "Transformado em Norma Jurídica",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-02-10",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2601040",
      "link_mbc_congresso": "../congresso/index.html?q=PLP%2014%2F2026",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2601040",
      "coletado_em": "2026-12-23T11:30:23.596Z",
      "raw_sha256": "9411b30d2c9ba555a4acb68c4d9a95840a81c68ce2f9e4a474d245eb59c8cf07"
    },
    {
      "proposicao_id": "camara_prop:2604013",
      "casa": "camara",
      "identificacao": "PDL 41/2026",
      "ano": 2026,
      "ementa": "Aprova o texto do Acordo Provisório de Comércio entre o Mercado Comum do Sul (MERCOSUL) e seus Estados-Partes, de um lado, e a União Europeia (UE), de outro, assinado em Assunção, Paraguai, em 17 de janeiro de 2026.",
      "situacao": "Transformado em Norma Jurídica",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-02-25",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2604013",
      "link_mbc_congresso": "../congresso/index.html?q=PDL%2041%2F2026",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2604013",
      "coletado_em": "2026-12-23T11:30:23.245Z",
      "raw_sha256": "bff887be50e20a870c81908180806b4f0b852edb5b6c93812046118ae0d74b3e"
    },
    {
      "proposicao_id": "camara_prop:2620905",
      "casa": "camara",
      "identificacao": "PDL 274/2026",
      "ano": 2026,
      "ementa": "Aprova o texto do Acordo sobre o Reconhecimento Mútuo de Medidas de Proteção às Mulheres em Situações de Violência de Gênero entre os Estados Partes do MERCOSUL e Estados Associados, assinado na cidade de Assunção, República do Paraguai, em 20 de julho de 2022",
      "situacao": "Transformado em Norma Jurídica",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-10-28",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2620905",
      "link_mbc_congresso": "../congresso/index.html?q=PDL%20274%2F2026",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2620905",
      "coletado_em": "2026-12-23T11:30:33.067Z",
      "raw_sha256": "2cd70bfb42c80f1cdc3ca754101bea5e9e500203a20a77c8b6607cb6a800cd08"
    },
    {
      "proposicao_id": "camara_prop:2620930",
      "casa": "camara",
      "identificacao": "MPV 1356/2026",
      "ano": 2026,
      "ementa": "Abre crédito extraordinário, em favor do Ministério da Integração e do Desenvolvimento Regional, no valor de R$ 305.000.000,00, para o fim que especifica.",
      "situacao": "Transformado em Norma Jurídica",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-08-12",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2620930",
      "link_mbc_congresso": "../congresso/index.html?q=MPV%201356%2F2026",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2620930",
      "coletado_em": "2026-12-23T11:30:33.288Z",
      "raw_sha256": "0814a3a8ce6f3f3753fa659601d9dab533338a2551aa8082194d19c528a7210d"
    },
    {
      "proposicao_id": "senado_mat:173115",
      "casa": "senado",
      "identificacao": "OFS 3/2026",
      "ano": 2026,
      "ementa": "Submete à apreciação do Senado Federal, nos termos do art. 103-B, inciso IX, da Constituição Federal, a indicação da Senhora Noemia Aparecida Garcia Porto, Juíza Titular da 3ª Vara do Trabalho de Taguatinga/DF, para compor o Conselho Nacional de Justiça - CNJ.",
      "situacao": "Registrada em Dados Abertos",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-04-29",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www25.senado.leg.br/web/atividade/materias/-/materia/173115",
      "link_mbc_congresso": "../congresso/index.html?q=OFS%203%2F2026",
      "fonte_sistema": "SENADO_DADOS_ABERTOS",
      "fonte_url": "https://www25.senado.leg.br/web/atividade/materias/-/materia/173115",
      "coletado_em": "2026-12-23T11:30:45.667Z",
      "raw_sha256": "d6832bebfcae5ceb624c8c876ea4a97158e8bb9a6878300a17ff7d7dfcbe8034"
    },
    {
      "proposicao_id": "senado_mat:176875",
      "casa": "senado",
      "identificacao": "PLP 342/2026",
      "ano": 2026,
      "ementa": "Altera a Lei Complementar nº 214, de 16 de janeiro de 2025, para estender o diferimento do Imposto sobre Bens e Serviços (IBS) e da Contribuição Social sobre Bens e Serviços (CBS) às operações com produtos agropecuários, aquícolas, pesqueiros, florestais e extrativistas vegetais in natura realizadas entre contribuintes sujeitos ao regime regular e para assegurar a manutenção dos créditos do fornecedor nas operações com diferimento.",
      "situacao": "Registrada em Dados Abertos",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-12-16",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www25.senado.leg.br/web/atividade/materias/-/materia/176875",
      "link_mbc_congresso": "../congresso/index.html?q=PLP%20342%2F2026",
      "fonte_sistema": "SENADO_DADOS_ABERTOS",
      "fonte_url": "https://www25.senado.leg.br/web/atividade/materias/-/materia/176875",
      "coletado_em": "2026-12-23T11:30:44.480Z",
      "raw_sha256": "97175c7cf30e3602e608ffdbad0dbb28877be7785edf93114b267df0997a6db9"
    },
    {
      "proposicao_id": "senado_mat:177138",
      "casa": "senado",
      "identificacao": "PLP 321/2026",
      "ano": 2026,
      "ementa": "Dispõe sobre o tratamento tributário das receitas de empresas decorrentes de Parcerias para o Desenvolvimento Produtivo (PDP) no âmbito do Sistema Único de Saúde e dos recursos de fomento cultural; altera a Lei Complementar n° 214, de 16 de janeiro de 2025, para modificar o regime aplicável ao transporte aéreo brasileiro e ao crédito presumido de Imposto sobre Bens e Serviços (IBS) e Contribuição Social sobre Bens e Serviços (CBS) nas aquisições de resíduos sólidos de coletores incentivados e instituir diferimento dos tributos no fornecimento de resíduos sólidos e de serviços por eles realizados; dispõe sobre a CBS nas operações das entidades beneficiárias da Copa do Mundo Feminina FIFA 2027; exclui incentivos à cultura e ao esporte da redução prevista no art. 4º da Lei Complementar nº 224, de 26 de dezembro de 2025; e dá outras providências.",
      "situacao": "Registrada em Dados Abertos",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-12-16",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www25.senado.leg.br/web/atividade/materias/-/materia/177138",
      "link_mbc_congresso": "../congresso/index.html?q=PLP%20321%2F2026",
      "fonte_sistema": "SENADO_DADOS_ABERTOS",
      "fonte_url": "https://www25.senado.leg.br/web/atividade/materias/-/materia/177138",
      "coletado_em": "2026-12-23T11:30:44.440Z",
      "raw_sha256": "d2eaabb6d79eb5857c127e75b953fbb0436f418e24690bd43b61397b49025645"
    },
    {
      "proposicao_id": "camara_prop:2416877",
      "casa": "camara",
      "identificacao": "PL 25/2024",
      "ano": 2024,
      "ementa": "Altera a Lei nº 9.503, de 23 de setembro de 1997 - Código de Trânsito Brasileiro, para estabelecer a cassação do Documento de Habilitação do infrator que abandonar animal na rua, e dá outras providências.",
      "situacao": "Aguardando Apreciação pelo Senado Federal",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-08-12",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2416877",
      "link_mbc_congresso": "../congresso/index.html?q=PL%2025%2F2024",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2416877",
      "coletado_em": "2026-12-23T11:30:33.933Z",
      "raw_sha256": "d0dfc350e6fcabc411ffe0544867f2e1dc9767a64edd2c47b167ba7cd9bc146a"
    },
    {
      "proposicao_id": "camara_prop:2419185",
      "casa": "camara",
      "identificacao": "PL 539/2024",
      "ano": 2024,
      "ementa": "Altera a Lei nº 7.565, de 19 de dezembro de 1986, que institui o Código Brasileiro de Aeronáutica, para estabelecer hipóteses de autorização da realização de serviços aéreos de transporte doméstico por empresas sul-americanas na Amazônia Legal",
      "situacao": "Aguardando Apreciação pelo Senado Federal",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-04-22",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2419185",
      "link_mbc_congresso": "../congresso/index.html?q=PL%20539%2F2024",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2419185",
      "coletado_em": "2026-12-23T11:30:25.449Z",
      "raw_sha256": "876fbccf289bc168a523b5eed1b06a097e73af18d5e35b5fea6f2add96e5f002"
    },
    {
      "proposicao_id": "camara_prop:2448730",
      "casa": "camara",
      "identificacao": "PL 2841/2024",
      "ano": 2024,
      "ementa": "Institui o Programa Nacional de Fomento às Escolas Resilientes e dá outras providências.",
      "situacao": "Aguardando Apreciação pelo Senado Federal",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-04-29",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2448730",
      "link_mbc_congresso": "../congresso/index.html?q=PL%202841%2F2024",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2448730",
      "coletado_em": "2026-12-23T11:30:24.432Z",
      "raw_sha256": "c5e3ffb95f71b02079adb81614b3bc73cc95dd6b322f6e7921953745ce0c0e18"
    },
    {
      "proposicao_id": "camara_prop:2368697",
      "casa": "camara",
      "identificacao": "PL 3025/2023",
      "ano": 2023,
      "ementa": "Dispõe sobre normas de controle de origem, compra, venda e transporte de ouro no território nacional e altera a Lei nº 7.766, de 11 de maio de 1989.",
      "situacao": "Aguardando Apreciação pelo Senado Federal",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-04-22",
      "ultimo_resultado": "Rejeitada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2368697",
      "link_mbc_congresso": "../congresso/index.html?q=PL%203025%2F2023",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2368697",
      "coletado_em": "2026-12-23T11:30:26.070Z",
      "raw_sha256": "4caddb899a56c9bc226fe61029f987a31338b61d037c4b28fb7aa5ee482082f4"
    },
    {
      "proposicao_id": "camara_prop:2317939",
      "casa": "camara",
      "identificacao": "PL 580/2022",
      "ano": 2022,
      "ementa": "Altera a Lei 12.305, de\n2010, que Institui a\nPolítica Nacional de\nResíduos Sólidos, a fim\nde dispor sobre\npenalidade para quem\njoga lixo em via ou\nqualquer tipo de\nlogradouro.",
      "situacao": "Aguardando Apreciação pelo Senado Federal",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-04-23",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2317939",
      "link_mbc_congresso": "../congresso/index.html?q=PL%20580%2F2022",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2317939",
      "coletado_em": "2026-12-23T11:30:25.265Z",
      "raw_sha256": "f66003145c32360801efaeb18ba3fa27bccdaa3e503d98d45ca2004a0dee318e"
    },
    {
      "proposicao_id": "camara_prop:2331573",
      "casa": "camara",
      "identificacao": "PL 1922/2022",
      "ano": 2022,
      "ementa": "Altera a Lei n.º 11.445, de 5 de janeiro de 2007 (Lei de Saneamento Básico), para garantir o acesso à água potável e ao esgotamento sanitário como direitos humanos, e dá outras providências.",
      "situacao": "Aguardando Autógrafos na Mesa",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-12-16",
      "ultimo_resultado": "Rejeitada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2331573",
      "link_mbc_congresso": "../congresso/index.html?q=PL%201922%2F2022",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2331573",
      "coletado_em": "2026-12-23T11:30:38.493Z",
      "raw_sha256": "a7f7e6534c664917315ec060da8aee28c191c2ca235dffac0c1274d0c3bd52b9"
    },
    {
      "proposicao_id": "camara_prop:2259555",
      "casa": "camara",
      "identificacao": "PL 4103/2020",
      "ano": 2020,
      "ementa": "Proíbe a distribuição de animais em sorteios e afins.",
      "situacao": "Aprovação de Urgência (154, 155 ou 64 CF)",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-02-26",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2259555",
      "link_mbc_congresso": "../congresso/index.html?q=PL%204103%2F2020",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2259555",
      "coletado_em": "2026-12-23T11:30:22.211Z",
      "raw_sha256": "c1d0333697d5889051454f9bea8e0d20ce61d0cfaabeaaf0f1195ff501976561"
    },
    {
      "proposicao_id": "camara_prop:2262777",
      "casa": "camara",
      "identificacao": "PL 4529/2020",
      "ano": 2020,
      "ementa": "Estabelece mecanismos de proteção ao Patrimônio Científico Brasileiro de Origem Espacial",
      "situacao": "Aprovação de Urgência (154, 155 ou 64 CF)",
      "qtd_votacoes": 1,
      "ultima_data_votacao": "2026-06-16",
      "ultimo_resultado": "Aprovada",
      "url_oficial": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2262777",
      "link_mbc_congresso": "../congresso/index.html?q=PL%204529%2F2020",
      "fonte_sistema": "CAMARA_DADOS_ABERTOS",
      "fonte_url": "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2262777",
      "coletado_em": "2026-12-23T11:30:27.342Z",
      "raw_sha256": "590c15e8bc307acc8180fdb381e532b7b8755c58884f7946b03681e6edc9626b"
    }
  ],
  "glossario": [
    {
      "termo": "Artigo 225 da Constituição Federal (CF/88)",
      "categoria": "Direito Constitucional",
      "o_que_e": "Artigo da Constituição que garante a todos o direito ao meio ambiente ecologicamente equilibrado e impõe ao Poder Público e à coletividade o dever de defendê-lo e preservá-lo.",
      "importancia": "É a base jurídica que transforma a proteção ambiental em obrigação exigível do Estado — não em favor político."
    },
    {
      "termo": "Usos Consuntivos da Água",
      "categoria": "Recursos Hídricos (ANA)",
      "o_que_e": "Retirada de água de rios, lagos ou aquíferos em que parte ou totalidade do volume não retorna imediatamente à mesma fonte (ex.: irrigação, abastecimento urbano, indústria).",
      "importancia": "Mostra onde está o maior volume de demanda hídrica no Brasil: mais de 50% na irrigação contra 23,8% no abastecimento urbano."
    },
    {
      "termo": "Perdas na Distribuição de Água",
      "categoria": "Saneamento (SINISA/SNIS)",
      "o_que_e": "Parcela de água já captada e tratada que se perde em vazamentos de tubulações, erros de medição ou desvios antes de chegar ao consumidor.",
      "importancia": "No Brasil gira em torno de 39,5% — muito acima da meta legal de 25% até 2033."
    },
    {
      "termo": "Logística Reversa (PNRS — Lei nº 12.305/2010)",
      "categoria": "Resíduos & Empresas",
      "o_que_e": "Instrumento legal que obriga fabricantes, importadores, distribuidores e comerciantes a recolher e dar destinação adequada (reciclagem/reaproveitamento) a embalagens e produtos pós-consumo.",
      "importancia": "Deixa claro na lei que a responsabilidade pelo plástico e embalagens não é só do consumidor final."
    },
    {
      "termo": "Greenwashing (Maquiagem Verde)",
      "categoria": "Consumo & Transparência",
      "o_que_e": "Prática de marketing em que uma empresa ou instituição divulga imagem sustentável sem comprovação verificável ou escondendo impactos relevantes da sua operação principal.",
      "importancia": "Pode ser questionada via Código de Defesa do Consumidor (Procon/Senacon) quando configurar publicidade enganosa."
    },
    {
      "termo": "SEEG / tCO₂e (Toneladas de CO₂ Equivalente)",
      "categoria": "Clima & Emissões",
      "o_que_e": "Sistema de Estimativas de Emissões e Remoções de Gases de Efeito Estufa do Observatório do Clima (metodologia IPCC/MCTI), medido em toneladas equivalentes de dióxido de carbono.",
      "importancia": "Permite ver que 74% das emissões brutas brasileiras vêm de desmatamento (46%) e agropecuária (28%)."
    },
    {
      "termo": "PRODES e DETER (INPE)",
      "categoria": "Monitoramento por Satélite",
      "o_que_e": "Sistemas oficiais do Instituto Nacional de Pesquisas Espaciais: o PRODES mede a taxa anual consolidada de desmatamento; o DETER emite alertas diários para apoiar fiscalização em campo.",
      "importancia": "Garante transparência científica pública e independente sobre Amazônia e Cerrado."
    },
    {
      "termo": "Prescrição de Multas Ambientais",
      "categoria": "Fiscalização & Estado",
      "o_que_e": "Perda do direito do Estado de cobrar uma multa aplicada porque o processo administrativo ficou parado tempo demais sem julgamento definitivo.",
      "importancia": "Entre 2020 e 2024, R$ 1,65 bilhão em multas do IBAMA prescreveu — evidência direta do custo da falta de estrutura estatal."
    },
    {
      "termo": "Outorga de Direito de Uso de Água",
      "categoria": "Recursos Hídricos",
      "o_que_e": "Autorização formal concedida pelo poder público (ANA ou órgão estadual) para que grandes usuários (irrigação, indústrias, companhias de água) captem determinados volumes de água.",
      "importancia": "Sem fiscalização de outorgas, grandes retiradas podem secar mananciais que abastecem cidades inteiras."
    },
    {
      "termo": "Função 18 — Gestão Ambiental (SIOP)",
      "categoria": "Orçamento Público",
      "o_que_e": "Classificação oficial do Orçamento Geral da União que agrupa despesas federais destinadas à preservação, conservação, controle ambiental e recuperação de áreas degradadas.",
      "importancia": "Permite ao cidadão comparar o discurso ambiental com o dinheiro real autorizado e executado pelo governo e Congresso."
    },
    {
      "termo": "Marco Legal do Saneamento (Lei nº 14.026/2020)",
      "categoria": "Legislação",
      "o_que_e": "Lei federal que estabeleceu metas obrigatórias de 99% de atendimento de água potável e 90% de coleta e tratamento de esgoto até 2033, além de regras para encerrar lixões.",
      "importancia": "Dá parâmetros numéricos objetivos para o cidadão cobrar prefeituras e concessionárias."
    },
    {
      "termo": "CAR (Cadastro Ambiental Rural) e Reserva Legal",
      "categoria": "Uso da Terra",
      "o_que_e": "Registro público eletrônico obrigatório para imóveis rurais, que delimita áreas de preservação permanente (APPs) e a parcela de vegetação nativa que deve ser conservada (Reserva Legal).",
      "importancia": "Cruzar o CAR com satélites permite identificar indícios de desmatamento irregular em áreas protegidas."
    },
    {
      "termo": "LAI Ambiental (Lei nº 12.527/2011)",
      "categoria": "Cidadania Ativa",
      "o_que_e": "Uso da Lei de Acesso à Informação para exigir gratuitamente de órgãos públicos dados abertos sobre saneamento, multas, licenças, outorgas e orçamento ambiental, com prazo legal de resposta de 20 dias.",
      "importancia": "É uma das ferramentas mais eficazes e acessíveis para qualquer cidadão tirar o Estado da omissão."
    },
    {
      "termo": "Dever de Fiscalização e Omissão Estatal",
      "categoria": "Responsabilidade Pública",
      "o_que_e": "Situação em que o poder público deixa de cumprir metas legais, preencher cargos essenciais de fiscalização ou aplicar sanções previstas em lei.",
      "importancia": "No MBC, é tratada sempre com dados objetivos, sem rótulos partidários, indicando os canais legais de cobrança."
    }
  ],
  "auditoria_buscas": [
    {
      "id": "AUD-ABREMA_PNRS",
      "eixo": "ABREMA_PNRS",
      "fonte_sistema": "ABREMA_SNIS_RSU",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 0761a73cfa92901e... (Ano-base 2024 (Panorama 2025)).",
      "fonte_url": "https://www.abrema.org.br/panorama/",
      "verificado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "AUD-ANA_CONJUNTURA",
      "eixo": "ANA_CONJUNTURA",
      "fonte_sistema": "ANA_CONJUNTURA",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 b03d48b9614e0cd1... (2024–2025 (Consolidado)).",
      "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
      "verificado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "AUD-CONG-AMB",
      "eixo": "congresso_ambiente",
      "fonte_sistema": "CONGRESSO_SQLITE_MBC",
      "status_busca": "BUSCADO_ENCONTRADO",
      "qtd_registros": 17,
      "detalhe": "Cruzamento determinístico com congresso.sqlite: 17 proposição(ões) ligadas a meio ambiente, clima, água, saneamento ou energia localizadas.",
      "fonte_url": "https://dadosabertos.camara.leg.br/",
      "verificado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "AUD-IBAMA_SIOP_FISCALIZACAO",
      "eixo": "IBAMA_SIOP_FISCALIZACAO",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 c211183793c4dda7... (2020–2024).",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "verificado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "AUD-INPE_PRODES_MAPBIOMAS",
      "eixo": "INPE_PRODES_MAPBIOMAS",
      "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 7ea41ddf75d65a02... (2024–2025).",
      "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
      "verificado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "AUD-SEEG_OBSERVATORIO_CLIMA",
      "eixo": "SEEG_OBSERVATORIO_CLIMA",
      "fonte_sistema": "SEEG_OC_MCTI",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 a08dcb60e4ee34f4... (Ano-base 2023 (Publicado 2024)).",
      "fonte_url": "https://seeg.eco.br/",
      "verificado_em": "2026-12-26T05:18:59.290Z"
    },
    {
      "id": "AUD-SINISA_SNIS",
      "eixo": "SINISA_SNIS",
      "fonte_sistema": "SINISA_SNIS",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 c95d59b892aa9abc... (2023–2024 (Consolidado)).",
      "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
      "verificado_em": "2026-12-26T05:18:59.290Z"
    }
  ],
  "parecer_agente2": {
    "veredito": "APROVADO",
    "gerado_em_utc": "2026-12-26T05:18:59.695Z",
    "checks_aprovados": 8,
    "total_checks": 8,
    "advogado_do_diabo": {
      "objecao_economico_produtiva": "Críticos do aumento abrupto de exigências ambientais argumentam que custos regulatórios, rastreabilidade de cadeias e metas rápidas de saneamento/logística reversa exigem capital, infraestrutura e segurança jurídica, podendo pressionar pequenos produtores e tarifas locais se não houver crédito verde, assistência técnica e transição bem desenhada.",
      "objecao_socioambiental": "Pesquisadores climáticos e órgãos de controle apontam que o custo da inação já é maior do que o custo da prevenção: desmatamento no Cerrado e na Amazônia altera o regime de chuvas que sustenta a própria agricultura e a geração hidrelétrica, a falta de saneamento sobrecarrega o SUS e a prescrição de R$ 1,65 bilhão em multas estimula a impunidade estrutural.",
      "sintese_equilibrada": "Os dados oficiais confirmam que a solução não está em culpar isoladamente o cidadão comum nem em paralisar a produção legal, mas em cobrar do Estado fiscalização efetiva, saneamento e orçamento, e das grandes cadeias produtivas cumprimento legal, eficiência hídrica e logística reversa rastreável."
    },
    "ressalvas_metodologicas": [
      "Séries oficiais têm defasagens naturais de publicação entre órgãos (SEEG 12 ano-base 2023; ABREMA/SINISA ano-base 2024; INPE PRODES 2025). Os períodos exatos são exibidos explicitamente em cada indicador.",
      "O percentual de abastecimento urbano da ANA (23,8%) inclui residências, comércio, serviços públicos e ~39,5% de perdas na rede de distribuição; portanto o consumo estritamente residencial líquido é ainda menor."
    ]
  }
};
