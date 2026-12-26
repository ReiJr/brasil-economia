#!/usr/bin/env node
/**
 * Agente 04 — Produtor Editorial Multimídia de Artigos Cidadãos (MBC)
 * Cadência oficial (via Azure Logic App): Segunda, Quarta e Sexta-feira às 08h00 BRT.
 * Produz artigos aprofundados e acessíveis (Schema v2.0.0) em 5 trilhas:
 *   - data_civica (prioridade automática em feriados nacionais e datas históricas)
 *   - economia    (acontecimentos da economia, Banco Central, juros, dívida, emprego)
 *   - protecao    (educação financeira cidadã para proteger o bolso — sem conselho de ativo)
 *   - cidadania   (como fiscalizar e cobrar seus eleitos usando votos, emendas e LAI)
 *   - congresso   (pauta legislativa, PL/PLP/PEC e orçamento na vida real)
 *
 * Cada artigo v2.0.0 inclui:
 *   - 4 seções aprofundadas em linguagem cidadã clara (sem economês/juridiquês)
 *   - destaques_numericos (KPIs oficiais auditados)
 *   - grafico_principal (série/comparação 100% real dos bancos auditados do MBC)
 *   - exemplo_pratico (simulação concreta do cotidiano brasileiro)
 *   - infografico_fluxo (4 etapas ligando Brasília/Economia -> sua vida -> ação no MBC)
 *   - acoes_no_portal (cards clicáveis correlacionados às abas de Economia, Emendas e Congresso)
 *   - roteiro_reels (5 cenas cronometradas para vídeo vertical 9:16 com voz neural PT-BR)
 *
 * Modos:
 *   node escritor/gerar_artigo_diario.mjs                      # Gera edição de hoje (determinístico)
 *   node escritor/gerar_artigo_diario.mjs --com-ia             # Redige com Azure AI Foundry (fallback determinístico)
 *   node escritor/gerar_artigo_diario.mjs --seed-inicial       # Gera acervo inaugural (5 trilhas)
 *   node escritor/gerar_artigo_diario.mjs --data=2026-12-25    # Simula/gera para data específica
 *   node escritor/gerar_artigo_diario.mjs --forcar             # Regera o artigo da data mesmo já existente
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { montarDossies } from './dossie/montar_dossie.mjs';
import { validarArtigo } from './validador_editorial.mjs';
import { obterDataBrasiliaIso, buscarMarcoCivico, proximaDataCivica } from './calendario_civico_br.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'escritor', 'dados', 'artigos_diarios.json');
const PAUTAS_FILE = path.join(ROOT, 'escritor', 'dados', 'pautas_agendadas.json');
const PROMPT_PATH = path.join(ROOT, 'escritor', 'agentes', '04_agente_produtor_multimidia.md');

const NOTA_EDITORIAL_PADRAO =
  'Artigo educativo, consultivo e apartidário do Movimento Brasil Conhece (MBC). Baseado exclusivamente em séries oficiais auditadas (IBGE, BCB, Tesouro Nacional, CGU, Transferegov, PNCP, Câmara e Senado). Não constitui recomendação de investimento nem acusação contra pessoas ou partidos.';

const TRILHAS_META = {
  economia: { label: 'Economia & Seu Bolso', rotacao: 0 },
  protecao: { label: 'Proteção & Educação Financeira', rotacao: 1 },
  cidadania: { label: 'Cidadania Ativa & Cobrança', rotacao: 2 },
  congresso: { label: 'Congresso & Orçamento', rotacao: 3 },
  meio_ambiente: { label: 'Meio Ambiente: Mitos & Verdades', rotacao: 4 },
  data_civica: { label: 'Datas Históricas & Reflexão', rotacao: 5 },
};

const ROTACAO_PADRAO = ['economia', 'protecao', 'cidadania', 'congresso', 'meio_ambiente'];
const REELS_BASE_URL = (process.env.MBC_REELS_BASE_URL || 'https://mbcbrprodvmuizfuh.blob.core.windows.net/reels').replace(/\/+$/, '');
const VOZ_REELS_PADRAO = process.env.MBC_REELS_VOICE || 'pt-BR-ThalitaMultilingualNeural';

function fmtNum(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

function fmtPct(n, dec = 2) {
  if (n === null || n === undefined) return '—';
  return `${Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}%`;
}

function fmtBi(v) {
  const n = Number(v || 0);
  if (n >= 1e9) return `R$ ${(n / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bilhões`;
  if (n >= 1e6) return `R$ ${(n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} milhões`;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

function round2(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

function escolherTrilhaDoDia(dataIso, trilhaForcada = null) {
  if (trilhaForcada && TRILHAS_META[trilhaForcada]) {
    return {
      trilha: trilhaForcada,
      marco: buscarMarcoCivico(dataIso) || (trilhaForcada === 'data_civica' ? proximaDataCivica(dataIso) : null),
    };
  }
  const marco = buscarMarcoCivico(dataIso);
  if (marco) {
    return { trilha: 'data_civica', marco };
  }

  // Cadência inteligente Seg / Qua / Sex:
  // Segunda -> Economia ou Proteção | Quarta -> Congresso ou Cidadania | Sexta -> Rotação equilibrada
  const dt = new Date(`${dataIso}T12:00:00Z`);
  const dow = dt.getUTCDay(); // 1=Seg, 3=Qua, 5=Sex
  const semanaNum = Math.floor(dt.getTime() / (7 * 86400000));
  if (dow === 1) {
    return { trilha: semanaNum % 2 === 0 ? 'economia' : 'protecao', marco: null };
  }
  if (dow === 3) {
    return { trilha: semanaNum % 2 === 0 ? 'congresso' : 'cidadania', marco: null };
  }
  if (dow === 5) {
    const idx = ((semanaNum % ROTACAO_PADRAO.length) + ROTACAO_PADRAO.length) % ROTACAO_PADRAO.length;
    return { trilha: ROTACAO_PADRAO[idx], marco: null };
  }

  const diaNum = Math.floor(dt.getTime() / 86400000);
  const idx = ((diaNum % ROTACAO_PADRAO.length) + ROTACAO_PADRAO.length) % ROTACAO_PADRAO.length;
  return { trilha: ROTACAO_PADRAO[idx], marco: null };
}

function montarMidiaUrls(artigoId) {
  return {
    infografico_rel: `cards/${artigoId}/infografico.jpg`,
    slides_rel: [1, 2, 3, 4].map((n) => `cards/${artigoId}/slide_0${n}.jpg`),
    reel_mp4_url: `${REELS_BASE_URL}/${artigoId}.mp4`,
    reel_poster_rel: `cards/${artigoId}/reel_poster.jpg`,
  };
}

function construirGraficosAuditados(contexto) {
  const { fe, fc, fm } = contexto;
  const serie = Array.isArray(fe.serie_recente) ? fe.serie_recente : [];

  // 1. Economia: Juros Nominais da Dívida vs. Investimento Público (GND 4) e Juro Real (2019–2026*)
  const dadosJuroReal = serie
    .filter((r) => typeof r.juro_real_pct === 'number')
    .slice(-7)
    .map((r, idx, arr) => ({
      label: String(r.periodo),
      valor: round2(r.juro_real_pct),
      destaque: idx === arr.length - 1,
      nota: r.juros_nominais_pct_pib ? `Juros da dívida: ${fmtPct(r.juros_nominais_pct_pib, 1)} PIB` : undefined,
    }));

  // 2. Proteção: Peso do Spread Bancário no Brasil (2019–2025)
  const dadosSpread = serie
    .filter((r) => typeof r.spread_pp === 'number')
    .slice(-7)
    .map((r, idx, arr) => ({
      label: String(r.periodo),
      valor: round2(r.spread_pp),
      destaque: idx === arr.length - 1,
      nota: r.ipca_pct ? `IPCA do ano: ${fmtPct(r.ipca_pct, 1)}` : undefined,
    }));

  // 3. Cidadania: Top 5 Estados em Emendas Rastreadas (R$ milhões)
  const topUfs = Array.isArray(fm.top_ufs) && fm.top_ufs.length >= 2
    ? fm.top_ufs.slice(0, 5).map((u, idx) => ({
        label: `${u.uf} (${u.municipios} mun.)`,
        valor: round2(Number(u.valor_repassado || 0) / 1e6),
        destaque: idx === 0,
        nota: `${fmtNum(u.emendas)} emendas`,
      }))
    : [
        { label: 'Alocado', valor: round2(Number(fm.total_alocado || 0) / 1e9), destaque: true },
        { label: 'Executado', valor: round2(Number(fm.total_executado || 0) / 1e9), destaque: false },
      ];

  // 4. Congresso: Raio-X das Votações e Lacunas na Janela Oficial
  const simbolicas = Math.max(0, Number(fc.total_votacoes || 0) - Number(fc.total_nominais || 0));
  const dadosCongresso = [
    { label: 'Itens de pauta', valor: Number(fc.total_pauta_itens || 0), destaque: false },
    { label: 'Votações totais', valor: Number(fc.total_votacoes || 0), destaque: true },
    { label: 'Votações nominais', valor: Number(fc.total_nominais || 0), destaque: false, nota: 'Com lista individual de votos' },
    { label: 'Votações simbólicas', valor: simbolicas, destaque: false, nota: 'Acordo de lideranças' },
  ].filter((d) => d.valor > 0);

  // 5. Data Cívica: Desocupação no Brasil (2020–2026*) — retrato histórico recente
  const dadosDesocupacao = serie
    .filter((r) => typeof r.desocupacao_pct === 'number')
    .slice(-7)
    .map((r, idx, arr) => ({
      label: String(r.periodo),
      valor: round2(r.desocupacao_pct),
      destaque: idx === arr.length - 1,
      nota: r.rendimento_real_brl ? `Renda média: R$ ${fmtNum(r.rendimento_real_brl)}` : undefined,
    }));

  return { dadosJuroReal, dadosSpread, topUfs, dadosCongresso, dadosDesocupacao };
}

function construirArtigoDeterministico({ dataIso, trilha, marco, contexto }) {
  const { fe, fc, fm, fcr, fontes } = contexto;
  const graficos = construirGraficosAuditados(contexto);

  if (trilha === 'data_civica') {
    const m = marco || proximaDataCivica(dataIso);
    const id = `artigo_data_civica_${dataIso}`;
    const nomeData = m.titulo.split('—')[0].trim();
    return {
      id,
      data: dataIso,
      versao_schema: '2.0.0',
      trilha: 'data_civica',
      trilha_label: TRILHAS_META.data_civica.label,
      titulo: m.titulo,
      subtitulo: `Entenda a história real por trás de ${nomeData}, o que os números oficiais mostram sobre o Brasil hoje e como transformar memória em cidadania prática.`,
      tempo_leitura_min: 5,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      destaques_numericos: [
        { valor: fmtPct(fe.desocupacao_2026_out_pct, 1), rotulo: 'Taxa de desocupação', contexto: 'Menor patamar da série recente (out/2026)', fonte: 'IBGE PNAD' },
        { valor: fmtPct(fe.juro_real_2026_out_pct, 2), rotulo: 'Juro real oficial', contexto: 'Custo do dinheiro acima da inflação', fonte: 'BCB SGS' },
        { valor: fmtNum(fm.total_municipios), rotulo: 'Municípios no Radar', contexto: 'Cidades com emendas rastreadas no MBC', fonte: 'CGU / Transferegov' },
        { valor: fmtNum(fc.total_votacoes), rotulo: 'Votações auditadas', contexto: 'Decisões recentes no Congresso Nacional', fonte: 'Câmara / Senado' },
      ],
      grafico_principal: {
        tipo: 'linha_historica',
        titulo: 'Retrato do trabalho no Brasil: taxa de desocupação (2020–2026*)',
        subtitulo: 'Percentual da força de trabalho desocupada — contexto real para pensar o Brasil de hoje',
        unidade: '%',
        fonte: 'IBGE PNAD Contínua (série auditada MBC 2020–2026*)',
        dados: graficos.dadosDesocupacao,
      },
      secoes: [
        {
          subtitulo: '1. Contexto histórico: por que esta data entrou no calendário do Brasil',
          paragrafos: [
            m.contexto_historico,
            'Muitas vezes um feriado nacional passa apenas como um dia de folga, mas cada marco do calendário brasileiro guarda uma disputa real por direitos, estabilidade da moeda, liberdade de expressão ou construção de instituições que hoje afetam diretamente a vida da sua família.',
          ],
        },
        {
          subtitulo: '2. Da história ao presente: o Brasil nos números oficiais de hoje',
          paragrafos: [
            m.importancia_civica,
            `Olhar para o retrato oficial mais recente ajuda a conectar memória e realidade: a desocupação recuou para ${fmtPct(fe.desocupacao_2026_out_pct, 1)}, enquanto o país ainda enfrenta juros reais elevados (${fmtPct(fe.juro_real_2026_out_pct, 2)}), Dívida Bruta de ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB e a necessidade de acompanhar de perto ${fmtNum(fm.total_emendas)} emendas parlamentares e ${fmtNum(fc.total_votacoes)} votações no Congresso.`,
          ],
        },
        {
          subtitulo: '3. Como Economia, Congresso e sua Cidade se encontram nesta reflexão',
          paragrafos: [
            'As grandes decisões históricas do Brasil sempre passaram por três engrenagens que o Portal MBC coloca lado a lado: como o dinheiro público é arrecadado e gasto (Economia), quais leis são aprovadas em Brasília (Congresso) e como os recursos chegam — ou deixam de chegar — no posto de saúde e na escola do seu bairro (Emendas).',
            'Quando o cidadão entende essas conexões sem depender de boatos ou torcida política, o debate público fica mais maduro, pacífico e eficiente.',
          ],
        },
      ],
      exemplo_pratico: {
        titulo: 'Na prática: 10 minutos de cidadania que fazem diferença no feriado',
        cenario: 'Imagine usar 10 minutos do feriado com a família ou amigos para sair de discussões genéricas e olhar dados reais da sua própria cidade.',
        passos_calculo: [
          'Passo 1: Digite o nome da sua cidade na Busca Global da Home do MBC e veja quanto chegou em emendas federais.',
          'Passo 2: Confira se há lacunas de transparência (obra ou pagamento sem detalhamento) e leia a minuta pronta da Lei de Acesso à Informação (LAI).',
          'Passo 3: Abra o módulo Congresso e veja como deputados e senadores do seu estado votaram nas últimas sessões nominais.',
        ],
        conclusao: 'A história do Brasil não é algo que aconteceu só nos livros: ela é escrita toda semana no orçamento, no Congresso e na fiscalização cidadã.',
      },
      infografico_fluxo: {
        titulo: 'Como a memória histórica vira cidadania ativa hoje',
        etapas: [
          { passo: '1', pilar: 'História', titulo: 'Entender a origem', descricao: `Relembrar por que ${nomeData} moldou direitos e instituições no país.` },
          { passo: '2', pilar: 'Economia', titulo: 'Ler o presente em dados', descricao: `Conferir emprego (${fmtPct(fe.desocupacao_2026_out_pct, 1)}) e juros (${fmtPct(fe.juro_real_2026_out_pct, 2)}) na fonte oficial.` },
          { passo: '3', pilar: 'Congresso & Emendas', titulo: 'Conectar com sua cidade', descricao: `Rastrear votações e recursos em ${fmtNum(fm.total_municipios)} municípios brasileiros.` },
          { passo: '4', pilar: 'Você', titulo: 'Agir com fatos', descricao: 'Compartilhar informação auditada e acompanhar seus representantes o ano inteiro.' },
        ],
      },
      debate_economico: null,
      dica_cidada: {
        titulo: 'Como viver esta data com cidadania ativa',
        passos: [
          'Compartilhe o contexto histórico real desta data com familiares, amigos ou estudantes de forma respeitosa.',
          'Dedique 5 minutos no Portal MBC para consultar sua cidade no Radar de Emendas e explorar o Glossário sem economês.',
          'Transforme a reflexão do feriado em hábito: acompanhe os artigos e dados oficiais toda segunda, quarta e sexta.',
        ],
      },
      acoes_no_portal: [
        { pilar: 'Economia', titulo: 'Linha do Tempo 1989–2026*', descricao: 'Compare emprego, renda, inflação e juros ao longo de quase 4 décadas de história brasileira.', href: '../economia/index.html', cta: 'Explorar Economia' },
        { pilar: 'Emendas', titulo: 'Pesquisar sua Cidade', descricao: `Veja emendas e minutas LAI prontas entre os ${fmtNum(fm.total_municipios)} municípios rastreados.`, href: '../emendas/index.html', cta: 'Abrir Radar de Emendas' },
        { pilar: 'Congresso', titulo: 'Placar de Votações', descricao: 'Acompanhe como os representantes do seu estado votaram recentemente em plenário.', href: '../congresso/index.html', cta: 'Ver Congresso' },
      ],
      roteiro_reels: {
        duracao_alvo_seg: 36,
        voz: VOZ_REELS_PADRAO,
        cenas: [
          {
            id: 'gancho',
            visual: 'capa',
            titulo_tela: nomeData,
            texto_tela: 'Você conhece a história real por trás desta data e o que ela ensina sobre o Brasil de hoje?',
            narracao: `${nomeData}. Você conhece a história real por trás desta data e o que ela ensina sobre o Brasil de hoje?`,
          },
          {
            id: 'grafico',
            visual: 'grafico',
            titulo_tela: 'O Brasil em dados oficiais',
            texto_tela: `Desocupação caiu para ${fmtPct(fe.desocupacao_2026_out_pct, 1)}, enquanto o juro real segue em ${fmtPct(fe.juro_real_2026_out_pct, 2)}.`,
            narracao: `Enquanto celebramos nossa história, os números oficiais mostram avanços como a desocupação em ${fmtPct(fe.desocupacao_2026_out_pct, 1)}, mas também desafios como juros reais de ${fmtPct(fe.juro_real_2026_out_pct, 2)}.`,
          },
          {
            id: 'exemplo',
            visual: 'exemplo',
            titulo_tela: 'História viva na sua cidade',
            texto_tela: 'Economia, votações no Congresso e emendas no seu município caminham juntas.',
            narracao: 'Cidadania não acontece só nos livros ou no dia da eleição: ela acontece quando acompanhamos a economia, o Congresso e os recursos que chegam na nossa cidade.',
          },
          {
            id: 'acao',
            visual: 'fluxo',
            titulo_tela: 'O que você pode fazer em 5 min',
            texto_tela: 'Consulte sua cidade, os votos dos seus eleitos e os dados oficiais de graça.',
            narracao: 'No Portal Movimento Brasil Conhece, você consulta de graça a sua cidade, as emendas e as votações do Congresso com link direto para a fonte oficial.',
          },
          {
            id: 'cta',
            visual: 'cta',
            titulo_tela: 'brasilconhece.com.br',
            texto_tela: 'Leia o artigo completo e siga @brasilconhece · Dados oficiais sem viés.',
            narracao: 'Leia o artigo completo em brasil conhece ponto com ponto br e siga o perfil para mais dados oficiais sem viés.',
          },
        ],
      },
      pergunta_reflexao: m.pergunta_reflexao,
      resumo_whatsapp: `🇧🇷 *Artigo MBC — ${m.titulo}*\n\n📜 ${m.contexto_historico}\n\n📊 Hoje: desocupação em ${fmtPct(fe.desocupacao_2026_out_pct, 1)} e juro real em ${fmtPct(fe.juro_real_2026_out_pct, 2)}.\n\n💡 *Reflexão:* ${m.pergunta_reflexao}\n\nLeia completo com gráfico e vídeo em brasilconhece.com.br`,
      links_mbc: [
        { label: 'Explorar Economia (1989–2026)', href: '../economia/index.html' },
        { label: 'Consultar sua Cidade (Emendas)', href: '../emendas/index.html' },
        { label: 'Acompanhar o Congresso', href: '../congresso/index.html' },
      ],
      midia: montarMidiaUrls(id),
      nota_editorial: NOTA_EDITORIAL_PADRAO,
      fontes_oficiais: fontes,
    };
  }

  if (trilha === 'economia') {
    const id = `artigo_${dataIso}_economia_bc_juros`;
    const spread = fe.spread_credito_2025_pp || 21.0;
    return {
      id,
      data: dataIso,
      versao_schema: '2.0.0',
      trilha: 'economia',
      trilha_label: TRILHAS_META.economia.label,
      titulo: 'Juros de 8,99% do PIB vs. 0,55% em obras: por que a Selic pesa tanto no Brasil?',
      subtitulo: `Entenda sem economês a ligação entre a taxa do Banco Central, a Dívida Bruta (${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB), o dinheiro que sobra para investimentos públicos e o crédito da sua família.`,
      tempo_leitura_min: 6,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      destaques_numericos: [
        { valor: fmtPct(fe.juro_real_2026_out_pct, 2), rotulo: 'Juro real oficial', contexto: 'Taxa básica acima da inflação (out/2026)', fonte: 'BCB SGS' },
        { valor: `${fmtPct(fe.juros_nominais_2026_pct_pib, 2)} PIB`, rotulo: 'Juros da dívida pública', contexto: 'Despesa financeira acumulada em 12m', fonte: 'BCB / Tesouro' },
        { valor: `${fmtPct(fe.gnd4_2026_pct, 2)} PIB`, rotulo: 'Investimento federal (GND 4)', contexto: 'Obras, equipamentos e infraestrutura', fonte: 'Tesouro RTN' },
        { valor: `${fmtPct(fe.dbgg_2026_out_pct, 1)} PIB`, rotulo: 'Dívida Bruta (DBGG)', contexto: 'Total da dívida do setor público', fonte: 'BCB SGS' },
      ],
      grafico_principal: {
        tipo: 'barras_comparativas',
        titulo: 'Evolução do Juro Real no Brasil (2020–2026*)',
        subtitulo: 'Taxa básica descontada a inflação (% ao ano) — de negativa na pandemia a uma das mais altas do mundo',
        unidade: '%',
        fonte: 'Banco Central do Brasil (BCB SGS) e IBGE IPCA · Série auditada MBC',
        dados: graficos.dadosJuroReal,
      },
      secoes: [
        {
          subtitulo: '1. O retrato em números oficiais: o peso dos juros na conta do país',
          paragrafos: [
            `A Selic (taxa básica de juros definida pelo Banco Central) é o ponto de partida de quase todo empréstimo no Brasil — desde o financiamento do governo até o carnê da loja. Nas séries oficiais auditadas do MBC, o juro real (o que sobra acima da inflação) atingiu ${fmtPct(fe.juro_real_2026_out_pct, 2)} em out/2026.`,
            `Esse patamar aparece diretamente nas contas públicas: os juros nominais da dívida somam ${fmtPct(fe.juros_nominais_2026_pct_pib, 2)} do PIB, enquanto o investimento público federal em obras e equipamentos (chamado tecnicamente de GND 4) está em ${fmtPct(fe.gnd4_2026_pct, 2)} do PIB — mais de 16 vezes menor. Com isso, a Dívida Bruta do Governo Geral (DBGG) chegou a ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB, mesmo com resultado primário do Tesouro (receitas menos despesas antes dos juros) em ${fmtPct(fe.primario_rtn_2026_pct_pib, 2)} do PIB.`,
          ],
        },
        {
          subtitulo: '2. Por que isso importa fora de Brasília: o efeito no crédito e no emprego',
          paragrafos: [
            `Quando a taxa básica fica alta por muito tempo e se soma a um spread bancário médio de ${fmtPct(spread, 1).replace('%', ' pontos percentuais')} (a diferença entre o que o banco paga para captar dinheiro e o que cobra no empréstimo), financiar uma casa, um carro ou o capital de giro de uma pequena empresa fica caro.`,
            `Como consequência, o investimento total da economia brasileira — a Formação Bruta de Capital Fixo (FBKF), que mede máquinas, fábricas, tecnologia e construção — segue travado em ${fmtPct(fe.fbkf_2025_pct, 2)} do PIB, abaixo dos 20% a 25% típicos de países que crescem rápido de forma sustentada.`,
          ],
        },
        {
          subtitulo: '3. Onde o Congresso e as Emendas entram nessa conta',
          paragrafos: [
            `A política de juros do Banco Central não vive isolada: ela conversa todos os dias com o orçamento aprovado no Congresso Nacional. Na janela recente auditada pelo MBC, foram ${fmtNum(fc.total_votacoes)} votações no Legislativo, enquanto o Radar acompanha ${fmtBi(fm.total_alocado)} em emendas parlamentares em ${fmtNum(fm.total_municipios)} municípios.`,
            'Quando o governo e o Congresso debatem gastos, renúncias fiscais, emendas ou reformas de produtividade, o mercado reage alterando as expectativas de inflação e o juro futuro — o que volta para o seu bolso no supermercado e no parcelamento.',
          ],
        },
        {
          subtitulo: '4. O que olhar no Estudo 07 (Banco Central 1989–2026) do Portal MBC',
          paragrafos: [
            'Para fugir de respostas fáceis, o Estudo 07 do Simulador MBC compara as 8 fases do Banco Central desde 1989 — do caos da hiperinflação pré-Plano Real até a autonomia operacional atual — e permite testar 4 cenários diferentes de condução monetária e fiscal até 2036, sempre mostrando os argumentos das duas escolas econômicas.',
          ],
        },
      ],
      exemplo_pratico: {
        titulo: 'Na prática: como os juros altos encarecem uma conta simples (exemplo ilustrativo)',
        cenario: 'Imagine um orçamento nacional de R$ 100 (metáfora didática proporcional ao PIB) e uma família financiando um bem essencial.',
        passos_calculo: [
          `Na conta pública proporcional ao PIB: quase R$ ${Number(fe.juros_nominais_2026_pct_pib || 8.99).toFixed(2).replace('.', ',')} saem para juros nominais da dívida, frente a cerca de R$ ${Number(fe.gnd4_2026_pct || 0.55).toFixed(2).replace('.', ',')} em investimentos federais diretos (GND 4).`,
          `No crédito da família (exemplo didático): somando Selic elevada + spread médio de ~${Math.round(spread)} pontos percentuais, uma compra parcelada com juros de 3% ao mês custa mais de 42% a mais em um ano.`,
          'Conclusão prática: juros baixos na marra, sem controlar inflação, corroem o salário no mercado; juros altos demais por anos sufocam o investimento. O equilíbrio exige olhar orçamento e produtividade juntos.',
        ],
        conclusao: 'Entender o mecanismo dos juros ajuda você a proteger seu orçamento doméstico e a cobrar debates mais sérios sobre qualidade do gasto público.',
      },
      infografico_fluxo: {
        titulo: 'Da decisão no Copom e no Congresso até o seu bolso',
        etapas: [
          { passo: '1', pilar: 'Congresso', titulo: 'Orçamento e leis fiscais', descricao: 'Deputados e senadores aprovam despesas, tributos e regras fiscais em Brasília.' },
          { passo: '2', pilar: 'Economia (BC)', titulo: 'Definição da Selic', descricao: `Com inflação e risco em jogo, o juro real está em ${fmtPct(fe.juro_real_2026_out_pct, 2)} ao ano.` },
          { passo: '3', pilar: 'Emendas & Obras', titulo: 'Espaço para investir', descricao: `Juros consomem ${fmtPct(fe.juros_nominais_2026_pct_pib, 2)} do PIB, apertando obras (GND 4 em ${fmtPct(fe.gnd4_2026_pct, 2)}).` },
          { passo: '4', pilar: 'Você', titulo: 'Simular e fiscalizar', descricao: 'Teste cenários até 2036 no MBC e confira votos fiscais dos seus eleitos.' },
        ],
      },
      debate_economico: {
        visao_ortodoxa:
          'Economistas ortodoxos/novo-keynesianos argumentam que, com expectativas de inflação pressionadas e Dívida Bruta em 83,7% do PIB, um Banco Central autônomo precisa manter a Selic firme para evitar que a inflação corroa a renda dos mais pobres; a queda duradoura dos juros exige ajuste fiscal crível que reduza o prêmio de risco.',
        visao_heterodoxa:
          'Economistas heterodoxos/pós-keynesianos apontam que o "Resíduo Brasil" nos juros vai muito além do resultado primário (-0,27% do PIB) e que manter juros reais acima de 9% retroalimenta a própria despesa da dívida (8,99% do PIB), travando obras públicas (GND 4), crédito produtivo e reindustrialização.',
      },
      dica_cidada: {
        titulo: 'O que você pode fazer agora para ir além das manchetes',
        passos: [
          'Abra a aba "Banco Central (1989–2026)" no módulo Economia para ver as 8 gestões do BC sem rótulo partidário.',
          'Teste no Simulador 2027–2036 como a dívida e o PIB reagem quando mudam juros, produtividade e investimento público.',
          'Confira no módulo Congresso quais projetos com impacto fiscal foram votados recentemente e como seu estado votou.',
        ],
      },
      acoes_no_portal: [
        { pilar: 'Economia', titulo: 'Estudo 07 — Banco Central (1989–2026)', descricao: 'Compare Selic, IPCA, Regra de Taylor e 4 modelos monetários até 2036.', href: '../economia/index.html?tab=tab-bc', cta: 'Abrir Estudo 07' },
        { pilar: 'Economia', titulo: 'Simulador Brasil 2027–2036', descricao: 'Mude premissas de juros, meta fiscal e investimento e veja o resultado em tempo real.', href: '../economia/index.html?tab=tab-simulador', cta: 'Testar Simulador' },
        { pilar: 'Congresso', titulo: 'Votações com Impacto Fiscal', descricao: 'Veja os projetos de lei que mexem nas contas públicas e o placar nominal.', href: '../congresso/index.html', cta: 'Ver Votações' },
      ],
      roteiro_reels: {
        duracao_alvo_seg: 38,
        voz: VOZ_REELS_PADRAO,
        cenas: [
          {
            id: 'gancho',
            visual: 'capa',
            titulo_tela: '8,99% vs. 0,55% do PIB',
            texto_tela: 'Por que o Brasil paga 16 vezes mais em juros da dívida do que em obras federais?',
            narracao: 'Você sabia que o Brasil gasta dezesseis vezes mais com juros da dívida pública do que com obras federais?',
          },
          {
            id: 'grafico',
            visual: 'grafico',
            titulo_tela: 'Juro real oficial: 9,18%',
            texto_tela: `Série auditada BCB: juro real em ${fmtPct(fe.juro_real_2026_out_pct, 2)} e Dívida Bruta em ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB.`,
            narracao: `Nos dados oficiais do Banco Central, o juro real chegou a ${fmtPct(fe.juro_real_2026_out_pct, 2)} acima da inflação, e a dívida bruta alcançou ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB.`,
          },
          {
            id: 'exemplo',
            visual: 'exemplo',
            titulo_tela: 'Os dois lados do debate',
            texto_tela: 'Ortodoxos: controlar inflação e contas. Heterodoxos: juro alto trava obra e gera mais dívida.',
            narracao: 'Economistas ortodoxos dizem que o juro alto segura a inflação enquanto falta ajuste fiscal. Já os heterodoxos apontam que esse patamar encarece a própria dívida e trava investimentos.',
          },
          {
            id: 'acao',
            visual: 'fluxo',
            titulo_tela: 'Teste você mesmo até 2036',
            texto_tela: 'Simule juros, dívida e obras no Estudo 07 do Banco Central no Portal MBC.',
            narracao: 'Sem torcida política: no Estudo sete do Portal Movimento Brasil Conhece, você pode simular cenários até dois mil e trinta e seis com dados oficiais.',
          },
          {
            id: 'cta',
            visual: 'cta',
            titulo_tela: 'brasilconhece.com.br',
            texto_tela: 'Artigo completo, gráfico interativo e simulador gratuito · Siga @brasilconhece.',
            narracao: 'Leia o artigo completo e teste o simulador em brasil conhece ponto com ponto br.',
          },
        ],
      },
      pergunta_reflexao:
        'Na sua visão, qual combinação de qualidade do gasto público e estímulo à produtividade seria mais justa para derrubar os juros sem deixar a inflação voltar?',
      resumo_whatsapp: `📈 *Artigo MBC — Juros (8,99% PIB) vs. Obras (0,55% PIB)*\n\nCom juro real em ${fmtPct(fe.juro_real_2026_out_pct, 2)} e DBGG em ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB, mostramos em gráfico real como a Selic conversa com o orçamento e com o crédito da sua casa — ouvindo os dois lados da economia.\n\nLeia completo + vídeo em brasilconhece.com.br`,
      links_mbc: [
        { label: 'Abrir Estudo 07 — Banco Central', href: '../economia/index.html?tab=tab-bc' },
        { label: 'Testar Simulador até 2036', href: '../economia/index.html?tab=tab-simulador' },
        { label: 'Ver Votações Fiscais no Congresso', href: '../congresso/index.html' },
      ],
      midia: montarMidiaUrls(id),
      nota_editorial: NOTA_EDITORIAL_PADRAO,
      fontes_oficiais: fontes,
    };
  }

  if (trilha === 'protecao') {
    const id = `artigo_${dataIso}_protecao_bolso_juros`;
    const spread = fe.spread_credito_2025_pp || 21.0;
    return {
      id,
      data: dataIso,
      versao_schema: '2.0.0',
      trilha: 'protecao',
      trilha_label: TRILHAS_META.protecao.label,
      titulo: 'Spread de 21 pontos percentuais: como proteger o bolso da família no crédito caro',
      subtitulo: `Educação financeira cidadã sem promessas mágicas: entenda com gráfico oficial e exemplos simples como inflação, juros compostos e Custo Efetivo Total (CET) pesam no seu orçamento.`,
      tempo_leitura_min: 5,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      destaques_numericos: [
        { valor: `${fmtPct(spread, 1).replace('%', ' p.p.')}`, rotulo: 'Spread bancário médio', contexto: 'Margem entre captação e empréstimo (crédito livre)', fonte: 'BCB SGS' },
        { valor: fmtPct(fe.juro_real_2026_out_pct, 2), rotulo: 'Juro real oficial', contexto: 'Selic acima da inflação (out/2026)', fonte: 'BCB SGS' },
        { valor: fmtPct(fe.informalidade_ult_pct || 37.5, 1), rotulo: 'Informalidade no trabalho', contexto: 'Famílias sem rede formal de proteção', fonte: 'IBGE PNAD' },
        { valor: '46 termos', rotulo: 'Glossário sem economês', contexto: 'CET, IPCA, Selic e spread explicados no MBC', fonte: 'Portal MBC' },
      ],
      grafico_principal: {
        tipo: 'barras_horizontais',
        titulo: 'Spread bancário médio no Brasil (2019–2025, em pontos percentuais)',
        subtitulo: 'Diferença média entre o custo de captação dos bancos e a taxa cobrada no crédito — um dos maiores do mundo',
        unidade: ' p.p.',
        fonte: 'Banco Central do Brasil (BCB SGS — série auditada MBC)',
        dados: graficos.dadosSpread,
      },
      secoes: [
        {
          subtitulo: '1. O que é spread bancário — e por que o empréstimo no Brasil pesa tanto',
          paragrafos: [
            `Você já reparou que o rendimento de uma aplicação segura costuma ser muito menor do que o juro cobrado quando você precisa pegar dinheiro emprestado? Essa diferença gigante tem nome: spread bancário. Nos dados oficiais do Banco Central acompanhados pelo MBC, o spread médio do Brasil ronda ${fmtPct(spread, 1).replace('%', ' pontos percentuais')}, somado a um juro real básico de ${fmtPct(fe.juro_real_2026_out_pct, 2)}.`,
            'Em linguagem simples: o dinheiro já nasce caro na taxa básica e chega ainda mais caro no balcão por causa de inadimplência, impostos sobre crédito, custos administrativos e concentração bancária. Por isso, entrar no rotativo do cartão ou no cheque especial vira bola de neve rapidamente.',
          ],
        },
        {
          subtitulo: '2. Os 3 escudos práticos para proteger a renda da casa (educação financeira)',
          paragrafos: [
            '1) Mapeie a sua inflação pessoal: o IPCA (Índice Nacional de Preços ao Consumidor Amplo) mede a média do país, mas cada família sente o peso de um jeito — quem gasta mais com alimentos, aluguel e transporte pode sentir uma alta diferente da média. Anotar os 5 maiores gastos fixos do mês revela onde o orçamento está vazando.',
            '2) Exija sempre o CET (Custo Efetivo Total): antes de parcelar um eletrodoméstico, refinanciar dívida ou assinar um empréstimo, pergunte qual é o CET anual. Ele soma juros, tarifas, IOF e seguros embutidos, evitando cair na armadilha da "parcela que cabe no bolso" mas dobra o preço final.',
            `3) Monte um colchão de emergência passo a passo: em um país onde ${fmtPct(fe.informalidade_ult_pct || 37.5, 1)} da força de trabalho está na informalidade, separar um valor mensal — mesmo pequeno no início — para imprevistos médicos ou perda de renda é o que impede a família de recorrer a crédito caro.`,
          ],
        },
        {
          subtitulo: '3. O que a macroeconomia e o Congresso têm a ver com seu orçamento',
          paragrafos: [
            'Cuidar das contas de casa é essencial, mas o cidadão também precisa enxergar o quadro maior: leis sobre teto do rotativo, competição bancária, impostos sobre consumo (Reforma Tributária) e equilíbrio fiscal são votadas no Congresso Nacional e afetam diretamente o preço do crédito e da cesta básica.',
          ],
        },
      ],
      exemplo_pratico: {
        titulo: 'Na prática: a diferença real entre pagar à vista, parcelar ou cair no rotativo (exemplo ilustrativo)',
        cenario: 'Exemplo didático de uma despesa imprevista de R$ 1.000 no orçamento doméstico:',
        passos_calculo: [
          'Com reserva de emergência (ou desconto à vista de 8%): a família paga R$ 920 e não compromete os meses seguintes.',
          'No parcelamento com juros de 3,5% ao mês por 12 meses: a parcela parece pequena (~R$ 103), mas o total pago chega a cerca de R$ 1.242 (+24% a mais).',
          'No crédito rotativo caro (juros acima de 10% ao mês): se não renegociado, R$ 1.000 podem dobrar em poucos meses, virando bola de neve.',
        ],
        conclusao: 'Antes de buscar qualquer aplicação complexa, a maior proteção financeira da família brasileira é fugir de juros compostos contra si mesma e comparar sempre o CET.',
      },
      infografico_fluxo: {
        titulo: 'Do juro em Brasília ao plano de proteção da sua casa',
        etapas: [
          { passo: '1', pilar: 'Economia', titulo: 'Selic + Spread (~21 p.p.)', descricao: 'O crédito livre no Brasil combina juro básico alto e spread elevado.' },
          { passo: '2', pilar: 'Seu Orçamento', titulo: 'Identificar vazamentos', descricao: 'Listar os 5 maiores gastos e ordenar dívidas pelo maior CET anual.' },
          { passo: '3', pilar: 'Escudo Prático', titulo: 'Reserva + Negociação', descricao: 'Quitar a dívida mais cara primeiro e montar colchão líquido de emergência.' },
          { passo: '4', pilar: 'Portal MBC', titulo: 'Aprender e acompanhar', descricao: 'Consultar Juros & Spread, Glossário e leis econômicas no Congresso.' },
        ],
      },
      debate_economico: null,
      dica_cidada: {
        titulo: 'Checklist de proteção financeira para fazer esta semana',
        passos: [
          'Liste todas as dívidas atuais da casa ordenadas pelo maior CET anual, priorizando renegociar ou quitar a mais cara primeiro.',
          'Peça sempre o preço à vista e compare com o total parcelado antes de fechar qualquer compra.',
          'Desconfie de qualquer promessa de lucro fácil ou ganhos fora da realidade oficial — educação financeira começa pela cautela.',
        ],
      },
      acoes_no_portal: [
        { pilar: 'Economia', titulo: 'Painel de Juros & Spread', descricao: 'Entenda de forma visual como o Brasil se compara a outros países no custo do crédito.', href: '../economia/index.html?tab=tab-juros', cta: 'Ver Juros & Spread' },
        { pilar: 'Economia', titulo: 'Glossário sem Economês (46 termos)', descricao: 'Consulte CET, IPCA, Selic, Spread e IOF em linguagem clara e exemplos práticos.', href: '../economia/index.html?tab=tab-glossario', cta: 'Abrir Glossário' },
        { pilar: 'Congresso', titulo: 'Projetos de Economia & Tributos', descricao: 'Acompanhe votações no Congresso que afetam consumo, crédito e renda.', href: '../congresso/index.html', cta: 'Acompanhar Congresso' },
      ],
      roteiro_reels: {
        duracao_alvo_seg: 38,
        voz: VOZ_REELS_PADRAO,
        cenas: [
          {
            id: 'gancho',
            visual: 'capa',
            titulo_tela: 'Por que o crédito é tão caro?',
            texto_tela: 'Com spread de 21 pontos percentuais, 3 regras simples protegem o bolso da sua família.',
            narracao: 'Por que pagar parcelado ou entrar no rotativo vira bola de neve tão rápido no Brasil?',
          },
          {
            id: 'grafico',
            visual: 'grafico',
            titulo_tela: 'Spread médio: ~21 p.p.',
            texto_tela: 'Nos dados do Banco Central, o spread bancário brasileiro segue entre os mais altos do mundo.',
            narracao: 'Segundo dados oficiais do Banco Central, o spread bancário brasileiro gira em torno de vinte e um pontos percentuais, somado a um juro real acima de nove por cento.',
          },
          {
            id: 'exemplo',
            visual: 'exemplo',
            titulo_tela: '3 escudos para sua casa',
            texto_tela: '1) Peça o CET anual · 2) Quite a dívida mais cara · 3) Monte reserva de emergência.',
            narracao: 'Três escudos práticos: peça sempre o Custo Efetivo Total antes de parcelar, ataque primeiro a dívida com juro mais alto e comece sua reserva de emergência, mesmo pequena.',
          },
          {
            id: 'acao',
            visual: 'fluxo',
            titulo_tela: 'Entenda sem economês',
            texto_tela: 'Veja o gráfico de Juros e Spread e o Glossário de 46 termos no Portal MBC.',
            narracao: 'No Portal Movimento Brasil Conhece você entende juros, inflação e spread em linguagem clara, sem promessas milagrosas e cem por cento gratuito.',
          },
          {
            id: 'cta',
            visual: 'cta',
            titulo_tela: 'brasilconhece.com.br',
            texto_tela: 'Salve este Reels e leia o guia completo · @brasilconhece',
            narracao: 'Salve este vídeo para consultar depois e leia o guia completo em brasil conhece ponto com ponto br.',
          },
        ],
      },
      pergunta_reflexao:
        'Qual gasto mensal da sua casa mais subiu nos últimos 12 meses — e que ajuste prático ajudaria a proteger melhor sua renda?',
      resumo_whatsapp: `🛡️ *Artigo MBC — Spread de 21 p.p.: Proteja seu Bolso*\n\nCom gráfico oficial do BCB e exemplo prático, mostramos como fugir da bola de neve dos juros, conferir o CET anual e montar sua reserva de emergência sem fórmulas mágicas.\n\nLeia completo + vídeo em brasilconhece.com.br`,
      links_mbc: [
        { label: 'Entender Juros e Spread (Economia)', href: '../economia/index.html?tab=tab-juros' },
        { label: 'Glossário sem Economês', href: '../economia/index.html?tab=tab-glossario' },
        { label: 'Votações Econômicas (Congresso)', href: '../congresso/index.html' },
      ],
      midia: montarMidiaUrls(id),
      nota_editorial: NOTA_EDITORIAL_PADRAO,
      fontes_oficiais: fontes,
    };
  }

  if (trilha === 'cidadania') {
    const id = `artigo_${dataIso}_cidadania_cobrar_eleitos`;
    return {
      id,
      data: dataIso,
      versao_schema: '2.0.0',
      trilha: 'cidadania',
      trilha_label: TRILHAS_META.cidadania.label,
      titulo: 'Do voto ao bairro: como rastrear emendas e cobrar seus eleitos usando a LAI',
      subtitulo: `Com ${fmtNum(fm.total_emendas)} emendas em ${fmtNum(fm.total_municipios)} cidades e ${fmtNum(fc.total_votos_individuais)} votos nominais auditados no MBC, aprenda passo a passo a fiscalizar com serenidade e fatos.`,
      tempo_leitura_min: 5,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      destaques_numericos: [
        { valor: fmtNum(fm.total_emendas), rotulo: 'Emendas rastreadas', contexto: `Cobrindo ${fmtNum(fm.total_municipios)} municípios nos 27 estados`, fonte: 'CGU / Transferegov' },
        { valor: fmtNum(fm.total_minutas_lai), rotulo: 'Minutas LAI prontas', contexto: 'Pedidos gratuitos prontos para revisar e protocolar', fonte: 'Radar MBC' },
        { valor: fmtNum(fc.total_votos_individuais), rotulo: 'Votos nominais auditados', contexto: `${fmtNum(fcr.total_parlamentares_congresso)} parlamentares no Congresso`, fonte: 'Câmara / Senado' },
        { valor: '20 dias', rotulo: 'Prazo legal da LAI', contexto: 'Prazo oficial de resposta (Lei nº 12.527/2011)', fonte: 'Fala.BR / e-SIC' },
      ],
      grafico_principal: {
        tipo: 'barras_horizontais',
        titulo: 'Estados com maior volume repassado no recorte atual de Emendas (R$ milhões)',
        subtitulo: 'Valores auditados em repasses federais registrados nas bases oficiais CGU e Transferegov',
        unidade: ' R$ mi',
        fonte: 'CGU Portal da Transparência & Transferegov · Radar MBC (27 UFs)',
        dados: graficos.topUfs,
      },
      secoes: [
        {
          subtitulo: '1. Cidadania não termina na urna: por que acompanhar fatos muda o jogo',
          paragrafos: [
            `A democracia funciona muito melhor quando o eleitor acompanha seus representantes com calma, respeito e documento oficial na mão. Hoje o Portal MBC já cruza ${fmtNum(fcr.total_parlamentares_congresso)} parlamentares ativos (deputados federais e senadores), ${fmtNum(fc.total_votos_individuais)} votos nominais auditados e ${fmtNum(fm.total_emendas)} emendas parlamentares espalhadas por ${fmtNum(fm.total_municipios)} municípios — com ${fmtNum(fcr.total_vinculados_radar_emendas)} parlamentares já conectados entre Votos e Emendas.`,
            'Importante: consultar dados públicos não significa acusar ninguém. Significa verificar se o dinheiro previsto virou obra, medicamento ou serviço na ponta — e pedir esclarecimento formal quando a transparência ativa está incompleta.',
          ],
        },
        {
          subtitulo: '2. Os 3 canais oficiais gratuitos que todo cidadão tem direito de usar',
          paragrafos: [
            '1) E-mail institucional do gabinete: todo deputado e senador tem canal público oficial no site da Câmara ou do Senado (com link direto no MBC). Uma mensagem educada citando o número exato de um PL/PEC ou o código de uma emenda tem muito mais peso do que comentários soltos em redes sociais.',
            '2) Lei de Acesso à Informação (LAI — Lei nº 12.527/2011) via Fala.BR ou e-SIC municipal: quando uma prefeitura recebe uma emenda (por exemplo, Transferência Especial / "Emenda Pix") e não publica o contrato ou o extrato dos pagamentos no PNCP (Portal Nacional de Contratações Públicas), qualquer brasileiro pode pedir a informação de graça — e o órgão tem até 20 dias para responder.',
            '3) Câmara de Vereadores e Conselhos Municipais (Saúde, Educação): acompanhar as audiências públicas locais ajuda a checar se o recurso federal empenhado realmente melhorou o atendimento no bairro.',
          ],
        },
        {
          subtitulo: '3. Como o Portal MBC economiza horas de pesquisa para você',
          paragrafos: [
            `Em vez de abrir 6 sites governamentais diferentes, o Radar de Emendas do MBC já destaca automaticamente ${fmtNum(fm.total_lacunas)} lacunas de transparência (como emenda sem execução declarada ou sem fornecedor listado) e monta ${fmtNum(fm.total_minutas_lai)} minutas prontas de pedido LAI para você revisar, copiar e protocolar no Fala.BR.`,
          ],
        },
      ],
      exemplo_pratico: {
        titulo: 'Na prática: como fiscalizar uma emenda na sua cidade em 5 minutos',
        cenario: 'Passo a passo real usando apenas o celular ou computador, sem precisar ser advogado ou contador:',
        passos_calculo: [
          'Passo 1 (1 min): Abra o Radar de Emendas no MBC, filtre pelo seu Estado (UF) e pelo nome do seu Município.',
          'Passo 2 (2 min): Clique em "Inspecionar →" em qualquer emenda da sua cidade para ver valor previsto, empenhado, conta bancária oficial e pagamentos declarados.',
          'Passo 3 (2 min): Se aparecer uma lacuna (ex.: "Sem execução declarada"), clique na aba "Lacunas de Empenho & LAI", copie a minuta pronta com o código exato da emenda e protocole gratuitamente no Fala.BR ou no e-SIC da sua prefeitura.',
        ],
        conclusao: 'Quando o cidadão faz perguntas objetivas com código oficial e prazo legal de 20 dias, a transparência deixa de ser promessa e vira prática.',
      },
      infografico_fluxo: {
        titulo: 'O caminho completo da fiscalização cidadã (zero acusação, 100% fatos)',
        etapas: [
          { passo: '1', pilar: 'Congresso', titulo: 'Conferir o voto', descricao: 'Veja como deputados e senadores do seu estado votaram em plenário.' },
          { passo: '2', pilar: 'Emendas', titulo: 'Rastrear na cidade', descricao: `Filtre seu município entre ${fmtNum(fm.total_municipios)} cidades e clique em Inspecionar.` },
          { passo: '3', pilar: 'Transparência', titulo: 'Checar lacunas', descricao: 'Identifique se falta relatório de execução, contrato no PNCP ou nota fiscal.' },
          { passo: '4', pilar: 'Você (LAI)', titulo: 'Protocolar pedido', descricao: 'Use a minuta pronta do MBC no Fala.BR/e-SIC — resposta em até 20 dias.' },
        ],
      },
      debate_economico: null,
      dica_cidada: {
        titulo: 'Exercite sua cidadania em 5 minutos hoje',
        passos: [
          'Busque o nome da sua cidade ou do deputado em quem você votou na barra de Busca Global da Home do MBC.',
          'Clique em "Inspecionar →" em uma emenda do seu estado para ver o rastro completo de repasses e lacunas.',
          'Confira a aba "Parlamentares (Votos × Emendas)" no Congresso para acessar o perfil oficial e os votos nominais recentes.',
        ],
      },
      acoes_no_portal: [
        { pilar: 'Emendas', titulo: 'Inspecionar Emendas da sua Cidade', descricao: `Filtre entre 27 UFs e ${fmtNum(fm.total_municipios)} municípios e veja cada repasse detalhado.`, href: '../emendas/index.html', cta: 'Abrir Radar de Emendas' },
        { pilar: 'Emendas', titulo: 'Minutas LAI Prontas (Fala.BR)', descricao: `Acesse ${fmtNum(fm.total_minutas_lai)} modelos prontos para pedir transparência gratuitamente.`, href: '../emendas/index.html?tab=tab-lai', cta: 'Ver Minutas LAI' },
        { pilar: 'Congresso', titulo: 'Parlamentares (Votos × Emendas)', descricao: 'Veja os votos nominais e as emendas do representante do seu estado no mesmo lugar.', href: '../congresso/index.html?tab=tab-parlamentares', cta: 'Consultar Parlamentares' },
      ],
      roteiro_reels: {
        duracao_alvo_seg: 37,
        voz: VOZ_REELS_PADRAO,
        cenas: [
          {
            id: 'gancho',
            visual: 'capa',
            titulo_tela: 'Para onde foi o dinheiro?',
            texto_tela: 'Você pode rastrear as emendas da sua cidade e cobrar transparência em 5 minutos — de graça.',
            narracao: 'Você sabe quanto chegou de emendas parlamentares na sua cidade e se esse dinheiro já foi executado?',
          },
          {
            id: 'grafico',
            visual: 'grafico',
            titulo_tela: `${fmtNum(fm.total_emendas)} emendas nos 27 estados`,
            texto_tela: `Radar MBC cobre ${fmtNum(fm.total_municipios)} municípios e traz ${fmtNum(fm.total_minutas_lai)} minutas LAI prontas.`,
            narracao: `O Radar de Emendas do Movimento Brasil Conhece já rastreia ${fmtNum(fm.total_emendas)} emendas em ${fmtNum(fm.total_municipios)} municípios de todos os vinte e sete estados.`,
          },
          {
            id: 'exemplo',
            visual: 'exemplo',
            titulo_tela: '3 passos com a Lei (LAI)',
            texto_tela: '1) Filtre sua cidade · 2) Clique em Inspecionar · 3) Se faltar dado, use a minuta LAI no Fala.BR.',
            narracao: 'É simples: você filtra sua cidade, clica em Inspecionar e, se faltar prestação de contas, copia a minuta pronta da Lei de Acesso à Informação para enviar no Fala ponto B R. O órgão tem vinte dias para responder.',
          },
          {
            id: 'acao',
            visual: 'fluxo',
            titulo_tela: 'Votos + Emendas no mesmo lugar',
            texto_tela: 'Confira também como deputados e senadores do seu estado votaram no Congresso.',
            narracao: 'Sem acusações nem partidarismo: só dados oficiais para você acompanhar votos e emendas com serenidade.',
          },
          {
            id: 'cta',
            visual: 'cta',
            titulo_tela: 'brasilconhece.com.br',
            texto_tela: 'Consulte sua cidade agora · Siga @brasilconhece',
            narracao: 'Consulte a sua cidade agora em brasil conhece ponto com ponto br e compartilhe com quem mora aí.',
          },
        ],
      },
      pergunta_reflexao:
        'Se você pudesse protocolar hoje um único pedido de transparência sobre um serviço ou obra da sua cidade, qual tema escolheria?',
      resumo_whatsapp: `🗳️ *Artigo MBC — Rastreie Emendas da sua Cidade em 5 min*\n\n1️⃣ Filtre sua cidade entre ${fmtNum(fm.total_municipios)} municípios\n2️⃣ Clique em "Inspecionar" para ver o rastro\n3️⃣ Se faltar transparência, use uma das ${fmtNum(fm.total_minutas_lai)} minutas LAI prontas (prazo de 20 dias)\n\nLeia completo + vídeo em brasilconhece.com.br`,
      links_mbc: [
        { label: 'Inspecionar Emendas da sua Cidade', href: '../emendas/index.html' },
        { label: 'Lacunas & Minutas LAI (Emendas)', href: '../emendas/index.html?tab=tab-lai' },
        { label: 'Parlamentares (Votos × Emendas)', href: '../congresso/index.html?tab=tab-parlamentares' },
      ],
      midia: montarMidiaUrls(id),
      nota_editorial: NOTA_EDITORIAL_PADRAO,
      fontes_oficiais: fontes,
    };
  }

  if (trilha === 'meio_ambiente') {
    const id = `artigo_${dataIso}_meio_ambiente_mitos_verdades`;
    const ambPath = path.join(ROOT, 'meio_ambiente', 'dados', 'processed', 'conteudo_ambiental.json');
    const amb = fs.existsSync(ambPath) ? JSON.parse(fs.readFileSync(ambPath, 'utf8')) : null;
    const kpis = amb?.resumo?.kpis_destaque || {
      agua_irrigacao_pct: 50.5,
      agua_perdas_rede_pct: 39.5,
      esgoto_tratado_pct: 52.2,
      gee_uso_terra_agro_pct: 74.0,
      reciclagem_secos_pct: 8.7,
      lixoes_inadequado_pct: 40.3,
      ibama_prescricao_bi: 1.65,
      ibama_efetivo_pct: 52.0,
    };
    const fontesAmb = (amb?.fontes_oficiais || []).slice(0, 4).map((f) => ({
      sistema: f.fonte_sistema,
      descricao: `${f.orgao_publicador} — ${f.titulo_base}`,
      url: f.fonte_url,
      raw_sha256: f.raw_sha256,
    }));
    return {
      id,
      data: dataIso,
      versao_schema: '2.0.0',
      trilha: 'meio_ambiente',
      trilha_label: TRILHAS_META.meio_ambiente.label,
      titulo: 'Além do banho curto: o que os dados oficiais revelam sobre água, clima e responsabilidade ambiental',
      subtitulo:
        'Ações individuais importam na cultura, mas a escala real da crise ambiental exige cobrar grandes vetores produtivos e o dever constitucional do Estado (Art. 225 CF/88).',
      tempo_leitura_min: 5,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      destaques_numericos: [
        { valor: `${fmtPct(kpis.agua_irrigacao_pct, 1)}`, rotulo: 'Água na irrigação', contexto: 'Retirada total no Brasil (ANA)', fonte: 'ANA Conjuntura' },
        { valor: `${fmtPct(kpis.agua_perdas_rede_pct, 1)}`, rotulo: 'Água perdida na rede', contexto: 'Vazamentos antes da torneira (SINISA)', fonte: 'SINISA/SNIS' },
        { valor: `${fmtPct(kpis.gee_uso_terra_agro_pct, 1)}`, rotulo: 'Emissões: terra + agro', contexto: '46% uso da terra + 28% agro (SEEG 12)', fonte: 'SEEG / OC' },
        { valor: `R$ ${Number(kpis.ibama_prescricao_bi).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} bi`, rotulo: 'Multas prescritas', contexto: '2020–2024 com ~52% efetivo IBAMA', fonte: 'IBAMA / TI' },
      ],
      grafico_principal: {
        tipo: 'barras_horizontais',
        titulo: 'Emissões brutas de gases de efeito estufa no Brasil por setor (%)',
        subtitulo: 'SEEG Coleção 12 (ano-base 2023): 74% concentrados em desmatamento/uso da terra e agropecuária',
        unidade: '%',
        fonte: 'SEEG / Observatório do Clima (metodologia IPCC/MCTI — série auditada MBC)',
        dados: [
          { label: 'Desmatamento / Uso da Terra', valor: 46.0 },
          { label: 'Agropecuária', valor: 28.0 },
          { label: 'Energia (Transp. & Ind.)', valor: 18.0 },
          { label: 'Resíduos (Esgoto & Lixo)', valor: 4.0 },
          { label: 'Processos Industriais', valor: 4.0 },
        ],
      },
      secoes: [
        {
          subtitulo: '1. Por que o debate ambiental costuma culpar apenas o cidadão — e o que os números oficiais mostram',
          paragrafos: [
            `Durante décadas, campanhas educativas focaram quase exclusivamente em hábitos domésticos como fechar a torneira ao escovar os dentes ou lavar embalagens. Esses hábitos continuam úteis para educar e economizar em casa, mas escondem a escala real do problema: segundo a ANA, a irrigação retira ${fmtPct(kpis.agua_irrigacao_pct, 1)} da água do Brasil e os setores produtivos somam 74,6%, enquanto ${fmtPct(kpis.agua_perdas_rede_pct, 1)} da água tratada nas cidades se perde na própria rede de distribuição.`,
            `No clima, o retrato oficial do SEEG 12 é igualmente direto: ${fmtPct(kpis.gee_uso_terra_agro_pct, 1)} das emissões brutas brasileiras vêm de Mudança de Uso da Terra/Desmatamento (46%) e Agropecuária (28%). Nos resíduos, apenas ${fmtPct(kpis.reciclagem_secos_pct, 1)} dos secos vão à reciclagem (65% graças a catadores informais) e ${fmtPct(kpis.lixoes_inadequado_pct, 1)} do lixo ainda termina em cerca de 3 mil lixões.`,
          ],
        },
        {
          subtitulo: '2. Responsabilidade de grandes cadeias econômicas e dever constitucional do Estado',
          paragrafos: [
            'A Política Nacional de Resíduos Sólidos (Lei nº 12.305/2010) obriga grandes fabricantes e embaladores à logística reversa, e o Marco Legal do Saneamento (Lei nº 14.026/2020) fixa metas de 90% de esgoto tratado (hoje 52,2%) e limite de 25% de perdas de água até 2033.',
            `Quando o Estado opera o IBAMA com apenas ${fmtPct(kpis.ibama_efetivo_pct, 0)} dos cargos previstos em lei e deixa prescrever R$ ${Number(kpis.ibama_prescricao_bi).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} bilhão em multas (2020–2024), a omissão institucional reduz o incentivo ao cumprimento da lei e penaliza inclusive produtores e empresas que atuam dentro das regras.`,
          ],
        },
        {
          subtitulo: '3. O equilíbrio técnico: produção legal, transição justa e o seu direito de cobrar',
          paragrafos: [
            'Proteger o meio ambiente não significa opor sociedade e economia: o desmatamento no Cerrado (7.235 km² no PRODES 2025) ameaça diretamente o regime de chuvas que sustenta a agricultura irrigada e a geração elétrica do país. Por outro lado, produtores e municípios pequenos precisam de assistência técnica, crédito verde e regras previsíveis para cumprir metas sem travar investimentos legítimos.',
            'Para o cidadão, o maior salto de impacto é somar bons hábitos cotidianos com cobrança cívica informada — usando o Art. 225 da Constituição, a Lei de Acesso à Informação (LAI), ouvidorias e o acompanhamento de votações no Congresso.',
          ],
        },
      ],
      exemplo_pratico: {
        titulo: 'Na prática: 3 minutos para sair da culpa individual e exercer seu direito constitucional',
        cenario: 'Veja como transformar indignação ambiental em cobrança objetiva baseada em dados oficiais:',
        passos_calculo: [
          'Passo 1: Abra o novo pilar Meio Ambiente do Portal MBC e filtre os cards de Mitos e Verdades por Água, Clima, Lixo ou Fiscalização.',
          'Passo 2: Na aba "Como Cobrar & LAI", copie uma minuta pronta (Saneamento, Logística Reversa ou IBAMA) e protocole gratuitamente no Fala.BR ou e-SIC da sua prefeitura.',
          'Passo 3: Confira a aba "Congresso & Ambiente" para ver projetos ambientais reais e cobrar os representantes do seu estado.',
        ],
        conclusao: 'Um pedido de LAI ou uma cobrança coletiva baseada em dados oficiais gera muito mais transformação estrutural do que agir isolado.',
      },
      infografico_fluxo: {
        titulo: 'Do Mito Individual à Cobrança Estrutural no Portal MBC',
        etapas: [
          { passo: '1', pilar: 'Dados Oficiais', titulo: 'Ver a Escala Real', descricao: 'Comparar hábitos domésticos com água (ANA), clima (SEEG) e lixo (ABREMA).' },
          { passo: '2', pilar: 'Vetores', titulo: 'Empresas & Estado', descricao: 'Identificar obrigações legais (PNRS, Marco do Saneamento, Art. 225 CF/88).' },
          { passo: '3', pilar: 'LAI & Controle', titulo: 'Protocolar Cobrança', descricao: 'Enviar minuta LAI no Fala.BR/e-SIC e acionar ouvidorias oficiais.' },
          { passo: '4', pilar: 'Congresso', titulo: 'Fiscalizar Leis & Verba', descricao: 'Acompanhar votos ambientais e orçamento público no Portal MBC.' },
        ],
      },
      dica_cidada: {
        titulo: 'O que você pode fazer hoje além de economizar em casa',
        passos: [
          'Baixe ou copie uma minuta de Lei de Acesso à Informação (LAI) sobre perdas de água, esgoto tratado ou encerramento de lixões na sua cidade.',
          'Verifique a consulta pública de áreas embargadas do IBAMA e cobre transparência de rastreabilidade das grandes marcas.',
          'Acompanhe no Portal MBC as votações ambientais na Câmara e no Senado e pergunte ao seu parlamentar qual é a posição dele.',
        ],
      },
      acoes_no_portal: [
        { pilar: 'Meio Ambiente', titulo: 'Mitos & Verdades com Dados Oficiais', descricao: 'Explore 8 cards auditados comparando ação individual, grandes setores e dever do Estado.', href: '../meio_ambiente/index.html', cta: 'Abrir Meio Ambiente' },
        { pilar: 'Meio Ambiente', titulo: 'Minutas LAI & Canais de Cobrança', descricao: 'Copie modelos respeitosos e fundamentados em lei para Fala.BR, IBAMA e MPF.', href: '../meio_ambiente/index.html?tab=tab-cobrar', cta: 'Como Cobrar' },
        { pilar: 'Congresso', titulo: 'Pautas Ambientais no Congresso', descricao: 'Veja proposições reais e votos nominais cruzados com o banco legislativo.', href: '../meio_ambiente/index.html?tab=tab-congresso', cta: 'Ver Congresso' },
      ],
      roteiro_reels: {
        duracao_alvo_seg: 38,
        voz: VOZ_REELS_PADRAO,
        cenas: [
          {
            id: 'gancho',
            visual: 'capa',
            titulo_tela: 'Só fechar a torneira resolve?',
            texto_tela: 'Os dados oficiais mostram quem realmente concentra água, emissões e lixo no Brasil.',
            narracao: 'Você já ouviu que a crise ambiental depende só do seu banho curto? Os dados oficiais contam outra história.',
          },
          {
            id: 'grafico',
            visual: 'grafico',
            titulo_tela: '74% das emissões: terra e agro',
            texto_tela: 'SEEG 12: 46% desmatamento + 28% agropecuária. Na água: 50,5% irrigação e 39,5% perdidos na rede.',
            narracao: 'No clima, setenta e quatro por cento das emissões brutas vêm de desmatamento e agropecuária. Na água, metade vai para irrigação e quase quarenta por cento da água tratada vaza na rede.',
          },
          {
            id: 'exemplo',
            visual: 'exemplo',
            titulo_tela: 'Omissão que custa caro',
            texto_tela: '47,8% do esgoto sem tratamento · 40,3% do lixo em lixões · R$ 1,65 bi em multas prescritas.',
            narracao: 'Quase metade do esgoto segue sem tratamento, quarenta por cento do lixo ainda vai para lixões e mais de um bilhão e meio em multas ambientais prescreveu.',
          },
          {
            id: 'acao',
            visual: 'fluxo',
            titulo_tela: 'Seu direito constitucional (Art. 225)',
            texto_tela: 'Cobre empresas (logística reversa) e o Estado (LAI, saneamento, fiscalização e votos).',
            narracao: 'Bons hábitos importam, mas o maior poder do cidadão é cobrar empresas e o Estado usando a Lei de Acesso à Informação e fiscalizando o Congresso.',
          },
          {
            id: 'cta',
            visual: 'cta',
            titulo_tela: 'brasilconhece.com.br',
            texto_tela: 'Explore o novo Pilar Meio Ambiente: Mitos, Verdades e minutas LAI · @brasilconhece',
            narracao: 'Acesse o novo pilar Meio Ambiente em brasil conhece ponto com ponto br.',
          },
        ],
      },
      pergunta_reflexao:
        'Na sua cidade, qual é hoje a cobrança ambiental mais urgente junto à prefeitura ou às grandes empresas: tratamento de esgoto, vazamentos de água, coleta seletiva ou fiscalização?',
      resumo_whatsapp: `🌿 *Novo Pilar MBC — Meio Ambiente: Mitos, Verdades & Direito de Cobrar*\n\nDados oficiais (ANA, SEEG, INPE, SINISA, IBAMA): 50,5% da água vai para irrigação, 39,5% vaza na rede urbana, 74% das emissões brutas vêm de uso da terra e agro, e R$ 1,65 bi em multas prescreveu.\n\nVeja os 8 cards auditados e copie minutas prontas de LAI em brasilconhece.com.br`,
      links_mbc: [
        { label: 'Explorar Mitos & Verdades (Meio Ambiente)', href: '../meio_ambiente/index.html' },
        { label: 'Copiar Minutas LAI Ambientais', href: '../meio_ambiente/index.html?tab=tab-cobrar' },
        { label: 'Ver Pautas no Congresso', href: '../congresso/index.html' },
      ],
      midia: montarMidiaUrls(id),
      nota_editorial:
        'Artigo educativo, consultivo e apartidário do Movimento Brasil Conhece (MBC), auditado sob o Protocolo Ambiental (meio_ambiente/PROTOCOLO_AMBIENTAL.md). Baseado exclusivamente em fontes oficiais (ANA, SINISA/SNIS, SEEG/MCTI, INPE PRODES, ABREMA e IBAMA), sem acusações pessoais ou partidárias.',
      fontes_oficiais: fontesAmb.length > 0 ? fontesAmb : fontes,
    };
  }

  // trilha === 'congresso'
  const id = `artigo_${dataIso}_congresso_pl_plp_pec`;
  return {
    id,
    data: dataIso,
    versao_schema: '2.0.0',
    trilha: 'congresso',
    trilha_label: TRILHAS_META.congresso.label,
    titulo: 'PL, PLP, PEC e Voto Simbólico: como ler o que o Congresso aprova sem juridiquês',
    subtitulo: `Na janela oficial (${fc.periodo_inicio} a ${fc.periodo_fim}), o MBC auditou ${fmtNum(fc.total_votacoes)} votações (${fmtNum(fc.total_nominais)} nominais). Veja em gráfico como cada decisão chega no orçamento e nos juros.`,
    tempo_leitura_min: 5,
    status: 'editorial_deterministico',
    origem_redacao: 'sintese_deterministica',
    destaques_numericos: [
      { valor: fmtNum(fc.total_votacoes), rotulo: 'Votações na janela', contexto: `${fc.periodo_inicio} a ${fc.periodo_fim}`, fonte: 'Câmara / Senado' },
      { valor: fmtNum(fc.total_nominais), rotulo: 'Votações nominais', contexto: 'Com lista individual de quem votou Sim/Não', fonte: 'Câmara / Senado' },
      { valor: fmtNum(fc.total_votos_individuais), rotulo: 'Votos nominais auditados', contexto: 'Registrados e pesquisáveis no Portal MBC', fonte: 'Câmara API v2' },
      { valor: fmtBi(fm.total_alocado), rotulo: 'Emendas acompanhadas', contexto: `${fmtPct(fm.taxa_execucao_pct, 1)} executados no Radar MBC`, fonte: 'CGU / Transferegov' },
    ],
    grafico_principal: {
      tipo: 'barras_horizontais',
      titulo: `Raio-X do Congresso na janela auditada (${fc.periodo_inicio} a ${fc.periodo_fim})`,
      subtitulo: 'Comparativo entre itens de pauta, votações totais, votações nominais (voto aberto individual) e simbólicas',
      unidade: ' registros',
      fonte: 'Câmara dos Deputados (API v2) & Senado Dados Abertos · MBC',
      dados: graficos.dadosCongresso,
    },
    secoes: [
      {
        subtitulo: '1. Decifrando PL, PLP e PEC em 1 minuto — sem juridiquês',
        paragrafos: [
          `Quando o noticiário fala que o Congresso aprovou um projeto, a sigla na frente do número diz exatamente o tamanho da mudança e quantos votos são exigidos:`,
          '• PL (Projeto de Lei Ordinária): muda regras do cotidiano (trânsito, consumidor, serviços) e passa com maioria simples de quem está presente no plenário. • PLP (Projeto de Lei Complementar): regulamenta temas estruturais previstos na Constituição, como Reforma Tributária e Arcabouço Fiscal, exigindo maioria absoluta (mínimo de 257 deputados e 41 senadores). • PEC (Proposta de Emenda à Constituição): altera a própria Constituição e exige 3/5 dos votos em dois turnos nas duas Casas (308 deputados e 49 senadores).',
        ],
      },
      {
        subtitulo: '2. Votação nominal vs. votação simbólica: por que essa diferença importa',
        paragrafos: [
          `Na janela oficial de ${fc.periodo_inicio} a ${fc.periodo_fim}, o MBC auditou ${fmtNum(fc.total_votacoes)} votações no Congresso, sendo ${fmtNum(fc.total_nominais)} nominais (onde aparece o nome de cada parlamentar e se votou Sim, Não, Abstenção ou Obstrução — somando ${fmtNum(fc.total_votos_individuais)} registros individuais).`,
          'Já na votação simbólica, o presidente da sessão pergunta quem concorda e aprova por acordo de lideranças, sem registrar o painel individual de votos. Saber diferenciar as duas evita cair em desinformação e mostra quando faz sentido cobrar transparência nominal.',
        ],
      },
      {
        subtitulo: '3. Onde o plenário encosta na Economia e nas Emendas da sua cidade',
        paragrafos: [
          `Além de votar leis nacionais, o Congresso aprova a Lei Orçamentária Anual e indica emendas para estados e municípios — hoje o Radar MBC acompanha ${fmtBi(fm.total_alocado)} alocados em ${fmtNum(fm.total_emendas)} emendas (${fmtPct(fm.taxa_execucao_pct, 1)} já executados). Enquanto isso, a Dívida Bruta está em ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB e o juro real em ${fmtPct(fe.juro_real_2026_out_pct, 2)}.`,
          'Por isso o MBC liga os três pilares: o que é votado no Congresso influencia as contas públicas, os juros do país e os recursos que chegam na ponta.',
        ],
      },
    ],
    exemplo_pratico: {
      titulo: 'Na prática: como conferir em 3 minutos o que realmente foi votado esta semana',
      cenario: 'Em vez de tentar ler centenas de requerimentos processuais que confundem qualquer pessoa, filtre o essencial:',
      passos_calculo: [
        'Passo 1: Abra o pilar Congresso no MBC e deixe marcado "Ocultar requerimentos/destaques" para enxergar primeiro as votações de mérito (o texto principal da lei).',
        'Passo 2: Filtre pelo tema que mais afeta sua vida (Economia, Saúde, Educação ou Infraestrutura) e clique em qualquer proposição para ver o placar Sim × Não.',
        'Passo 3: Clique na aba "Parlamentares (Votos × Emendas)" e procure pelo nome de quem representa o seu estado para conferir votos nominais e emendas lado a lado.',
      ],
      conclusao: 'Acompanhar o Congresso não exige formação em Direito — exige filtros claros, fonte oficial e foco nas decisões de mérito.',
    },
    infografico_fluxo: {
      titulo: 'Como uma votação em Brasília se conecta com o resto do Portal MBC',
      etapas: [
        { passo: '1', pilar: 'Congresso', titulo: 'Pauta & Mérito', descricao: 'Distinguir PL, PLP, PEC e separar votação principal de requerimentos.' },
        { passo: '2', pilar: 'Economia', titulo: 'Impacto Fiscal', descricao: `Avaliar reflexos sobre DBGG (${fmtPct(fe.dbgg_2026_out_pct, 1)} PIB), inflação e juros.` },
        { passo: '3', pilar: 'Emendas', titulo: 'Execução na Ponta', descricao: `Conferir como ${fmtBi(fm.total_alocado)} em emendas chegam aos municípios.` },
        { passo: '4', pilar: 'Você', titulo: 'Cobrar com fatos', descricao: 'Consultar votos nominais e enviar perguntas respeitosas aos gabinetes.' },
      ],
    },
    debate_economico: {
      visao_ortodoxa:
        'A análise ortodoxa destaca que cumprir rigorosamente o Art. 113 do ADCT (estimativa prévia de impacto orçamentário antes de aprovar gastos ou renúncias fiscais) é vital para dar previsibilidade, segurar a Dívida Bruta e abrir espaço para queda sustentável dos juros.',
      visao_heterodoxa:
        'A análise heterodoxa argumenta que o mérito de uma lei no Congresso deve ser medido também pelo retorno social e produtivo — como acesso a saúde, educação e infraestrutura — e não apenas pela restrição contábil de curto prazo.',
    },
    dica_cidada: {
      titulo: 'Como acompanhar a pauta da semana sem se perder',
      passos: [
        'No pilar Congresso do MBC, mantenha marcado "Ocultar requerimentos/destaques" para focar primeiro nas votações de mérito.',
        'Use o filtro temático (Economia, Saúde, Educação ou Infraestrutura) para encontrar rapidamente o que importa para sua família.',
        'Sempre verifique se a votação foi nominal (lista individual de votos) ou simbólica (acordo de lideranças) antes de compartilhar qualquer notícia.',
      ],
    },
    acoes_no_portal: [
      { pilar: 'Congresso', titulo: 'Placar & Votações de Mérito', descricao: `Explore as ${fmtNum(fc.total_votacoes)} votações auditadas com filtro por tema e casa legislativa.`, href: '../congresso/index.html', cta: 'Abrir Congresso' },
      { pilar: 'Congresso', titulo: 'Glossário Legislativo (17 termos)', descricao: 'Entenda PL, PLP, PEC, destaque, obstrução e votação simbólica em segundos.', href: '../congresso/index.html?tab=tab-glossario', cta: 'Ver Glossário' },
      { pilar: 'Emendas', titulo: 'Cruzamento com Emendas', descricao: 'Veja como o orçamento aprovado se traduz em repasses nos 27 estados.', href: '../emendas/index.html', cta: 'Abrir Emendas' },
    ],
    roteiro_reels: {
      duracao_alvo_seg: 37,
      voz: VOZ_REELS_PADRAO,
      cenas: [
        {
          id: 'gancho',
          visual: 'capa',
          titulo_tela: 'PL, PLP ou PEC?',
          texto_tela: 'Entenda em 35 segundos o que muda em cada sigla que o Congresso vota — sem juridiquês.',
          narracao: 'P L, P L P, P E C e votação simbólica. Você sabe o que cada sigla muda de verdade quando o Congresso vota?',
        },
        {
          id: 'grafico',
          visual: 'grafico',
          titulo_tela: `${fmtNum(fc.total_votacoes)} votações auditadas`,
          texto_tela: `${fmtNum(fc.total_nominais)} foram nominais (voto individual aberto) e o restante simbólicas.`,
          narracao: `Na janela oficial auditada pelo portal, foram ${fmtNum(fc.total_votacoes)} votações no Congresso, sendo ${fmtNum(fc.total_nominais)} nominais, onde aparece o voto de cada parlamentar.`,
        },
        {
          id: 'exemplo',
          visual: 'exemplo',
          titulo_tela: 'Peso de cada projeto',
          texto_tela: 'PL: maioria simples · PLP: maioria absoluta (257) · PEC: 3/5 em 2 turnos (308).',
          narracao: 'Projeto de Lei passa por maioria simples. Lei Complementar exige maioria absoluta, como a Reforma Tributária. Já uma P E C muda a Constituição e precisa de três quintos em dois turnos.',
        },
        {
          id: 'acao',
          visual: 'fluxo',
          titulo_tela: 'Filtre em 1 clique no MBC',
          texto_tela: 'Oculte requerimentos, veja votações por tema e cruze com as emendas do seu estado.',
          narracao: 'No Movimento Brasil Conhece você filtra direto as votações principais por tema e vê como o representante do seu estado votou.',
        },
        {
          id: 'cta',
          visual: 'cta',
          titulo_tela: 'brasilconhece.com.br',
          texto_tela: 'Leia o guia completo e explore o Congresso · Siga @brasilconhece',
          narracao: 'Confira o placar completo e o glossário sem juridiquês em brasil conhece ponto com ponto br.',
        },
      ],
    },
    pergunta_reflexao:
      'Você acha que votações de projetos com impacto no orçamento público deveriam ter sempre registro nominal individual e estimativa fiscal pública?',
    resumo_whatsapp: `🏛️ *Artigo MBC — PL, PLP, PEC e Voto Simbólico sem Juridiquês*\n\nAuditamos ${fmtNum(fc.total_votacoes)} votações (${fmtNum(fc.total_nominais)} nominais) no Congresso. Veja no gráfico a diferença de cada votação e como consultar seu deputado em 3 minutos.\n\nLeia completo + vídeo em brasilconhece.com.br`,
    links_mbc: [
      { label: 'Ver Placar & Votações', href: '../congresso/index.html' },
      { label: 'Glossário Legislativo (17 termos)', href: '../congresso/index.html?tab=tab-glossario' },
      { label: 'Radar de Emendas (27 UFs)', href: '../emendas/index.html' },
    ],
    midia: montarMidiaUrls(id),
    nota_editorial: NOTA_EDITORIAL_PADRAO,
    fontes_oficiais: fontes,
  };
}

async function redigirArtigoComAzureAiFoundry({ dataIso, trilha, marco, contexto, artigoBase }) {
  const endpoint = process.env.AZURE_AI_ENDPOINT;
  const apiKey = process.env.AZURE_AI_API_KEY;
  const deployment = process.env.AZURE_AI_DEPLOYMENT || 'gpt-4.1-mini';

  if (!endpoint || !apiKey) {
    throw new Error('AZURE_AI_ENDPOINT ou AZURE_AI_API_KEY não configurados.');
  }

  const systemPrompt = fs.readFileSync(PROMPT_PATH, 'utf8');
  const url = `${endpoint.replace(/\/$/, '')}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=2024-10-21`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      temperature: 0.4,
      max_tokens: 4000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Produza a edição multimídia v2.0.0 do dia ${dataIso} para a trilha "${trilha}" (${TRILHAS_META[trilha].label}).
OBJETIVO EDITORIAL:
- Escreva um artigo MAIS APROFUNDADO (3 a 4 seções ricas em contexto, causa e efeito e cruzamento entre Economia, Emendas e Congresso), mas mantendo linguagem extremamente clara, humana e acessível para qualquer brasileiro (explique siglas no primeiro uso).
- Use EXCLUSIVAMENTE os fatos numéricos do contexto oficial abaixo (zero números inventados; quando usar valores didáticos em exemplo_pratico, deixe explícito que é exemplo ilustrativo).
- Crie um roteiro_reels envolvente (5 cenas de 30–42 segundos no total) pronto para locução natural em voz neural feminina brasileira.
- Mantenha rigorosamente o schema JSON v2.0.0 do artigo base e retorne apenas JSON válido.

MARCO CÍVICO DO DIA (se houver): ${JSON.stringify(marco)}
CONTEXTO FACTUAL OFICIAL: ${JSON.stringify({
  fe: contexto.fe,
  fc: {
    periodo_inicio: contexto.fc.periodo_inicio,
    periodo_fim: contexto.fc.periodo_fim,
    total_votacoes: contexto.fc.total_votacoes,
    total_nominais: contexto.fc.total_nominais,
    total_votos_individuais: contexto.fc.total_votos_individuais,
    total_pauta_itens: contexto.fc.total_pauta_itens,
  },
  fm: contexto.fm,
  fcr: {
    total_parlamentares_congresso: contexto.fcr.total_parlamentares_congresso,
    total_vinculados_radar_emendas: contexto.fcr.total_vinculados_radar_emendas,
  },
})}
SCHEMA E ARTIGO BASE DE REFERÊNCIA (use os dados reais de grafico_principal): ${JSON.stringify(artigoBase)}`,
        },
      ],
    }),
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`Azure AI Foundry HTTP ${resp.status}: ${body.slice(0, 220)}`);
  }

  const json = await resp.json();
  const parsed = JSON.parse(json.choices?.[0]?.message?.content || '{}');
  parsed.id = artigoBase.id;
  parsed.data = dataIso;
  parsed.versao_schema = '2.0.0';
  parsed.trilha = trilha;
  parsed.trilha_label = TRILHAS_META[trilha].label;
  parsed.status = 'editorial_ia_validado';
  parsed.origem_redacao = 'azure_ai_foundry';
  parsed.nota_editorial = NOTA_EDITORIAL_PADRAO;
  parsed.fontes_oficiais = contexto.fontes;
  parsed.midia = artigoBase.midia;

  // Blindagem determinística: preserva dados reais do gráfico auditado caso a IA omita ou altere formato
  if (!parsed.grafico_principal || !Array.isArray(parsed.grafico_principal.dados) || parsed.grafico_principal.dados.length < 2) {
    parsed.grafico_principal = artigoBase.grafico_principal;
  } else {
    // Mantém os valores exatos auditados do gráfico base e permite apenas título/subtítulo enriquecidos pela IA
    parsed.grafico_principal = {
      ...artigoBase.grafico_principal,
      titulo: parsed.grafico_principal.titulo || artigoBase.grafico_principal.titulo,
      subtitulo: parsed.grafico_principal.subtitulo || artigoBase.grafico_principal.subtitulo,
    };
  }
  if (!Array.isArray(parsed.destaques_numericos) || parsed.destaques_numericos.length < 2) {
    parsed.destaques_numericos = artigoBase.destaques_numericos;
  }
  if (!parsed.exemplo_pratico?.passos_calculo?.length) {
    parsed.exemplo_pratico = artigoBase.exemplo_pratico;
  }
  if (!parsed.infografico_fluxo?.etapas?.length) {
    parsed.infografico_fluxo = artigoBase.infografico_fluxo;
  }
  if (!Array.isArray(parsed.acoes_no_portal) || parsed.acoes_no_portal.length < 2) {
    parsed.acoes_no_portal = artigoBase.acoes_no_portal;
  }
  if (!parsed.roteiro_reels?.cenas?.length) {
    parsed.roteiro_reels = artigoBase.roteiro_reels;
  } else {
    parsed.roteiro_reels.voz = VOZ_REELS_PADRAO;
  }
  if (!Array.isArray(parsed.links_mbc) || parsed.links_mbc.length === 0) {
    parsed.links_mbc = artigoBase.links_mbc;
  }
  return parsed;
}

function extrairContextoFactual() {
  const { dossies } = montarDossies();
  const fiscal = dossies.find((d) => d.dossie_id === 'dossie_fiscal_congresso_economia');
  const cruz = dossies.find((d) => d.dossie_id === 'dossie_cruzamento_votos_emendas');
  const pan = dossies.find((d) => d.dossie_id === 'dossie_panorama_mbc');

  return {
    fe: { ...(pan?.fatos_economia || {}), ...(fiscal?.fatos_economia || {}) },
    fc: { ...(pan?.fatos_congresso || {}), ...(fiscal?.fatos_congresso || {}) },
    fm: { ...(pan?.fatos_emendas || {}), ...(fiscal?.fatos_emendas || {}) },
    fcr: cruz?.fatos_cruzamento || {},
    fontes: fiscal?.fontes_oficiais || [],
  };
}

function buscarPautaAgendada(dataIso) {
  if (!fs.existsSync(PAUTAS_FILE)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(PAUTAS_FILE, 'utf8'));
    const pauta = (parsed.pautas || []).find((p) => p.data === dataIso);
    return pauta || null;
  } catch {
    return null;
  }
}

function carregarAcervo(outFile) {
  if (!fs.existsSync(outFile)) {
    return { meta: {}, artigos: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(outFile, 'utf8'));
  } catch {
    return { meta: {}, artigos: [] };
  }
}

export async function gerarArtigoDiario({
  dataIso = obterDataBrasiliaIso(),
  trilhaForcada = null,
  comIa = false,
  forcar = false,
  seedInicial = false,
  outFile = OUT_FILE,
} = {}) {
  const contexto = extrairContextoFactual();
  const acervo = carregarAcervo(outFile);
  const porId = new Map((acervo.artigos || []).map((a) => [a.id, a]));

  const fila = [];
  if (seedInicial) {
    const baseMs = Date.parse(`${dataIso}T12:00:00Z`);
    const diaMenos = (n) => new Date(baseMs - n * 86400000).toISOString().slice(0, 10);
    fila.push({ data: dataIso, trilha: 'economia', marco: null });
    fila.push({ data: diaMenos(1), trilha: 'protecao', marco: null });
    fila.push({ data: diaMenos(2), trilha: 'cidadania', marco: null });
    fila.push({ data: diaMenos(3), trilha: 'congresso', marco: null });
    fila.push({ data: diaMenos(4), trilha: 'data_civica', marco: proximaDataCivica(dataIso) });
  } else {
    const jaTemHoje = (acervo.artigos || []).some((a) => a.data === dataIso);
    if (jaTemHoje && !forcar) {
      return {
        gerados: [],
        total_acervo: (acervo.artigos || []).length,
        aviso: `Já existe artigo publicado para ${dataIso}. Use --forcar para regerar.`,
      };
    }
    const escolha = escolherTrilhaDoDia(dataIso, trilhaForcada);
    fila.push({ data: dataIso, trilha: escolha.trilha, marco: escolha.marco });
  }

  const gerados = [];
  for (const item of fila) {
    const pautaAgendada = !seedInicial && !trilhaForcada ? buscarPautaAgendada(item.data) : null;
    if (pautaAgendada) {
      const escolhido = {
        ...pautaAgendada,
        data: item.data,
        versao_schema: pautaAgendada.versao_schema || '2.0.0',
        midia: pautaAgendada.midia || montarMidiaUrls(pautaAgendada.id),
        links_mbc:
          Array.isArray(pautaAgendada.links_mbc) && pautaAgendada.links_mbc.length
            ? pautaAgendada.links_mbc
            : (pautaAgendada.acoes_no_portal || []).map((a) => ({ label: a.titulo, href: a.href })),
        nota_editorial: pautaAgendada.nota_editorial || NOTA_EDITORIAL_PADRAO,
        fontes_oficiais:
          Array.isArray(pautaAgendada.fontes_oficiais) && pautaAgendada.fontes_oficiais.length
            ? pautaAgendada.fontes_oficiais
            : contexto.fontes,
      };
      const checkPauta = validarArtigo(escolhido);
      if (!checkPauta.valido) {
        throw new Error(`Pauta agendada ${escolhido.id} reprovada no Gate Editorial: ${checkPauta.erros.join('; ')}`);
      }
      if (forcar) {
        for (const [oldId, oldArt] of porId.entries()) {
          if (oldArt.data === item.data && oldId !== escolhido.id) porId.delete(oldId);
        }
      }
      porId.set(escolhido.id, escolhido);
      gerados.push(escolhido);
      continue;
    }

    const base = construirArtigoDeterministico({
      dataIso: item.data,
      trilha: item.trilha,
      marco: item.marco,
      contexto,
    });

    let escolhido = base;
    if (comIa) {
      try {
        const candidatoIa = await redigirArtigoComAzureAiFoundry({
          dataIso: item.data,
          trilha: item.trilha,
          marco: item.marco,
          contexto,
          artigoBase: base,
        });
        const checkIa = validarArtigo(candidatoIa);
        if (checkIa.valido) {
          escolhido = candidatoIa;
        } else {
          console.warn(`AVISO Gate Editorial bloqueou versão IA de ${base.id} (${checkIa.erros.join('; ')}); usando fallback determinístico.`);
        }
      } catch (err) {
        console.warn(`AVISO Azure AI Foundry indisponível para ${base.id} (${err.message}); usando fallback determinístico.`);
      }
    }

    const checkFinal = validarArtigo(escolhido);
    if (!checkFinal.valido) {
      throw new Error(`Artigo ${escolhido.id} reprovado no Gate Editorial: ${checkFinal.erros.join('; ')}`);
    }

    // Se --forcar substitui um artigo antigo da mesma data com id diferente, remove o antigo da mesma data
    if (forcar && !seedInicial) {
      for (const [oldId, oldArt] of porId.entries()) {
        if (oldArt.data === item.data && oldId !== escolhido.id) {
          porId.delete(oldId);
        }
      }
    }

    porId.set(escolhido.id, escolhido);
    gerados.push(escolhido);
  }

  const artigosOrdenados = [...porId.values()].sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));

  const payload = {
    meta: {
      atualizado_em_utc: new Date().toISOString(),
      versao_schema: '2.0.0',
      cadencia: 'Segunda, Quarta e Sexta-feira às 08h00 BRT (Azure Logic App)',
      protocolo: 'escritor/PROTOCOLO_ESCRITOR.md',
      agente: 'escritor/agentes/04_agente_produtor_multimidia.md',
      total_artigos: artigosOrdenados.length,
      trilhas: Object.entries(TRILHAS_META).map(([id, m]) => ({ id, label: m.label })),
      aviso_editorial: NOTA_EDITORIAL_PADRAO,
    },
    artigos: artigosOrdenados,
  };

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf8');

  return {
    gerados,
    total_acervo: artigosOrdenados.length,
    outFile,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const comIa = args.includes('--com-ia');
  const forcar = args.includes('--forcar');
  const seedInicial = args.includes('--seed-inicial');
  const dataArg = args.find((a) => a.startsWith('--data='));
  const trilhaArg = args.find((a) => a.startsWith('--trilha='));
  const dataIso = dataArg ? dataArg.split('=')[1] : obterDataBrasiliaIso();
  const trilhaForcada = trilhaArg ? trilhaArg.split('=')[1] : null;

  gerarArtigoDiario({ dataIso, trilhaForcada, comIa, forcar, seedInicial })
    .then((res) => {
      if (res.aviso) {
        console.log(res.aviso);
        return;
      }
      console.log(`Agente 04 (Produtor Multimídia) concluído (${res.gerados.length} artigo(s) v2.0.0, acervo total=${res.total_acervo}):`);
      for (const a of res.gerados) {
        console.log(`  • [${a.data}] (${a.trilha} | ${a.status}) ${a.titulo}`);
      }
    })
    .catch((err) => {
      console.error(`ERRO: ${err.message}`);
      process.exit(1);
    });
}
