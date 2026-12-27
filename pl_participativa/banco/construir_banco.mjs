#!/usr/bin/env node
/**
 * Agente 1 — Construtor do Banco SQLite Normalizado (pl_participativa.sqlite)
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const RAW_DIR = path.join(ROOT, 'pl_participativa', 'dados', 'raw');
const PROC_DIR = path.join(ROOT, 'pl_participativa', 'dados', 'processed');
const SCHEMA_PATH = path.join(ROOT, 'pl_participativa', 'banco', 'schema.sql');
const DB_PATH = path.join(PROC_DIR, 'pl_participativa.sqlite');

function classificarTemaSug(ementa, indexacao = '') {
  const txt = `${ementa} ${indexacao}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (/saude|sus|medic|psicoterap|nutricion|hospital|enferm|autism|deficien|bpc|loas|cuidador/.test(txt)) return 'Saúde & Assistência Social';
  if (/imposto|irpf|tribut|fiscal|orcamento|salario|auxilio|servidor|aposentad|inss|previdenc|juro|econom/.test(txt)) return 'Economia, Impostos & Trabalho';
  if (/meio ambiente|floresta|arvore|clima|agua|saneamento|animal|caes|gatos|residuo|recicl|desmat/.test(txt)) return 'Meio Ambiente & Proteção Animal';
  if (/crime|pena|seguranca|policia|militar|arma|prisao|justica|corrup|fraude/.test(txt)) return 'Segurança Pública & Justiça';
  if (/educacao|escola|universid|professor|estudante|enem|bolsa/.test(txt)) return 'Educação & Juventude';
  if (/internet|rede social|digital|dados|ia |inteligencia artificial|transparencia|elei|voto|congresso|politico/.test(txt)) return 'Democracia, Transparência & Digital';
  return 'Direitos & Outros Temas';
}

function calcularDiasDesde(dataIso, refIso) {
  if (!dataIso) return 0;
  const d1 = new Date(String(dataIso).slice(0, 10) + 'T00:00:00Z');
  const d2 = new Date(String(refIso || new Date().toISOString()).slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
  return Math.max(0, Math.floor((d2.getTime() - d1.getTime()) / 86400000));
}

function obterPropostasPilotoMbc() {
  return [
    {
      slug: 'transparencia-saldo-liquido-arborizacao-urbana',
      titulo: 'Transparência Mensal do Saldo Líquido de Arborização Urbana (Plantadas × Cortadas × Sobrevivência 24m)',
      esfera: 'federal',
      pilar_origem: 'meio_ambiente',
      status: 'consulta_aberta',
      ementa:
        'Altera a Lei nº 12.527/2011 (Lei de Acesso à Informação) e estabelece diretrizes de transparência ativa mensal sobre plantio, supressão, compensação ambiental e taxa de sobrevivência de árvores urbanas em municípios acima de 100 mil habitantes.',
      resumo_cidadao:
        'Acaba com o "plantio só para foto": obriga prefeituras de médio e grande porte a publicar mensalmente, em dados abertos por bairro, quantas árvores foram plantadas, quantas foram cortadas e quantas mudas sobreviveram após 12 e 24 meses.',
      justificativa_dados:
        'Dados oficiais do mapeamento LiDAR de São Paulo (SVMA/GeoSampa) mostram que a cobertura vegetal média parece 48,18%, mas cai para 33,65% na Zona Urbana consolidada, deixando periferias expostas a ilhas de calor e eventos extremos agravados pelo El Niño (INPE/INMET/CEMADEN). Hoje já existem leis e planos municipais (PMAU, Lei 17.794/2022) e federais (PLANAVEG), mas falta o dado público mensal de saldo líquido e sobrevivência das mudas por distrito.',
      contraponto_equilibrado:
        'Prefeituras com equipes enxutas podem argumentar que o georreferenciamento individual de cada muda aumenta custos operacionais. Por isso, a minuta limita a obrigação inicial a municípios acima de 100 mil habitantes, prevê prazo escalonado de adaptação (18 meses) e permite relatórios consolidados por distrito ou subprefeitura sem criar novos órgãos nem novos impostos.',
      artigos: [
        'Art. 1º Esta Lei estabelece normas gerais de transparência ativa e prestação de contas em formato aberto sobre a arborização urbana nos municípios com população superior a 100.000 (cem mil) habitantes.',
        'Art. 2º Os entes abrangidos publicarão mensalmente, em portal de transparência ativa e formato aberto (CSV e GeoJSON), discriminados por distrito, bairro ou subprefeitura: I — número de mudas efetivamente plantadas no período; II — número de árvores suprimidas ou removidas e respectivo motivo técnico; III — saldo líquido arbóreo acumulado no ano; IV — taxa de sobrevivência verificada por amostragem técnica aos 12 (doze) e 24 (vinte e quatro) meses do plantio.',
        'Art. 3º Os Termos de Compromisso Ambiental (TCAs) e contratos públicos de plantio deverão prever divulgação pública do local de execução e vincular parcela do pagamento final à comprovação de pegamento e manutenção das mudas.',
        'Art. 4º O descumprimento do dever de divulgação ativa sujeita o órgão às regras de controle e acesso à informação previstas na Lei nº 12.527, de 18 de novembro de 2011, sem criação de despesas obrigatórias à União.',
        'Art. 5º Esta Lei entra em vigor após decorridos 18 (dezoito) meses de sua publicação oficial.',
      ],
      url_ecidadania: 'https://www12.senado.leg.br/ecidadania/principalideia',
      fonte_dados_mbc: 'meio_ambiente/plantio-sp.html',
    },
    {
      slug: 'rastreabilidade-fornecedor-final-pncp-emendas-pix',
      titulo: 'Rastreabilidade Obrigatória do Fornecedor Final (CNPJ + Contrato PNCP) em Emendas Pix',
      esfera: 'federal',
      pilar_origem: 'emendas',
      status: 'consulta_aberta',
      ementa:
        'Altera a Lei Complementar nº 210/2024 para tornar obrigatória a vinculação pública e padronizada entre cada Transferência Especial ("Emenda Pix"), o CNPJ do fornecedor privado contratado na ponta e o respectivo número de controle no Portal Nacional de Contratações Públicas (PNCP).',
      resumo_cidadao:
        'Fecha a maior brecha de transparência encontrada no Radar de Emendas do MBC: permite que qualquer morador clique em uma Emenda Pix da sua cidade e veja, em segundos, qual empresa (CNPJ) executou a obra ou serviço e o link direto do contrato no PNCP.',
      justificativa_dados:
        'O cruzamento oficial de 2.205 emendas parlamentares (27 UFs, R$ 13,69 bi) no Radar de Emendas do MBC (fontes CGU, Transferegov e SIAFI) identificou milhares de registros onde a prestação de contas federal para no CNPJ da própria Prefeitura ("órgão executor"), sem vincular publicamente o fornecedor privado contratado nem o contrato correspondente no PNCP. A padronização do campo de vínculo fortalece o cumprimento da ADPF 854/STF e da LC nº 210/2024 sem criar burocracia de convênio.',
      contraponto_equilibrado:
        'Municípios pequenos frequentemente alegam dificuldade técnica de integração entre sistemas contábeis locais, Transferegov e PNCP. Para evitar paralisia administrativa ou bloqueio injusto de obras essenciais, a proposta prevê formulário unificado simplificado no próprio Transferegov, integração automática pelo número do contrato PNCP e regra de transição de 180 dias para cidades com menos de 50 mil habitantes.',
      artigos: [
        'Art. 1º Esta Lei Complementar aperfeiçoa os mecanismos de rastreabilidade bancária e contratual das transferências especiais previstas no art. 166-A da Constituição Federal ("Emendas Pix").',
        'Art. 2º Todo pagamento realizado com recursos de transferência especial a pessoa jurídica de direito privado deverá registrar, no sistema oficial de transparência federal (Transferegov) e em formato aberto (JSON/CSV): I — o código identificador da emenda parlamentar e da conta bancária exclusiva; II — o CNPJ e a razão social do fornecedor final efetivamente pago; III — o número de controle da contratação ou dispensa no Portal Nacional de Contratações Públicas (PNCP), quando aplicável.',
        'Art. 3º A União disponibilizará API pública padronizada e painel simplificado de preenchimento gratuito para municípios com população inferior a 50.000 (cinquenta mil) habitantes, vedada a cobrança de taxas.',
        'Art. 4º A ausência injustificada dos registros previstos no art. 2º após o prazo de prestação de contas será classificada como pendência de transparência ativa, nos termos da Lei nº 12.527/2011 e da Lei Complementar nº 210/2024.',
        'Art. 5º Esta Lei Complementar entra em vigor após decorridos 180 (cento e oitenta) dias de sua publicação oficial.',
      ],
      url_ecidadania: 'https://www12.senado.leg.br/ecidadania/principalideia',
      fonte_dados_mbc: 'emendas/tipos/pix/index.html',
    },
  ];
}

export function construirBancoParticipativo() {
  fs.mkdirSync(PROC_DIR, { recursive: true });
  const manifesto = JSON.parse(fs.readFileSync(path.join(RAW_DIR, 'manifesto_raw.json'), 'utf8'));
  const sugsRaw = JSON.parse(fs.readFileSync(path.join(RAW_DIR, 'sugs_senado.json'), 'utf8'));
  const tseRaw = JSON.parse(fs.readFileSync(path.join(RAW_DIR, 'eleitorado_tse_2026.json'), 'utf8'));

  const shaByFile = new Map(manifesto.arquivos.map((a) => [a.arquivo, a.raw_sha256]));
  const sugsSha = shaByFile.get('sugs_senado.json') || '';
  const tseSha = shaByFile.get('eleitorado_tse_2026.json') || '';

  if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
  const db = new DatabaseSync(DB_PATH);
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));

  const insFonte = db.prepare(
    'INSERT INTO fontes_raw (arquivo, fonte_sistema, fonte_url, coletado_em, raw_sha256) VALUES (?, ?, ?, ?, ?)'
  );
  for (const a of manifesto.arquivos) {
    insFonte.run(a.arquivo, a.fonte_sistema, a.fonte_url, a.coletado_em, a.raw_sha256);
  }

  const insSug = db.prepare(`
    INSERT INTO sugs_senado (
      id_processo, codigo_materia, identificacao, ano, ementa, autoria, ente_identificador,
      situacao_atual, tramitando, virou_proposicao, data_apresentacao, data_situacao_atual,
      data_ultima_atualizacao, dias_na_situacao, relator_nome, relator_partido_uf, tema_cidadao,
      url_ficha_senado, url_documento, fonte_sistema, fonte_url, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const refData = sugsRaw.coletado_em || new Date().toISOString();
  let qtdSugs = 0;
  for (const r of sugsRaw.registros || []) {
    const sit = String(r.situacaoAtual || 'EM ANÁLISE').trim();
    const sitUp = sit.toUpperCase();
    const tram = String(r.tramitando || '').toLowerCase() === 'sim' ? 1 : 0;
    const virou = /TRANSFORMAD|APROVAD|CONVERTID|PROJETO DE LEI/.test(sitUp) ? 1 : 0;
    const ano = Number(String(r.identificacao || '').split('/')[1] || r._ano_coleta || 2026);
    const dataSit = r.dataSituacaoAtual || r.dataApresentacao || '';
    const dias = calcularDiasDesde(dataSit, refData);
    const tema = classificarTemaSug(r.ementa || '', r.indexacao || '');
    const urlFicha = r.codigoMateria
      ? `https://www25.senado.leg.br/web/atividade/materias/-/materia/${r.codigoMateria}`
      : 'https://www12.senado.leg.br/ecidadania/principalideia';

    insSug.run(
      Number(r.id),
      Number(r.codigoMateria || 0),
      String(r.identificacao || `SUG ${r.id}`),
      ano,
      String(r.ementa || '').trim(),
      String(r.autoria || 'Programa e-Cidadania').trim(),
      String(r.enteIdentificador || 'CDH').trim(),
      sit,
      tram,
      virou,
      String(r.dataApresentacao || ''),
      String(dataSit),
      String(r.dataUltimaAtualizacao || ''),
      dias,
      String(r.relator_nome || ''),
      String(r.relator_partido_uf || ''),
      tema,
      urlFicha,
      String(r.urlDocumento || ''),
      sugsRaw.fonte_sistema,
      sugsRaw.fonte_url,
      sugsRaw.coletado_em,
      sugsSha
    );
    qtdSugs += 1;
  }

  const insTse = db.prepare(`
    INSERT INTO eleitorado_tse (
      uf, nome_uf, regiao, eleitores, meta_03_pct, capital, eleitores_capital,
      meta_5_pct_capital, ano_referencia, fonte_sistema, fonte_url, coletado_em, raw_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const u of tseRaw.ufs || []) {
    insTse.run(
      u.uf,
      u.nome_uf,
      u.regiao,
      u.eleitores,
      u.meta_03_pct,
      u.capital,
      u.eleitores_capital,
      u.meta_5_pct_capital,
      tseRaw.ano_referencia,
      tseRaw.fonte_sistema,
      tseRaw.fonte_url,
      tseRaw.coletado_em,
      tseSha
    );
  }

  const insProp = db.prepare(`
    INSERT INTO propostas_mbc (
      slug, titulo, esfera, pilar_origem, status, ementa, resumo_cidadao,
      justificativa_dados, contraponto_equilibrado, artigos_json, url_ecidadania, fonte_dados_mbc
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const propostas = obterPropostasPilotoMbc();
  for (const p of propostas) {
    insProp.run(
      p.slug,
      p.titulo,
      p.esfera,
      p.pilar_origem,
      p.status,
      p.ementa,
      p.resumo_cidadao,
      p.justificativa_dados,
      p.contraponto_equilibrado,
      JSON.stringify(p.artigos),
      p.url_ecidadania,
      p.fonte_dados_mbc
    );
  }

  db.close();
  return { dbPath: DB_PATH, totalSugs: qtdSugs, totalUfs: (tseRaw.ufs || []).length, totalPropostas: propostas.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const r = construirBancoParticipativo();
  console.log(`OK: pl_participativa.sqlite criado (${r.totalSugs} SUGs Senado, ${r.totalUfs} UFs TSE, ${r.totalPropostas} propostas-piloto).`);
}
