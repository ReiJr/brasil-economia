/* Gerado automaticamente pelo pipeline determinístico do Pilar Meio Ambiente (MBC) — Aprovado pelo Agente 2 */
window.MEIO_AMBIENTE_MBC_DATA = {
  "versao_schema": "1.1.0",
  "gerado_em_utc": "2026-12-26T19:42:23.041Z",
  "protocolo": "meio_ambiente/PROTOCOLO_AMBIENTAL.md",
  "resumo": {
    "total_fontes_oficiais": 8,
    "total_indicadores": 18,
    "total_mitos_verdades": 8,
    "total_comparativos": 4,
    "total_marcos_legais_plantio": 8,
    "total_lacunas": 7,
    "total_minutas_lai": 7,
    "total_pautas_congresso": 17,
    "total_termos_glossario": 14,
    "total_videos_explicativos": 3,
    "kpis_destaque": {
      "agua_irrigacao_pct": 50.5,
      "agua_perdas_rede_pct": 39.5,
      "esgoto_tratado_pct": 52.2,
      "gee_uso_terra_agro_pct": 74,
      "reciclagem_secos_pct": 8.7,
      "lixoes_inadequado_pct": 40.3,
      "ibama_prescricao_bi": 1.65,
      "ibama_efetivo_pct": 52,
      "sp_cobertura_urbana_pct": 33.65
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "dba055f8353d8167b16d411a8171e9b6804986faa1da1b72e249f5ca322b6c5e"
    },
    {
      "fonte_id": "ANA_CONJUNTURA",
      "fonte_sistema": "ANA_CONJUNTURA",
      "orgao_publicador": "Agência Nacional de Águas e Saneamento Básico (ANA)",
      "titulo_base": "Conjuntura dos Recursos Hídricos no Brasil — Usos Consuntivos da Água",
      "periodo_referencia": "2024–2025 (Consolidado)",
      "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
      "arquivo_raw": "ana_conjuntura_recursos_hidricos.json",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "60e209622417830188a8a8ee3fbc50263e354691f2e00430f8fdc0168e48952c"
    },
    {
      "fonte_id": "IBAMA_SIOP_FISCALIZACAO",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "orgao_publicador": "IBAMA Dados Abertos · SIOP/Tesouro · Transparência Internacional Brasil",
      "titulo_base": "Arrecadação e Prescrição de Multas Ambientais, Efetivo IBAMA e Orçamento Gestão Ambiental",
      "periodo_referencia": "2020–2024",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "arquivo_raw": "ibama_multas_fiscalizacao_orcamento.json",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
    },
    {
      "fonte_id": "INPE_INMET_CEMADEN_EL_NINO",
      "fonte_sistema": "PAINEL_EL_NINO_GOVBR",
      "orgao_publicador": "INPE/CPTEC · INMET · CEMADEN · ANA (Painel El Niño Federal)",
      "titulo_base": "Monitoramento Integrado do El Niño, Impactos Regionais no Brasil e Diretrizes de Adaptação",
      "periodo_referencia": "Ciclos Recentes (2023–2026)",
      "fonte_url": "https://www.gov.br/cemaden/pt-br",
      "arquivo_raw": "el_nino_inpe_inmet_cemaden.json",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "3e1b222fd3765bf836b4d6b6520a2c4dae582ab8e59b601b86d009e3fef2fa31"
    },
    {
      "fonte_id": "INPE_PRODES_MAPBIOMAS",
      "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
      "orgao_publicador": "INPE (PRODES/TerraBrasilis) & MapBiomas Alerta (RAD)",
      "titulo_base": "Taxas Oficiais de Desmatamento (Amazônia e Cerrado) e Vetores Econômicos",
      "periodo_referencia": "2024–2025",
      "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
      "arquivo_raw": "inpe_prodes_mapbiomas_desmatamento.json",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "8adf3786b141bfcca50a61875a0019cecb1e87784366bae4bab67d4e04f01ad2"
    },
    {
      "fonte_id": "SEEG_OBSERVATORIO_CLIMA",
      "fonte_sistema": "SEEG_OC_MCTI",
      "orgao_publicador": "SEEG / Observatório do Clima (metodologia IPCC/MCTI)",
      "titulo_base": "SEEG Coleção 12 — Emissões Brutas de Gases de Efeito Estufa no Brasil por Setor",
      "periodo_referencia": "Ano-base 2023 (Publicado 2024)",
      "fonte_url": "https://seeg.eco.br/",
      "arquivo_raw": "seeg_emissoes_gee_brasil.json",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "31ddce02e743301b1e16682ebb7a2c9a276bfec10c955ce707f388ec662c8fa2"
    },
    {
      "fonte_id": "SINISA_SNIS",
      "fonte_sistema": "SINISA_SNIS",
      "orgao_publicador": "Ministério das Cidades — SINISA / SNIS",
      "titulo_base": "Sistema Nacional de Informações em Saneamento Básico (Água e Esgoto)",
      "periodo_referencia": "2023–2024 (Consolidado)",
      "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
      "arquivo_raw": "sinisa_snis_saneamento.json",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "9bcfb9c2321712907eae79c1a77ed43e5edbdc7ab6430c82f2e5bb8844a715b6"
    },
    {
      "fonte_id": "SP_SVMA_SEMIL_PLANAVEG",
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "orgao_publicador": "Prefeitura de São Paulo (SVMA/GeoSampa) · TCM-SP · SEMIL-SP · MMA (PLANAVEG)",
      "titulo_base": "Arcabouço Legal, Cobertura Vegetal e Metas de Plantio — MVP Cidade de São Paulo, Estado de SP e União",
      "periodo_referencia": "2020–2028 (Leis e Planos Vigentes)",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "arquivo_raw": "plano_plantio_sp_estado_uniao.json",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "60e209622417830188a8a8ee3fbc50263e354691f2e00430f8fdc0168e48952c"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "9bcfb9c2321712907eae79c1a77ed43e5edbdc7ab6430c82f2e5bb8844a715b6"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "60e209622417830188a8a8ee3fbc50263e354691f2e00430f8fdc0168e48952c"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "9bcfb9c2321712907eae79c1a77ed43e5edbdc7ab6430c82f2e5bb8844a715b6"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "8adf3786b141bfcca50a61875a0019cecb1e87784366bae4bab67d4e04f01ad2"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "8adf3786b141bfcca50a61875a0019cecb1e87784366bae4bab67d4e04f01ad2"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "31ddce02e743301b1e16682ebb7a2c9a276bfec10c955ce707f388ec662c8fa2"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "31ddce02e743301b1e16682ebb7a2c9a276bfec10c955ce707f388ec662c8fa2"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "31ddce02e743301b1e16682ebb7a2c9a276bfec10c955ce707f388ec662c8fa2"
    },
    {
      "indicador_id": "IND-PLANAVEG-META-2030",
      "eixo": "clima_emissoes",
      "titulo": "Meta nacional de restauração de vegetação nativa (PLANAVEG / Acordo de Paris)",
      "valor": 12,
      "unidade": "milhões de hectares até 2030",
      "periodo": "Ciclo 2025–2028 (meta 2030)",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "O Governo Federal comprometeu-se via Decreto nº 8.972/2017 e PLANAVEG 2025–2028 a restaurar 12 milhões de hectares (9 mi ha privados, 2 mi ha públicos e 1 mi ha em SAF/pastagens).",
      "nota_metodologica": "CONAVEG / MMA — PLANAVEG 2025–2028.",
      "fonte_id": "SP_SVMA_SEMIL_PLANAVEG",
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
    },
    {
      "indicador_id": "IND-SP-COBERTURA-TOTAL",
      "eixo": "clima_emissoes",
      "titulo": "Cobertura vegetal total do Município de São Paulo (SVMA/GeoSampa)",
      "valor": 48.18,
      "unidade": "% do território municipal",
      "periodo": "Mapeamento LiDAR SVMA (pub. 2020)",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "São Paulo tem 48,18% (735,99 km²) de cobertura vegetal no total, mas o número esconde forte concentração na Zona Rural/mananciais (79,37%) frente à Zona Urbana (33,65%).",
      "nota_metodologica": "Relatório Final do Mapeamento Digital da Cobertura Vegetal do Município de São Paulo (SVMA/GeoSampa).",
      "fonte_id": "SP_SVMA_SEMIL_PLANAVEG",
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
    },
    {
      "indicador_id": "IND-SP-COBERTURA-URBANA",
      "eixo": "clima_emissoes",
      "titulo": "Cobertura vegetal na Zona Urbana consolidada de São Paulo",
      "valor": 33.65,
      "unidade": "% da Zona Urbana (68,22% da cidade)",
      "periodo": "Mapeamento LiDAR SVMA (pub. 2020)",
      "vetor_responsavel": "estado",
      "resumo_cidadao": "Onde vive a maioria da população paulistana, a cobertura cai para 33,65% — com severa desigualdade entre bairros arborizados e periferias que viram ilhas de calor.",
      "nota_metodologica": "SVMA / GeoSampa. Estudos USP e TCM-SP associam o déficit arbóreo periférico a temperaturas superficiais bem mais altas.",
      "fonte_id": "SP_SVMA_SEMIL_PLANAVEG",
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "dba055f8353d8167b16d411a8171e9b6804986faa1da1b72e249f5ca322b6c5e"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "dba055f8353d8167b16d411a8171e9b6804986faa1da1b72e249f5ca322b6c5e"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "60e209622417830188a8a8ee3fbc50263e354691f2e00430f8fdc0168e48952c",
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "31ddce02e743301b1e16682ebb7a2c9a276bfec10c955ce707f388ec662c8fa2",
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674",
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "dba055f8353d8167b16d411a8171e9b6804986faa1da1b72e249f5ca322b6c5e",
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
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "60e209622417830188a8a8ee3fbc50263e354691f2e00430f8fdc0168e48952c"
        },
        {
          "fonte_sistema": "SINISA_SNIS",
          "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
          "periodo": "2023–2024",
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "9bcfb9c2321712907eae79c1a77ed43e5edbdc7ab6430c82f2e5bb8844a715b6"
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
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "9bcfb9c2321712907eae79c1a77ed43e5edbdc7ab6430c82f2e5bb8844a715b6"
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
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "31ddce02e743301b1e16682ebb7a2c9a276bfec10c955ce707f388ec662c8fa2"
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
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "8adf3786b141bfcca50a61875a0019cecb1e87784366bae4bab67d4e04f01ad2"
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
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "dba055f8353d8167b16d411a8171e9b6804986faa1da1b72e249f5ca322b6c5e"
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
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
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
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
        },
        {
          "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
          "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
          "periodo": "2025",
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "8adf3786b141bfcca50a61875a0019cecb1e87784366bae4bab67d4e04f01ad2"
        },
        {
          "fonte_sistema": "SINISA_SNIS",
          "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
          "periodo": "2023–2024",
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "9bcfb9c2321712907eae79c1a77ed43e5edbdc7ab6430c82f2e5bb8844a715b6"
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
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "60e209622417830188a8a8ee3fbc50263e354691f2e00430f8fdc0168e48952c"
        },
        {
          "fonte_sistema": "SEEG_OC_MCTI",
          "fonte_url": "https://seeg.eco.br/",
          "periodo": "Ano-base 2023 (SEEG 12)",
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "31ddce02e743301b1e16682ebb7a2c9a276bfec10c955ce707f388ec662c8fa2"
        },
        {
          "fonte_sistema": "ABREMA_SNIS_RSU",
          "fonte_url": "https://www.abrema.org.br/panorama/",
          "periodo": "Ano-base 2024 (Panorama 2025)",
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "dba055f8353d8167b16d411a8171e9b6804986faa1da1b72e249f5ca322b6c5e"
        },
        {
          "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
          "fonte_url": "https://dadosabertos.ibama.gov.br/",
          "periodo": "2020–2024",
          "coletado_em": "2026-12-26T19:42:22.734Z",
          "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
        }
      ]
    }
  ],
  "el_nino": {
    "titulo": "El Niño em Português Claro: o que é, como muda o clima no Brasil e o que cobrar",
    "subtitulo": "Entenda em 2 minutos sem termos complicados: por que o aquecimento do Oceano Pacífico muda chuvas e calor na sua cidade — e por que o Estado não pode usar o El Niño como desculpa para falta de preparo.",
    "resumo_3_pontos": [
      "O que é: o aquecimento anormal das águas do Oceano Pacífico perto da linha do Equador, que muda ventos e nuvens de chuva no mundo inteiro.",
      "Como afeta o Brasil: seca forte e risco de incêndios no Norte e Nordeste; chuvas extremas e enchentes no Sul; ondas de calor e temporais irregulares no Sudeste e Centro-Oeste.",
      "O que cobrar: o El Niño é natural, mas hoje vem amplificado pelo aquecimento global. O poder público tem o dever de manter alertas (CEMADEN/Defesa Civil), drenagem urbana, árvores contra ilhas de calor e proteção hídrica."
    ],
    "comparativo_fases": [
      {
        "fase": "El Niño",
        "oceano": "Águas do Pacífico Equatorial mais QUENTES que o normal",
        "efeito_brasil": "Seca severa no Norte/Nordeste · Chuvas muito acima da média no Sul · Ondas de calor no Centro-Sul",
        "badge": "quente"
      },
      {
        "fase": "Fase Neutra",
        "oceano": "Temperatura do Pacífico próxima da média histórica",
        "efeito_brasil": "Regime de chuvas e temperaturas mais próximo do padrão sazonal habitual de cada região",
        "badge": "neutro"
      },
      {
        "fase": "La Niña",
        "oceano": "Águas do Pacífico Equatorial mais FRIAS que o normal",
        "efeito_brasil": "Tendência inversa: mais chuvas no Norte e Nordeste e maior risco de estiagem na Região Sul",
        "badge": "frio"
      }
    ],
    "impactos_regionais": [
      {
        "regiao": "Norte (Amazônia)",
        "efeito_principal": "Seca severa e chuvas muito abaixo da média",
        "consequencias_praticas": "Queda histórica no nível dos rios (isolamento e abastecimento), estresse hídrico e disparo no risco de incêndios florestais."
      },
      {
        "regiao": "Nordeste",
        "efeito_principal": "Estiagem prolongada e déficit hídrico",
        "consequencias_praticas": "Perda de agricultura de sequeiro, pressão sobre reservatórios e maior vulnerabilidade em municípios semiáridos."
      },
      {
        "regiao": "Sul",
        "efeito_principal": "Excesso de chuvas e tempestades extremas",
        "consequencias_praticas": "Volumes de chuva muito acima da média, cheias de rios, alagamentos urbanos e deslizamentos em encostas."
      },
      {
        "regiao": "Sudeste e Centro-Oeste",
        "efeito_principal": "Ondas de calor extremas e chuvas irregulares",
        "consequencias_praticas": "Recordes de temperatura, agravamento de ilhas de calor nas cidades, maior consumo de energia e tempestades concentradas."
      }
    ],
    "mito_vs_verdade": {
      "mito": "“Se houve enchente ou onda de calor recorde, a culpa é só do El Niño — ninguém tem o que fazer.”",
      "veredito": "MITO",
      "verdade": "O El Niño é um gatilho natural previsível com meses de antecedência por INPE, INMET e CEMADEN. O tamanho da tragédia depende das escolhas humanas: emissões globais que deixam o planeta mais quente, desmatamento que seca o ar, falta de drenagem urbana e cidades sem árvores que viram fornos de asfalto.",
      "contraponto_equilibrado": "Nenhum governo controla a temperatura do Oceano Pacífico nem impede uma chuva extrema de acontecer. Porém, governos e empresas respondem sim pela prevenção: emitir alertas antecipados, evitar ocupação em áreas de risco, investir em drenagem, ampliar arborização urbana e proteger nascentes reduz drasticamente mortes e prejuízos."
    },
    "como_cobrar_adaptacao": [
      {
        "nivel": "Na sua Cidade (Prefeitura)",
        "acao": "Cobrar Plano de Contingência da Defesa Civil, drenagem preventiva, limpeza de córregos e um Plano Municipal de Arborização para reduzir ilhas de calor."
      },
      {
        "nivel": "No seu Estado (Governo Estadual)",
        "acao": "Cobrar proteção de mananciais, combate a incêndios florestais (Corpo de Bombeiros/brigadas) e integração com os alertas do CEMADEN."
      },
      {
        "nivel": "No Brasil (Governo Federal & Congresso)",
        "acao": "Cobrar orçamento contínuo para INPE, INMET, CEMADEN, Defesa Civil Nacional, controle do desmatamento e financiamento de adaptação climática para cidades."
      }
    ],
    "video": {
      "id": "el_nino_mbc",
      "titulo": "Vídeo Explicativo: O que é o El Niño em 90 segundos",
      "subtitulo": "Narração em português do Brasil + diagramas animados + legendas sincronizadas",
      "duracao_estimada_seg": 90,
      "mp4_rel": "video/el_nino_explicativo_ptbr.mp4",
      "srt_rel": "video/el_nino_ptbr.srt",
      "cenas": [
        {
          "id": "cena-1",
          "inicio_seg": 0,
          "fim_seg": 18,
          "visual": "oceano",
          "kicker": "1/5 · O QUE É?",
          "titulo": "O aquecimento do Pacífico que muda o tempo no Brasil",
          "destaque": "Oceano Pacífico Equatorial mais quente = novos ventos e novas rotas de chuva",
          "narracao": "Você já ouviu falar que o calor extremo ou a chuva fora de hora são culpa do El Niño? Em linguagem simples, o El Niño acontece quando as águas do Oceano Pacífico, perto da linha do Equador, ficam mais quentes que o normal e mudam os ventos do planeta inteiro."
        },
        {
          "id": "cena-2",
          "inicio_seg": 18,
          "fim_seg": 37,
          "visual": "mapa_regioes",
          "kicker": "2/5 · EFEITO NO BRASIL",
          "titulo": "Um mesmo fenômeno, efeitos opostos pelo país",
          "destaque": "Norte e Nordeste: seca · Sul: chuvas extremas · Sudeste e Centro-Oeste: ondas de calor",
          "narracao": "No Brasil, segundo o INPE, o INMET e o CEMADEN, o El Niño não age igual em todo lugar. Ele traz seca severa e risco de queimadas no Norte e no Nordeste, excesso de chuvas e enchentes no Sul, e ondas de calor cada vez mais fortes no Sudeste e no Centro-Oeste."
        },
        {
          "id": "cena-3",
          "inicio_seg": 37,
          "fim_seg": 56,
          "visual": "termometro",
          "kicker": "3/5 · NATURAL + AQUECIMENTO GLOBAL",
          "titulo": "El Niño é natural, mas hoje entra em um planeta já aquecido",
          "destaque": "Fenômeno natural + emissões globais + desmatamento = extremos mais severos",
          "narracao": "O El Niño sempre existiu e volta a cada dois a sete anos. A diferença hoje é que ele acontece em cima de um planeta já aquecido pelas emissões de gases de efeito estufa e pelo desmatamento. É como somar um dia quente em cima de uma febre que já existe."
        },
        {
          "id": "cena-4",
          "inicio_seg": 56,
          "fim_seg": 74,
          "visual": "cidade_calor",
          "kicker": "4/5 · SEM DESCULPA PARA OMISSÃO",
          "titulo": "Previsível com meses de antecedência exige preparo público",
          "destaque": "Cidades sem árvores e sem drenagem sofrem muito mais",
          "narracao": "Nenhum prefeito controla o Oceano Pacífico, mas o El Niño é avisado com meses de antecedência pelos satélites. Quando faltam árvores nas periferias, drenagem urbana e planos de Defesa Civil, o prejuízo vira tragédia anunciada."
        },
        {
          "id": "cena-5",
          "inicio_seg": 74,
          "fim_seg": 90,
          "visual": "acao",
          "kicker": "5/5 · O QUE COBRAR AGORA",
          "titulo": "Cobrar adaptação e árvores na sua cidade é seu direito",
          "destaque": "Veja o Guia do Plano de Plantio de São Paulo e baixe as minutas LAI no MBC",
          "narracao": "Conhecer o El Niño serve para sair do susto e ir para a cobrança: exija planos de adaptação, alertas antecipados e plantio de árvores na sua cidade. Acesse o guia de plantio e as minutas prontas aqui no Movimento Brasil Conhece."
        }
      ]
    },
    "proveniencia": {
      "fonte_sistema": "PAINEL_EL_NINO_GOVBR",
      "fonte_url": "https://www.gov.br/cemaden/pt-br",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "3e1b222fd3765bf836b4d6b6520a2c4dae582ab8e59b601b86d009e3fef2fa31"
    }
  },
  "plantio_sp": {
    "titulo": "Plano de Plantio de São Paulo: o que a lei já garante e como cobrar",
    "subtitulo": "Levantamento auditado das leis, decretos e planos que já existem em São Paulo — mostrando o que falta na prática, o que é possível fazer agora e como cobrar em cada esfera de governo.",
    "kpis_sp": {
      "cobertura_total_pct": 48.18,
      "cobertura_total_km2": 735.99,
      "zona_rural_pct": 79.37,
      "zona_urbana_pct": 33.65,
      "planaveg_meta_mi_ha": 12
    },
    "comparativo_sp_cobertura": {
      "titulo": "O número que engana em São Paulo: cobertura total × Zona Urbana (SVMA / LiDAR)",
      "subtitulo": "Mapeamento Digital da Cobertura Vegetal do Município de São Paulo (SVMA/GeoSampa).",
      "unidade": "%",
      "itens": [
        {
          "label": "Zona Rural / Mananciais (31,8% da área)",
          "valor": 79.37,
          "categoria": "individual"
        },
        {
          "label": "Média Total do Município (735,99 km²)",
          "valor": 48.18,
          "categoria": "misto"
        },
        {
          "label": "Zona Urbana Consolidada (68,2% da área)",
          "valor": 33.65,
          "categoria": "estado"
        }
      ],
      "conclusao_escala": "Quase metade da cidade parece verde na média geral só por causa das reservas no extremo Sul e Norte. Onde a população realmente mora (Zona Urbana), a cobertura despenca para 33,65% — com bairros periféricos virando ilhas de calor."
    },
    "marcos_legais": [
      {
        "marco_id": "MARCO-EST-REFLORESTA",
        "esfera": "estado_sp",
        "tipo_ato": "Programa Estadual (SEMIL)",
        "identificacao": "Refloresta-SP & Programa Nascentes (Governo do Estado de SP)",
        "orgao_responsavel": "SEMIL — Secretaria de Meio Ambiente, Infraestrutura e Logística de SP",
        "resumo_o_que_garante": "Coordena restauração de florestas nativas, proteção de mananciais (Guarapiranga, Billings, Cantareira), Pagamento por Serviços Ambientais (PSA) e conversão de multas ambientais em plantio.",
        "o_que_falta_pratica": "Dados abertos de fácil leitura por bacia e município mostrando quantas mudas sobreviveram e quanto de multas foi efetivamente convertido em restauração.",
        "como_cidadao_cobra": "Protocolar pedido no SIC.SP para a SEMIL e cobrar deputados estaduais (ALESP) por verbas de mananciais e parques estaduais.",
        "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
        "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
        "coletado_em": "2026-12-26T19:42:22.734Z",
        "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
      },
      {
        "marco_id": "MARCO-SP-DEC-61859",
        "esfera": "municipio_sp",
        "tipo_ato": "Decreto Municipal (Ordem Administrativa)",
        "identificacao": "Decreto Municipal nº 61.859/2022",
        "orgao_responsavel": "32 Subprefeituras & SVMA",
        "resumo_o_que_garante": "Regulamenta a Lei nº 17.794/2022, definindo competências operacionais das Subprefeituras para recebimento de comunicações, autorizações de manejo, podas e plantios em áreas públicas e privadas.",
        "o_que_falta_pratica": "Lentidão e desigualdade de resposta entre as 32 Subprefeituras nos chamados do SP156, tanto para plantio em calçadas quanto para manejo preventivo antes de temporais.",
        "como_cidadao_cobra": "Abrir protocolo formal no SP156 (plantio ou manejo), anotar o número e escalar à Ouvidoria Geral do Município ou CADES se o prazo vencer.",
        "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
        "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
        "coletado_em": "2026-12-26T19:42:22.734Z",
        "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
      },
      {
        "marco_id": "MARCO-SP-LEI-17794",
        "esfera": "municipio_sp",
        "tipo_ato": "Lei Municipal",
        "identificacao": "Lei Municipal nº 17.794/2022 (Arborização e Manejo Arbóreo)",
        "orgao_responsavel": "Prefeitura de São Paulo / SVMA / Subprefeituras",
        "resumo_o_que_garante": "Modernizou as regras de poda, remoção, transplante e compensação ambiental (substituindo a Lei 10.365/1987), tornando obrigatório seguir o PMAU e priorizar espécies nativas do município.",
        "o_que_falta_pratica": "Fiscalização transparente das compensações ambientais (TCAs) e garantia contratual de sobrevivência das mudas plantadas após supressões para obras.",
        "como_cidadao_cobra": "Exigir via LAI a lista de TCAs cumpridos × pendentes e conferir se compensações de obras privadas chegam aos bairros mais quentes.",
        "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
        "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
        "coletado_em": "2026-12-26T19:42:22.734Z",
        "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
      },
      {
        "marco_id": "MARCO-SP-PDE",
        "esfera": "municipio_sp",
        "tipo_ato": "Lei Municipal (Plano Diretor)",
        "identificacao": "Plano Diretor Estratégico — Lei nº 16.050/2014 (rev. Lei nº 17.975/2023)",
        "orgao_responsavel": "Prefeitura / SMUL / Câmara Municipal de SP",
        "resumo_o_que_garante": "Cria a Quota Ambiental para novas edificações, prevê parques municipais, Fundurb e integração entre drenagem sustentável e cobertura vegetal.",
        "o_que_falta_pratica": "Descompasso entre adensamento imobiliário com impermeabilização do solo e efetiva entrega de parques e áreas verdes previstas no mapa do PDE.",
        "como_cidadao_cobra": "Cobrar dos vereadores de São Paulo a destinação de recursos do Fundurb e da LOA municipal para parques e corredores verdes previstos no PDE.",
        "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
        "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
        "coletado_em": "2026-12-26T19:42:22.734Z",
        "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
      },
      {
        "marco_id": "MARCO-SP-PLANCLIMA",
        "esfera": "municipio_sp",
        "tipo_ato": "Plano Climático Municipal",
        "identificacao": "PlanClima SP (Plano de Ação Climática 2020–2050)",
        "orgao_responsavel": "Prefeitura de São Paulo / Comitê de Mudança do Clima",
        "resumo_o_que_garante": "Estabelece metas municipais de adaptação a ondas de calor e chuvas extremas, prevendo expansão de infraestrutura verde, bosques urbanos, jardins de chuva e corredores ecológicos nas áreas vulneráveis.",
        "o_que_falta_pratica": "Ritmo de execução do Orçamento Climático abaixo da urgência térmica registrada nas periferias e baixa integração entre obras viárias/asfalto e metas de arborização.",
        "como_cidadao_cobra": "Acompanhar o Orçamento Climático na Câmara Municipal de SP e nas auditorias da Sala do Clima do TCM-SP.",
        "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
        "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
        "coletado_em": "2026-12-26T19:42:22.734Z",
        "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
      },
      {
        "marco_id": "MARCO-SP-PMAU",
        "esfera": "municipio_sp",
        "tipo_ato": "Plano Municipal (Lei nº 14.186/2006 + SVMA)",
        "identificacao": "PMAU — Plano Municipal de Arborização Urbana de São Paulo",
        "orgao_responsavel": "SVMA (Secretaria Municipal do Verde e do Meio Ambiente)",
        "resumo_o_que_garante": "Instrumento mestre de planejamento, plantio, conservação e manejo arbóreo estruturado em 5 eixos (Conhecer, Envolver, Plantar, Cuidar e Integrar), com diretriz explícita de priorizar distritos periféricos com menor cobertura de copa.",
        "o_que_falta_pratica": "Execução territorial desigual: o plantio cotidiano ainda depende muito de pedidos pontuais no SP156 em vez de mutirões contínuos nas ilhas de calor periféricas, sem painel mensal público de saldo líquido por distrito.",
        "como_cidadao_cobra": "Cobrar no e-SIC SP e nos Conselhos Regionais de Meio Ambiente (CADES) o cronograma de plantio por distrito deficitário no GeoSampa.",
        "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
        "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
        "coletado_em": "2026-12-26T19:42:22.734Z",
        "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
      },
      {
        "marco_id": "MARCO-SP-TCM",
        "esfera": "municipio_sp",
        "tipo_ato": "Controle Externo Municipal",
        "identificacao": "TCM-SP & Sala do Clima (Auditoria de Arborização e Orçamento)",
        "orgao_responsavel": "Tribunal de Contas do Município de São Paulo (TCM-SP)",
        "resumo_o_que_garante": "Fiscaliza contratos de plantio/poda, execução de TCAs e cumprimento do PlanClima SP e do Orçamento Climático pela Prefeitura.",
        "o_que_falta_pratica": "Maior apropriação cidadã dos relatórios técnicos do TCM-SP e acompanhamento sistemático das recomendações expedidas às Subprefeituras.",
        "como_cidadao_cobra": "Protocolar representações ou consultar relatórios públicos na Ouvidoria e na Sala do Clima do TCM-SP, além do GAEMA (Ministério Público de SP).",
        "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
        "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
        "coletado_em": "2026-12-26T19:42:22.734Z",
        "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
      },
      {
        "marco_id": "MARCO-FED-PLANAVEG",
        "esfera": "uniao",
        "tipo_ato": "Decreto Federal & Plano Nacional",
        "identificacao": "Decreto nº 8.972/2017 (Proveg) & PLANAVEG 2025–2028",
        "orgao_responsavel": "Ministério do Meio Ambiente e Mudança do Clima (MMA) / CONAVEG",
        "resumo_o_que_garante": "Estabelece a Política Nacional de Recuperação da Vegetação Nativa com meta de restaurar 12 milhões de hectares até 2030 (9 mi ha privados, 2 mi ha públicos e 1 mi ha em SAF/pastagens), articulando Fundo Clima, FNMA e apoio técnico.",
        "o_que_falta_pratica": "Chegada mais ágil de financiamento federal (Fundo Clima / PAC Cidades Verdes) para planos municipais de arborização urbana e adaptação climática nas periferias.",
        "como_cidadao_cobra": "Enviar pedido via Fala.BR ao MMA e cobrar deputados federais e senadores no módulo Congresso do MBC por emendas e orçamento para arborização e adaptação.",
        "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
        "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
        "coletado_em": "2026-12-26T19:42:22.734Z",
        "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
      }
    ],
    "diagnostico_3_colunas": {
      "o_que_ja_existe": [
        "PMAU (Plano Municipal de Arborização Urbana — SVMA) com 5 eixos (Conhecer, Envolver, Plantar, Cuidar e Integrar) e foco explícito em reduzir desigualdade nas periferias.",
        "Lei Municipal nº 17.794/2022 + Decreto nº 61.859/2022 modernizando manejo, supressão, compensação ambiental (TCAs) e exigindo espécies nativas.",
        "PlanClima SP (2020–2050) + Plano Diretor (Lei 16.050/2014, rev. Lei 17.975/2023) com Quota Ambiental, jardins de chuva e bosques urbanos.",
        "GeoSampa (mapa oficial aberto da cobertura vegetal), SP156 (canal de pedidos), TCM-SP (Sala do Clima), Refloresta-SP (Estado) e PLANAVEG 2025–2028 (União — 12 mi ha até 2030)."
      ],
      "o_que_falta_na_pratica": [
        "Saldo líquido transparente por distrito: falta painel mensal aberto mostrando quantas mudas foram plantadas × quantas árvores foram suprimidas × quantas sobreviveram após 24 meses.",
        "Planejamento territorial ativo: muitos plantios seguem lógica reativa (só onde moradores abrem chamado no SP156) em vez de priorizar automaticamente os bairros mais quentes da periferia.",
        "Agilidade e fiscalização de contratos: demora no atendimento do SP156 entre as 32 Subprefeituras e necessidade de maior transparência no cumprimento dos Termos de Compromisso Ambiental (TCAs).",
        "Execução efetiva do Orçamento Climático e integração entre obras de asfalto/recapeamento e ampliação de canteiros permeáveis."
      ],
      "o_que_e_possivel_fazer_ja": [
        "Cruzar o mapa de ilhas de calor e cobertura vegetal do GeoSampa para fixar cotas obrigatórias de plantio e bosques urbanos nos distritos periféricos mais quentes.",
        "Condicionar pagamento integral de contratos de plantio à sobrevivência comprovada da muda após 12 e 24 meses (evitando “plantio só para foto”).",
        "Direcionar compensações ambientais (TCAs) de grandes empreendimentos prioritariamente para Subprefeituras com déficit arbóreo.",
        "Publicar mensalmente dados abertos (CSV/GeoJSON) por Subprefeitura com protocolos do SP156, mudas plantadas, remoções e custos."
      ]
    },
    "contraponto_equilibrado": "Plantar árvores em uma metrópole densa como São Paulo traz desafios reais: calçadas estreitas, fiação aérea, tubulações subterrâneas de água/gás e necessidade de manutenção preventiva contra quedas em temporais. Por isso, o pedido cidadão responsável exige espécie nativa adequada à calçada, manejo técnico (Lei 17.794/2022) e orçamento dedicado — não plantio improvisado.",
    "video": {
      "id": "plantio_sp_mbc",
      "titulo": "Vídeo Explicativo: Plano de Plantio de São Paulo — o que a lei já garante e o que falta",
      "subtitulo": "Cidade de São Paulo · Estado (SEMIL) · Governo Federal (PLANAVEG)",
      "duracao_estimada_seg": 95,
      "mp4_rel": "video/plantio_sp_explicativo_ptbr.mp4",
      "srt_rel": "video/plantio_sp_ptbr.srt",
      "cenas": [
        {
          "id": "sp-1",
          "inicio_seg": 0,
          "fim_seg": 19,
          "visual": "ilhas_calor",
          "kicker": "1/5 · O MAPA REAL DE SÃO PAULO",
          "titulo": "48% de verde na média, mas só 33,6% na Zona Urbana",
          "destaque": "Periferias viram ilhas de calor enquanto áreas de manancial puxam a média",
          "narracao": "Você sabia que São Paulo aparece com quase quarenta e oito por cento de área verde no mapa oficial, mas na zona urbana onde a maioria das pessoas vive esse índice cai para trinta e três vírgula seis por cento? Nas periferias, a falta de árvores transforma ruas inteiras em ilhas de calor."
        },
        {
          "id": "sp-2",
          "inicio_seg": 19,
          "fim_seg": 39,
          "visual": "leis_sp",
          "kicker": "2/5 · A LEI JÁ EXISTE",
          "titulo": "Não falta papel: SP tem PMAU, Lei 17.794 e PlanClima",
          "destaque": "PMAU · Lei 17.794/2022 · Decreto 61.859/2022 · PlanClima SP · Plano Diretor",
          "narracao": "A boa notícia é que você não precisa inventar uma lei do zero. São Paulo já tem o Plano Municipal de Arborização Urbana, a Lei dezessete mil setecentos e noventa e quatro de dois mil e vinte e dois, o Decreto sessenta e um mil oitocentos e cinquenta e nove e o PlanClima, que obrigam priorizar árvores nas áreas mais vulneráveis."
        },
        {
          "id": "sp-3",
          "inicio_seg": 39,
          "fim_seg": 58,
          "visual": "o_que_falta",
          "kicker": "3/5 · ONDE ESTÁ O GARGALO",
          "titulo": "Falta saldo líquido aberto e prioridade nos bairros mais quentes",
          "destaque": "Quantas mudas sobreviveram? Onde estão os TCAs? Quanto demora o SP156?",
          "narracao": "Então o que falta na prática? Falta publicar mês a mês, por subprefeitura, quantas árvores foram plantadas, quantas foram cortadas e quantas sobreviveram depois de dois anos. E falta sair do plantio só sob demanda no SP156 para atacar direto os bairros com mais calor."
        },
        {
          "id": "sp-4",
          "inicio_seg": 58,
          "fim_seg": 77,
          "visual": "tres_esferas",
          "kicker": "4/5 · QUEM FAZ O QUÊ?",
          "titulo": "Município, Estado e União têm papéis claros",
          "destaque": "Prefeitura: calçadas e praças · Estado: Refloresta-SP · União: PLANAVEG (12 mi ha)",
          "narracao": "Para cobrar certo, divida em três níveis: a Prefeitura de São Paulo cuida das calçadas, praças, parques locais e TCAs. O Estado, pela SEMIL, toca o Refloresta-SP e os mananciais. E o Governo Federal coordena o PLANAVEG de doze milhões de hectares e o financiamento climático para cidades."
        },
        {
          "id": "sp-5",
          "inicio_seg": 77,
          "fim_seg": 95,
          "visual": "acao",
          "kicker": "5/5 · HORA DE COBRAR",
          "titulo": "Use o Boletim Prático e as 3 minutas LAI prontas",
          "destaque": "GeoSampa → SP156 → e-SIC SP → CADES / TCM-SP → Estado e União",
          "narracao": "Quer cobrar agora mesmo? Abra o nosso Boletim Como Cobrar o Plano de Plantio aqui no portal, copie as minutas prontas de Lei de Acesso à Informação para São Paulo, Estado e União e compartilhe com seu bairro."
        }
      ]
    },
    "proveniencia": {
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
    }
  },
  "boletim_plantio_sp": {
    "id": "boletim_como_cobrar_plantio_sp",
    "numero": "Boletim Ambiental #01 · São Paulo",
    "titulo": "Como Cobrar um Plano de Plantio de Árvores: Passo a Passo Cidadão (São Paulo · Estado · União)",
    "subtitulo": "Guia prático de bolso com vídeo, mapa de competências e 3 minutas prontas de Lei de Acesso à Informação (LAI) para cobrar Prefeitura de SP, Governo Estadual e Governo Federal com base legal.",
    "resumo_whatsapp": "🌳 *Boletim MBC — Como Cobrar Plantio de Árvores (São Paulo)*\n\nNa Zona Urbana de SP, a cobertura vegetal cai para 33,65% (SVMA/GeoSampa) e periferias viram ilhas de calor — mas as leis JÁ existem (PMAU, Lei 17.794/2022, Decreto 61.859/2022, PlanClima SP, Refloresta-SP e PLANAVEG).\n\n✅ 5 passos práticos (GeoSampa → SP156 → e-SIC SP → CADES/TCM-SP → Estado/União)\n✅ 3 minutas LAI prontas para copiar\n✅ Vídeo explicativo narrado\n\nAcesse grátis: brasilconhece.com.br/meio_ambiente/boletim-plantio-sp.html",
    "passos_praticos_sp": [
      {
        "passo": 1,
        "titulo": "Verifique seu bairro no GeoSampa (2 minutos)",
        "detalhe": "Abra o portal oficial GeoSampa da Prefeitura de SP, ative as camadas \"Meio Ambiente → Cobertura Vegetal\" e \"Mapeamento Arbóreo\" para ver o déficit real do seu distrito.",
        "url": "https://geosampa.prefeitura.sp.gov.br/",
        "url_label": "Abrir GeoSampa Oficial"
      },
      {
        "passo": 2,
        "titulo": "Protocole pedido de plantio na calçada/praça via SP156",
        "detalhe": "Pelo portal ou app SP156, solicite plantio de árvore em passeio público ou praça. Guarde sempre o número do protocolo e a data — isso gera prova oficial se houver demora.",
        "url": "https://sp156.prefeitura.sp.gov.br/",
        "url_label": "Abrir Portal SP156"
      },
      {
        "passo": 3,
        "titulo": "Envie a Minuta LAI nº 1 no e-SIC Prefeitura de SP",
        "detalhe": "Cobre da SVMA e da sua Subprefeitura o saldo líquido (plantadas × removidas), taxa de sobrevivência após 24 meses e o destino das compensações ambientais (TCAs). Prazo legal de resposta: 20 dias.",
        "url": "https://esic.prefeitura.sp.gov.br/",
        "url_label": "Abrir e-SIC São Paulo"
      },
      {
        "passo": 4,
        "titulo": "Acione CADES, Sala do Clima do TCM-SP, Vereadores e MP-SP",
        "detalhe": "Leve o protocolo SP156 e a resposta (ou silêncio) do e-SIC ao Conselho Regional de Meio Ambiente da sua Subprefeitura (CADES), à Sala do Clima do TCM-SP ou ao Ministério Público de SP (GAEMA).",
        "url": "https://portal.tcm.sp.gov.br/",
        "url_label": "Portal TCM-SP / Sala do Clima"
      },
      {
        "passo": 5,
        "titulo": "Cobre Estado (SEMIL) e Governo Federal (MMA / Congresso)",
        "detalhe": "Use as Minutas LAI nº 2 (SIC.SP — Refloresta-SP/mananciais) e nº 3 (Fala.BR — PLANAVEG 2025–2028 e recursos federais para arborização urbana) e acompanhe os votos no Congresso MBC.",
        "url": "https://falabr.cgu.gov.br/",
        "url_label": "Abrir Fala.BR Federal"
      }
    ],
    "matriz_esferas": [
      {
        "esfera": "Cidade (Prefeitura de São Paulo)",
        "o_que_responde": "Arborização de calçadas, praças, parques municipais, manejo/poda, compensações de obras (TCAs) e metas do PMAU e PlanClima SP.",
        "orgaos": "SVMA · 32 Subprefeituras · CADES · Câmara Municipal · TCM-SP",
        "canais": "SP156 · e-SIC SP · Ouvidoria Geral · Sala do Clima TCM-SP"
      },
      {
        "esfera": "Estado (Governo de São Paulo)",
        "o_que_responde": "Proteção de mananciais (Guarapiranga, Billings, Cantareira), parques estaduais, restauração de bacias, PSA e conversão de multas (Refloresta-SP / Nascentes).",
        "orgaos": "SEMIL · Fundação Florestal · CETESB · ALESP · MP-SP (GAEMA)",
        "canais": "SIC.SP · Ouvidoria SEMIL · MP-SP"
      },
      {
        "esfera": "União (Governo Federal & Congresso)",
        "o_que_responde": "Meta nacional de 12 milhões de hectares (PLANAVEG 2025–2028), Fundo Clima, FNMA, PAC Cidades Verdes, IBAMA/INPE e leis nacionais de adaptação.",
        "orgaos": "MMA · CONAVEG · IBAMA · Câmara dos Deputados · Senado Federal · MPF",
        "canais": "Fala.BR · Pilar Congresso MBC · Radar de Emendas MBC"
      }
    ],
    "minutas_lai": [
      {
        "id": "LAI-LAC-FED-07-PLANAVEG-UNIAO",
        "lacuna_id": "LAC-FED-07-PLANAVEG-UNIAO",
        "orgao_destino": "Ministério do Meio Ambiente e Mudança do Clima (MMA) / CONAVEG",
        "canal": "Fala.BR (Governo Federal)",
        "url_canal": "https://falabr.cgu.gov.br/",
        "base_legal": "Decreto Federal nº 8.972/2017 (Proveg); PLANAVEG 2025–2028; Art. 225 CF/88; Lei nº 12.527/2011 (LAI)",
        "assunto": "Pedido LAI Federal — Execução anual do PLANAVEG 2025–2028 e linhas federais para planos municipais de arborização",
        "minuta_texto": "Prezados(as) do Ministério do Meio Ambiente e Mudança do Clima (MMA),\n\nNos termos da Lei nº 12.527/2011 (LAI) e do Decreto nº 8.972/2017 (PLANAVEG), solicito informações públicas em formato aberto:\n1. Balanço mais recente de hectares efetivamente em restauração monitorados no âmbito do PLANAVEG 2025–2028, discriminado por bioma e categoria (APP/RL privada, áreas públicas e sistemas agroflorestais) frente à meta de 12 milhões de hectares até 2030;\n2. Relação de editais, convênios e linhas do Fundo Clima, FNMA ou PAC abertos a municípios para financiamento de planos municipais de arborização urbana e adaptação a ilhas de calor e eventos de El Niño.\n\nAgradeço antecipadamente.",
        "status": "rascunho_pendente_revisao",
        "criado_em": "2026-12-26T19:42:22.741Z",
        "atualizado_em": "2026-12-26T19:42:22.741Z"
      },
      {
        "id": "LAI-LAC-SP-05-ARBORIZACAO-PMAU",
        "lacuna_id": "LAC-SP-05-ARBORIZACAO-PMAU",
        "orgao_destino": "Prefeitura de São Paulo — SVMA e Subprefeituras",
        "canal": "e-SIC Prefeitura de São Paulo / SP156",
        "url_canal": "https://esic.prefeitura.sp.gov.br/",
        "base_legal": "Lei Municipal SP nº 17.794/2022; Decreto SP nº 61.859/2022; Lei nº 16.050/2014 (PDE); Lei nº 12.527/2011 (LAI)",
        "assunto": "Pedido LAI (SP) — Balanço líquido de plantio × remoção de árvores, TCAs e metas do PMAU por Subprefeitura",
        "minuta_texto": "Prezados(as) da Secretaria Municipal do Verde e do Meio Ambiente (SVMA) e da Subprefeitura,\n\nCom fundamento na Lei nº 12.527/2011 (LAI), na Lei Municipal nº 17.794/2022, no Decreto nº 61.859/2022 e no Plano Municipal de Arborização Urbana (PMAU), solicito em formato aberto (CSV/planilha), discriminado por Distrito e Subprefeitura nos últimos 24 meses:\n1. Total de mudas efetivamente plantadas em vias públicas, praças e parques versus total de árvores suprimidas/removidas (saldo líquido de arborização);\n2. Taxa de pegamento/sobrevivência das mudas plantadas após 12 e 24 meses e empresas/contratos responsáveis pela manutenção;\n3. Estoque de compensações ambientais firmadas em Termos de Compromisso Ambiental (TCAs) pendentes de plantio e critério de alocação prioritária nos distritos com menor cobertura vegetal no GeoSampa;\n4. Tempo médio de atendimento dos pedidos de plantio e manejo abertos pelo portal SP156.\n\nAgradeço pela transparência ativa.",
        "status": "rascunho_pendente_revisao",
        "criado_em": "2026-12-26T19:42:22.741Z",
        "atualizado_em": "2026-12-26T19:42:22.741Z"
      },
      {
        "id": "LAI-LAC-SP-06-REFLORESTA-ESTADUAL",
        "lacuna_id": "LAC-SP-06-REFLORESTA-ESTADUAL",
        "orgao_destino": "Governo do Estado de São Paulo — SEMIL (Secretaria de Meio Ambiente, Infraestrutura e Logística)",
        "canal": "SIC.SP (Serviço de Informação ao Cidadão Estadual)",
        "url_canal": "https://www.sic.sp.gov.br/",
        "base_legal": "Art. 225 CF/88; Lei nº 12.527/2011 (LAI); Política Estadual de Mudanças Climáticas (SP)",
        "assunto": "Pedido LAI Estadual — Hectares restaurados, mudas plantadas e recursos do Refloresta-SP e Programa Nascentes",
        "minuta_texto": "Prezados(as) da SEMIL-SP,\n\nCom base na Lei nº 12.527/2011 (LAI), solicito informações públicas e em formato aberto sobre a execução do Programa Refloresta-SP e do Programa Nascentes no último biênio:\n1. Total de hectares em processo efetivo de restauração e número de mudas nativas plantadas por município e por bacia hidrográfica, com destaque para os mananciais da Região Metropolitana de São Paulo (Guarapiranga, Billings e Cantareira);\n2. Valor executado de conversão de multas ambientais e Pagamento por Serviços Ambientais (PSA) frente à meta estadual prevista;\n3. Link público ou camada georreferenciada para acompanhamento cidadão das áreas em restauração.\n\nAtenciosamente.",
        "status": "rascunho_pendente_revisao",
        "criado_em": "2026-12-26T19:42:22.741Z",
        "atualizado_em": "2026-12-26T19:42:22.741Z"
      }
    ],
    "video": {
      "id": "boletim_cobrar_plantio_sp_mbc",
      "titulo": "Vídeo-Boletim: Como Cobrar Plantio de Árvores em 5 Passos (SP · Estado · União)",
      "subtitulo": "Roteiro cidadão direto ao ponto — sem juridiquês, com base legal e canais oficiais",
      "duracao_estimada_seg": 85,
      "mp4_rel": "video/boletim_cobrar_plantio_sp_ptbr.mp4",
      "srt_rel": "video/boletim_cobrar_plantio_sp_ptbr.srt",
      "cenas": [
        {
          "id": "bol-1",
          "inicio_seg": 0,
          "fim_seg": 16,
          "visual": "abertura_boletim",
          "kicker": "BOLETIM MBC · PASSO 1",
          "titulo": "Veja o déficit verde da sua rua no GeoSampa",
          "destaque": "Antes de cobrar, pegue o dado oficial do seu distrito em 2 minutos",
          "narracao": "Quer cobrar mais árvores no seu bairro com força de lei? O primeiro passo em São Paulo leva dois minutos: abra o mapa oficial GeoSampa e confira a cobertura vegetal do seu distrito."
        },
        {
          "id": "bol-2",
          "inicio_seg": 16,
          "fim_seg": 33,
          "visual": "sp156",
          "kicker": "PASSO 2 · REGISTRO FORMAL",
          "titulo": "Abra pedido no SP156 e guarde o protocolo",
          "destaque": "Pedido sem protocolo some; protocolo vira prova administrativa",
          "narracao": "Segundo passo: abra o pedido de plantio de árvore na calçada ou praça pelo SP156 e anote o número do protocolo. Sem protocolo, a cobrança fica só na reclamação; com protocolo, o prazo passa a ser auditável."
        },
        {
          "id": "bol-3",
          "inicio_seg": 33,
          "fim_seg": 51,
          "visual": "lai_copiar",
          "kicker": "PASSO 3 · LEI DE ACESSO À INFORMAÇÃO",
          "titulo": "Cobre saldo líquido e TCAs no e-SIC São Paulo",
          "destaque": "Prazo legal de 20 dias (Lei 12.527/2011) · Minuta pronta neste boletim",
          "narracao": "Terceiro passo: copie a nossa minuta pronta e envie gratuitamente no e-SIC da Prefeitura de São Paulo. Pergunte quantas mudas foram plantadas, quantas árvores foram cortadas e quantas sobreviveram na sua subprefeitura. A lei dá vinte dias para resposta."
        },
        {
          "id": "bol-4",
          "inicio_seg": 51,
          "fim_seg": 69,
          "visual": "controle_social",
          "kicker": "PASSO 4 · CONTROLE & ESCALADA",
          "titulo": "Leve para o CADES, TCM-SP, Vereadores e Estado/União",
          "destaque": "Município (CADES/TCM) · Estado (SIC.SP/SEMIL) · União (Fala.BR/PLANAVEG)",
          "narracao": "Quarto passo: se a resposta não vier ou faltar execução, leve o protocolo ao conselho CADES da sua região, à Sala do Clima do Tribunal de Contas do Município e acione também o Estado via SIC-SP e o Governo Federal via Fala ponto BR."
        },
        {
          "id": "bol-5",
          "inicio_seg": 69,
          "fim_seg": 85,
          "visual": "compartilhar",
          "kicker": "PASSO 5 · AÇÃO COLETIVA",
          "titulo": "Uma pessoa incomoda; um bairro informado transforma",
          "destaque": "Copie o resumo de WhatsApp e envie no grupo da sua rua ou escola",
          "narracao": "Um pedido isolado já faz diferença, mas dez vizinhos cobrando juntos com base na Lei dezessete mil setecentos e noventa e quatro mudam a prioridade da subprefeitura. Compartilhe este boletim agora no grupo do seu bairro."
        }
      ]
    },
    "nota_nao_acusacao": "Boletim consultivo, educativo e apartidário do Movimento Brasil Conhece (MBC). Todas as minutas LAI nascem em status rascunho_pendente_revisao para revisão humana antes do protocolo oficial. Não constitui acusação contra gestores, servidores ou empresas específicas.",
    "proveniencia": {
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
    }
  },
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "9bcfb9c2321712907eae79c1a77ed43e5edbdc7ab6430c82f2e5bb8844a715b6"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "dba055f8353d8167b16d411a8171e9b6804986faa1da1b72e249f5ca322b6c5e"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "545d3008728c43702a13f757a1da8bb731d152d9c03183d5eda6d29b8e0d7674"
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
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "8adf3786b141bfcca50a61875a0019cecb1e87784366bae4bab67d4e04f01ad2"
    },
    {
      "id": "LAC-FED-07-PLANAVEG-UNIAO",
      "eixo": "clima_emissoes",
      "vetor_cobrado": "estado",
      "severidade": "atencao",
      "titulo": "Acompanhamento público da meta federal de 12 milhões de hectares (PLANAVEG 2025–2028) e apoio a cidades",
      "descricao_objetiva": "O PLANAVEG 2025–2028 reafirma a meta de 12 milhões de hectares restaurados até 2030, exigindo transparência de execução anual e repasses federais para arborização e adaptação climática nos municípios.",
      "base_legal": "Decreto Federal nº 8.972/2017 (Proveg); PLANAVEG 2025–2028; Art. 225 CF/88; Lei nº 12.527/2011 (LAI)",
      "hipoteses_contexto": "A implementação depende de articulação entre União, estados, municípios, crédito rural e fundos climáticos (Fundo Clima/FNMA).",
      "orgao_responsavel": "Ministério do Meio Ambiente e Mudança do Clima (MMA) / CONAVEG",
      "canal_cobranca": "Fala.BR (Governo Federal)",
      "url_canal": "https://falabr.cgu.gov.br/",
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
    },
    {
      "id": "LAC-SP-05-ARBORIZACAO-PMAU",
      "eixo": "clima_emissoes",
      "vetor_cobrado": "estado",
      "severidade": "lacuna_critica",
      "titulo": "Desigualdade arbórea em São Paulo e falta de saldo líquido aberto por Subprefeitura (PMAU/PlanClima)",
      "descricao_objetiva": "Apesar de o PMAU, a Lei nº 17.794/2022 e o PlanClima SP preverem expansão arbórea prioritária nas periferias, faltam painéis mensais abertos por distrito mostrando mudas plantadas × árvores suprimidas × taxa de sobrevivência após 24 meses.",
      "base_legal": "Lei Municipal SP nº 17.794/2022; Decreto SP nº 61.859/2022; Lei nº 16.050/2014 (PDE); Lei nº 12.527/2011 (LAI)",
      "hipoteses_contexto": "A execução é dividida entre SVMA e 32 Subprefeituras, com gargalos operacionais no atendimento do SP156 e grande volume de demandas reativas de poda/remoção.",
      "orgao_responsavel": "Prefeitura de São Paulo — SVMA e Subprefeituras",
      "canal_cobranca": "e-SIC Prefeitura de São Paulo / SP156",
      "url_canal": "https://esic.prefeitura.sp.gov.br/",
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
    },
    {
      "id": "LAC-SP-06-REFLORESTA-ESTADUAL",
      "eixo": "clima_emissoes",
      "vetor_cobrado": "estado",
      "severidade": "atencao",
      "titulo": "Transparência territorial do Refloresta-SP e Programa Nascentes na Região Metropolitana",
      "descricao_objetiva": "O Estado de São Paulo coordena restauração de bacias, mananciais e parques via SEMIL (Refloresta-SP e Programa Nascentes), mas o cidadão da capital precisa de acompanhamento aberto por bacia e município.",
      "base_legal": "Art. 225 CF/88; Lei nº 12.527/2011 (LAI); Política Estadual de Mudanças Climáticas (SP)",
      "hipoteses_contexto": "Parte das áreas restauradas depende de adesão voluntária de propriedades privadas, editais de PSA e conversão de multas ambientais em processos administrativos.",
      "orgao_responsavel": "Governo do Estado de São Paulo — SEMIL (Secretaria de Meio Ambiente, Infraestrutura e Logística)",
      "canal_cobranca": "SIC.SP (Serviço de Informação ao Cidadão Estadual)",
      "url_canal": "https://www.sic.sp.gov.br/",
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "coletado_em": "2026-12-26T19:42:22.734Z",
      "raw_sha256": "6f51aba8b68eb6b159a9fe750ad861558c9ce5cb014b815760ef9cd3233da810"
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
      "criado_em": "2026-12-26T19:42:22.741Z",
      "atualizado_em": "2026-12-26T19:42:22.741Z"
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
      "criado_em": "2026-12-26T19:42:22.741Z",
      "atualizado_em": "2026-12-26T19:42:22.741Z"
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
      "criado_em": "2026-12-26T19:42:22.741Z",
      "atualizado_em": "2026-12-26T19:42:22.741Z"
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
      "criado_em": "2026-12-26T19:42:22.741Z",
      "atualizado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "LAI-LAC-FED-07-PLANAVEG-UNIAO",
      "lacuna_id": "LAC-FED-07-PLANAVEG-UNIAO",
      "orgao_destino": "Ministério do Meio Ambiente e Mudança do Clima (MMA) / CONAVEG",
      "canal": "Fala.BR (Governo Federal)",
      "url_canal": "https://falabr.cgu.gov.br/",
      "base_legal": "Decreto Federal nº 8.972/2017 (Proveg); PLANAVEG 2025–2028; Art. 225 CF/88; Lei nº 12.527/2011 (LAI)",
      "assunto": "Pedido LAI Federal — Execução anual do PLANAVEG 2025–2028 e linhas federais para planos municipais de arborização",
      "minuta_texto": "Prezados(as) do Ministério do Meio Ambiente e Mudança do Clima (MMA),\n\nNos termos da Lei nº 12.527/2011 (LAI) e do Decreto nº 8.972/2017 (PLANAVEG), solicito informações públicas em formato aberto:\n1. Balanço mais recente de hectares efetivamente em restauração monitorados no âmbito do PLANAVEG 2025–2028, discriminado por bioma e categoria (APP/RL privada, áreas públicas e sistemas agroflorestais) frente à meta de 12 milhões de hectares até 2030;\n2. Relação de editais, convênios e linhas do Fundo Clima, FNMA ou PAC abertos a municípios para financiamento de planos municipais de arborização urbana e adaptação a ilhas de calor e eventos de El Niño.\n\nAgradeço antecipadamente.",
      "status": "rascunho_pendente_revisao",
      "criado_em": "2026-12-26T19:42:22.741Z",
      "atualizado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "LAI-LAC-SP-05-ARBORIZACAO-PMAU",
      "lacuna_id": "LAC-SP-05-ARBORIZACAO-PMAU",
      "orgao_destino": "Prefeitura de São Paulo — SVMA e Subprefeituras",
      "canal": "e-SIC Prefeitura de São Paulo / SP156",
      "url_canal": "https://esic.prefeitura.sp.gov.br/",
      "base_legal": "Lei Municipal SP nº 17.794/2022; Decreto SP nº 61.859/2022; Lei nº 16.050/2014 (PDE); Lei nº 12.527/2011 (LAI)",
      "assunto": "Pedido LAI (SP) — Balanço líquido de plantio × remoção de árvores, TCAs e metas do PMAU por Subprefeitura",
      "minuta_texto": "Prezados(as) da Secretaria Municipal do Verde e do Meio Ambiente (SVMA) e da Subprefeitura,\n\nCom fundamento na Lei nº 12.527/2011 (LAI), na Lei Municipal nº 17.794/2022, no Decreto nº 61.859/2022 e no Plano Municipal de Arborização Urbana (PMAU), solicito em formato aberto (CSV/planilha), discriminado por Distrito e Subprefeitura nos últimos 24 meses:\n1. Total de mudas efetivamente plantadas em vias públicas, praças e parques versus total de árvores suprimidas/removidas (saldo líquido de arborização);\n2. Taxa de pegamento/sobrevivência das mudas plantadas após 12 e 24 meses e empresas/contratos responsáveis pela manutenção;\n3. Estoque de compensações ambientais firmadas em Termos de Compromisso Ambiental (TCAs) pendentes de plantio e critério de alocação prioritária nos distritos com menor cobertura vegetal no GeoSampa;\n4. Tempo médio de atendimento dos pedidos de plantio e manejo abertos pelo portal SP156.\n\nAgradeço pela transparência ativa.",
      "status": "rascunho_pendente_revisao",
      "criado_em": "2026-12-26T19:42:22.741Z",
      "atualizado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "LAI-LAC-SP-06-REFLORESTA-ESTADUAL",
      "lacuna_id": "LAC-SP-06-REFLORESTA-ESTADUAL",
      "orgao_destino": "Governo do Estado de São Paulo — SEMIL (Secretaria de Meio Ambiente, Infraestrutura e Logística)",
      "canal": "SIC.SP (Serviço de Informação ao Cidadão Estadual)",
      "url_canal": "https://www.sic.sp.gov.br/",
      "base_legal": "Art. 225 CF/88; Lei nº 12.527/2011 (LAI); Política Estadual de Mudanças Climáticas (SP)",
      "assunto": "Pedido LAI Estadual — Hectares restaurados, mudas plantadas e recursos do Refloresta-SP e Programa Nascentes",
      "minuta_texto": "Prezados(as) da SEMIL-SP,\n\nCom base na Lei nº 12.527/2011 (LAI), solicito informações públicas e em formato aberto sobre a execução do Programa Refloresta-SP e do Programa Nascentes no último biênio:\n1. Total de hectares em processo efetivo de restauração e número de mudas nativas plantadas por município e por bacia hidrográfica, com destaque para os mananciais da Região Metropolitana de São Paulo (Guarapiranga, Billings e Cantareira);\n2. Valor executado de conversão de multas ambientais e Pagamento por Serviços Ambientais (PSA) frente à meta estadual prevista;\n3. Link público ou camada georreferenciada para acompanhamento cidadão das áreas em restauração.\n\nAtenciosamente.",
      "status": "rascunho_pendente_revisao",
      "criado_em": "2026-12-26T19:42:22.741Z",
      "atualizado_em": "2026-12-26T19:42:22.741Z"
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
      "detalhe": "Snapshot oficial verificado com SHA-256 dba055f8353d8167... (Ano-base 2024 (Panorama 2025)).",
      "fonte_url": "https://www.abrema.org.br/panorama/",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "AUD-ANA_CONJUNTURA",
      "eixo": "ANA_CONJUNTURA",
      "fonte_sistema": "ANA_CONJUNTURA",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 60e2096224178301... (2024–2025 (Consolidado)).",
      "fonte_url": "https://www.gov.br/ana/pt-br/assuntos/gestao-das-aguas/panorama-das-aguas/conjuntura-dos-recursos-hidricos",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "AUD-CONG-AMB",
      "eixo": "congresso_ambiente",
      "fonte_sistema": "CONGRESSO_SQLITE_MBC",
      "status_busca": "BUSCADO_ENCONTRADO",
      "qtd_registros": 17,
      "detalhe": "Cruzamento determinístico com congresso.sqlite: 17 proposição(ões) ligadas a meio ambiente, clima, água, saneamento ou energia localizadas.",
      "fonte_url": "https://dadosabertos.camara.leg.br/",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "AUD-IBAMA_SIOP_FISCALIZACAO",
      "eixo": "IBAMA_SIOP_FISCALIZACAO",
      "fonte_sistema": "IBAMA_DADOS_ABERTOS_SIOP",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 545d3008728c4370... (2020–2024).",
      "fonte_url": "https://dadosabertos.ibama.gov.br/",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "AUD-INPE_INMET_CEMADEN_EL_NINO",
      "eixo": "INPE_INMET_CEMADEN_EL_NINO",
      "fonte_sistema": "PAINEL_EL_NINO_GOVBR",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 3e1b222fd3765bf8... (Ciclos Recentes (2023–2026)).",
      "fonte_url": "https://www.gov.br/cemaden/pt-br",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "AUD-INPE_PRODES_MAPBIOMAS",
      "eixo": "INPE_PRODES_MAPBIOMAS",
      "fonte_sistema": "INPE_PRODES_MAPBIOMAS",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 8adf3786b141bfcc... (2024–2025).",
      "fonte_url": "https://terrabrasilis.dpi.inpe.br/",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "AUD-SEEG_OBSERVATORIO_CLIMA",
      "eixo": "SEEG_OBSERVATORIO_CLIMA",
      "fonte_sistema": "SEEG_OC_MCTI",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 31ddce02e743301b... (Ano-base 2023 (Publicado 2024)).",
      "fonte_url": "https://seeg.eco.br/",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "AUD-SINISA_SNIS",
      "eixo": "SINISA_SNIS",
      "fonte_sistema": "SINISA_SNIS",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 9bcfb9c232171290... (2023–2024 (Consolidado)).",
      "fonte_url": "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    },
    {
      "id": "AUD-SP_SVMA_SEMIL_PLANAVEG",
      "eixo": "SP_SVMA_SEMIL_PLANAVEG",
      "fonte_sistema": "SVMA_SP_SEMIL_PLANAVEG",
      "status_busca": "SNAPSHOT_OFICIAL_AUDITADO",
      "qtd_registros": 1,
      "detalhe": "Snapshot oficial verificado com SHA-256 6f51aba8b68eb6b1... (2020–2028 (Leis e Planos Vigentes)).",
      "fonte_url": "https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/",
      "verificado_em": "2026-12-26T19:42:22.741Z"
    }
  ],
  "parecer_agente2": {
    "veredito": "APROVADO",
    "gerado_em_utc": "2026-12-26T19:42:23.055Z",
    "checks_aprovados": 10,
    "total_checks": 10,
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
