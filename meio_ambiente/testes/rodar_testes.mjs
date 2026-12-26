#!/usr/bin/env node
/**
 * Suíte de Testes Automatizados do Módulo Meio Ambiente (MBC)
 * Testa Agente 1 (Coleta + SQLite), Agente 2 (Revisor Anti-Viés/Não-Acusação) e Agente 3 (Conteúdo & Publicação).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { auditarMeioAmbiente } from '../validador/auditar_meio_ambiente.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const DB_PATH = path.join(ROOT, 'meio_ambiente', 'dados', 'processed', 'meio_ambiente.sqlite');
const RAW_MANIFESTO = path.join(ROOT, 'meio_ambiente', 'dados', 'raw', 'manifesto_raw.json');
const WEB_DATA = path.join(ROOT, 'saidas', 'meio_ambiente_web', 'dados_meio_ambiente.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`OK   : ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FALHA: ${name} -> ${err.message}`);
    process.exitCode = 1;
  }
}

test('Agente 1 gerou manifesto_raw.json com >= 6 fontes oficiais e SHA-256 válidos', () => {
  assert.ok(fs.existsSync(RAW_MANIFESTO), 'manifesto_raw.json ausente');
  const m = JSON.parse(fs.readFileSync(RAW_MANIFESTO, 'utf8'));
  assert.ok(m.total_arquivos >= 6, 'menos de 6 fontes oficiais');
  for (const a of m.arquivos) {
    assert.match(a.raw_sha256, /^[a-f0-9]{64}$/, `SHA-256 inválido em ${a.arquivo}`);
    assert.ok(a.fonte_url.startsWith('https://'), `URL inválida em ${a.arquivo}`);
  }
});

test('Agente 1 construiu meio_ambiente.sqlite com tabelas normalizadas e proveniência', () => {
  assert.ok(fs.existsSync(DB_PATH), 'meio_ambiente.sqlite ausente');
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const cInd = db.prepare('SELECT COUNT(*) AS n FROM indicadores_ambientais').get().n;
  const cComp = db.prepare('SELECT COUNT(*) AS n FROM comparativos_escala').get().n;
  const cLac = db.prepare('SELECT COUNT(*) AS n FROM lacunas_ambientais').get().n;
  const cLai = db.prepare("SELECT COUNT(*) AS n FROM pedidos_lai_ambiental WHERE status = 'rascunho_pendente_revisao'").get().n;
  db.close();
  assert.ok(cInd >= 14, `esperado >= 14 indicadores, obtido ${cInd}`);
  assert.ok(cComp >= 4, `esperado >= 4 comparativos, obtido ${cComp}`);
  assert.ok(cLac >= 4, `esperado >= 4 lacunas, obtido ${cLac}`);
  assert.equal(cLai, cLac, 'todas as minutas LAI devem estar em rascunho_pendente_revisao');
});

test('Agente 2 aprova base e conteúdos com 0 erros e steelmanning preenchido', () => {
  const parecer = auditarMeioAmbiente();
  assert.equal(parecer.veredito, 'APROVADO');
  assert.equal(parecer.total_erros, 0);
  assert.ok(parecer.advogado_do_diabo.objecao_economico_produtiva.length > 50);
  assert.ok(parecer.advogado_do_diabo.objecao_socioambiental.length > 50);
});

test('Agente 3 publicou dados_meio_ambiente.js válido em sandbox VM com 8 cards Mito vs. Verdade', () => {
  assert.ok(fs.existsSync(WEB_DATA), 'dados_meio_ambiente.js ausente');
  const code = fs.readFileSync(WEB_DATA, 'utf8');
  assert.ok(!/\b(NaN|Infinity)\b/.test(code), 'NaN ou Infinity no bundle web');
  assert.ok(!/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(code), 'possível CPF não mascarado (LGPD)');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const d = ctx.window.MEIO_AMBIENTE_MBC_DATA;
  assert.ok(d && d.resumo, 'MEIO_AMBIENTE_MBC_DATA ausente');
  assert.equal(d.mitos_verdades.length, 8, 'esperados 8 cards Mito vs. Verdade');
  assert.equal(d.parecer_agente2?.veredito, 'APROVADO', 'parecer do Agente 2 deve constar como APROVADO');
  assert.ok(d.el_nino?.video?.cenas?.length >= 5, 'El Niño deve conter roteiro de vídeo com >= 5 cenas');
  assert.ok(d.plantio_sp?.marcos_legais?.length >= 8, 'MVP Plantio SP deve conter >= 8 marcos legais (SP, Estado e União)');
  assert.ok(d.plantio_sp?.video?.cenas?.length >= 5, 'MVP Plantio SP deve conter roteiro de vídeo com >= 5 cenas');
  assert.ok(d.boletim_plantio_sp?.minutas_lai?.length === 3, 'Boletim Plantio SP deve conter 3 minutas LAI (SP, Estado e União)');
  assert.ok(d.boletim_plantio_sp?.video?.cenas?.length >= 5, 'Boletim Plantio SP deve conter roteiro de vídeo com >= 5 cenas');
  for (const srt of ['el_nino_ptbr.srt', 'plantio_sp_ptbr.srt', 'boletim_cobrar_plantio_sp_ptbr.srt']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'saidas', 'meio_ambiente_web', 'video', srt)), `SRT ausente: ${srt}`);
  }
  for (const card of d.mitos_verdades) {
    assert.ok(card.papel_empresas.length > 30, `card ${card.id} sem papel_empresas`);
    assert.ok(card.papel_estado.length > 30, `card ${card.id} sem papel_estado`);
    assert.ok(card.contraponto_equilibrado.length > 30, `card ${card.id} sem steelmanning`);
    assert.ok(card.como_cobrar.length >= 2, `card ${card.id} sem ações cívicas`);
  }
});

if (!process.exitCode) {
  console.log(`\nTODOS OS ${passed} TESTES DO MÓDULO MEIO AMBIENTE PASSARAM.`);
}
