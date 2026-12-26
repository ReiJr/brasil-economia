#!/usr/bin/env node
/**
 * Orquestrador Determinístico do Pilar Meio Ambiente (MBC)
 *
 * Fluxo obrigatório dos 3 Agentes:
 *   1. Agente 1 (Busca & Indexação): coleta raw + manifesto SHA-256 + SQLite + cruzamento congresso.sqlite
 *   2. Agente 3 (Compilação de Conteúdo): gera conteudo_ambiental.json exclusivamente do SQLite
 *   3. Agente 2 (Revisor de Dados & Anti-Viés): audita raw + SQLite + conteúdo e emite parecer
 *   4. Agente 3 (Publicação Web): grava saidas/meio_ambiente_web/dados_meio_ambiente.js SOMENTE se APROVADO
 */

import { fileURLToPath, pathToFileURL } from 'node:url';
import { coletarDadosAmbientais } from './conectores/coletar_dados_ambientais.mjs';
import { construirBancoAmbiental } from './banco/construir_banco.mjs';
import { gerarConteudoAmbiental, publicarBundleWeb } from './conteudo/gerar_conteudo_ambiental.mjs';
import { auditarMeioAmbiente } from './validador/auditar_meio_ambiente.mjs';

export async function rodarPipelineAmbiental({ online = false } = {}) {
  console.log('=== [1/4] Agente 1 — Coleta de Fontes Oficiais & Manifesto SHA-256 ===');
  const manifesto = await coletarDadosAmbientais({ online });
  console.log(`OK: ${manifesto.total_arquivos} fontes oficiais registradas com SHA-256.`);

  console.log('=== [2/4] Agente 1 — Indexação SQLite & Cruzamento com Congresso MBC ===');
  const banco = construirBancoAmbiental();
  console.log(
    `OK: ${banco.indicadores_ambientais} indicadores, ${banco.comparativos_escala} comparativos, ${banco.lacunas_ambientais} lacunas/LAI, ${banco.pautas_congresso_ambiente} pautas do Congresso.`
  );

  console.log('=== [3/4] Agente 3 — Compilação de Conteúdo Cidadão (Mitos, Verdades & Guias) ===');
  const conteudo = gerarConteudoAmbiental();
  console.log(
    `OK: ${conteudo.resumo.total_mitos_verdades} cards Mito vs. Verdade, ${conteudo.guia_cobranca.length} rotas de cobrança e ${conteudo.resumo.total_termos_glossario} termos de glossário.`
  );

  console.log('=== [4/4] Agente 2 — Revisão de Dados, Anti-Viés & Gate de Publicação ===');
  const parecer = auditarMeioAmbiente();
  console.log(`Parecer Agente 2: ${parecer.veredito} (${parecer.checks_aprovados}/${parecer.total_checks} critérios, ${parecer.total_erros} erros).`);

  if (!parecer.aprovado) {
    throw new Error(`Pipeline interrompido pelo Agente 2: ${parecer.total_erros} erro(s) bloqueante(s).`);
  }

  const pub = publicarBundleWeb();
  console.log(`PUBLICADO: ${pub.arquivo} (${pub.bytes} bytes) — Aprovado pelo Agente 2.`);
  return { manifesto, banco, conteudo: conteudo.resumo, parecer: parecer.veredito, pub };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const online = process.argv.includes('--online');
  rodarPipelineAmbiental({ online }).catch((err) => {
    console.error('FALHA no pipeline ambiental:', err.message);
    process.exit(1);
  });
}
