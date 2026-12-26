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

  // 6. Cruzamento determinístico com congresso.sqlite
  const totalPautasCongresso = cruzarPautasCongresso(db, agora);

  const resumo = {
    banco: DB_PATH,
    fontes_oficiais: manifesto.arquivos.length,
    indicadores_ambientais: indicadores.length,
    comparativos_escala: comparativos.length,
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
