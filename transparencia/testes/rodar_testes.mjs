import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  formatarCnpj,
  mascararCpfLgpd,
  validarCnpj,
} from '../conectores/util.mjs';
import { parseCsvTcu, parseValorBrl } from '../conectores/tcu_import.mjs';
import { validarExtracaoDocumento } from '../extracao_ia/validador_extracao.mjs';
import { construirBanco } from '../banco/construir_banco.mjs';
import { gerarLacunasELai } from '../lai/gerar_lacunas_e_lai.mjs';
import { gerarDadosRadar } from '../../saidas/radar_emendas/gerar_dados_radar.mjs';

let passaram = 0;
function teste(nome, fn) {
  try {
    fn();
    console.log(`PASS : ${nome}`);
    passaram += 1;
  } catch (err) {
    console.error(`FAIL : ${nome}`);
    console.error(`       ${err.message}`);
    process.exitCode = 1;
  }
}

teste('Valida todos os 7 CNPJs reais do painel TCU (São José dos Quatro Marcos - MT)', () => {
  const reais = [
    '36629597000185',
    '15376437000100',
    '17194877000163',
    '18213735000169',
    '05359481000140',
    '15024029000180',
    '54843246000154',
  ];
  for (const cnpj of reais) {
    assert.equal(validarCnpj(cnpj), true, `Esperava CNPJ válido: ${cnpj}`);
  }
  assert.equal(formatarCnpj('17194877000163'), '17.194.877/0001-63');
  assert.equal(validarCnpj('17194877000164'), false);
  assert.equal(validarCnpj('00000000000000'), false);
});

teste('Aplica máscara LGPD em CPFs completos', () => {
  assert.equal(mascararCpfLgpd('123.456.789-01'), '***456.789-**');
  assert.equal(mascararCpfLgpd('***456.789-**'), '***456.789-**');
  assert.equal(mascararCpfLgpd('17194877000163'), '17.194.877/0001-63');
});

teste('Parser CSV do TCU converte moeda BRL corretamente', () => {
  assert.equal(parseValorBrl('47.057,04'), 47057.04);
  assert.equal(parseValorBrl('R$ 121.688,15'), 121688.15);

  const csv = 'Beneficiário;CPF/CNPJ;Total Pago\nDouglas Da Cunha Barros;17194877000163;47.057,04\n';
  const rows = parseCsvTcu(csv);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['cpf/cnpj'], '17194877000163');
});

teste('Validador de extração rejeita citação alucinada e exige revisão em baixa confiança', () => {
  const docOriginal =
    'Extrato de Credenciamento 04/2025 — Contratada: Douglas da Cunha Barros (Laborclin), CNPJ 17.194.877/0001-63, exames laboratoriais.';

  const okRes = validarExtracaoDocumento(
    {
      id: 'EXT-1',
      cnpj_relacionado: '17.194.877/0001-63',
      trecho_literal: 'Contratada: Douglas da Cunha Barros (Laborclin), CNPJ 17.194.877/0001-63',
      confianca_extracao: 0.92,
      fonte_sistema: 'QUERIDO_DIARIO',
      fonte_url: 'https://queridodiario.ok.org.br/exemplo',
      coletado_em: '2026-12-19T22:00:00Z',
      raw_sha256: 'abc123',
    },
    docOriginal
  );
  assert.equal(okRes.valido, true);
  assert.equal(okRes.requerRevisaoHumana, 0);

  const alucinado = validarExtracaoDocumento(
    {
      id: 'EXT-2',
      cnpj_relacionado: '17.194.877/0001-63',
      trecho_literal: 'Valor pago de R$ 999.999,00 sem licitacao',
      confianca_extracao: 0.99,
      fonte_sistema: 'QUERIDO_DIARIO',
      fonte_url: 'https://queridodiario.ok.org.br/exemplo',
      coletado_em: '2026-12-19T22:00:00Z',
      raw_sha256: 'abc123',
    },
    docOriginal
  );
  assert.equal(alucinado.valido, false);

  const baixaConfianca = validarExtracaoDocumento(
    {
      id: 'EXT-3',
      cnpj_relacionado: '17.194.877/0001-63',
      trecho_literal: 'Extrato de Credenciamento 04/2025',
      confianca_extracao: 0.65,
      revisado_por_humano: 1,
      fonte_sistema: 'QUERIDO_DIARIO',
      fonte_url: 'https://queridodiario.ok.org.br/exemplo',
      coletado_em: '2026-12-19T22:00:00Z',
      raw_sha256: 'abc123',
    },
    docOriginal
  );
  assert.equal(baixaConfianca.valido, true);
  assert.equal(baixaConfianca.requerRevisaoHumana, 1);
  assert.equal(baixaConfianca.registroNormalizado.revisado_por_humano, 0);
});

teste('Pipeline ponta a ponta (SQLite -> Lacunas & LAI -> Bundle Web) em diretório temporário', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-emendas-test-'));
  const dbPath = path.join(tmpDir, 'radar.sqlite');
  const minutasDir = path.join(tmpDir, 'minutas');
  const outJs = path.join(tmpDir, 'dados_radar.js');

  const resDb = construirBanco({ caminhoDb: dbPath });
  assert.ok(resDb.municipios >= 13, `Esperava ao menos 13 municípios (SP + MT), veio ${resDb.municipios}`);
  assert.ok(resDb.emendas >= 18, `Esperava ao menos 18 emendas (SP + MT), veio ${resDb.emendas}`);
  assert.ok(resDb.pagamentos_ponta >= 20, `Esperava ao menos 20 executores/pagamentos, veio ${resDb.pagamentos_ponta}`);
  assert.ok(resDb.documentos_fonte >= 21, `Esperava ao menos 21 documentos oficiais de SP, veio ${resDb.documentos_fonte}`);

  const resLai = gerarLacunasELai({ caminhoDb: dbPath, dirMinutas: minutasDir });
  assert.ok(resLai.totalLacunas > 0);
  assert.ok(resLai.totalMinutasLai > 0);

  const db = new DatabaseSync(dbPath);
  const todosRascunho = db.prepare("SELECT COUNT(*) AS n FROM pedidos_lai WHERE status != 'rascunho_pendente_revisao'").get().n;
  assert.equal(todosRascunho, 0, 'Todos os pedidos LAI devem nascer como rascunho_pendente_revisao');
  const spCount = db.prepare("SELECT COUNT(*) AS n FROM municipios WHERE uf = 'SP'").get().n;
  assert.ok(spCount >= 10, 'Piloto SP deve conter ao menos 10 municípios');
  db.close();

  const resWeb = gerarDadosRadar({ caminhoDb: dbPath, caminhoSaida: outJs });
  assert.ok(resWeb.resumo.total_emendas >= 18);
  assert.equal(fs.existsSync(outJs), true);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

console.log(`\nTotal de testes executados com sucesso: ${passaram}`);
