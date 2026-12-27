#!/usr/bin/env node
/**
 * Agente Boletim Semanal (5 Pilares) — Movimento Brasil Conhece (MBC)
 *
 * Gera automaticamente a edição semanal do "Resumo da Semana em 2 min" + roteiro de vídeo
 * Motion Graphics 2.0 (9:16, 6 cenas) integrando os 5 pilares oficiais:
 *   1. Economia  2. Emendas (27 UFs)  3. Congresso  4. Meio Ambiente  5. Propor Lei (SUGs)
 *
 * Uso:
 *   node escritor/gerar_boletim_semanal.mjs
 *   node escritor/gerar_boletim_semanal.mjs --com-ia
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'escritor', 'dados', 'boletim_semanal.json');
const BLOB_BASE = 'https://mbcbrprodvmuizfuh.blob.core.windows.net/reels';

function sha256File(p) {
  if (!fs.existsSync(p)) return 'indisponivel';
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function carregarBundleWindow(relPath, varName) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  const ctx = { window: {}, globalThis: {}, module: { exports: {} } };
  ctx.globalThis = ctx.window;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(full, 'utf8'), ctx);
  return ctx.window[varName] || ctx.module.exports || null;
}

function semanaIso(dt = new Date()) {
  const d = new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return {
    codigo: `${d.getUTCFullYear()}_S${String(weekNo).padStart(2, '0')}`,
    rotulo: `Semana ${String(weekNo).padStart(2, '0')}/${d.getUTCFullYear()}`,
    dataIso: dt.toISOString().slice(0, 10),
  };
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

function fmtBi(v) {
  const n = Number(v || 0);
  if (n >= 1e9) return `R$ ${(n / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bi`;
  if (n >= 1e6) return `R$ ${(n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mi`;
  return `R$ ${fmtNum(Math.round(n))}`;
}

function fmtDataBr(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function validarGateEditorial(texto) {
  const proibido = /\b(corrupto|ladrao|ladrão|criminoso|roubou|desviou|compra de votos|bandido|golpista)\b/i;
  const cpfRaw = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/;
  if (proibido.test(texto)) return { ok: false, motivo: 'Linguagem acusatória bloqueada pelo Gate MBC' };
  if (cpfRaw.test(texto)) return { ok: false, motivo: 'Possível CPF não mascarado detectado (LGPD)' };
  return { ok: true };
}

async function refinarComIaOpcional(edicaoBase) {
  const endpoint = process.env.AZURE_AI_ENDPOINT;
  const apiKey = process.env.AZURE_AI_API_KEY;
  const deployment = process.env.AZURE_AI_DEPLOYMENT || 'gpt-4.1-mini';
  if (!endpoint || !apiKey) return { edicao: edicaoBase, usouIa: false };

  const baseUrl = endpoint.replace(/\/+$/, '');
  const url = baseUrl.includes('/chat/completions')
    ? baseUrl
    : `${baseUrl}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=2024-10-21`;

  const promptUsuario = {
    tarefa: 'Refinar o gancho e as falas das 6 cenas do Boletim Semanal MBC (vídeo de ~55 segundos, português claro, neutro, apartidário e sem acusações).',
    regras: [
      'NUNCA alterar ou inventar nenhum número oficial.',
      'Manter cada narração entre 18 e 32 palavras (ritmo natural para vídeo curto 9:16).',
      'Tom sereno, direto ao ponto, informativo e convidativo para o cidadão.',
      'Retornar APENAS JSON válido no formato {"titulo": "...", "subtitulo": "...", "narracoes": ["c1","c2","c3","c4","c5","c6"]}.',
    ],
    edicao_base: {
      titulo: edicaoBase.titulo,
      subtitulo: edicaoBase.subtitulo,
      cenas: edicaoBase.video.cenas.map((c) => ({ id: c.id, pilar: c.pilar, narracao: c.narracao })),
    },
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
      body: JSON.stringify({
        temperature: 0.35,
        max_tokens: 750,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Você é o Agente Editor Semanal do Movimento Brasil Conhece (MBC). Produz resumos cívicos apartidários, sem acusações e 100% fiéis aos números oficiais fornecidos.',
          },
          { role: 'user', content: JSON.stringify(promptUsuario) },
        ],
      }),
    });
    if (!res.ok) return { edicao: edicaoBase, usouIa: false };
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content;
    if (!content) return { edicao: edicaoBase, usouIa: false };
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed.narracoes) || parsed.narracoes.length !== 6) {
      return { edicao: edicaoBase, usouIa: false };
    }
    const tudo = `${parsed.titulo || ''} ${parsed.subtitulo || ''} ${parsed.narracoes.join(' ')}`;
    const gate = validarGateEditorial(tudo);
    if (!gate.ok) {
      console.warn(`Gate Editorial bloqueou refinamento IA (${gate.motivo}); mantendo base determinística.`);
      return { edicao: edicaoBase, usouIa: false };
    }

    const refinada = structuredClone(edicaoBase);
    if (parsed.titulo && parsed.titulo.length <= 120) refinada.titulo = parsed.titulo.trim();
    if (parsed.subtitulo && parsed.subtitulo.length <= 240) refinada.subtitulo = parsed.subtitulo.trim();
    refinada.video.cenas.forEach((c, idx) => {
      if (parsed.narracoes[idx] && parsed.narracoes[idx].trim().length >= 30) {
        c.narracao = parsed.narracoes[idx].trim();
      }
    });
    refinada.origem = `agente_boletim_semanal_ia_${deployment}`;
    return { edicao: refinada, usouIa: true };
  } catch (err) {
    console.warn('Aviso: falha opcional na IA do Boletim Semanal, usando modo determinístico:', err.message);
    return { edicao: edicaoBase, usouIa: false };
  }
}

export async function gerarBoletimSemanal({ comIa = false } = {}) {
  const sim = carregarBundleWindow('saidas/simulador_web/dados_simulador.js', 'BRASIL_ECONOMIA_DATA') || {};
  const radar = carregarBundleWindow('saidas/radar_emendas/dados_radar.js', 'RADAR_EMENDAS_DATA') || {};
  const cong = carregarBundleWindow('saidas/congresso_web/dados_congresso.js', 'CONGRESSO_MBC_DATA') || {};
  const amb = carregarBundleWindow('saidas/meio_ambiente_web/dados_meio_ambiente.js', 'MEIO_AMBIENTE_MBC_DATA') || {};
  const pl = carregarBundleWindow('saidas/pl_participativa_web/dados_pl_participativa.js', 'PL_PARTICIPATIVA_MBC_DATA') || {};

  const sem = semanaIso(new Date());
  const idEdicao = `boletim_semanal_${sem.codigo}`;
  const videoNome = `${idEdicao}.mp4`;
  const posterNome = `${idEdicao}_poster.jpg`;

  // 1. Economia
  const ecoK = sim.aba1?.kpis || {};
  const dbgg = Number(ecoK.dbgg_2026_out_pct || 83.7);
  const juroReal = Number(ecoK.juro_real_2026_out_pct || 9.18);
  const desemp = Number(ecoK.desocupacao_2026_out_pct || 5.1);

  // 2. Emendas
  const emeR = radar.resumo || {};
  const totalEmendas = Number(emeR.total_emendas || 2205);
  const totalAlocado = Number(emeR.total_alocado || 13690000000);
  const totalEmpenhado = Number(emeR.total_empenhado || 13610000000);
  const totalPago = Number(emeR.total_executado || emeR.total_pago || 7860000000);
  const pctEmp = totalAlocado > 0 ? Math.round((totalEmpenhado / totalAlocado) * 1000) / 10 : 99.4;
  const pctPago = totalAlocado > 0 ? Math.round((totalPago / totalAlocado) * 1000) / 10 : 57.4;
  const totalCidades = Number(emeR.total_municipios || 729);

  // 3. Congresso (deduplicado por proposição)
  const congR = cong.resumo || {};
  const votsRaw = (cong.votacoes || []).filter((v) => v.eh_votacao_principal && v.proposicao?.identificacao);
  const seenProp = new Set();
  const topVots = [];
  for (const v of votsRaw) {
    const key = `${v.casa}:${v.proposicao.identificacao}`;
    if (seenProp.has(key)) continue;
    seenProp.add(key);
    topVots.push({
      id: v.proposicao.identificacao,
      casa: v.casa === 'senado' ? 'Senado' : 'Câmara',
      data: v.data_dia,
      ementa: String(v.proposicao.ementa || '').slice(0, 95),
      placar: v.tipo_votacao === 'nominal' ? `Sim ${v.placar_sim} × ${v.placar_nao} Não` : 'Simbólica',
    });
    if (topVots.length >= 3) break;
  }

  // 4. Meio Ambiente
  const totalMitos = (amb.mitos_verdades || []).length || 8;
  const cobUrbanaSp = 33.65;
  const cobMediaSp = 48.0;

  // 5. Propor Lei (SUGs Senado)
  const plR = pl.resumo || {};
  const totalSugs = Number(plR.total_sugs_monitoradas || 76);
  const sugsTram = Number(plR.sugs_em_tramitacao || 59);
  const sugsPl = Number(plR.sugs_aprovadas_ou_pl || 16);
  const sugDestaque = (pl.sugs_senado || []).find((s) => s.virou_proposicao === 1) || (pl.sugs_senado || [])[0] || {};

  const blocosPilares = [
    {
      pilar: 'Economia',
      cor: 'emerald',
      numero_destaque: `${juroReal.toFixed(2).replace('.', ',')}% juro real`,
      rotulo_numero: `DBGG ${dbgg.toFixed(1).replace('.', ',')}% PIB · Desemprego ${desemp.toFixed(1).replace('.', ',')}%`,
      titulo: 'Juros no centro do debate + Checagem China × Brasil',
      resumo: `Com juro real em ${juroReal.toFixed(2).replace('.', ',')}% e desemprego em ${desemp.toFixed(1).replace('.', ',')}% (IBGE), a semana trouxe o Estudo 09 (Godley, BCB e FGV) e a checagem China × Brasil mostrando que a dívida chinesa (102,3% FMI) já supera a brasileira, mas com juros 9× menores.`,
      href: '../artigos/china-poupanca-divida/index.html',
      cta: 'Ler checagem China × Brasil →',
      metricas_grafico: [
        { label: 'Juro Real BR', valor: juroReal, max: 15, sufixo: '%' },
        { label: 'Desemprego', valor: desemp, max: 15, sufixo: '%' },
        { label: 'Conta Juros/PIB', valor: 8.99, max: 15, sufixo: '%' },
      ],
    },
    {
      pilar: 'Emendas (27 UFs)',
      cor: 'blue',
      numero_destaque: fmtBi(totalAlocado),
      rotulo_numero: `${fmtNum(totalEmendas)} emendas em ${fmtNum(totalCidades)} cidades`,
      titulo: '99,4% empenhado, 57,4% executado na ponta',
      resumo: `O Radar Nacional cobre os 27 estados com filtros por área e modalidade (Pix, Finalidade, Bancada e SUS). Do total previsto (${fmtBi(totalAlocado)}), ${pctEmp.toFixed(1).replace('.', ',')}% foi empenhado e ${pctPago.toFixed(1).replace('.', ',')}% tem execução declarada.`,
      href: '../emendas/index.html',
      cta: 'Consultar minha cidade →',
      metricas_grafico: [
        { label: 'Empenhado SIAFI', valor: pctEmp, max: 100, sufixo: '%' },
        { label: 'Executado Ponta', valor: pctPago, max: 100, sufixo: '%' },
      ],
    },
    {
      pilar: 'Congresso',
      cor: 'gold',
      numero_destaque: `${fmtNum(congR.total_votacoes || 196)} votações`,
      rotulo_numero: `${fmtNum(congR.total_votos_individuais || 12075)} votos nominais auditados`,
      titulo: topVots.length ? `Em pauta: ${topVots.map((v) => v.id).join(', ')}` : 'Votações recentes na Câmara e no Senado',
      resumo: topVots.length
        ? `Entre as deliberações mais recentes estão ${topVots.map((v) => `${v.id} (${v.casa})`).join(', ')}. Você pode cruzar diretamente como cada deputado ou senador votou com as emendas que destinou.`
        : 'Acompanhe votações nominais e simbólicas em português claro ligadas às fontes oficiais.',
      href: '../congresso/index.html',
      cta: 'Ver placares no Congresso →',
      itens_destaque: topVots,
    },
    {
      pilar: 'Meio Ambiente',
      cor: 'teal',
      numero_destaque: `${cobUrbanaSp.toFixed(2).replace('.', ',')}% verde urbano`,
      rotulo_numero: `${totalMitos} Mitos & Verdades · 3 Vídeos Narrados`,
      titulo: 'El Niño e arborização urbana contra ilhas de calor',
      resumo: `Enquanto a média total de São Paulo marca ${cobMediaSp.toFixed(0)}% de verde por conta dos mananciais, a zona urbana onde a população vive cai para ${cobUrbanaSp.toFixed(2).replace('.', ',')}%. Veja os vídeos sobre El Niño e como cobrar plantio na sua cidade.`,
      href: '../meio_ambiente/el-nino.html',
      cta: 'Assistir El Niño & Plantio →',
      metricas_grafico: [
        { label: 'Média SP (c/ mananciais)', valor: cobMediaSp, max: 60, sufixo: '%' },
        { label: 'Zona Urbana Real', valor: cobUrbanaSp, max: 60, sufixo: '%' },
      ],
    },
    {
      pilar: 'Propor Lei',
      cor: 'purple',
      numero_destaque: `${fmtNum(totalSugs)} SUGs · ${fmtNum(sugsPl)} viraram PL`,
      rotulo_numero: `${fmtNum(sugsTram)} em tramitação na CDH do Senado`,
      titulo: sugDestaque.identificacao
        ? `Destaque: ${sugDestaque.identificacao} virou Projeto de Lei`
        : '4 caminhos em vídeo + Construtor de Minuta PL',
      resumo: `No e-Cidadania, o voto decisivo está na fase de Ideia Legislativa (20.000 apoios em 4 meses → vira SUG). Acompanhe as ${fmtNum(totalSugs)} SUGs ao vivo (como ${sugDestaque.identificacao || 'SUG 26/2026'}) ou monte sua minuta LC 95/98 no portal.`,
      href: '../pl_participativa/rastreador/index.html',
      cta: 'Abrir Rastreador & Construtor →',
      metricas_grafico: [
        { label: 'SUGs Monitoradas', valor: totalSugs, max: Math.max(totalSugs, 80), sufixo: '' },
        { label: 'Em Tramitação CDH', valor: sugsTram, max: Math.max(totalSugs, 80), sufixo: '' },
        { label: 'Viraram PL / Aprov.', valor: sugsPl, max: Math.max(totalSugs, 80), sufixo: '' },
      ],
    },
  ];

  const cenasVideo = [
    {
      id: 'c1_abertura',
      pilar: 'RESUMO DA SEMANA',
      tipo_visual: 'abertura',
      titulo_tela: `Brasil em 1 Minuto · ${sem.rotulo}`,
      subtitulo_tela: '5 Pilares Oficiais · Zero Partido · 100% Auditável',
      big_number: '5 PILARES',
      big_label: 'Economia · Emendas · Congresso · Clima · Propor Lei',
      narracao: `Chegou o Resumo Semanal do Movimento Brasil Conhece! Em menos de um minuto, os cinco fatos oficiais que marcaram a semana no Brasil, direto das fontes públicas.`,
    },
    {
      id: 'c2_economia',
      pilar: '1 · ECONOMIA',
      tipo_visual: 'barras_eco',
      titulo_tela: 'Juros no Centro + China × Brasil',
      subtitulo_tela: 'FMI, Banco Mundial, BCB e IBGE',
      big_number: `${juroReal.toFixed(2).replace('.', ',')}%`,
      big_label: `Juro real oficial · DBGG ${dbgg.toFixed(1).replace('.', ',')}% PIB`,
      barras: [
        { label: 'Juro Real BR', val: juroReal, max: 15, txt: `${juroReal.toFixed(2).replace('.', ',')}%` },
        { label: 'Juros / PIB', val: 8.99, max: 15, txt: '8,99%' },
        { label: 'Desemprego', val: desemp, max: 15, txt: `${desemp.toFixed(1).replace('.', ',')}%` },
      ],
      narracao: `Na Economia, o juro real segue em nove vírgula dezoito por cento e o desemprego em cinco vírgula um. Nossa checagem China versus Brasil mostrou que o abismo real está nos juros: um e meio por cento lá contra mais de quatorze por cento aqui.`,
    },
    {
      id: 'c3_emendas',
      pilar: '2 · EMENDAS (27 UFs)',
      tipo_visual: 'barras_emendas',
      titulo_tela: `${fmtBi(totalAlocado)} em ${fmtNum(totalCidades)} Cidades`,
      subtitulo_tela: 'Cobertura Nacional · CGU, SIAFI e Transferegov',
      big_number: fmtBi(totalAlocado),
      big_label: `${fmtNum(totalEmendas)} emendas parlamentares rastreadas`,
      barras: [
        { label: 'Empenhado SIAFI', val: pctEmp, max: 100, txt: `${pctEmp.toFixed(1).replace('.', ',')}%` },
        { label: 'Executado Ponta', val: pctPago, max: 100, txt: `${pctPago.toFixed(1).replace('.', ',')}%` },
      ],
      narracao: `No Radar de Emendas nos vinte e sete estados, são treze vírgula sessenta e nove bilhões rastreados em setecentas e vinte e nove cidades. Noventa e nove por cento já foi empenhado, mas cinquenta e sete por cento tem execução declarada na ponta.`,
    },
    {
      id: 'c4_congresso',
      pilar: '3 · CONGRESSO',
      tipo_visual: 'lista_congresso',
      titulo_tela: `${fmtNum(congR.total_votacoes || 196)} Votações Auditadas`,
      subtitulo_tela: 'Câmara dos Deputados & Senado Federal',
      big_number: fmtNum(congR.total_votos_individuais || 12075),
      big_label: 'Votos nominais ligados a emendas',
      itens: topVots.map((v) => `${v.id} (${v.casa}) · ${v.placar}`),
      narracao: `No Congresso Nacional, monitoramos cento e noventa e seis votações e mais de doze mil votos nominais. No portal, você vê o placar em português claro e cruza como seu deputado votou com as emendas dele.`,
    },
    {
      id: 'c5_ambiente',
      pilar: '4 · MEIO AMBIENTE',
      tipo_visual: 'barras_ambiente',
      titulo_tela: 'El Niño & Sombra nas Cidades',
      subtitulo_tela: 'IBGE, INPE, ANA e GeoSampa',
      big_number: '33,65%',
      big_label: 'Cobertura verde na zona urbana de SP',
      barras: [
        { label: 'Média SP (c/ mananciais)', val: cobMediaSp, max: 60, txt: '48,0%' },
        { label: 'Zona Urbana Real', val: cobUrbanaSp, max: 60, txt: '33,65%' },
      ],
      narracao: `Em Meio Ambiente, mostramos por que o El Niño agrava ilhas de calor: a zona urbana de São Paulo tem apenas trinta e três vírgula seis por cento de cobertura verde. No portal, há vídeos e roteiros para cobrar arborização.`,
    },
    {
      id: 'c6_propor_lei',
      pilar: '5 · PROPOR LEI + CTA',
      tipo_visual: 'funil_pl',
      titulo_tela: 'Da Ideia Cidadã ao Projeto de Lei',
      subtitulo_tela: 'brasilconhece.com.br/boletins/',
      big_number: `${fmtNum(sugsPl)} viraram PL`,
      big_label: `${fmtNum(totalSugs)} SUGs do Senado monitoradas ao vivo`,
      barras: [
        { label: 'SUGs na CDH', val: totalSugs, max: 80, txt: String(totalSugs) },
        { label: 'Em Tramitação', val: sugsTram, max: 80, txt: String(sugsTram) },
        { label: 'Viraram PL', val: sugsPl, max: 80, txt: String(sugsPl) },
      ],
      narracao: `E em Propor Lei, acompanhamos setenta e seis sugestões populares no Senado — dezesseis já viraram Projeto de Lei! Acesse brasilconhece.com.br, compartilhe este resumo no WhatsApp e cobre com dados oficiais.`,
    },
  ];

  const resumoWhatsapp = [
    `🇧🇷 *Boletim Semanal MBC — ${sem.rotulo} (5 Pilares em 2 min)*`,
    '',
    `📊 *Economia:* Juro real em ${juroReal.toFixed(2).replace('.', ',')}% | DBGG ${dbgg.toFixed(1).replace('.', ',')}% PIB | Nova checagem China × Brasil (juros 1,54% vs 14%+).`,
    `🗺️ *Emendas (27 UFs):* ${fmtBi(totalAlocado)} em ${fmtNum(totalCidades)} cidades (${pctPago.toFixed(1).replace('.', ',')}% executado na ponta).`,
    `🏛️ *Congresso:* ${fmtNum(congR.total_votacoes || 196)} votações e ${fmtNum(congR.total_votos_individuais || 12075)} votos nominais auditados.`,
    `🌳 *Meio Ambiente:* Vídeos sobre El Niño e cobertura verde urbana (${cobUrbanaSp.toFixed(2).replace('.', ',')}% em SP).`,
    `⚖️ *Propor Lei:* ${fmtNum(totalSugs)} SUGs do Senado monitoradas (${fmtNum(sugsPl)} viraram PL) + Construtor de Minuta & Calculadora TSE.`,
    '',
    `▶ Assista ao vídeo e leia o resumo completo (100% gratuito e apartidário):`,
    `https://brasilconhece.com.br/boletins/`,
  ].join('\n');

  let edicao = {
    id: idEdicao,
    semana_codigo: sem.codigo,
    semana_rotulo: sem.rotulo,
    data_publicacao: sem.dataIso,
    gerado_em_utc: new Date().toISOString(),
    origem: 'agente_boletim_semanal_deterministico',
    status: 'publicado',
    titulo: `Resumo Semanal dos 5 Pilares — ${sem.rotulo}`,
    subtitulo:
      'Economia, Emendas (27 UFs), Congresso, Meio Ambiente e Propor Lei em 2 minutos de leitura ou 1 minuto de vídeo — pronto para encaminhar no WhatsApp.',
    blocos_pilares: blocosPilares,
    resumo_whatsapp: resumoWhatsapp,
    legenda_redes:
      `🇧🇷 Resumo Semanal dos 5 Pilares do Brasil (${sem.rotulo}) em 1 minuto — 100% dados oficiais (IBGE, BCB, CGU, Congresso, INPE, Senado e TSE), sem partido e sem acusações.\n\nAcesse o painel interativo e os dados abertos em brasilconhece.com.br/boletins/\n\n#BrasilConhece #DadosPublicos #Economia #Congresso #Transparencia #Cidadania`,
    video: {
      arquivo_local: `escritor/dados/reels/${videoNome}`,
      poster_local: `portal_mbc/web/boletins/posters/${posterNome}`,
      poster_rel: `posters/${posterNome}`,
      mp4_url: `${BLOB_BASE}/${videoNome}`,
      duracao_alvo_seg: 58,
      formato: '1080x1920 (9:16 HD · Motion Graphics 2.0 · Voz Neural PT-BR)',
      cenas: cenasVideo,
    },
    fontes_oficiais: [
      { sistema: 'SIMULADOR_ECONOMIA_MBC', descricao: 'Séries IBGE, BCB, Tesouro e Estudos 01–09', raw_sha256: sha256File(path.join(ROOT, 'saidas/simulador_web/dados_simulador.js')) },
      { sistema: 'RADAR_EMENDAS_MBC', descricao: 'CGU, Transferegov, SIAFI, PNCP e TCE-SP (27 UFs)', raw_sha256: sha256File(path.join(ROOT, 'saidas/radar_emendas/dados_radar.js')) },
      { sistema: 'CONGRESSO_DADOS_ABERTOS', descricao: 'Câmara dos Deputados & Senado Federal', raw_sha256: sha256File(path.join(ROOT, 'saidas/congresso_web/dados_congresso.js')) },
      { sistema: 'MEIO_AMBIENTE_MBC', descricao: 'IBGE, INPE, ANA, SVMA/GeoSampa', raw_sha256: sha256File(path.join(ROOT, 'saidas/meio_ambiente_web/dados_meio_ambiente.js')) },
      { sistema: 'PL_PARTICIPATIVA_SENADO_TSE', descricao: 'API Senado (SUGs CDH) + Base TSE', raw_sha256: sha256File(path.join(ROOT, 'saidas/pl_participativa_web/dados_pl_participativa.js')) },
    ],
  };

  if (comIa) {
    const rIa = await refinarComIaOpcional(edicao);
    edicao = rIa.edicao;
  }

  // Gate final obrigatório
  const gateFinal = validarGateEditorial(
    `${edicao.titulo} ${edicao.subtitulo} ${edicao.resumo_whatsapp} ${edicao.video.cenas.map((c) => c.narracao).join(' ')}`
  );
  if (!gateFinal.ok) {
    throw new Error(`Boletim Semanal bloqueado pelo Gate Editorial: ${gateFinal.motivo}`);
  }

  // Manter histórico de edições semanais (substituindo se mesma semana)
  let historico = [];
  if (fs.existsSync(OUT_FILE)) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
      historico = (prev.edicoes || []).filter((e) => e.id !== edicao.id);
    } catch {
      historico = [];
    }
  }
  const edicoes = [edicao, ...historico].slice(0, 24);
  const outObj = {
    meta: {
      gerado_em_utc: new Date().toISOString(),
      cadencia: 'Sexta-feira às 18:00 BRT (E. South America Standard Time)',
      total_edicoes: edicoes.length,
      versao_schema: '2.0.0-semanal-5pilares',
    },
    edicoes,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(outObj, null, 2), 'utf8');
  console.log(`OK: Boletim Semanal ${edicao.id} gerado em ${OUT_FILE} (origem=${edicao.origem}, ${edicoes.length} edição(ões) no histórico).`);
  return edicao;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const comIa = process.argv.includes('--com-ia');
  gerarBoletimSemanal({ comIa }).catch((err) => {
    console.error('FALHA ao gerar Boletim Semanal:', err.message);
    process.exit(1);
  });
}
