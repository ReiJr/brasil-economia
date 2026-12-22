#!/usr/bin/env node
/**
 * Agente UX/UI — Mapeador Automático de Mudanças e Indexação no Portal MBC
 * Roda em todo push/PR no GitHub Actions (e localmente):
 *  1. Mapeia via git diff o que mudou (novo estudo de Economia, novo pilar como STF, Congresso, Emendas, UX/UI).
 *  2. Audita o portal completo (WCAG 2.2 AA, Mobile, Contraste, SEO/GEO) + valida qualquer pilar plug-and-play descoberto.
 *  3. Gera portal_mbc/ux_ui/MAPA_MUDANCAS_PORTAL.md e publica o painel no $GITHUB_STEP_SUMMARY.
 *  4. Com --com-ia (se houver novidade estrutural de conteúdo/pilar), pede ao Azure AI Foundry sugestões
 *     concretas de copy cidadã, chips de busca e UX/UI para a próxima iteração (sem alterar produção sozinho).
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { descobrirEstudosEconomia, descobrirPilaresExternos } from '../scripts/descobrir_modulos.mjs';
import { auditarPortalUxUi } from './auditar_ux_ui.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const DIST = path.join(ROOT, 'dist', 'mbc');
const OUT_MD = path.join(__dirname, 'MAPA_MUDANCAS_PORTAL.md');
const PROMPT_PATH = path.join(__dirname, '01_agente_ux_ui_mbc.md');

function coletarArquivosAlterados() {
  try {
    const out = execSync('git diff --name-status HEAD~1 HEAD', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (!out) return [];
    return out.split(/\r?\n/).map((line) => {
      const [status, ...rest] = line.split('\t');
      return { status: status.trim(), arquivo: rest.join('\t').trim() };
    });
  } catch {
    return [];
  }
}

function classificarImpactos(mudancas) {
  const categorias = {
    economia_ou_estudos: [],
    novos_pilares_saidas: [],
    emendas: [],
    congresso: [],
    artigos_ou_social: [],
    ux_ui_ou_portal: [],
  };

  for (const m of mudancas) {
    const f = m.arquivo;
    if (/^(saidas\/simulador_web|estudos|dados)\//.test(f)) categorias.economia_ou_estudos.push(m);
    else if (/^saidas\/(?!simulador_web|radar_emendas|congresso_web)[^/]+\//.test(f)) categorias.novos_pilares_saidas.push(m);
    else if (/^(saidas\/radar_emendas|transparencia)\//.test(f)) categorias.emendas.push(m);
    else if (/^(saidas\/congresso_web|legislativo)\//.test(f)) categorias.congresso.push(m);
    else if (/^escritor\//.test(f)) categorias.artigos_ou_social.push(m);
    else if (/^portal_mbc\//.test(f)) categorias.ux_ui_ou_portal.push(m);
  }
  return categorias;
}

function auditarPilaresExtrasNoBuild(pilaresExtras) {
  return pilaresExtras.map((px) => {
    const htmlPath = path.join(DIST, px.id, 'index.html');
    const existe = fs.existsSync(htmlPath);
    if (!existe) {
      return { id: px.id, ok: false, detalhes: ['index.html não encontrado em dist/mbc/' + px.id] };
    }
    const html = fs.readFileSync(htmlPath, 'utf8');
    const checks = [
      { ok: html.includes('mbc-shell.js') && html.includes('mbc-shell.css'), msg: 'Barra global MBC injetada' },
      { ok: /<meta[^>]+name=["']viewport["']/i.test(html), msg: 'Viewport mobile presente' },
      { ok: !/https?:\/\/.*(cdn|googleapis|unpkg|jsdelivr|cloudflare)/i.test(html), msg: 'Zero CDNs externos' },
      { ok: /<h1\b/i.test(html), msg: 'Título principal <h1> presente' },
    ];
    return {
      id: px.id,
      titulo: px.titulo,
      ok: checks.every((c) => c.ok),
      checks,
    };
  });
}

async function sugerirMelhoriasIa({ impactos, eco, pilaresExtras, auditoria }) {
  const endpoint = process.env.AZURE_AI_ENDPOINT;
  const apiKey = process.env.AZURE_AI_API_KEY;
  const deployment = process.env.AZURE_AI_DEPLOYMENT || 'gpt-4.1-mini';
  if (!endpoint || !apiKey) return null;

  const temNovidadeConteudo =
    impactos.economia_ou_estudos.length > 0 ||
    impactos.novos_pilares_saidas.length > 0 ||
    eco.novos_detectados.length > 0;
  if (!temNovidadeConteudo) return null;

  const promptSistema = fs.existsSync(PROMPT_PATH) ? fs.readFileSync(PROMPT_PATH, 'utf8') : 'Você é o Agente UX/UI do Portal MBC.';
  const url = `${endpoint.replace(/\/+$/, '')}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=2024-10-21`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
    body: JSON.stringify({
      temperature: 0.3,
      max_tokens: 700,
      messages: [
        { role: 'system', content: promptSistema },
        {
          role: 'user',
          content: `Mapeamos novas atualizações no Portal Movimento Brasil Conhece:\n- Novos estudos/abas em Economia detectados: ${JSON.stringify(eco.novos_detectados)}\n- Total de estudos de Economia indexados: ${eco.estudos.length}\n- Pilares plug-and-play ativos: ${JSON.stringify(pilaresExtras.map((p) => ({ id: p.id, titulo: p.titulo })))}\n- Mudanças em Economia/Estudos: ${impactos.economia_ou_estudos.length} arquivo(s)\n- Mudanças em Novos Pilares: ${impactos.novos_pilares_saidas.length} arquivo(s)\n- Score UX/UI atual: ${auditoria.score_ux_ui}/100\n\nGere em português claro (máx. 6 bullets curtos):\n1) 2 sugestões de chips de "Perguntas Rápidas" para o Hero;\n2) 2 recomendações de UX/UI (Nielsen / Lei de Hick / Mobile) para destacar essa atualização;\n3) 1 checklist rápido antes de divulgar no Instagram/Facebook.`,
        },
      ],
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || null;
}

async function main() {
  const comIa = process.argv.includes('--com-ia');
  const mudancas = coletarArquivosAlterados();
  const impactos = classificarImpactos(mudancas);
  const eco = descobrirEstudosEconomia(path.join(ROOT, 'saidas', 'simulador_web'), path.join(ROOT, 'estudos'));
  const pilaresExtras = descobrirPilaresExternos(path.join(ROOT, 'saidas'));
  const auditoria = auditarPortalUxUi();
  const auditExtras = auditarPilaresExtrasNoBuild(pilaresExtras);
  const sugestoesIa = comIa ? await sugerirMelhoriasIa({ impactos, eco, pilaresExtras, auditoria }) : null;

  const linhas = [
    '# Mapa Automático de Mudanças & Indexação UX/UI — Portal MBC',
    '',
    `- **Gerado em (UTC):** \`${new Date().toISOString()}\``,
    `- **Score UX/UI & WCAG 2.2 AA:** **${auditoria.score_ux_ui}/100** (${auditoria.checks_aprovados}/${auditoria.total_checks})`,
    `- **Estudos/Abas de Economia auto-indexados:** **${eco.estudos.length}** (${eco.pastas_estudos.length} pastas em \`estudos/\`)`,
    `- **Pilares Plug-and-Play auto-descobertos:** **${pilaresExtras.length}** ${pilaresExtras.length ? `(${pilaresExtras.map((p) => p.id).join(', ')})` : '(pronto para receber ex.: `saidas/stf_web/`)'}`,
    '',
    '## 1. Resumo das Mudanças Detectadas no Commit',
    '',
    `| Frente | Arquivos Alterados | Auto-Indexação Aplicada |`,
    `|---|---:|---|`,
    `| Economia & Estudos | ${impactos.economia_ou_estudos.length} | Home + Busca + \`api/v1/economia.json\` + \`sitemap.xml\` + \`llms.txt\` |`,
    `| Novos Pilares (\`saidas/*_web\`) | ${impactos.novos_pilares_saidas.length} | Barra Global + Menu Mobile + Home + Busca + SEO/GEO |`,
    `| Emendas Parlamentares | ${impactos.emendas.length} | Radar + Busca + \`api/v1/emendas.json\` |`,
    `| Congresso Nacional | ${impactos.congresso.length} | Pulso Cívico + Busca + \`api/v1/congresso.json\` |`,
    `| Artigos Diários & Social | ${impactos.artigos_ou_social.length} | Páginas \`/artigos/*.html\` + RSS + Cards 1080×1350 |`,
    `| Portal UX/UI & Shell | ${impactos.ux_ui_ou_portal.length} | Auditoria WCAG 2.2 AA + Mobile |`,
    '',
    '## 2. Estudos de Economia Auto-Indexados Agora',
    '',
    ...eco.estudos.map((e, i) => `${i + 1}. **${e.titulo}** (\`${e.aba}\`)${e.autodescoberto ? ' — 🆕 *Auto-descoberto*' : ''}`),
    '',
  ];

  if (auditExtras.length > 0) {
    linhas.push('## 3. Validação Automática de Pilares Plug-and-Play', '');
    for (const ax of auditExtras) {
      linhas.push(`- **${ax.titulo || ax.id}** (\`/${ax.id}/index.html\`): ${ax.ok ? '✅ Aprovado' : '⚠️ Atenção'}`);
      for (const c of ax.checks || []) {
        linhas.push(`  - ${c.ok ? '✅' : '❌'} ${c.msg}`);
      }
    }
    linhas.push('');
  }

  if (sugestoesIa) {
    linhas.push('## 4. Recomendações do Agente UX/UI (Azure AI Foundry)', '', sugestoesIa, '');
  }

  const md = linhas.join('\n');
  fs.writeFileSync(OUT_MD, md, 'utf8');

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${md}\n`, 'utf8');
  }

  console.log(
    JSON.stringify(
      {
        status: auditoria.score_ux_ui >= 90 && auditExtras.every((a) => a.ok) ? 'ok' : 'atencao',
        score_ux_ui: auditoria.score_ux_ui,
        estudos_economia_indexados: eco.estudos.length,
        novos_estudos_detectados: eco.novos_detectados,
        pilares_extras_descobertos: pilaresExtras.map((p) => p.id),
        sugestoes_ia_geradas: Boolean(sugestoesIa),
        mapa_md: OUT_MD,
      },
      null,
      2
    )
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error('ERRO no mapeador UX/UI:', err.message);
    process.exit(1);
  });
}
