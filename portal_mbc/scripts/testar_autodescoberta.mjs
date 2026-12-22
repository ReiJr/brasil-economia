import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { descobrirEstudosEconomia, descobrirPilaresExternos } from './descobrir_modulos.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mbc-autodiscover-test-'));

try {
  // 1. Auto-descoberta real de Economia (7 estudos/abas analíticas atuais)
  const ecoReal = descobrirEstudosEconomia(
    path.join(ROOT, 'saidas', 'simulador_web'),
    path.join(ROOT, 'estudos')
  );
  assert.ok(ecoReal.estudos.length >= 7, `Esperado >= 7 estudos descobertos, veio ${ecoReal.estudos.length}`);
  assert.ok(ecoReal.estudos.some((e) => e.aba === 'tab-bc'), 'Deve descobrir automaticamente a aba Banco Central (tab-bc)');
  assert.ok(ecoReal.pastas_estudos.length >= 7, 'Deve listar as pastas 01..07 em estudos/');
  console.log(`PASS : Auto-descoberta real de Economia encontrou ${ecoReal.estudos.length} abas analíticas e ${ecoReal.pastas_estudos.length} pastas de estudo`);

  // 2. Simulação de um novo Estudo 08 (Reforma Tributária) adicionado ao HTML de Economia
  const simMockDir = path.join(tmpDir, 'simulador_web');
  fs.mkdirSync(simMockDir, { recursive: true });
  const htmlOriginal = fs.readFileSync(path.join(ROOT, 'saidas', 'simulador_web', 'index.html'), 'utf8');
  const htmlComEstudo08 = htmlOriginal
    .replace(
      'data-tab="tab-glossario"',
      'data-tab="tab-reforma"><span>Reforma Tributária (IBS/CBS)</span><span class="tab-pill-new">Novo</span></button><button type="button" class="tab-btn" data-tab="tab-glossario"'
    )
    .replace(
      '</main>',
      '<section id="tab-reforma"><h2>8. Reforma Tributária (IBS e CBS): Impacto no Consumo</h2><p class="citizen-only">Simulação aberta do impacto da reforma sobre cesta básica, serviços e estados.</p></section></main>'
    );
  fs.writeFileSync(path.join(simMockDir, 'index.html'), htmlComEstudo08, 'utf8');
  const ecoMock = descobrirEstudosEconomia(simMockDir);
  assert.ok(ecoMock.novos_detectados.includes('tab-reforma'), 'Deve auto-descobrir novo Estudo 08 (tab-reforma)');
  const est08 = ecoMock.estudos.find((e) => e.aba === 'tab-reforma');
  assert.ok(est08.titulo.includes('Reforma Tributária'), 'Deve extrair título do H2 da nova aba');
  assert.ok(est08.resumo.includes('cesta básica'), 'Deve extrair resumo cidadão da nova aba');
  console.log('PASS : Simulação de Estudo 08 em Economia auto-descoberta sem editar build_portal.mjs');

  // 3. Simulação de Novo Pilar Plug-and-Play: STF (com modulo.mbc.json) + Saúde (zero-config sem manifesto)
  const saidasMock = path.join(tmpDir, 'saidas');
  const stfDir = path.join(saidasMock, 'stf_web');
  const saudeDir = path.join(saidasMock, 'saude_web');
  fs.mkdirSync(stfDir, { recursive: true });
  fs.mkdirSync(saudeDir, { recursive: true });

  fs.writeFileSync(
    path.join(stfDir, 'index.html'),
    '<!DOCTYPE html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>STF Aberto</title></head><body><h1>STF Aberto</h1></body></html>',
    'utf8'
  );
  fs.copyFileSync(
    path.join(ROOT, 'portal_mbc', 'templates', 'modulo.mbc.example.json'),
    path.join(stfDir, 'modulo.mbc.json')
  );
  fs.writeFileSync(
    path.join(saudeDir, 'index.html'),
    '<!DOCTYPE html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Dados abertos do SUS e repasses municipais de saúde."><title>Saúde SUS</title></head><body><h1>Radar da Saúde SUS</h1></body></html>',
    'utf8'
  );

  const pilares = descobrirPilaresExternos(saidasMock);
  assert.equal(pilares.length, 2, 'Deve descobrir os 2 novos pilares (stf e saude)');
  const stf = pilares.find((p) => p.id === 'stf');
  const saude = pilares.find((p) => p.id === 'saude');
  assert.ok(stf && stf.nav_label === 'STF' && stf.cor === 'purple' && stf.tem_manifesto_explicito === true);
  assert.ok(saude && saude.titulo === 'Radar da Saúde SUS' && saude.tem_manifesto_explicito === false);
  console.log('PASS : Simulação de Pilar 4 (STF com manifesto) e Pilar 5 (Saúde zero-config) auto-descobertos');

  console.log('\nTESTES DE AUTO-DESCOBERTA DE ESTUDOS E NOVOS PILARES APROVADOS (3/3).');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
