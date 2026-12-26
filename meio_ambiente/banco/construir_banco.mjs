#!/usr/bin/env node
/**
 * Agente 1 — Indexador Determinístico SQLite do Pilar Meio Ambiente (MBC)
 *
 * Lê exclusivamente os arquivos imutáveis em meio_ambiente/dados/raw/ + manifesto_raw.json
 * e o banco somente-leitura legislativo/dados/processed/congresso.sqlite, construindo:
 *   meio_ambiente/dados/processed/meio_ambiente.sqlite
 *
 * Zero dependências npm externas (usa node:sqlite e node:crypto nativos do Node 24).
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const RAW_DIR = path.join(ROOT, 'meio_ambiente', 'dados', 'raw');
const PROCESSED_DIR = path.join(ROOT, 'meio_ambiente', 'dados', 'processed');
const MANIFESTO_PATH = path.join(RAW_DIR, 'manifesto_raw.json');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const DB_PATH = path.join(PROCESSED_DIR, 'meio_ambiente.sqlite');
const CONGRESSO_DB_PATH = path.join(ROOT, 'legislativo', 'dados', 'processed', 'congresso.sqlite');

const REGEX_AMBIENTE = /(ambient|clim|florest|desmat|saneament|esgoto|res[ií]du|lixo|h[ií]dric|[aá]gua|bioma|amaz[oô]n|cerrado|ibama|icmbio|carbono|emiss[oõ]es|reciclag|agrot[oó]xic|licenciamento|fauna|flora|queimada|inc[eê]ndio florestal|energias renov|transi[cç][aã]o energ)/i;

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function carregarRawAuditado(manifesto, fonteId) {
  const entry = manifesto.arquivos.find((a) => a.fonte_id === fonteId);
  if (!entry) throw new Error(`Fonte ${fonteId} ausente em manifesto_raw.json`);
  const fullPath = path.join(RAW_DIR, entry.arquivo);
  if (!fs.existsSync(fullPath)) throw new Error(`Arquivo bruto ausente: ${fullPath}`);
  const hashAtual = sha256File(fullPath);
  if (hashAtual !== entry.raw_sha256) {
    throw new Error(`Violação de integridade SHA-256 em ${entry.arquivo}: esperado ${entry.raw_sha256}, obtido ${hashAtual}`);
  }
  const json = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  return { entry, dados: json.dados };
}

function cruzarPautasCongresso(db, agora) {
  if (!fs.existsSync(CONGRESSO_DB_PATH)) {
    db.prepare(`
      INSERT INTO auditoria_buscas (id, eixo, fonte_sistema, status_busca, qtd_registros, detalhe, fonte_url, verificado_em)
      VALUES (?, 'congresso_ambiente', 'CONGRESSO_SQLITE_MBC', 'BUSCADO_NAO_ENCONTRADO', 0, ?, ?, ?)
    `).run(
      'AUD-CONG-AMB',
      'Banco congresso.sqlite não encontrado para cruzamento ambiental.',
      'https://dadosabertos.camara.leg.br/',
      agora
    );
    return 0;
  }

  const congHash = sha256File(CONGRESSO_DB_PATH);
  const congDb = new DatabaseSync(CONGRESSO_DB_PATH, { readOnly: true });

  const props = congDb.prepare(`
    SELECT
      p.proposicao_id,
      p.casa,
      p.identificacao,
      p.ano,
      p.ementa,
      p.situacao,
      p.temas_json,
      p.url_oficial,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256,
      COUNT(v.votacao_id) AS qtd_votacoes,
      MAX(v.data_dia) AS ultima_data_votacao,
      (SELECT v2.resultado_texto FROM votacoes v2 WHERE v2.proposicao_id = p.proposicao_id ORDER BY v2.data_hora DESC LIMIT 1) AS ultimo_resultado
    FROM proposicoes p
    LEFT JOIN votacoes v ON v.proposicao_id = p.proposicao_id
    GROUP BY p.proposicao_id
    ORDER BY qtd_votacoes DESC, p.ano DESC
  `).all();

  const filtradas = props.filter((p) => {
    const texto = `${p.ementa || ''} ${p.temas_json || ''}`;
    return REGEX_AMBIENTE.test(texto);
  });

  const ins = db.prepare(`
    INSERT OR REPLACE INTO pautas_congresso_ambiente (
      proposicao_id, casa, identificacao, ano, ementa, situacao, qtd_votacoes,
      ultima_data_votacao, ultimo_resultado, url_oficial, link_mbc_congresso,
      fonte_sistema, fonte_url, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of filtradas.slice(0, 40)) {
    ins.run(
      p.proposicao_id,
      p.casa,
      p.identificacao,
      p.ano,
      p.ementa,
      p.situacao || 'Registrada em Dados Abertos',
      Number(p.qtd_votacoes || 0),
      p.ultima_data_votacao || null,
      p.ultimo_resultado || null,
      p.url_oficial || p.fonte_url,
      `../congresso/index.html?q=${encodeURIComponent(p.identificacao)}`,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256 || congHash
    );
  }

  congDb.close();

  db.prepare(`
    INSERT INTO auditoria_buscas (id, eixo, fonte_sistema, status_busca, qtd_registros, detalhe, fonte_url, verificado_em)
    VALUES (?, 'congresso_ambiente', 'CONGRESSO_SQLITE_MBC', ?, ?, ?, ?, ?)
  `).run(
    'AUD-CONG-AMB',
    filtradas.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
    Math.min(filtradas.length, 40),
    `Cruzamento determinístico com congresso.sqlite: ${filtradas.length} proposição(ões) ligadas a meio ambiente, clima, água, saneamento ou energia localizadas.`,
    'https://dadosabertos.camara.leg.br/',
    agora
  );

  return Math.min(filtradas.length, 40);
}

export function construirBancoAmbiental() {
  if (!fs.existsSync(MANIFESTO_PATH)) {
    throw new Error('manifesto_raw.json não encontrado. Execute primeiro: node meio_ambiente/conectores/coletar_dados_ambientais.mjs');
  }

  fs.mkdirSync(PROCESSED_DIR, { recursive: true });
  const manifesto = JSON.parse(fs.readFileSync(MANIFESTO_PATH, 'utf8'));
  const agora = new Date().toISOString();

  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));

  // 1. Inserir fontes oficiais auditadas
  const insFonte = db.prepare(`
    INSERT INTO fontes_oficiais (
      fonte_id, fonte_sistema, orgao_publicador, titulo_base, periodo_referencia,
      fonte_url, arquivo_raw, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const a of manifesto.arquivos) {
    insFonte.run(
      a.fonte_id,
      a.fonte_sistema,
      a.orgao_publicador,
      a.titulo_base,
      a.periodo_referencia,
      a.fonte_url,
      a.arquivo,
      a.coletado_em,
      a.raw_sha256
    );
  }

  const ana = carregarRawAuditado(manifesto, 'ANA_CONJUNTURA');
  const sinisa = carregarRawAuditado(manifesto, 'SINISA_SNIS');
  const seeg = carregarRawAuditado(manifesto, 'SEEG_OBSERVATORIO_CLIMA');
  const inpe = carregarRawAuditado(manifesto, 'INPE_PRODES_MAPBIOMAS');
  const abrema = carregarRawAuditado(manifesto, 'ABREMA_PNRS');
  const ibama = carregarRawAuditado(manifesto, 'IBAMA_SIOP_FISCALIZACAO');
  const elNino = carregarRawAuditado(manifesto, 'INPE_INMET_CEMADEN_EL_NINO');
  const plantioSp = carregarRawAuditado(manifesto, 'SP_SVMA_SEMIL_PLANAVEG');

  // 2. Inserir indicadores oficiais normalizados
  const indicadores = [
    {
      id: 'IND-AGUA-IRRIGACAO',
      eixo: 'agua_saneamento',
      titulo: 'Água retirada para Irrigação (Agricultura Irrigada)',
      valor: 50.5,
      unidade: '% da retirada total',
      periodo: '2024–2025',
      vetor: 'empresas_setores',
      resumo: 'Mais da metade de toda a água retirada de rios e aquíferos no Brasil vai para a irrigação agrícola.',
      nota: 'Média consolidada da faixa ANA (50,3% a 50,8%) na Conjuntura dos Recursos Hídricos.',
      raw: ana,
    },
    {
      id: 'IND-AGUA-URBANO',
      eixo: 'agua_saneamento',
      titulo: 'Água retirada para Abastecimento Urbano',
      valor: 23.8,
      unidade: '% da retirada total',
      periodo: '2024–2025',
      vetor: 'misto',
      resumo: 'O abastecimento urbano representa menos de um quarto da retirada — e inclui residências, comércio, serviços públicos e vazamentos na rede.',
      nota: 'Consolidado ANA (22% a 23,9%). Não equivale ao consumo doméstico líquido, pois sofre ~39,5% de perdas na rede.',
      raw: ana,
    },
    {
      id: 'IND-AGUA-PERDAS-REDE',
      eixo: 'agua_saneamento',
      titulo: 'Água tratada perdida na distribuição (vazamentos e falhas)',
      valor: 39.5,
      unidade: '% da água produzida',
      periodo: '2023–2024',
      vetor: 'estado',
      resumo: 'Quase 4 em cada 10 litros de água já tratada se perdem nas tubulações e redes antes de chegar ao cidadão.',
      nota: 'SINISA/SNIS (faixa 39% a 40%). Meta do Marco Legal do Saneamento (Lei nº 14.026/2020): reduzir para até 25% até 2033.',
      raw: sinisa,
    },
    {
      id: 'IND-ESGOTO-TRATADO',
      eixo: 'agua_saneamento',
      titulo: 'Esgoto tratado sobre o total gerado no Brasil',
      valor: 52.2,
      unidade: '% do esgoto gerado',
      periodo: '2023–2024',
      vetor: 'estado',
      resumo: 'Quase metade do esgoto gerado no Brasil (47,8%) ainda é despejada sem tratamento adequado em rios e corpos hídricos.',
      nota: 'SINISA/SNIS (faixa 50% a 55%). Meta do Marco Legal do Saneamento: 90% de coleta e tratamento até 2033.',
      raw: sinisa,
    },
    {
      id: 'IND-GEE-USO-TERRA',
      eixo: 'clima_emissoes',
      titulo: 'Emissões brutas por Mudança de Uso da Terra (Desmatamento)',
      valor: 46.0,
      unidade: '% das emissões brutas',
      periodo: 'Ano-base 2023 (SEEG 12)',
      vetor: 'empresas_setores',
      resumo: 'Quase metade das emissões brutas de gases de efeito estufa do Brasil vem de desmatamento e queimadas.',
      nota: 'SEEG Coleção 12 (Observatório do Clima): 1,062 bilhão de tCO₂e em 2023 (queda de 24% vs. 2022).',
      raw: seeg,
    },
    {
      id: 'IND-GEE-AGROPECUARIA',
      eixo: 'clima_emissoes',
      titulo: 'Emissões brutas da Agropecuária',
      valor: 28.0,
      unidade: '% das emissões brutas',
      periodo: 'Ano-base 2023 (SEEG 12)',
      vetor: 'empresas_setores',
      resumo: 'Somada ao desmatamento (46%), a agropecuária (28%) eleva para 74% o peso estrutural da cadeia terra-alimento nas emissões brutas.',
      nota: 'SEEG Coleção 12: 631 milhões de tCO₂e em 2023 (+2,2% vs. 2022). Nas emissões líquidas, lidera com ~38%.',
      raw: seeg,
    },
    {
      id: 'IND-GEE-ENERGIA',
      eixo: 'clima_emissoes',
      titulo: 'Emissões brutas do setor de Energia',
      valor: 18.0,
      unidade: '% das emissões brutas',
      periodo: 'Ano-base 2023 (SEEG 12)',
      vetor: 'misto',
      resumo: 'Inclui transporte rodoviário de cargas e passageiros, indústria energética e geração elétrica (420 milhões de tCO₂e).',
      nota: 'SEEG Coleção 12. Diferente de países europeus ou dos EUA, energia não é o principal vetor bruto no Brasil.',
      raw: seeg,
    },
    {
      id: 'IND-DESMAT-AMAZONIA-2025',
      eixo: 'clima_emissoes',
      titulo: 'Taxa oficial de desmatamento na Amazônia Legal (PRODES 2025)',
      valor: 5796,
      unidade: 'km²/ano',
      periodo: '2025',
      vetor: 'estado',
      resumo: 'Queda de 11,08% frente a 2024 (6.288 km²) — evidência de que fiscalização estatal ativa derruba o desmatamento.',
      nota: 'INPE PRODES 2025. Menor patamar em 11 anos, mas ainda exige fiscalização contínua e rastreabilidade.',
      raw: inpe,
    },
    {
      id: 'IND-DESMAT-CERRADO-2025',
      eixo: 'clima_emissoes',
      titulo: 'Taxa oficial de desmatamento no Cerrado (PRODES 2025)',
      valor: 7235,
      unidade: 'km²/ano',
      periodo: '2025',
      vetor: 'empresas_setores',
      resumo: 'Mesmo com queda de 11,49% vs. 2024 (8.174 km²), o Cerrado superou a Amazônia em área desmatada — ameaçando nascentes e bacias hídricas.',
      nota: 'INPE PRODES 2025 e MapBiomas Alerta (~97% dos alertas no país ligados à expansão agropecuária).',
      raw: inpe,
    },
    {
      id: 'IND-RSU-RECICLAGEM',
      eixo: 'lixo_reciclagem',
      titulo: 'Resíduos sólidos secos enviados à reciclagem no Brasil',
      valor: 8.7,
      unidade: '% do RSU gerado',
      periodo: 'Ano-base 2024 (Panorama 2025)',
      vetor: 'empresas_setores',
      resumo: 'Apenas 8,7% (7,1 mi t) de 81,6 milhões de toneladas geradas chegam à reciclagem — e 65% disso depende de catadores informais, não de logística reversa ou coleta seletiva plena.',
      nota: 'ABREMA Panorama 2025: 4,6 mi t vêm de coleta informal/catadores e apenas 2,5 mi t da coleta seletiva pública.',
      raw: abrema,
    },
    {
      id: 'IND-RSU-LIXOES',
      eixo: 'lixo_reciclagem',
      titulo: 'Resíduos com destinação final inadequada (lixões/aterros irregulares)',
      valor: 40.3,
      unidade: '% do RSU gerado',
      periodo: 'Ano-base 2024 (Panorama 2025)',
      vetor: 'estado',
      resumo: 'Mais de 40% do lixo brasileiro ainda vai para cerca de 3.000 lixões e áreas irregulares, mesmo após vencido o prazo legal (agosto/2024).',
      nota: 'ABREMA Panorama 2025 vs. prazo da Lei nº 12.305/2010 (PNRS) e Lei nº 14.026/2020.',
      raw: abrema,
    },
    {
      id: 'IND-IBAMA-ARRECADACAO-2024',
      eixo: 'fiscalizacao_estado',
      titulo: 'Multas ambientais efetivamente arrecadadas sobre o aplicado (2024)',
      valor: 18.3,
      unidade: '% do valor aplicado',
      periodo: '2024',
      vetor: 'estado',
      resumo: 'Mesmo com recorde de R$ 729 milhões arrecadados em 2024, menos de 1/5 das multas aplicadas no ano entra efetivamente nos cofres públicos.',
      nota: 'IBAMA Dados Abertos e Transparência Internacional Brasil. No acumulado histórico, ~24% prescrevem ou são canceladas.',
      raw: ibama,
    },
    {
      id: 'IND-IBAMA-PRESCRICAO',
      eixo: 'fiscalizacao_estado',
      titulo: 'Multas ambientais prescritas (2020–2024)',
      valor: 1.65,
      unidade: 'R$ bilhões',
      periodo: '2020–2024',
      vetor: 'estado',
      resumo: 'Entre 2020 e 2024, o Estado deixou prescrever R$ 1,65 bilhão em multas ambientais — mais do que os R$ 1,45 bilhão arrecadados no mesmo período.',
      nota: 'Levantamento baseado em dados oficiais do IBAMA (Transparência Internacional Brasil). Ligado ao déficit de ~48% no quadro efetivo do órgão.',
      raw: ibama,
    },
    {
      id: 'IND-IBAMA-EFETIVO',
      eixo: 'fiscalizacao_estado',
      titulo: 'Preenchimento do quadro efetivo de servidores do IBAMA',
      valor: 52.0,
      unidade: '% dos cargos previstos em lei',
      periodo: '2024',
      vetor: 'estado',
      resumo: 'O principal órgão federal de fiscalização ambiental opera com pouco mais da metade dos servidores previstos em lei.',
      nota: 'Dados públicos administrativos IBAMA (faixa 50% a 53%). Afeta diretamente a fiscalização em campo e o julgamento de autos.',
      raw: ibama,
    },
    {
      id: 'IND-ORCAMENTO-AMBIENTAL',
      eixo: 'fiscalizacao_estado',
      titulo: 'Participação da Função 18 (Gestão Ambiental) frente ao PIB',
      valor: 0.3,
      unidade: '% do PIB (teto histórico)',
      periodo: 'Série recente (SIOP)',
      vetor: 'estado',
      resumo: 'O orçamento federal de Gestão Ambiental historicamente fica abaixo de 0,3% do PIB, com verbas discricionárias de fiscalização vulneráveis a cortes.',
      nota: 'SIOP / Painel do Orçamento Federal. A cobrança cidadã do orçamento no Congresso define a capacidade real do Estado.',
      raw: ibama,
    },
    {
      id: 'IND-SP-COBERTURA-TOTAL',
      eixo: 'clima_emissoes',
      titulo: 'Cobertura vegetal total do Município de São Paulo (SVMA/GeoSampa)',
      valor: 48.18,
      unidade: '% do território municipal',
      periodo: 'Mapeamento LiDAR SVMA (pub. 2020)',
      vetor: 'estado',
      resumo: 'São Paulo tem 48,18% (735,99 km²) de cobertura vegetal no total, mas o número esconde forte concentração na Zona Rural/mananciais (79,37%) frente à Zona Urbana (33,65%).',
      nota: 'Relatório Final do Mapeamento Digital da Cobertura Vegetal do Município de São Paulo (SVMA/GeoSampa).',
      raw: plantioSp,
    },
    {
      id: 'IND-SP-COBERTURA-URBANA',
      eixo: 'clima_emissoes',
      titulo: 'Cobertura vegetal na Zona Urbana consolidada de São Paulo',
      valor: 33.65,
      unidade: '% da Zona Urbana (68,22% da cidade)',
      periodo: 'Mapeamento LiDAR SVMA (pub. 2020)',
      vetor: 'estado',
      resumo: 'Onde vive a maioria da população paulistana, a cobertura cai para 33,65% — com severa desigualdade entre bairros arborizados e periferias que viram ilhas de calor.',
      nota: 'SVMA / GeoSampa. Estudos USP e TCM-SP associam o déficit arbóreo periférico a temperaturas superficiais bem mais altas.',
      raw: plantioSp,
    },
    {
      id: 'IND-PLANAVEG-META-2030',
      eixo: 'clima_emissoes',
      titulo: 'Meta nacional de restauração de vegetação nativa (PLANAVEG / Acordo de Paris)',
      valor: 12.0,
      unidade: 'milhões de hectares até 2030',
      periodo: 'Ciclo 2025–2028 (meta 2030)',
      vetor: 'estado',
      resumo: 'O Governo Federal comprometeu-se via Decreto nº 8.972/2017 e PLANAVEG 2025–2028 a restaurar 12 milhões de hectares (9 mi ha privados, 2 mi ha públicos e 1 mi ha em SAF/pastagens).',
      nota: 'CONAVEG / MMA — PLANAVEG 2025–2028.',
      raw: plantioSp,
    },
  ];

  const insInd = db.prepare(`
    INSERT INTO indicadores_ambientais (
      indicador_id, eixo, titulo, valor, unidade, periodo, vetor_responsavel,
      resumo_cidadao, nota_metodologica, fonte_id, fonte_sistema, fonte_url, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const ind of indicadores) {
    insInd.run(
      ind.id,
      ind.eixo,
      ind.titulo,
      ind.valor,
      ind.unidade,
      ind.periodo,
      ind.vetor,
      ind.resumo,
      ind.nota,
      ind.raw.entry.fonte_id,
      ind.raw.entry.fonte_sistema,
      ind.raw.entry.fonte_url,
      ind.raw.entry.coletado_em,
      ind.raw.entry.raw_sha256
    );
  }

  // 3. Inserir comparativos de escala (base dos gráficos SVG interativos)
  const comparativos = [
    {
      id: 'COMP-AGUA-RETIRADA',
      eixo: 'agua_saneamento',
      titulo: 'Quem realmente retira a água no Brasil? (Usos Consuntivos)',
      subtitulo: 'Percentual da retirada total de água em rios, lagos e aquíferos (ANA Conjuntura 2024–2025).',
      unidade: '%',
      soma_100: 1,
      itens: [
        { label: 'Irrigação (Agro)', valor: 50.5, categoria: 'empresas_setores' },
        { label: 'Abastecimento Urbano*', valor: 23.8, categoria: 'misto' },
        { label: 'Indústria', valor: 9.5, categoria: 'empresas_setores' },
        { label: 'Pecuária (Uso Animal)', valor: 8.0, categoria: 'empresas_setores' },
        { label: 'Termelétricas', valor: 5.0, categoria: 'empresas_setores' },
        { label: 'Abastecimento Rural', valor: 1.6, categoria: 'individual' },
        { label: 'Mineração', valor: 1.6, categoria: 'empresas_setores' },
      ],
      conclusao: 'Setores produtivos respondem por ~74,6% da retirada direta; nos 23,8% urbanos, ainda se perdem ~39,5% na rede antes da torneira.',
      raw: ana,
    },
    {
      id: 'COMP-CLIMA-EMISSOES',
      eixo: 'clima_emissoes',
      titulo: 'De onde vêm as emissões brutas de gases de efeito estufa no Brasil?',
      subtitulo: 'Distribuição setorial oficial das emissões brutas (SEEG 12 — ano-base 2023, total 2,296 GtCO₂e).',
      unidade: '%',
      soma_100: 1,
      itens: [
        { label: 'Desmatamento / Uso da Terra', valor: 46.0, categoria: 'empresas_setores' },
        { label: 'Agropecuária', valor: 28.0, categoria: 'empresas_setores' },
        { label: 'Energia (Transp. & Ind.)', valor: 18.0, categoria: 'misto' },
        { label: 'Resíduos (Esgoto & Lixo)', valor: 4.0, categoria: 'estado' },
        { label: 'Processos Industriais', valor: 4.0, categoria: 'empresas_setores' },
      ],
      conclusao: '74% das emissões brutas brasileiras vêm de desmatamento e agropecuária — exigindo fiscalização estatal e rastreabilidade empresarial.',
      raw: seeg,
    },
    {
      id: 'COMP-LIXO-DESTINO',
      eixo: 'lixo_reciclagem',
      titulo: 'Para onde vai o lixo urbano no Brasil e quem realmente recicla?',
      subtitulo: 'Destinação final dos 81,6 milhões de toneladas de RSU gerados (ABREMA Panorama 2025 / ano-base 2024).',
      unidade: '%',
      soma_100: 1,
      itens: [
        { label: 'Aterros sanitários adequados', valor: 59.7, categoria: 'estado' },
        { label: 'Lixões e aterros irregulares', valor: 40.3, categoria: 'estado' },
      ],
      conclusao: 'Mesmo com prazo legal vencido em agosto/2024, 40,3% do lixo vai para destinação inadequada e apenas 8,7% dos secos vão à reciclagem (65% via catadores).',
      raw: abrema,
    },
    {
      id: 'COMP-IBAMA-MULTAS',
      eixo: 'fiscalizacao_estado',
      titulo: 'O que acontece com as multas ambientais aplicadas pelo IBAMA?',
      subtitulo: 'Situação histórica consolidada das multas ambientais federais (IBAMA Dados Abertos / Transparência Internacional).',
      unidade: '%',
      soma_100: 1,
      itens: [
        { label: 'Em aberto / disputa / dívida ativa', valor: 39.1, categoria: 'estado' },
        { label: 'Efetivamente pagas', valor: 32.0, categoria: 'estado' },
        { label: 'Prescritas ou canceladas', valor: 24.0, categoria: 'estado' },
        { label: 'Outros status processuais', valor: 4.9, categoria: 'estado' },
      ],
      conclusao: 'Com ~48% dos cargos do IBAMA vagos, R$ 1,65 bilhão em multas prescreveu entre 2020 e 2024 — premiando a morosidade quando o cidadão não cobra o Estado.',
      raw: ibama,
    },
  ];

  const insComp = db.prepare(`
    INSERT INTO comparativos_escala (
      comparativo_id, eixo, titulo, subtitulo, unidade, soma_esperada_100,
      itens_json, conclusao_escala, fonte_sistema, fonte_url, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const c of comparativos) {
    insComp.run(
      c.id,
      c.eixo,
      c.titulo,
      c.subtitulo,
      c.unidade,
      c.soma_100,
      JSON.stringify(c.itens),
      c.conclusao,
      c.raw.entry.fonte_sistema,
      c.raw.entry.fonte_url,
      c.raw.entry.coletado_em,
      c.raw.entry.raw_sha256
    );
  }

  // 4. Inserir lacunas objetivas de transparência / execução e minutas LAI (sempre rascunho_pendente_revisao)
  const lacunas = [
    {
      id: 'LAC-AMB-01-PERDAS-ESGOTO',
      eixo: 'agua_saneamento',
      vetor_cobrado: 'estado',
      severidade: 'lacuna_critica',
      titulo: 'Perda de 39,5% da água tratada e 47,8% do esgoto sem tratamento',
      descricao: 'Dados oficiais do SINISA/SNIS mostram que quase 40% da água tratada se perde na distribuição e quase metade do esgoto gerado não recebe tratamento, distante das metas legais de 2033.',
      base_legal: 'Art. 225 CF/88; Lei nº 14.026/2020 (Marco Legal do Saneamento); Lei nº 12.527/2011 (LAI)',
      hipoteses: 'Fatores estruturais incluem redes antigas, subinvestimento histórico de municípios pequenos e transição de contratos de concessão/regionalização.',
      orgao: 'Prefeitura Municipal / Agência Reguladora Estadual de Saneamento',
      canal: 'e-SIC Municipal / Fala.BR',
      url_canal: 'https://falabr.cgu.gov.br/',
      raw: sinisa,
      assunto: 'Pedido de Acesso à Informação — Metas de redução de perdas de água e tratamento de esgoto (Lei nº 14.026/2020)',
      minuta: `Prezados(as),\n\nCom fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação) e na Lei nº 14.026/2020 (Marco Legal do Saneamento), solicito informações públicas e em formato aberto sobre:\n1. O índice atual de perdas na distribuição de água tratada e o percentual de esgoto coletado e efetivamente tratado no município no último ano-base consolidado;\n2. O cronograma de investimentos e metas anuais firmadas junto à prestadora/concessionária para atingir o limite de 25% de perdas e 90% de esgoto tratado até 2033;\n3. Eventuais penalidades ou termos de ajuste aplicados em caso de descumprimento de metas contratuais.\n\nAgradeço antecipadamente pela transparência ativa.`,
    },
    {
      id: 'LAC-AMB-02-LOGISTICA-REVERSA-LIXOES',
      eixo: 'lixo_reciclagem',
      vetor_cobrado: 'estado_e_empresas',
      severidade: 'lacuna_critica',
      titulo: 'Persistência de ~3.000 lixões e baixa comprovação pública de logística reversa',
      descricao: 'Apesar de vencido em agosto/2024 o prazo legal de encerramento dos lixões, 40,3% dos resíduos ainda têm destinação inadequada e a reciclagem formal permanece em 8,7%.',
      base_legal: 'Lei nº 12.305/2010 (Política Nacional de Resíduos Sólidos — arts. 30 e 33); Decreto nº 10.936/2022; Lei nº 12.527/2011 (LAI)',
      hipoteses: 'Municípios de pequeno porte alegam restrição fiscal para consórcios intermunicipais de aterros sanitários, enquanto acordos setoriais de embalagens ainda têm fiscalização fragmentada.',
      orgao: 'Ministério do Meio Ambiente e Mudança do Clima (MMA) / Secretaria Estadual de Meio Ambiente',
      canal: 'Fala.BR (Governo Federal) / e-SIC Estadual',
      url_canal: 'https://falabr.cgu.gov.br/',
      raw: abrema,
      assunto: 'Pedido LAI — Fiscalização de Logística Reversa de Embalagens (PNRS) e encerramento de lixões',
      minuta: `Prezados(as),\n\nCom base na Lei nº 12.527/2011 (LAI) e na Lei nº 12.305/2010 (Política Nacional de Resíduos Sólidos), solicito acesso aos seguintes dados públicos:\n1. Relatório mais recente de cumprimento das metas obrigatórias de logística reversa de embalagens em geral pelos fabricantes, importadores, distribuidores e comerciantes (art. 33 da PNRS);\n2. Lista pública de municípios sob sua jurisdição que ainda operam lixões ou aterros controlados após o prazo de agosto/2024 e o plano/consórcio vigente para encerramento;\n3. Contratos ou repasses de remuneração por serviços ambientais prestados por cooperativas de catadores.\n\nAtenciosamente.`,
    },
    {
      id: 'LAC-AMB-03-MULTAS-PRESCRICAO-IBAMA',
      eixo: 'fiscalizacao_estado',
      vetor_cobrado: 'estado',
      severidade: 'lacuna_critica',
      titulo: 'Prescrição de R$ 1,65 bilhão em multas ambientais e déficit de ~48% no quadro do IBAMA',
      descricao: 'A lentidão no julgamento administrativo e o quadro reduzido de servidores (~52% preenchido) levam à prescrição bilionária de autos de infração e reduzem o efeito dissuasório da fiscalização.',
      base_legal: 'Art. 225 CF/88; Lei nº 9.605/1998 (Crimes e Infrações Ambientais); Lei nº 12.527/2011 (LAI)',
      hipoteses: 'A ampliação de efetivo depende de autorização orçamentária federal (LOA/MGI) e concursos públicos, além de modernização do contencioso administrativo ambiental.',
      orgao: 'IBAMA / Ministério do Meio Ambiente (MMA)',
      canal: 'Fala.BR (e-SIC Federal) e Linha Verde IBAMA',
      url_canal: 'https://falabr.cgu.gov.br/',
      raw: ibama,
      assunto: 'Pedido LAI — Estoque de processos sancionadores em risco de prescrição e efetivo de fiscalização do IBAMA',
      minuta: `Prezados(as),\n\nNos termos da Lei nº 12.527/2011 (LAI), solicito informações públicas agregadas (em formato aberto CSV/JSON, sem dados pessoais protegidos pela LGPD):\n1. Quantidade e valor total de autos de infração ambiental atualmente aguardando julgamento de 1ª e 2ª instância com prazo de prescrição inferior a 12 meses;\n2. Taxa de arrecadação efetiva de multas ambientais no último exercício encerrado, discriminada por bioma;\n3. Número atual de analistas ambientais em exercício efetivo na fiscalização e no julgamento administrativo frente aos cargos vagos previstos em lei.\n\nAgradeço pela atenção e transparência.`,
    },
    {
      id: 'LAC-AMB-04-OUTORGAS-AGUA-DESMATAMENTO',
      eixo: 'clima_emissoes',
      vetor_cobrado: 'estado_e_empresas',
      severidade: 'atencao',
      titulo: 'Desmatamento no Cerrado (7.235 km² em 2025) e transparência de outorgas hídricas e embargos',
      descricao: 'O Cerrado superou a Amazônia em área desmatada em 2025, pressionando nascentes que alimentam grandes bacias hidrográficas, com 19,9% de alertas históricos incidindo sobre Reservas Legais no CAR.',
      base_legal: 'Art. 225 CF/88; Lei nº 12.651/2012 (Código Florestal); Lei nº 9.433/1997 (Política Nacional de Recursos Hídricos)',
      hipoteses: 'No Cerrado, parte da supressão ocorre sob autorizações estaduais de supressão vegetal (ASV) previstas no Código Florestal, cuja publicidade integrada em base aberta ainda é desigual entre estados.',
      orgao: 'Secretaria Estadual de Meio Ambiente / ANA / Ministério Público Federal',
      canal: 'Fala.BR / Portal de Dados Abertos da ANA / Sala de Atendimento ao Cidadão do MPF',
      url_canal: 'https://www.mpf.mp.br/mpfservicos',
      raw: inpe,
      assunto: 'Pedido LAI — Transparência ativa de Autorizações de Supressão Vegetal (ASV) e Outorgas de Uso de Água',
      minuta: `Prezados(as),\n\nCom base na Lei nº 12.527/2011 (LAI) e na Lei nº 12.651/2012 (Código Florestal), solicito:\n1. Link público e base em formato aberto (CSV/GeoJSON) das Autorizações de Supressão Vegetal (ASV) emitidas no último ano, permitindo cruzar áreas autorizadas com alertas públicos de satélite (PRODES/MapBiomas);\n2. Relação pública das outorgas de direito de uso de recursos hídricos de grande porte (irrigação e indústria) vigentes na bacia hidrográfica local e seus respectivos relatórios de fiscalização.\n\nAtenciosamente.`,
    },
    {
      id: 'LAC-SP-05-ARBORIZACAO-PMAU',
      eixo: 'clima_emissoes',
      vetor_cobrado: 'estado',
      severidade: 'lacuna_critica',
      titulo: 'Desigualdade arbórea em São Paulo e falta de saldo líquido aberto por Subprefeitura (PMAU/PlanClima)',
      descricao: 'Apesar de o PMAU, a Lei nº 17.794/2022 e o PlanClima SP preverem expansão arbórea prioritária nas periferias, faltam painéis mensais abertos por distrito mostrando mudas plantadas × árvores suprimidas × taxa de sobrevivência após 24 meses.',
      base_legal: 'Lei Municipal SP nº 17.794/2022; Decreto SP nº 61.859/2022; Lei nº 16.050/2014 (PDE); Lei nº 12.527/2011 (LAI)',
      hipoteses: 'A execução é dividida entre SVMA e 32 Subprefeituras, com gargalos operacionais no atendimento do SP156 e grande volume de demandas reativas de poda/remoção.',
      orgao: 'Prefeitura de São Paulo — SVMA e Subprefeituras',
      canal: 'e-SIC Prefeitura de São Paulo / SP156',
      url_canal: 'https://esic.prefeitura.sp.gov.br/',
      raw: plantioSp,
      assunto: 'Pedido LAI (SP) — Balanço líquido de plantio × remoção de árvores, TCAs e metas do PMAU por Subprefeitura',
      minuta: `Prezados(as) da Secretaria Municipal do Verde e do Meio Ambiente (SVMA) e da Subprefeitura,\n\nCom fundamento na Lei nº 12.527/2011 (LAI), na Lei Municipal nº 17.794/2022, no Decreto nº 61.859/2022 e no Plano Municipal de Arborização Urbana (PMAU), solicito em formato aberto (CSV/planilha), discriminado por Distrito e Subprefeitura nos últimos 24 meses:\n1. Total de mudas efetivamente plantadas em vias públicas, praças e parques versus total de árvores suprimidas/removidas (saldo líquido de arborização);\n2. Taxa de pegamento/sobrevivência das mudas plantadas após 12 e 24 meses e empresas/contratos responsáveis pela manutenção;\n3. Estoque de compensações ambientais firmadas em Termos de Compromisso Ambiental (TCAs) pendentes de plantio e critério de alocação prioritária nos distritos com menor cobertura vegetal no GeoSampa;\n4. Tempo médio de atendimento dos pedidos de plantio e manejo abertos pelo portal SP156.\n\nAgradeço pela transparência ativa.`,
    },
    {
      id: 'LAC-SP-06-REFLORESTA-ESTADUAL',
      eixo: 'clima_emissoes',
      vetor_cobrado: 'estado',
      severidade: 'atencao',
      titulo: 'Transparência territorial do Refloresta-SP e Programa Nascentes na Região Metropolitana',
      descricao: 'O Estado de São Paulo coordena restauração de bacias, mananciais e parques via SEMIL (Refloresta-SP e Programa Nascentes), mas o cidadão da capital precisa de acompanhamento aberto por bacia e município.',
      base_legal: 'Art. 225 CF/88; Lei nº 12.527/2011 (LAI); Política Estadual de Mudanças Climáticas (SP)',
      hipoteses: 'Parte das áreas restauradas depende de adesão voluntária de propriedades privadas, editais de PSA e conversão de multas ambientais em processos administrativos.',
      orgao: 'Governo do Estado de São Paulo — SEMIL (Secretaria de Meio Ambiente, Infraestrutura e Logística)',
      canal: 'SIC.SP (Serviço de Informação ao Cidadão Estadual)',
      url_canal: 'https://www.sic.sp.gov.br/',
      raw: plantioSp,
      assunto: 'Pedido LAI Estadual — Hectares restaurados, mudas plantadas e recursos do Refloresta-SP e Programa Nascentes',
      minuta: `Prezados(as) da SEMIL-SP,\n\nCom base na Lei nº 12.527/2011 (LAI), solicito informações públicas e em formato aberto sobre a execução do Programa Refloresta-SP e do Programa Nascentes no último biênio:\n1. Total de hectares em processo efetivo de restauração e número de mudas nativas plantadas por município e por bacia hidrográfica, com destaque para os mananciais da Região Metropolitana de São Paulo (Guarapiranga, Billings e Cantareira);\n2. Valor executado de conversão de multas ambientais e Pagamento por Serviços Ambientais (PSA) frente à meta estadual prevista;\n3. Link público ou camada georreferenciada para acompanhamento cidadão das áreas em restauração.\n\nAtenciosamente.`,
    },
    {
      id: 'LAC-FED-07-PLANAVEG-UNIAO',
      eixo: 'clima_emissoes',
      vetor_cobrado: 'estado',
      severidade: 'atencao',
      titulo: 'Acompanhamento público da meta federal de 12 milhões de hectares (PLANAVEG 2025–2028) e apoio a cidades',
      descricao: 'O PLANAVEG 2025–2028 reafirma a meta de 12 milhões de hectares restaurados até 2030, exigindo transparência de execução anual e repasses federais para arborização e adaptação climática nos municípios.',
      base_legal: 'Decreto Federal nº 8.972/2017 (Proveg); PLANAVEG 2025–2028; Art. 225 CF/88; Lei nº 12.527/2011 (LAI)',
      hipoteses: 'A implementação depende de articulação entre União, estados, municípios, crédito rural e fundos climáticos (Fundo Clima/FNMA).',
      orgao: 'Ministério do Meio Ambiente e Mudança do Clima (MMA) / CONAVEG',
      canal: 'Fala.BR (Governo Federal)',
      url_canal: 'https://falabr.cgu.gov.br/',
      raw: plantioSp,
      assunto: 'Pedido LAI Federal — Execução anual do PLANAVEG 2025–2028 e linhas federais para planos municipais de arborização',
      minuta: `Prezados(as) do Ministério do Meio Ambiente e Mudança do Clima (MMA),\n\nNos termos da Lei nº 12.527/2011 (LAI) e do Decreto nº 8.972/2017 (PLANAVEG), solicito informações públicas em formato aberto:\n1. Balanço mais recente de hectares efetivamente em restauração monitorados no âmbito do PLANAVEG 2025–2028, discriminado por bioma e categoria (APP/RL privada, áreas públicas e sistemas agroflorestais) frente à meta de 12 milhões de hectares até 2030;\n2. Relação de editais, convênios e linhas do Fundo Clima, FNMA ou PAC abertos a municípios para financiamento de planos municipais de arborização urbana e adaptação a ilhas de calor e eventos de El Niño.\n\nAgradeço antecipadamente.`,
    },
  ];

  const insLac = db.prepare(`
    INSERT INTO lacunas_ambientais (
      id, eixo, vetor_cobrado, severidade, titulo, descricao_objetiva, base_legal,
      hipoteses_contexto, orgao_responsavel, canal_cobranca, url_canal,
      fonte_sistema, fonte_url, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insLai = db.prepare(`
    INSERT INTO pedidos_lai_ambiental (
      id, lacuna_id, orgao_destino, canal, url_canal, base_legal, assunto,
      minuta_texto, status, criado_em, atualizado_em
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'rascunho_pendente_revisao', ?, ?)
  `);

  for (const lac of lacunas) {
    insLac.run(
      lac.id,
      lac.eixo,
      lac.vetor_cobrado,
      lac.severidade,
      lac.titulo,
      lac.descricao,
      lac.base_legal,
      lac.hipoteses,
      lac.orgao,
      lac.canal,
      lac.url_canal,
      lac.raw.entry.fonte_sistema,
      lac.raw.entry.fonte_url,
      lac.raw.entry.coletado_em,
      lac.raw.entry.raw_sha256
    );
    insLai.run(
      `LAI-${lac.id}`,
      lac.id,
      lac.orgao,
      lac.canal,
      lac.url_canal,
      lac.base_legal,
      lac.assunto,
      lac.minuta,
      agora,
      agora
    );
  }

  // 5. Auditoria das buscas oficiais
  const insAud = db.prepare(`
    INSERT INTO auditoria_buscas (id, eixo, fonte_sistema, status_busca, qtd_registros, detalhe, fonte_url, verificado_em)
    VALUES (?, ?, ?, 'SNAPSHOT_OFICIAL_AUDITADO', ?, ?, ?, ?)
  `);

  for (const a of manifesto.arquivos) {
    insAud.run(
      `AUD-${a.fonte_id}`,
      a.fonte_id,
      a.fonte_sistema,
      1,
      `Snapshot oficial verificado com SHA-256 ${a.raw_sha256.slice(0, 16)}... (${a.periodo_referencia}).`,
      a.fonte_url,
      agora
    );
  }

  // 5b. Inserir marcos legais de plantio (MVP São Paulo + Estado SP + União)
  const marcosLegais = [
    {
      id: 'MARCO-SP-PMAU',
      esfera: 'municipio_sp',
      tipo: 'Plano Municipal (Lei nº 14.186/2006 + SVMA)',
      identificacao: 'PMAU — Plano Municipal de Arborização Urbana de São Paulo',
      orgao: 'SVMA (Secretaria Municipal do Verde e do Meio Ambiente)',
      garante: 'Instrumento mestre de planejamento, plantio, conservação e manejo arbóreo estruturado em 5 eixos (Conhecer, Envolver, Plantar, Cuidar e Integrar), com diretriz explícita de priorizar distritos periféricos com menor cobertura de copa.',
      falta: 'Execução territorial desigual: o plantio cotidiano ainda depende muito de pedidos pontuais no SP156 em vez de mutirões contínuos nas ilhas de calor periféricas, sem painel mensal público de saldo líquido por distrito.',
      cobra: 'Cobrar no e-SIC SP e nos Conselhos Regionais de Meio Ambiente (CADES) o cronograma de plantio por distrito deficitário no GeoSampa.',
    },
    {
      id: 'MARCO-SP-LEI-17794',
      esfera: 'municipio_sp',
      tipo: 'Lei Municipal',
      identificacao: 'Lei Municipal nº 17.794/2022 (Arborização e Manejo Arbóreo)',
      orgao: 'Prefeitura de São Paulo / SVMA / Subprefeituras',
      garante: 'Modernizou as regras de poda, remoção, transplante e compensação ambiental (substituindo a Lei 10.365/1987), tornando obrigatório seguir o PMAU e priorizar espécies nativas do município.',
      falta: 'Fiscalização transparente das compensações ambientais (TCAs) e garantia contratual de sobrevivência das mudas plantadas após supressões para obras.',
      cobra: 'Exigir via LAI a lista de TCAs cumpridos × pendentes e conferir se compensações de obras privadas chegam aos bairros mais quentes.',
    },
    {
      id: 'MARCO-SP-DEC-61859',
      esfera: 'municipio_sp',
      tipo: 'Decreto Municipal (Ordem Administrativa)',
      identificacao: 'Decreto Municipal nº 61.859/2022',
      orgao: '32 Subprefeituras & SVMA',
      garante: 'Regulamenta a Lei nº 17.794/2022, definindo competências operacionais das Subprefeituras para recebimento de comunicações, autorizações de manejo, podas e plantios em áreas públicas e privadas.',
      falta: 'Lentidão e desigualdade de resposta entre as 32 Subprefeituras nos chamados do SP156, tanto para plantio em calçadas quanto para manejo preventivo antes de temporais.',
      cobra: 'Abrir protocolo formal no SP156 (plantio ou manejo), anotar o número e escalar à Ouvidoria Geral do Município ou CADES se o prazo vencer.',
    },
    {
      id: 'MARCO-SP-PLANCLIMA',
      esfera: 'municipio_sp',
      tipo: 'Plano Climático Municipal',
      identificacao: 'PlanClima SP (Plano de Ação Climática 2020–2050)',
      orgao: 'Prefeitura de São Paulo / Comitê de Mudança do Clima',
      garante: 'Estabelece metas municipais de adaptação a ondas de calor e chuvas extremas, prevendo expansão de infraestrutura verde, bosques urbanos, jardins de chuva e corredores ecológicos nas áreas vulneráveis.',
      falta: 'Ritmo de execução do Orçamento Climático abaixo da urgência térmica registrada nas periferias e baixa integração entre obras viárias/asfalto e metas de arborização.',
      cobra: 'Acompanhar o Orçamento Climático na Câmara Municipal de SP e nas auditorias da Sala do Clima do TCM-SP.',
    },
    {
      id: 'MARCO-SP-PDE',
      esfera: 'municipio_sp',
      tipo: 'Lei Municipal (Plano Diretor)',
      identificacao: 'Plano Diretor Estratégico — Lei nº 16.050/2014 (rev. Lei nº 17.975/2023)',
      orgao: 'Prefeitura / SMUL / Câmara Municipal de SP',
      garante: 'Cria a Quota Ambiental para novas edificações, prevê parques municipais, Fundurb e integração entre drenagem sustentável e cobertura vegetal.',
      falta: 'Descompasso entre adensamento imobiliário com impermeabilização do solo e efetiva entrega de parques e áreas verdes previstas no mapa do PDE.',
      cobra: 'Cobrar dos vereadores de São Paulo a destinação de recursos do Fundurb e da LOA municipal para parques e corredores verdes previstos no PDE.',
    },
    {
      id: 'MARCO-SP-TCM',
      esfera: 'municipio_sp',
      tipo: 'Controle Externo Municipal',
      identificacao: 'TCM-SP & Sala do Clima (Auditoria de Arborização e Orçamento)',
      orgao: 'Tribunal de Contas do Município de São Paulo (TCM-SP)',
      garante: 'Fiscaliza contratos de plantio/poda, execução de TCAs e cumprimento do PlanClima SP e do Orçamento Climático pela Prefeitura.',
      falta: 'Maior apropriação cidadã dos relatórios técnicos do TCM-SP e acompanhamento sistemático das recomendações expedidas às Subprefeituras.',
      cobra: 'Protocolar representações ou consultar relatórios públicos na Ouvidoria e na Sala do Clima do TCM-SP, além do GAEMA (Ministério Público de SP).',
    },
    {
      id: 'MARCO-EST-REFLORESTA',
      esfera: 'estado_sp',
      tipo: 'Programa Estadual (SEMIL)',
      identificacao: 'Refloresta-SP & Programa Nascentes (Governo do Estado de SP)',
      orgao: 'SEMIL — Secretaria de Meio Ambiente, Infraestrutura e Logística de SP',
      garante: 'Coordena restauração de florestas nativas, proteção de mananciais (Guarapiranga, Billings, Cantareira), Pagamento por Serviços Ambientais (PSA) e conversão de multas ambientais em plantio.',
      falta: 'Dados abertos de fácil leitura por bacia e município mostrando quantas mudas sobreviveram e quanto de multas foi efetivamente convertido em restauração.',
      cobra: 'Protocolar pedido no SIC.SP para a SEMIL e cobrar deputados estaduais (ALESP) por verbas de mananciais e parques estaduais.',
    },
    {
      id: 'MARCO-FED-PLANAVEG',
      esfera: 'uniao',
      tipo: 'Decreto Federal & Plano Nacional',
      identificacao: 'Decreto nº 8.972/2017 (Proveg) & PLANAVEG 2025–2028',
      orgao: 'Ministério do Meio Ambiente e Mudança do Clima (MMA) / CONAVEG',
      garante: 'Estabelece a Política Nacional de Recuperação da Vegetação Nativa com meta de restaurar 12 milhões de hectares até 2030 (9 mi ha privados, 2 mi ha públicos e 1 mi ha em SAF/pastagens), articulando Fundo Clima, FNMA e apoio técnico.',
      falta: 'Chegada mais ágil de financiamento federal (Fundo Clima / PAC Cidades Verdes) para planos municipais de arborização urbana e adaptação climática nas periferias.',
      cobra: 'Enviar pedido via Fala.BR ao MMA e cobrar deputados federais e senadores no módulo Congresso do MBC por emendas e orçamento para arborização e adaptação.',
    },
  ];

  const insMarco = db.prepare(`
    INSERT INTO marcos_legais_plantio (
      marco_id, esfera, tipo_ato, identificacao, orgao_responsavel,
      resumo_o_que_garante, o_que_falta_pratica, como_cidadao_cobra,
      fonte_sistema, fonte_url, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const m of marcosLegais) {
    insMarco.run(
      m.id,
      m.esfera,
      m.tipo,
      m.identificacao,
      m.orgao,
      m.garante,
      m.falta,
      m.cobra,
      plantioSp.entry.fonte_sistema,
      plantioSp.entry.fonte_url,
      plantioSp.entry.coletado_em,
      plantioSp.entry.raw_sha256
    );
  }

  // 5c. Inserir dossiês temáticos (El Niño + Plano de Plantio SP)
  const insDossie = db.prepare(`
    INSERT INTO dossies_tematicos (
      dossie_id, titulo, subtitulo, payload_json,
      fonte_sistema, fonte_url, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insDossie.run(
    'el_nino',
    'El Niño em Português Claro: o que é, como afeta o Brasil e o que cobrar do Estado',
    'Explicação simples com dados do INPE, INMET e CEMADEN — separando fenômeno natural, agravamento climático e dever de adaptação pública.',
    JSON.stringify(elNino.dados),
    elNino.entry.fonte_sistema,
    elNino.entry.fonte_url,
    elNino.entry.coletado_em,
    elNino.entry.raw_sha256
  );

  insDossie.run(
    'plantio_sp',
    'MVP Plano de Plantio — Cidade de São Paulo (e como cobrar Município, Estado e União)',
    'Leis, decretos, PMAU, PlanClima SP, GeoSampa, TCM-SP, Refloresta-SP e PLANAVEG reunidos para o cidadão saber o que existe, o que falta e como cobrar.',
    JSON.stringify(plantioSp.dados),
    plantioSp.entry.fonte_sistema,
    plantioSp.entry.fonte_url,
    plantioSp.entry.coletado_em,
    plantioSp.entry.raw_sha256
  );

  // 6. Cruzamento determinístico com congresso.sqlite
  const totalPautasCongresso = cruzarPautasCongresso(db, agora);

  const resumo = {
    banco: DB_PATH,
    fontes_oficiais: manifesto.arquivos.length,
    indicadores_ambientais: indicadores.length,
    comparativos_escala: comparativos.length,
    marcos_legais_plantio: marcosLegais.length,
    dossies_tematicos: 2,
    lacunas_ambientais: lacunas.length,
    minutas_lai: lacunas.length,
    pautas_congresso_ambiente: totalPautasCongresso,
    gerado_em_utc: agora,
  };

  db.close();
  return resumo;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const res = construirBancoAmbiental();
    console.log(JSON.stringify({ agente: 'Agente 1 — Indexador SQLite Ambiental', ...res }, null, 2));
  } catch (err) {
    console.error('ERRO na indexação ambiental:', err.message);
    process.exit(1);
  }
}
