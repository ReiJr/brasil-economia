#!/usr/bin/env node
/**
 * Publicador Automatizado de Artigos Diários MBC nas Redes Sociais (Facebook + Instagram)
 * Usa exclusivamente a Meta Graph API oficial (zero dependências externas, Node.js 24 nativo).
 *
 * Funcionalidades:
 *  - Gera legendas formatadas para Facebook (com link clicável direto) e Instagram (carrossel 4 slides).
 *  - Valida todas as legendas no Gate Editorial (zero acusação, zero conselho de ativo irregular, LGPD).
 *  - Idempotente: registra cada publicação em escritor/dados/publicacoes_sociais.json e nunca duplica.
 *  - Verifica disponibilidade HTTPS dos 4 slides em https://brasilconhece.com.br/artigos/cards/<id>/ antes de publicar.
 *  - Nunca imprime tokens de acesso nos logs.
 *
 * Modos de uso:
 *  node escritor/social/publicar_redes_sociais.mjs --dry-run
 *  node escritor/social/publicar_redes_sociais.mjs --verificar-credenciais
 *  node escritor/social/publicar_redes_sociais.mjs [--artigo-id=<id>] [--forcar]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

const ARTIGOS_FILE = path.join(ROOT, 'escritor', 'dados', 'artigos_diarios.json');
const CARDS_DIR = path.join(ROOT, 'escritor', 'dados', 'cards');
const REGISTRO_FILE = path.join(ROOT, 'escritor', 'dados', 'publicacoes_sociais.json');

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v22.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;
const SITE_BASE = (process.env.MBC_SITE_BASE || 'https://brasilconhece.com.br').replace(/\/+$/, '');

const HASHTAGS_POR_TRILHA = {
  economia: '#BrasilConhece #EconomiaBrasileira #BancoCentral #Selic #DadosOficiais #EducacaoEconomica',
  protecao: '#BrasilConhece #EducacaoFinanceira #ProtecaoFinanceira #DadosOficiais #CidadaniaAtiva',
  cidadania: '#BrasilConhece #CidadaniaAtiva #TransparenciaPublica #EmendasParlamentares #LAI #DadosOficiais',
  congresso: '#BrasilConhece #CongressoNacional #Votacoes #Transparencia #CidadaniaAtiva #DadosOficiais',
  data_civica: '#BrasilConhece #HistoriaDoBrasil #Cidadania #MemoriaCivica #DadosOficiais',
};

const PADROES_BLOQUEADOS_SOCIAL = [
  { codigo: 'acusacao_crime', regex: /\b(corrupto|corrupta|ladr[aã]o|ladra|criminoso|criminosa|desviou dinheiro|roubou verba|quadrilha)\b/i },
  { codigo: 'recomendacao_ativo_irregular', regex: /\b(compre a[cç][oõ]es de|invista tudo em|retorno garantido|lucro garantido|dica quente de investimento)\b/i },
  { codigo: 'cpf_lgpd', regex: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/ },
];

export function validarLegendaSocial(texto, canal = 'social') {
  const erros = [];
  const t = String(texto || '').trim();
  if (t.length < 80) erros.push(`${canal}: legenda curta demais (${t.length} chars)`);
  if (t.length > 2150) erros.push(`${canal}: legenda excede limite seguro do Instagram (${t.length} > 2150 chars)`);
  for (const r of PADROES_BLOQUEADOS_SOCIAL) {
    if (r.regex.test(t)) erros.push(`${canal}: violação do Gate Editorial (${r.codigo})`);
  }
  return { aprovado: erros.length === 0, erros };
}

function fmtDataBr(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function montarLegendas(artigo) {
  const urlArtigo = `${SITE_BASE}/artigos/${encodeURIComponent(artigo.id)}.html`;
  const hashtags = HASHTAGS_POR_TRILHA[artigo.trilha] || '#BrasilConhece #CidadaniaAtiva #DadosOficiais';
  const trilhaLabel = artigo.trilha_label || 'Artigo Cidadão';
  const passos = (artigo.dica_cidada?.passos || []).slice(0, 3);
  const primeiroFato = artigo.secoes?.[0]?.paragrafos?.[0] || artigo.subtitulo || '';
  const resumoCurto = primeiroFato.length > 340 ? `${primeiroFato.slice(0, 337).trim()}...` : primeiroFato;

  const blocosPassos = passos.length
    ? `\n\n🧭 ${artigo.dica_cidada?.titulo || 'O que você pode fazer hoje'}:\n${passos.map((p, i) => `${i + 1}. ${p}`).join('\n')}`
    : '';

  const legendaInstagram = [
    `🇧🇷 ${artigo.titulo}`,
    '',
    `📌 ${trilhaLabel} · ${fmtDataBr(artigo.data)}`,
    '',
    artigo.subtitulo,
    '',
    `📊 Em números oficiais: ${resumoCurto}`,
    blocosPassos.trim() ? `\n${blocosPassos.trim()}` : '',
    '',
    `💬 Para refletir: ${artigo.pergunta_reflexao}`,
    'Comente sua visão abaixo com respeito e salve este carrossel para consultar depois.',
    '',
    '🔗 Leia o artigo completo, confira as fontes oficiais e teste o Simulador no link da bio: brasilconhece.com.br',
    '',
    'ℹ️ Conteúdo educativo, apartidário e 100% baseado em fontes oficiais (IBGE, BCB, Tesouro, CGU, Câmara e Senado).',
    '',
    hashtags,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')
    .slice(0, 2100);

  const legendaFacebook = [
    `🇧🇷 ${artigo.titulo}`,
    '',
    `📌 ${trilhaLabel} · ${fmtDataBr(artigo.data)}`,
    '',
    artigo.subtitulo,
    '',
    `📊 ${resumoCurto}`,
    blocosPassos.trim() ? `\n${blocosPassos.trim()}` : '',
    '',
    `💬 Para refletir: ${artigo.pergunta_reflexao}`,
    '',
    `🔗 Leia o artigo completo com todas as fontes oficiais: ${urlArtigo}`,
    '',
    'ℹ️ Movimento Brasil Conhece (MBC): portal aberto, apartidário e auditável.',
    hashtags,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')
    .slice(0, 2100);

  return {
    urlArtigo,
    legendaInstagram,
    legendaFacebook,
    slidesUrls: [1, 2, 3, 4].map((n) => `${SITE_BASE}/artigos/cards/${artigo.id}/slide_0${n}.jpg`),
    slidesLocais: [1, 2, 3, 4].map((n) => path.join(CARDS_DIR, artigo.id, `slide_0${n}.jpg`)),
  };
}

function carregarRegistro() {
  if (!fs.existsSync(REGISTRO_FILE)) {
    return {
      meta: {
        atualizado_em_utc: new Date().toISOString(),
        versao_schema: '1.0.0',
        descricao: 'Registro auditável e idempotente de publicações do MBC no Facebook e Instagram.',
      },
      publicacoes: [],
    };
  }
  return JSON.parse(fs.readFileSync(REGISTRO_FILE, 'utf8'));
}

function salvarRegistro(reg) {
  reg.meta = {
    ...(reg.meta || {}),
    atualizado_em_utc: new Date().toISOString(),
    total_publicacoes: (reg.publicacoes || []).length,
  };
  fs.writeFileSync(REGISTRO_FILE, JSON.stringify(reg, null, 2), 'utf8');
}

function escolherArtigoAlvo(artigos, registro, { artigoId = null, forcar = false } = {}) {
  if (artigoId) {
    const found = artigos.find((a) => a.id === artigoId);
    if (!found) throw new Error(`Artigo '${artigoId}' não encontrado em artigos_diarios.json`);
    return found;
  }
  if (forcar) return artigos[0];
  const publicadosCompletos = new Set(
    (registro.publicacoes || [])
      .filter((p) => p.fb_post_id && p.ig_media_id)
      .map((p) => p.artigo_id)
  );
  // Procura o artigo mais recente que ainda não foi publicado nos dois canais
  return artigos.find((a) => !publicadosCompletos.has(a.id)) || null;
}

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
        if (v !== undefined && v !== null) {
          body.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
        }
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
    throw new Error(`Meta Graph API retornou resposta não-JSON (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
  if (!res.ok || json.error) {
    const err = json.error || {};
    throw new Error(
      `Meta Graph API erro (HTTP ${res.status}, code=${err.code || 'N/A'}, subcode=${err.error_subcode || 'N/A'}): ${err.message || text.slice(0, 240)}`
    );
  }
  return json;
}

async function resolverAtivosMeta(systemToken, fbPageId, explicitIgId = null) {
  const page = await graphRequest(`${fbPageId}`, {
    method: 'GET',
    params: { fields: 'id,name,access_token,instagram_business_account{id,username}' },
    accessToken: systemToken,
  });

  if (!page.access_token) {
    throw new Error(
      'Não foi possível obter o Page Access Token a partir do META_ACCESS_TOKEN. Verifique se o Usuário do Sistema tem Controle Total da Página e permissão pages_manage_posts.'
    );
  }

  const igId = explicitIgId || page.instagram_business_account?.id || null;
  const igUsername = page.instagram_business_account?.username || null;

  return {
    pageId: page.id,
    pageName: page.name,
    pageToken: page.access_token,
    igUserId: igId,
    igUsername,
  };
}

async function aguardarCardsPublicos(slidesUrls, tentativas = 8, intervaloMs = 10000) {
  for (let i = 1; i <= tentativas; i += 1) {
    const resultados = await Promise.all(
      slidesUrls.map(async (u) => {
        try {
          const r = await fetch(u, { method: 'HEAD' });
          const ct = r.headers.get('content-type') || '';
          return { url: u, ok: r.ok && ct.includes('image'), status: r.status, ct };
        } catch (err) {
          return { url: u, ok: false, status: 0, err: err.message };
        }
      })
    );
    if (resultados.every((x) => x.ok)) {
      return true;
    }
    if (i < tentativas) {
      console.log(`Aguardando propagação CDN dos cards (${i}/${tentativas})...`);
      await new Promise((r) => setTimeout(r, intervaloMs));
    } else {
      throw new Error(`Cards públicos ainda indisponíveis após ${tentativas} tentativas: ${JSON.stringify(resultados)}`);
    }
  }
  return false;
}

async function aguardarContainerIg(igContainerId, token, maxTentativas = 24, intervaloMs = 3000) {
  for (let i = 1; i <= maxTentativas; i += 1) {
    const st = await graphRequest(`${igContainerId}`, {
      method: 'GET',
      params: { fields: 'status_code,status' },
      accessToken: token,
    });
    const code = st.status_code || 'IN_PROGRESS';
    if (code === 'FINISHED' || code === 'PUBLISHED') return st;
    if (code === 'ERROR' || code === 'EXPIRED') {
      throw new Error(`Container Instagram ${igContainerId} falhou com status ${code}: ${st.status || ''}`);
    }
    await new Promise((r) => setTimeout(r, intervaloMs));
  }
  throw new Error(`Timeout aguardando container Instagram ${igContainerId} ficar FINISHED.`);
}

async function publicarNoFacebook({ pageId, pageToken, slidesUrls, legendaFacebook }) {
  // Sobe os 4 slides como fotos não publicadas e junta em 1 post multi-foto no feed da Página
  const photoIds = [];
  for (const imageUrl of slidesUrls) {
    const resp = await graphRequest(`${pageId}/photos`, {
      method: 'POST',
      params: {
        url: imageUrl,
        published: 'false',
      },
      accessToken: pageToken,
    });
    photoIds.push(resp.id);
  }

  const params = { message: legendaFacebook };
  photoIds.forEach((pid, idx) => {
    params[`attached_media[${idx}]`] = JSON.stringify({ media_fbid: pid });
  });

  const feedResp = await graphRequest(`${pageId}/feed`, {
    method: 'POST',
    params,
    accessToken: pageToken,
  });

  return {
    fb_post_id: feedResp.id,
    fb_photo_ids: photoIds,
  };
}

async function publicarNoInstagram({ igUserId, accessToken, slidesUrls, legendaInstagram }) {
  // 1. Cria 4 containers filhos do carrossel
  const childIds = [];
  for (const imageUrl of slidesUrls) {
    const child = await graphRequest(`${igUserId}/media`, {
      method: 'POST',
      params: {
        image_url: imageUrl,
        is_carousel_item: 'true',
      },
      accessToken,
    });
    childIds.push(child.id);
  }

  // 2. Aguarda cada filho ficar FINISHED
  for (const cid of childIds) {
    await aguardarContainerIg(cid, accessToken);
  }

  // 3. Cria o container pai CAROUSEL
  const parent = await graphRequest(`${igUserId}/media`, {
    method: 'POST',
    params: {
      media_type: 'CAROUSEL',
      children: childIds.join(','),
      caption: legendaInstagram,
    },
    accessToken,
  });

  await aguardarContainerIg(parent.id, accessToken);

  // 4. Publica no feed do @brasilconhece
  const published = await graphRequest(`${igUserId}/media_publish`, {
    method: 'POST',
    params: {
      creation_id: parent.id,
    },
    accessToken,
  });

  return {
    ig_media_id: published.id,
    ig_carousel_container_id: parent.id,
    ig_child_ids: childIds,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const verificarCredenciais = args.includes('--verificar-credenciais');
  const forcar = args.includes('--forcar');
  const argArtigo = args.find((a) => a.startsWith('--artigo-id='));
  const artigoId = argArtigo ? argArtigo.split('=')[1] : null;

  if (verificarCredenciais) {
    const token = process.env.META_ACCESS_TOKEN;
    const pageId = process.env.META_FB_PAGE_ID;
    if (!token || !pageId) {
      throw new Error('Defina META_ACCESS_TOKEN e META_FB_PAGE_ID para verificar credenciais.');
    }
    const ativos = await resolverAtivosMeta(token, pageId, process.env.META_IG_USER_ID || null);
    console.log(
      JSON.stringify(
        {
          status: 'credenciais_ok',
          graph_version: GRAPH_VERSION,
          facebook_page_id: ativos.pageId,
          facebook_page_name: ativos.pageName,
          page_token_obtido: Boolean(ativos.pageToken),
          instagram_business_id: ativos.igUserId,
          instagram_username: ativos.igUsername,
        },
        null,
        2
      )
    );
    if (!ativos.igUserId) {
      console.warn(
        'AVISO: instagram_business_account não retornou vinculado à Página. Verifique se @brasilconhece foi atribuído ao Usuário do Sistema no Meta Business Suite.'
      );
    }
    return;
  }

  if (!fs.existsSync(ARTIGOS_FILE)) {
    throw new Error(`Arquivo de artigos não encontrado: ${ARTIGOS_FILE}`);
  }
  const acervo = JSON.parse(fs.readFileSync(ARTIGOS_FILE, 'utf8'));
  const artigos = acervo.artigos || [];
  if (!artigos.length) throw new Error('Nenhum artigo disponível em artigos_diarios.json');

  const registro = carregarRegistro();
  const alvo = escolherArtigoAlvo(artigos, registro, { artigoId, forcar });

  if (!alvo) {
    console.log(
      JSON.stringify(
        {
          status: 'nada_pendente',
          mensagem: 'Todos os artigos disponíveis já foram publicados no Facebook e no Instagram.',
        },
        null,
        2
      )
    );
    return;
  }

  const pacote = montarLegendas(alvo);
  const valFb = validarLegendaSocial(pacote.legendaFacebook, 'facebook');
  const valIg = validarLegendaSocial(pacote.legendaInstagram, 'instagram');
  if (!valFb.aprovado || !valIg.aprovado) {
    throw new Error(`Gate Editorial bloqueou legenda social: ${[...valFb.erros, ...valIg.erros].join('; ')}`);
  }

  const faltandoLocais = pacote.slidesLocais.filter((p) => !fs.existsSync(p));
  if (faltandoLocais.length > 0) {
    throw new Error(
      `Slides locais não encontrados para ${alvo.id}. Rode antes: python escritor/social/gerar_cards_artigo.py --artigo-id=${alvo.id}`
    );
  }

  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          status: 'dry_run_aprovado',
          artigo_id: alvo.id,
          data: alvo.data,
          trilha: alvo.trilha,
          titulo: alvo.titulo,
          slides_verificados: pacote.slidesLocais.length,
          slides_urls: pacote.slidesUrls,
          gate_facebook: valFb,
          gate_instagram: valIg,
          preview_facebook_chars: pacote.legendaFacebook.length,
          preview_instagram_chars: pacote.legendaInstagram.length,
        },
        null,
        2
      )
    );
    return;
  }

  const token = process.env.META_ACCESS_TOKEN;
  const fbPageId = process.env.META_FB_PAGE_ID;
  if (!token || !fbPageId) {
    console.log(
      JSON.stringify(
        {
          status: 'pulado_sem_credenciais',
          mensagem: 'META_ACCESS_TOKEN ou META_FB_PAGE_ID ausentes; publicação social ignorada com segurança.',
        },
        null,
        2
      )
    );
    return;
  }

  const ativos = await resolverAtivosMeta(token, fbPageId, process.env.META_IG_USER_ID || null);
  await aguardarCardsPublicos(pacote.slidesUrls);

  let entrada = (registro.publicacoes || []).find((p) => p.artigo_id === alvo.id);
  if (!entrada) {
    entrada = {
      artigo_id: alvo.id,
      data_artigo: alvo.data,
      trilha: alvo.trilha,
      titulo: alvo.titulo,
      url_artigo: pacote.urlArtigo,
      slides_urls: pacote.slidesUrls,
      fb_post_id: null,
      ig_media_id: null,
      ig_username: ativos.igUsername || null,
      publicado_em_utc: null,
    };
    registro.publicacoes.unshift(entrada);
  }

  const resultados = { artigo_id: alvo.id, facebook: 'ja_publicado', instagram: 'ja_publicado' };

  if (!entrada.fb_post_id || forcar) {
    const fbRes = await publicarNoFacebook({
      pageId: ativos.pageId,
      pageToken: ativos.pageToken,
      slidesUrls: pacote.slidesUrls,
      legendaFacebook: pacote.legendaFacebook,
    });
    entrada.fb_post_id = fbRes.fb_post_id;
    resultados.facebook = `publicado:${fbRes.fb_post_id}`;
  }

  if (ativos.igUserId) {
    if (!entrada.ig_media_id || forcar) {
      // Instagram Graph API usa o System User Token com instagram_content_publish (ou Page Token se autorizado)
      const igRes = await publicarNoInstagram({
        igUserId: ativos.igUserId,
        accessToken: token,
        slidesUrls: pacote.slidesUrls,
        legendaInstagram: pacote.legendaInstagram,
      });
      entrada.ig_media_id = igRes.ig_media_id;
      entrada.ig_username = ativos.igUsername || entrada.ig_username;
      resultados.instagram = `publicado:${igRes.ig_media_id}`;
    }
  } else {
    resultados.instagram = 'nao_vinculado_no_graph_api';
  }

  entrada.publicado_em_utc = new Date().toISOString();
  salvarRegistro(registro);

  console.log(JSON.stringify({ status: 'ok', ...resultados }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error('ERRO no publicador social MBC:', err.message);
    process.exit(1);
  });
}
