#!/usr/bin/env node
/**
 * Publicador de Vídeo Institucional / Reels Avulso MBC (Facebook + Instagram Reels)
 * Usa exclusivamente a Meta Graph API v22.0 oficial (Node.js 24 nativo) e passa pelo Gate Editorial.
 */
import fs from 'node:fs';
import { validarLegendaSocial } from './publicar_redes_sociais.mjs';

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v22.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

const VIDEO_URL =
  process.env.MBC_VIDEO_URL ||
  'https://mbcbrprodvmuizfuh.blob.core.windows.net/reels/apresentacao_mbc_portal.mp4';
const COVER_URL =
  process.env.MBC_COVER_URL ||
  'https://mbcbrprodvmuizfuh.blob.core.windows.net/reels/apresentacao_mbc_portal_poster.jpg';
const VIDEO_TITULO =
  process.env.MBC_VIDEO_TITULO ||
  'O que é o Movimento Brasil Conhece (MBC)? Conhecimento cidadão em dados oficiais';

const LEGENDA_PADRAO = [
  '🇧🇷 Você conhece o Movimento Brasil Conhece (MBC)?',
  '',
  'Criamos um portal gratuito, aberto, sem partido e 100% baseado em dados oficiais para ajudar todo brasileiro a entender o Brasil com clareza:',
  '',
  '📊 Economia Brasileira (1989–2026) — juros, inflação, Banco Central, emprego, simulador até 2036 e glossário sem economês.',
  '🗺️ Radar de Emendas (27 estados · 729 cidades) — rastro de repasses, lacunas de transparência e minutas prontas da LAI.',
  '🏛️ Congresso Nacional — votações nominais e simbólicas, pauta e 596 parlamentares conectados às fontes oficiais.',
  '🎬 Artigos com gráficos, exemplos práticos e Reels toda segunda, quarta e sexta às 08h.',
  '',
  '🚀 E isso é só o começo: o portal vai crescer ainda mais com novas informações e áreas públicas!',
  '',
  '🤝 Estamos abertos a contribuições! Sugestões de temas, melhorias e parcerias cívicas são muito bem-vindas por aqui ou pelo e-mail contato@brasilconhece.com.br.',
  '',
  '🔗 Acesse grátis: https://brasilconhece.com.br',
  '📲 Encaminhe este vídeo no WhatsApp para sua família, amigos e grupos!',
  '',
  '#BrasilConhece #CidadaniaAtiva #DadosOficiais #TransparenciaPublica #EconomiaBrasileira #CongressoNacional #EmendasParlamentares #EducacaoCivica',
].join('\n');

async function graphRequest(endpoint, { method = 'GET', params = null, accessToken } = {}) {
  const url = new URL(`${GRAPH_BASE}/${endpoint.replace(/^\/+/, '')}`);
  const opts = { method, headers: {} };
  if (method === 'GET') {
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
      }
    }
    url.searchParams.set('access_token', accessToken);
  } else {
    const body = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) body.set(k, String(v));
      }
    }
    body.set('access_token', accessToken);
    opts.body = body;
    opts.headers['Content-Type'] = 'application/x-www-form-urlencoded';
  }
  const res = await fetch(url.toString(), opts);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Meta Graph API resposta não-JSON (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
  if (!res.ok || json.error) {
    const err = json.error || {};
    throw new Error(`Meta Graph API erro (HTTP ${res.status}, code=${err.code || 'N/A'}): ${err.message || text.slice(0, 200)}`);
  }
  return json;
}

async function aguardarContainer(containerId, accessToken, maxTentativas = 45, intervaloMs = 4000) {
  for (let i = 1; i <= maxTentativas; i += 1) {
    const st = await graphRequest(containerId, {
      method: 'GET',
      params: { fields: 'status_code,status' },
      accessToken,
    });
    const code = st.status_code || 'IN_PROGRESS';
    if (code === 'FINISHED' || code === 'PUBLISHED') return st;
    if (code === 'ERROR' || code === 'EXPIRED') {
      throw new Error(`Container Instagram ${containerId} falhou (${code}): ${st.status || ''}`);
    }
    await new Promise((r) => setTimeout(r, intervaloMs));
  }
  throw new Error(`Timeout aguardando container Instagram ${containerId}.`);
}

async function main() {
  const token = process.env.META_ACCESS_TOKEN;
  const fbPageId = process.env.META_FB_PAGE_ID;
  const legendaFile = process.env.MBC_VIDEO_LEGENDA_FILE;
  const legenda =
    (legendaFile && fs.existsSync(legendaFile) ? fs.readFileSync(legendaFile, 'utf8').trim() : '') ||
    process.env.MBC_VIDEO_LEGENDA ||
    LEGENDA_PADRAO;

  if (!token || !fbPageId) {
    throw new Error('META_ACCESS_TOKEN e META_FB_PAGE_ID são obrigatórios.');
  }

  const check = validarLegendaSocial(legenda, 'apresentacao');
  if (!check.aprovado) {
    throw new Error(`Gate Editorial bloqueou legenda: ${check.erros.join('; ')}`);
  }

  const head = await fetch(VIDEO_URL, { method: 'HEAD' });
  if (!head.ok) {
    throw new Error(`Vídeo indisponível em ${VIDEO_URL} (HTTP ${head.status})`);
  }

  const page = await graphRequest(fbPageId, {
    method: 'GET',
    params: { fields: 'id,name,access_token,instagram_business_account{id,username}' },
    accessToken: token,
  });

  if (!page.access_token) {
    throw new Error('Não foi possível obter o Page Access Token.');
  }

  // 1. Facebook Vídeo nativo
  const fbRes = await graphRequest(`${page.id}/videos`, {
    method: 'POST',
    params: {
      file_url: VIDEO_URL,
      title: VIDEO_TITULO,
      description: legenda,
    },
    accessToken: page.access_token,
  });

  // 2. Instagram Reels (@brasilconhece)
  let igReelId = null;
  const igUserId = process.env.META_IG_USER_ID || page.instagram_business_account?.id;
  if (igUserId) {
    const container = await graphRequest(`${igUserId}/media`, {
      method: 'POST',
      params: {
        media_type: 'REELS',
        video_url: VIDEO_URL,
        cover_url: COVER_URL,
        caption: legenda,
        share_to_feed: 'true',
      },
      accessToken: token,
    });
    await aguardarContainer(container.id, token);
    const pub = await graphRequest(`${igUserId}/media_publish`, {
      method: 'POST',
      params: { creation_id: container.id },
      accessToken: token,
    });
    igReelId = pub.id;
  }

  console.log(
    JSON.stringify(
      {
        status: 'publicado_com_sucesso',
        video_url: VIDEO_URL,
        facebook_page: page.name,
        fb_video_id: fbRes.id,
        instagram_username: page.instagram_business_account?.username || null,
        ig_reel_id: igReelId,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('ERRO:', err.message);
  process.exit(1);
});
