#!/usr/bin/env node
/**
 * Suíte de Testes Automatizados — Pilar PL Participativa (MBC)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { auditarParticipativo } from '../validador/auditar_participativo.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const DB_PATH = path.join(ROOT, 'pl_participativa', 'dados', 'processed', 'pl_participativa.sqlite');
const WEB_DATA = path.join(ROOT, 'saidas', 'pl_participativa_web', 'dados_pl_participativa.js');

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

test('SQLite pl_participativa.sqlite possui SUGs do Senado, 27 UFs TSE e propostas-piloto', () => {
  assert.ok(fs.existsSync(DB_PATH), 'pl_participativa.sqlite ausente');
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const nSugs = db.prepare('SELECT COUNT(*) AS n FROM sugs_senado').get().n;
  const nUfs = db.prepare('SELECT COUNT(*) AS n FROM eleitorado_tse').get().n;
  const nProps = db.prepare('SELECT COUNT(*) AS n FROM propostas_mbc').get().n;
  db.close();
  assert.ok(nSugs >= 20, `esperado >= 20 SUGs, obtido ${nSugs}`);
  assert.equal(nUfs, 27, 'esperadas 27 UFs na base TSE');
  assert.ok(nProps >= 2, 'esperadas >= 2 propostas-piloto');
});

test('Agente 2 aprova dados participativos com 0 erros', () => {
  const parecer = auditarParticipativo();
  assert.equal(parecer.veredito, 'APROVADO');
  assert.equal(parecer.total_erros, 0);
});

test('Bundle web dados_pl_participativa.js carrega em sandbox VM sem NaN nem CPF', () => {
  assert.ok(fs.existsSync(WEB_DATA), 'dados_pl_participativa.js ausente');
  const code = fs.readFileSync(WEB_DATA, 'utf8');
  assert.ok(!/\b(NaN|Infinity)\b/.test(code), 'NaN/Infinity detectado');
  assert.ok(!/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(code), 'CPF exposto (LGPD)');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const d = ctx.window.PL_PARTICIPATIVA_MBC_DATA;
  assert.equal(d.parecer_agente2?.veredito, 'APROVADO');
  assert.equal(d.caminhos_constitucionais.length, 4);
  assert.ok(d.sugs_senado.length >= 20);
});

if (!process.exitCode) {
  console.log(`\nTODOS OS ${passed} TESTES DO MÓDULO PL PARTICIPATIVA PASSARAM.`);
}
