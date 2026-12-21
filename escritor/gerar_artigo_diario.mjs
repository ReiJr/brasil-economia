#!/usr/bin/env node
/**
 * Agente Editor Diário de Artigos Cidadãos (MBC)
 * Gera pelo menos 1 artigo por dia em 5 trilhas:
 *   - data_civica (prioridade automática em feriados nacionais e datas históricas)
 *   - economia    (acontecimentos da economia, Banco Central, juros, dívida, emprego)
 *   - protecao    (educação financeira cidadã para proteger o bolso — sem conselho de ativo)
 *   - cidadania   (como fiscalizar e cobrar seus eleitos usando votos, emendas e LAI)
 *   - congresso   (pauta legislativa, PL/PLP/PEC e orçamento na vida real)
 *
 * Modos:
 *   node escritor/gerar_artigo_diario.mjs                      # Gera artigo de hoje (determinístico)
 *   node escritor/gerar_artigo_diario.mjs --com-ia             # Redige com Azure AI Foundry (fallback determinístico)
 *   node escritor/gerar_artigo_diario.mjs --seed-inicial       # Gera acervo inaugural (5 trilhas)
 *   node escritor/gerar_artigo_diario.mjs --data=2026-12-25    # Simula/gera para data específica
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
const PROMPT_PATH = path.join(ROOT, 'escritor', 'agentes', '03_agente_editor_artigos_diarios.md');

const NOTA_EDITORIAL_PADRAO =
  'Artigo educativo, consultivo e apartidário do Movimento Brasil Conhece (MBC). Baseado exclusivamente em séries oficiais auditadas (IBGE, BCB, Tesouro Nacional, CGU, Transferegov, PNCP, Câmara e Senado). Não constitui recomendação de investimento nem acusação contra pessoas ou partidos.';

const TRILHAS_META = {
  economia: { label: 'Economia & Seu Bolso', rotacao: 0 },
  protecao: { label: 'Proteção & Educação Financeira', rotacao: 1 },
  cidadania: { label: 'Cidadania Ativa & Cobrança', rotacao: 2 },
  congresso: { label: 'Congresso & Orçamento', rotacao: 3 },
  data_civica: { label: 'Datas Históricas & Reflexão', rotacao: 4 },
};

const ROTACAO_PADRAO = ['economia', 'protecao', 'cidadania', 'congresso'];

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

function escolherTrilhaDoDia(dataIso, trilhaForcada = null) {
  if (trilhaForcada && TRILHAS_META[trilhaForcada]) {
    return { trilha: trilhaForcada, marco: buscarMarcoCivico(dataIso) || (trilhaForcada === 'data_civica' ? proximaDataCivica(dataIso) : null) };
  }
  const marco = buscarMarcoCivico(dataIso);
  if (marco) {
    return { trilha: 'data_civica', marco };
  }
  const diaNum = Math.floor(Date.parse(`${dataIso}T12:00:00Z`) / 86400000);
  const idx = ((diaNum % ROTACAO_PADRAO.length) + ROTACAO_PADRAO.length) % ROTACAO_PADRAO.length;
  return { trilha: ROTACAO_PADRAO[idx], marco: null };
}

function construirArtigoDeterministico({ dataIso, trilha, marco, contexto }) {
  const { fe, fc, fm, fcr, fontes } = contexto;

  if (trilha === 'data_civica') {
    const m = marco || proximaDataCivica(dataIso);
    const slug = `data_civica_${dataIso}`;
    return {
      id: `artigo_${slug}`,
      data: dataIso,
      trilha: 'data_civica',
      trilha_label: TRILHAS_META.data_civica.label,
      titulo: m.titulo,
      subtitulo: `Contexto histórico, importância institucional e reflexão cidadã sobre ${m.titulo.split('—')[0].trim()}.`,
      tempo_leitura_min: 3,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      secoes: [
        {
          subtitulo: 'Contexto histórico: por que esta data existe',
          paragrafos: [
            m.contexto_historico,
            'Conhecer a história por trás dos feriados nacionais e marcos institucionais ajuda a enxergar que direitos, estabilidade da moeda, democracia e transparência não surgiram por acaso — são construções coletivas que exigem cuidado constante.',
          ],
        },
        {
          subtitulo: 'O que esta data significa para a cidadania hoje',
          paragrafos: [
            m.importancia_civica,
            `No retrato oficial mais recente acompanhado pelo MBC, o Brasil convive com desocupação de ${fmtPct(fe.desocupacao_2026_out_pct, 1)}, juro real de ${fmtPct(fe.juro_real_2026_out_pct, 2)} e ${fmtNum(fc.total_votacoes)} votações auditadas recentemente no Congresso — lembrando que história e presente caminham juntos.`,
          ],
        },
      ],
      debate_economico: null,
      dica_cidada: {
        titulo: 'Como viver esta data com cidadania ativa',
        passos: [
          'Compartilhe o contexto histórico real desta data com familiares, amigos ou estudantes de forma respeitosa.',
          'Dedique 5 minutos no Portal MBC para explorar o Glossário com 75 termos ou consultar os dados da sua cidade.',
          'Transforme a reflexão em acompanhamento contínuo das decisões públicas ao longo do ano.',
        ],
      },
      pergunta_reflexao: m.pergunta_reflexao,
      resumo_whatsapp: `🇧🇷 *Artigo MBC — ${m.titulo}*\n\n📜 ${m.contexto_historico}\n\n💡 *Reflexão:* ${m.pergunta_reflexao}\n\nLeia completo no Movimento Brasil Conhece.`,
      links_mbc: [
        { label: 'Explorar Economia (1989–2026)', href: '../economia/index.html' },
        { label: 'Acompanhar o Congresso', href: '../congresso/index.html' },
      ],
      nota_editorial: NOTA_EDITORIAL_PADRAO,
      fontes_oficiais: fontes,
    };
  }

  if (trilha === 'economia') {
    return {
      id: `artigo_${dataIso}_economia_bc_juros`,
      data: dataIso,
      trilha: 'economia',
      trilha_label: TRILHAS_META.economia.label,
      titulo: 'Banco Central, Selic e Dívida: por que os juros pesam tanto no Brasil?',
      subtitulo: `Com juro real de ${fmtPct(fe.juro_real_2026_out_pct, 2)} e Dívida Bruta em ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB, o novo Estudo 07 do MBC mostra o que os dados de 1989 a 2026 revelam.`,
      tempo_leitura_min: 4,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      secoes: [
        {
          subtitulo: 'O fato em números oficiais (1989–2026*)',
          paragrafos: [
            `A taxa básica de juros definida pelo Banco Central (Selic) influencia diretamente desde o parcelamento no comércio até o custo da dívida do governo. Nas séries oficiais auditadas do MBC, o juro real ex-post está em ${fmtPct(fe.juro_real_2026_out_pct, 2)}, os juros nominais da dívida pública somam ${fmtPct(fe.juros_nominais_2026_pct_pib, 2)} do PIB e a Dívida Bruta (DBGG) alcançou ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB — mesmo com resultado primário do Tesouro em ${fmtPct(fe.primario_rtn_2026_pct_pib, 2)} do PIB.`,
            'No novo Estudo 07 do Simulador MBC (Banco Central 1989–2026), você pode acompanhar as 8 fases da autoridade monetária desde o fim da hiperinflação até hoje, comparando a Selic observada com a Regra de Taylor e testando 4 modelos de condução monetária até 2036.',
          ],
        },
        {
          subtitulo: 'Como isso bate na vida prática do cidadão',
          paragrafos: [
            `Quando o juro básico permanece alto por muito tempo e o spread bancário (diferença entre quanto o banco paga para captar dinheiro e quanto cobra no empréstimo) ronda ${fmtPct(fe.spread_credito_2025_pp || 21.0, 1).replace('%', ' p.p.')}, o crédito fica caro para famílias e pequenas empresas — e a taxa de investimento do país (FBKF) fica travada em ${fmtPct(fe.fbkf_2025_pct, 2)} do PIB.`,
            'Por outro lado, perder o controle da inflação corrói imediatamente o salário de quem ganha menos, como o Brasil aprendeu duramente antes do Plano Real em 1994.',
          ],
        },
      ],
      debate_economico: {
        visao_ortodoxa:
          'Economistas ortodoxos/novo-keynesianos argumentam que, com expectativas de inflação pressionadas e dívida pública elevada, um Banco Central autônomo precisa manter juros firmes para ancorar a inflação; a queda sustentável da Selic depende de ajuste fiscal crível que derrube o prêmio de risco.',
        visao_heterodoxa:
          'Economistas heterodoxos/pós-keynesianos apontam que o "Resíduo Brasil" nos juros vai muito além do déficit primário e que juros excessivamente altos aumentam a própria despesa financeira da dívida, travando obras públicas (GND 4) e o crescimento da indústria.',
      },
      dica_cidada: {
        titulo: 'O que você pode fazer hoje para entender melhor',
        passos: [
          'Abra a nova aba "5. Banco Central (1989–2026)" no módulo Economia para ver o histórico de 8 gestões sem viés partidário.',
          'Teste no Simulador 2027–2036 o que acontece com a dívida e o PIB quando os juros e o investimento público mudam.',
          'Consulte termos como Selic, Regra de Taylor, Spread e DBGG no Glossário Econômico (46 termos).',
        ],
      },
      pergunta_reflexao:
        'Na sua visão, qual combinação de responsabilidade fiscal e estímulo à produtividade seria mais justa para derrubar os juros sem deixar a inflação voltar?',
      resumo_whatsapp: `📈 *Artigo MBC — Banco Central, Selic e seu Bolso*\n\nCom juro real em ${fmtPct(fe.juro_real_2026_out_pct, 2)} e DBGG em ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB, o novo Estudo 07 do MBC mostra os dados de 1989 a 2026 e os argumentos das duas escolas econômicas.\n\nConfira o estudo interativo no Movimento Brasil Conhece.`,
      links_mbc: [
        { label: 'Abrir Estudo 07 — Banco Central', href: '../economia/index.html?tab=tab-bc' },
        { label: 'Testar Simulador até 2036', href: '../economia/index.html?tab=tab-simulador' },
      ],
      nota_editorial: NOTA_EDITORIAL_PADRAO,
      fontes_oficiais: fontes,
    };
  }

  if (trilha === 'protecao') {
    return {
      id: `artigo_${dataIso}_protecao_bolso_juros`,
      data: dataIso,
      trilha: 'protecao',
      trilha_label: TRILHAS_META.protecao.label,
      titulo: 'Como proteger o orçamento da família em um país de juros e spread altos',
      subtitulo: `Educação financeira cidadã sem fórmulas mágicas: entendendo inflação, crédito caro e reserva de emergência a partir dos dados oficiais do BCB e IBGE.`,
      tempo_leitura_min: 4,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      secoes: [
        {
          subtitulo: 'Por que dívida no cartão e cheque especial viram bola de neve no Brasil',
          paragrafos: [
            `Nos dados oficiais do Banco Central acompanhados pelo MBC, o Brasil convive com juro real elevado (${fmtPct(fe.juro_real_2026_out_pct, 2)}) e um dos maiores spreads bancários do mundo (cerca de 21 pontos percentuais na média do crédito livre). Na prática, isso significa que emprestar dinheiro sai muito caro para a família brasileira.`,
            'Por isso, antes de pensar em qualquer aplicação complexa, a proteção número 1 do orçamento doméstico é evitar pagar juros compostos contra si mesmo — principalmente no rotativo do cartão, no cheque especial e em parcelamentos longos com juros embutidos.',
          ],
        },
        {
          subtitulo: 'Três escudos práticos para o dia a dia (educação financeira, não conselho de ativo)',
          paragrafos: [
            '1) Regra da inflação pessoal: o IPCA mede a média nacional, mas cada casa sente a inflação de um jeito (alimentos, aluguel, energia, transporte). Anotar os 5 maiores gastos fixos do mês mostra onde o poder de compra está vazando.',
            '2) Reserva de emergência líquida: ter um colchão separado para imprevistos (começando com o que couber no mês, mesmo pequeno) impede que uma emergência médica ou de trabalho force a família a entrar em dívida cara.',
            '3) Comparação pelo Custo Efetivo Total (CET): sempre que precisar financiar ou parcelar algo, peça o CET anual — ele inclui taxas, seguros e impostos, revelando o preço real além da parcela mensal.',
          ],
        },
      ],
      debate_economico: null,
      dica_cidada: {
        titulo: 'Checklist de proteção financeira para esta semana',
        passos: [
          'Liste todas as dívidas atuais da casa ordenadas pela maior taxa de juros (CET), priorizando renegociar ou quitar a mais cara primeiro.',
          'Compare sempre o preço à vista contra o parcelado: um "desconto" à vista de 5% a 10% frequentemente supera o rendimento líquido do dinheiro parado.',
          'Desconfie de qualquer promessa de lucro fácil ou ganhos fora da realidade do mercado oficial — educação financeira começa pela cautela.',
        ],
      },
      pergunta_reflexao:
        'Qual gasto mensal da sua casa mais subiu nos últimos 12 meses — e que ajuste prático ajudaria a proteger melhor sua renda?',
      resumo_whatsapp: `🛡️ *Artigo MBC — Proteja seu Bolso nos Juros Altos*\n\nNo Brasil (juro real de ${fmtPct(fe.juro_real_2026_out_pct, 2)} e spread médio de ~21 p.p.), a primeira defesa da família é fugir de juros compostos caros, conferir o CET e montar uma reserva de emergência.\n\nVeja o guia completo no Movimento Brasil Conhece.`,
      links_mbc: [
        { label: 'Entender Juros e Spread (Economia)', href: '../economia/index.html?tab=tab-juros' },
        { label: 'Glossário sem Economês', href: '../economia/index.html?tab=tab-glossario' },
      ],
      nota_editorial: NOTA_EDITORIAL_PADRAO,
      fontes_oficiais: fontes,
    };
  }

  if (trilha === 'cidadania') {
    return {
      id: `artigo_${dataIso}_cidadania_cobrar_eleitos`,
      data: dataIso,
      trilha: 'cidadania',
      trilha_label: TRILHAS_META.cidadania.label,
      titulo: 'Guia prático de cidadania: como acompanhar e cobrar seus eleitos com fatos',
      subtitulo: `Aprenda em 3 passos a consultar como seu deputado ou senador votou, verificar emendas da sua cidade e usar a Lei de Acesso à Informação (LAI).`,
      tempo_leitura_min: 4,
      status: 'editorial_deterministico',
      origem_redacao: 'sintese_deterministica',
      secoes: [
        {
          subtitulo: 'Cidadania não termina no dia da eleição',
          paragrafos: [
            `A democracia funciona melhor quando o eleitor acompanha seus representantes com serenidade e dados oficiais. Hoje o MBC já reúne ${fmtNum(fcr.total_parlamentares_congresso)} parlamentares ativos (Câmara e Senado), ${fmtNum(fc.total_votos_individuais)} votos nominais auditados e ${fmtNum(fm.total_emendas)} emendas em ${fmtNum(fm.total_municipios)} municípios — com ${fmtNum(fcr.total_vinculados_radar_emendas)} parlamentares já conectados entre os dois pilares.`,
            'Cobrar com educação e com número de proposição ou código de emenda na mão tem muito mais impacto do que discussões genéricas em redes sociais.',
          ],
        },
        {
          subtitulo: 'Os 3 canais oficiais que todo brasileiro tem direito de usar',
          paragrafos: [
            '1) Gabinete e e-mail institucional: todo deputado federal e senador possui e-mail oficial público (disponível no perfil oficial da Câmara/Senado e nos módulos do MBC). Você pode escrever perguntando o motivo de um voto em plenário ou o andamento de uma emenda para sua cidade.',
            '2) e-SIC e Fala.BR (Lei nº 12.527/2011 — LAI): quando falta transparência ativa (por exemplo, um contrato não localizado no PNCP ou uma votação simbólica sem ata detalhada), qualquer cidadão pode protocolar um pedido gratuito de informação — o órgão público tem 20 dias para responder.',
            '3) Audiências públicas e orçamento municipal: acompanhar a prefeitura e a câmara de vereadores ajuda a verificar se o recurso federal empenhado virou obra ou serviço entregue na ponta.',
          ],
        },
      ],
      debate_economico: null,
      dica_cidada: {
        titulo: 'Exercite sua cidadania em 5 minutos hoje',
        passos: [
          'Busque o nome da sua cidade ou do deputado em quem você votou na barra de Busca Global da Home do MBC.',
          'Confira na aba "Parlamentares (Votos × Emendas)" os votos nominais recentes e o link do perfil oficial.',
          'Se encontrar uma lacuna de transparência na sua cidade, revise uma minuta LAI pronta antes de protocolar no Fala.BR ou no e-SIC local.',
        ],
      },
      pergunta_reflexao:
        'Se você pudesse fazer hoje uma única pergunta objetiva ao representante do seu estado no Congresso, qual tema escolheria?',
      resumo_whatsapp: `🗳️ *Artigo MBC — Como Cobrar seus Eleitos com Fatos*\n\n1️⃣ Confira votos nominais no Congresso\n2️⃣ Veja as emendas da sua cidade\n3️⃣ Use a LAI (e-SIC / Fala.BR) quando faltar dado público\n\nConsulte gratuitamente no Movimento Brasil Conhece.`,
      links_mbc: [
        { label: 'Parlamentares (Votos × Emendas)', href: '../congresso/index.html?tab=tab-parlamentares' },
        { label: 'Lacunas & Minutas LAI (Emendas)', href: '../emendas/index.html?tab=tab-lai' },
      ],
      nota_editorial: NOTA_EDITORIAL_PADRAO,
      fontes_oficiais: fontes,
    };
  }

  // trilha === 'congresso'
  return {
    id: `artigo_${dataIso}_congresso_pl_plp_pec`,
    data: dataIso,
    trilha: 'congresso',
    trilha_label: TRILHAS_META.congresso.label,
    titulo: 'PL, PLP, PEC e Orçamento: como ler o que o Congresso decide sem juridiquês',
    subtitulo: `Entenda as diferenças entre os projetos votados na janela oficial (${fc.periodo_inicio} a ${fc.periodo_fim}) e como a pauta legislativa conversa com a economia e as emendas.`,
    tempo_leitura_min: 4,
    status: 'editorial_deterministico',
    origem_redacao: 'sintese_deterministica',
    secoes: [
      {
        subtitulo: 'Decifrando as siglas do plenário em 1 minuto',
        paragrafos: [
          `Entre ${fc.periodo_inicio} e ${fc.periodo_fim}, o MBC auditou ${fmtNum(fc.total_votacoes)} votações no Congresso Nacional (${fmtNum(fc.total_nominais)} nominais) e ${fmtNum(fc.total_pauta_itens)} itens de pauta. Entender o tipo de matéria muda completamente o peso da decisão:`,
          '• PL (Projeto de Lei Ordinária): altera leis do dia a dia e precisa de maioria simples dos presentes. • PLP (Projeto de Lei Complementar): regula temas estruturais como Reforma Tributária e Arcabouço Fiscal, exigindo maioria absoluta (257 deputados / 41 senadores). • PEC (Proposta de Emenda à Constituição): altera a própria Constituição e exige 3/5 em dois turnos nas duas Casas (308 deputados / 49 senadores).',
        ],
      },
      {
        subtitulo: 'Onde o Legislativo encosta no Orçamento e nas Emendas',
        paragrafos: [
          `Além de votar leis nacionais, o Congresso aprova a Lei Orçamentária e indica emendas para estados e municípios — o Radar do MBC acompanha ${fmtBi(fm.total_alocado)} alocados em ${fmtNum(fm.total_emendas)} emendas (${fmtPct(fm.taxa_execucao_pct, 1)} executados). Acompanhar as duas pontas — o que é votado em Brasília e o que é executado na cidade — permite uma visão completa sem acusações nem partidarismo.`,
        ],
      },
    ],
    debate_economico: {
      visao_ortodoxa:
        'A análise ortodoxa enfatiza a importância de cumprir o Art. 113 do ADCT (estimativa prévia de impacto financeiro antes de aprovar renúncias ou gastos) para evitar surpresas fiscais que pressionem dívida e juros.',
      visao_heterodoxa:
        'A análise heterodoxa destaca que o orçamento público deve ser avaliado também pelo retorno social e produtivo — como saúde, educação e infraestrutura —, e não apenas pelo corte contábil de curto prazo.',
    },
    dica_cidada: {
      titulo: 'Como acompanhar a pauta da semana sem se perder',
      passos: [
        'No pilar Congresso do MBC, mantenha marcado "Ocultar requerimentos/destaques" para focar primeiro nas votações de mérito.',
        'Clique no tema de seu interesse (ex.: Economia, Saúde, Educação ou Infraestrutura) para filtrar em 1 clique.',
        'Sempre diferencie votação nominal (lista individual de votos) de votação simbólica (acordo de lideranças).',
      ],
    },
    pergunta_reflexao:
      'Você acha que votações de projetos com impacto no orçamento público deveriam ter sempre registro nominal individual e estimativa fiscal pública?',
    resumo_whatsapp: `🏛️ *Artigo MBC — Entenda PL, PLP e PEC sem Juridiquês*\n\nNa janela ${fc.periodo_inicio} a ${fc.periodo_fim}, auditamos ${fmtNum(fc.total_votacoes)} votações no Congresso.\nAprenda a diferenciar PL, PLP, PEC e votação nominal vs. simbólica no Movimento Brasil Conhece.`,
    links_mbc: [
      { label: 'Ver Placar & Votações', href: '../congresso/index.html' },
      { label: 'Glossário Legislativo (17 termos)', href: '../congresso/index.html?tab=tab-glossario' },
    ],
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
      temperature: 0.35,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Escreva o artigo cidadão do dia ${dataIso} para a trilha "${trilha}" (${TRILHAS_META[trilha].label}).
Use EXCLUSIVAMENTE os fatos numéricos do contexto oficial abaixo (zero números inventados), mantenha linguagem humana, envolvente e didática para qualquer cidadão brasileiro, respeite integralmente o schema JSON do artigo base e retorne apenas JSON válido.

MARCO CÍVICO DO DIA (se houver): ${JSON.stringify(marco)}
CONTEXTO FACTUAL OFICIAL: ${JSON.stringify({ fe: contexto.fe, fc: { periodo_inicio: contexto.fc.periodo_inicio, periodo_fim: contexto.fc.periodo_fim, total_votacoes: contexto.fc.total_votacoes, total_nominais: contexto.fc.total_nominais, total_votos_individuais: contexto.fc.total_votos_individuais, total_pauta_itens: contexto.fc.total_pauta_itens }, fm: contexto.fm, fcr: { total_parlamentares_congresso: contexto.fcr.total_parlamentares_congresso, total_vinculados_radar_emendas: contexto.fcr.total_vinculados_radar_emendas } })}
SCHEMA E ESTRUTURA BASE DE REFERÊNCIA: ${JSON.stringify(artigoBase)}`,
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
  parsed.trilha = trilha;
  parsed.trilha_label = TRILHAS_META[trilha].label;
  parsed.status = 'editorial_ia_validado';
  parsed.origem_redacao = 'azure_ai_foundry';
  parsed.nota_editorial = NOTA_EDITORIAL_PADRAO;
  parsed.fontes_oficiais = contexto.fontes;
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
    // 5 artigos inaugurais (datas recentes regressivas para o portal nascer com as 5 trilhas)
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

    porId.set(escolhido.id, escolhido);
    gerados.push(escolhido);
  }

  const artigosOrdenados = [...porId.values()].sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));

  const payload = {
    meta: {
      atualizado_em_utc: new Date().toISOString(),
      versao_schema: '1.0.0',
      protocolo: 'escritor/PROTOCOLO_ESCRITOR.md',
      agente: 'escritor/agentes/03_agente_editor_artigos_diarios.md',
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
      console.log(`Agente Editor Diário concluído (${res.gerados.length} artigo(s) novo(s), acervo total=${res.total_acervo}):`);
      for (const a of res.gerados) {
        console.log(`  • [${a.data}] (${a.trilha} | ${a.status}) ${a.titulo}`);
      }
    })
    .catch((err) => {
      console.error(`ERRO: ${err.message}`);
      process.exit(1);
    });
}
