#!/usr/bin/env node
/**
 * Pipeline Completo — Pilar 5: PL Participativa & Iniciativa Popular (MBC)
 * Agente 1 (Coleta Senado + TSE) -> SQLite -> Agente 3 (Conteúdo) -> Agente 2 (Gate) -> Bundle Web
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { coletarDadosParticipativos } from './conectores/coletar_sugs_senado.mjs';
import { construirBancoParticipativo } from './banco/construir_banco.mjs';
import { gerarConteudoParticipativo } from './conteudo/gerar_conteudo_pl.mjs';
import { auditarParticipativo } from './validador/auditar_participativo.mjs';
import { gerarPaginasWebPl } from './gerar_paginas_web.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_WEB_JS = path.join(ROOT, 'saidas', 'pl_participativa_web', 'dados_pl_participativa.js');

export async function rodarPipelineParticipativo({ offline = false } = {}) {
  console.log('=== [1/4] Agente 1 — Coleta Oficial Senado (SUGs) & Base TSE ===');
  const col = await coletarDadosParticipativos({ offline });
  console.log(`OK: ${col.totalSugs} SUGs (2024–2026) + ${col.totalUfsTse} UFs TSE com SHA-256.`);

  console.log('=== [2/4] Agente 1 — Banco Normalizado pl_participativa.sqlite ===');
  const dbRes = construirBancoParticipativo();
  console.log(`OK: ${dbRes.totalSugs} SUGs, ${dbRes.totalUfs} UFs TSE, ${dbRes.totalPropostas} propostas-piloto.`);

  console.log('=== [3/4] Agente 3 — Compilação de Conteúdo Cidadão ===');
  const conteudo = gerarConteudoParticipativo();
  console.log(`OK: ${conteudo.resumo.sugs_em_tramitacao} SUGs tramitando, ${conteudo.resumo.sugs_aprovadas_ou_pl} aprovadas/PL.`);

  console.log('=== [4/4] Agente 2 — Revisão Anti-Viés, LGPD & Gate de Publicação ===');
  const parecer = auditarParticipativo();
  console.log(`Parecer Agente 2: ${parecer.veredito} (${parecer.checks_aprovados}/${parecer.total_checks} critérios, ${parecer.total_erros} erros).`);
  if (parecer.veredito !== 'APROVADO') {
    throw new Error('Publicação bloqueada pelo Agente 2.');
  }

  const bundle = { ...conteudo, parecer_agente2: parecer };
  fs.mkdirSync(path.dirname(OUT_WEB_JS), { recursive: true });
  const jsContent = `// Arquivo gerado automaticamente por pl_participativa/rodar_pipeline.mjs\n// Nao editar manualmente.\nwindow.PL_PARTICIPATIVA_MBC_DATA = ${JSON.stringify(bundle)};\n`;
  fs.writeFileSync(OUT_WEB_JS, jsContent, 'utf8');
  const paginasWeb = gerarPaginasWebPl();
  console.log(`PUBLICADO: ${OUT_WEB_JS} (${Buffer.byteLength(jsContent, 'utf8')} bytes) + ${paginasWeb.length} páginas MPA — Aprovado pelo Agente 2.`);
  return { col, dbRes, parecer, paginasWeb };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const offline = process.argv.includes('--offline');
  rodarPipelineParticipativo({ offline }).catch((err) => {
    console.error('FALHA no pipeline pl_participativa:', err.message);
    process.exit(1);
  });
}
