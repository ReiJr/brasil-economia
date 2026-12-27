import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  classificarVotacao,
  normalizarOrientacao,
  normalizarVoto,
} from '../conectores/util.mjs';
import {
  classificarTemasProposicao,
  explicarVotacaoCidada,
  obterInfoTipoProposicao,
} from '../conectores/classificador_temas.mjs';
import {
  validarConsistenciaPlacar,
  validarExtracaoLegislativa,
  verificarLinguagemNeutra,
} from '../extracao_ia/validador_extracao.mjs';
import { construirBancoLegislativo } from '../banco/construir_banco.mjs';
import { executarCruzamentosLegislativos } from '../banco/cruzar_pilares.mjs';
import { gerarLacunasELaiLegislativo } from '../lai/gerar_lacunas_legislativas.mjs';
import { gerarDadosCongresso } from '../../saidas/congresso_web/gerar_dados_congresso.mjs';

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

teste('Normaliza votos nominais e orientações de bancada (Câmara e Senado)', () => {
  assert.equal(normalizarVoto('Sim'), 'SIM');
  assert.equal(normalizarVoto('Não'), 'NAO');
  assert.equal(normalizarVoto('Abstenção'), 'ABSTENCAO');
  assert.equal(normalizarVoto('Obstrução'), 'OBSTRUCAO');
  assert.equal(normalizarVoto('Artigo 17'), 'ART17');
  assert.equal(normalizarVoto('NCom'), 'AUSENTE');

  assert.equal(normalizarOrientacao('Sim'), 'SIM');
  assert.equal(normalizarOrientacao('Não'), 'NAO');
  assert.equal(normalizarOrientacao('Liberado'), 'LIBERADO');
  assert.equal(normalizarOrientacao('Obstrução'), 'OBSTRUCAO');
});

teste('Classifica corretamente votações de mérito principal vs. acessórias (urgência/destaque/requerimento)', () => {
  const merito = classificarVotacao('Aprovado o Substitutivo ao Projeto de Lei nº 1087/2025.', 'PL');
  assert.equal(merito.eh_votacao_principal, 1);
  assert.equal(merito.categoria_votacao, 'merito');

  const urg = classificarVotacao('Aprovado o Requerimento de Urgência nº 2210/2026.', 'REQ');
  assert.equal(urg.eh_votacao_principal, 0);
  assert.equal(urg.categoria_votacao, 'urgencia');

  const dest = classificarVotacao('Rejeitado o Destaque de Bancada nº 3 ao PL 1087/2025.', 'PL');
  assert.equal(dest.eh_votacao_principal, 0);
  assert.equal(dest.categoria_votacao, 'destaque');

  const mantido = classificarVotacao('Mantido o texto.', 'PL');
  assert.equal(mantido.eh_votacao_principal, 0);
  assert.equal(mantido.categoria_votacao, 'destaque');
});

teste('Classificador de temas e tipos explica PL, PLP, PEC, Moções e placares em linguagem clara', () => {
  const plp = obterInfoTipoProposicao('PLP');
  assert.equal(plp.sigla, 'PLP');
  assert.ok(plp.regra_aprovacao.includes('257'));

  const pec = obterInfoTipoProposicao('PEC');
  assert.ok(pec.regra_aprovacao.includes('308'));

  const moc = obterInfoTipoProposicao('MOC');
  assert.ok(moc.nome.toLowerCase().includes('moção'));

  const temasSaude = classificarTemasProposicao({ ementa: 'Altera a Lei do SUS para ampliar oferta de medicamentos oncológicos em hospitais públicos.' });
  assert.equal(temasSaude[0].id, 'saude');

  const temasFiscal = classificarTemasProposicao({ ementa: 'Altera o Código Tributário Nacional e regras de orçamento fiscal e ICMS.' });
  assert.equal(temasFiscal[0].id, 'economia_fiscal');

  const exp = explicarVotacaoCidada(
    { casa: 'senado', tipo_votacao: 'nominal', aprovacao: 1, resultado_texto: 'Aprovada', descricao_oficial: 'Votação do PLP 342/2026', placar_sim: 48, placar_nao: 8, placar_abstencao: 0, placar_obstrucao: 0, total_votos_nominais: 56 },
    { sigla_tipo: 'PLP', identificacao: 'PLP 342/2026', situacao: 'Aprovada' }
  );
  assert.ok(exp.significado_placar.includes('48'));
  assert.ok(exp.significado_placar.includes('41 votos Sim'));

  const expEmendaSen = explicarVotacaoCidada(
    { casa: 'camara', tipo_votacao: 'simbolica', aprovacao: 0, resultado_texto: 'Rejeitada', descricao_oficial: 'Rejeitada a Emenda do Senado Federal ao Projeto de Lei de Conversão nº 17, de 2026.' },
    { sigla_tipo: 'MPV', identificacao: 'MPV 1393/2026', situacao: 'Aguardando Sanção' }
  );
  assert.equal(expEmendaSen.resultado_tom, 'neutro');
  assert.ok(expEmendaSen.resultado_badge.includes('Emenda do Senado rejeitada'));
  assert.ok(expEmendaSen.efeito_pratico.includes('NÃO foi rejeitada'));
  assert.ok(expEmendaSen.efeito_pratico.includes('Aguardando Sanção'));
});

teste('Validador legislativo rejeita citação alucinada, bloqueia linguagem acusatória e exige revisão em baixa confiança', () => {
  const parecerOriginal =
    'Parecer da Comissão de Finanças e Tributação ao PL 1087/2025: estima-se impacto fiscal neutro mediante compensação tributária.';

  const ok = validarExtracaoLegislativa(
    {
      id: 'DOC-LEG-1',
      titulo: 'Parecer CFT — PL 1087/2025',
      trecho_literal: 'estima-se impacto fiscal neutro mediante compensação tributária',
      confianca_extracao: 0.93,
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      fonte_url: 'https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=1',
      coletado_em: '2026-12-21T00:00:00Z',
      raw_sha256: 'hash123',
    },
    parecerOriginal
  );
  assert.equal(ok.valido, true);
  assert.equal(ok.requerRevisaoHumana, 0);

  const alucinado = validarExtracaoLegislativa(
    {
      id: 'DOC-LEG-2',
      titulo: 'Parecer CFT',
      trecho_literal: 'Texto inventado que não existe no parecer oficial',
      confianca_extracao: 0.99,
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      fonte_url: 'https://www.camara.leg.br/',
      coletado_em: '2026-12-21T00:00:00Z',
      raw_sha256: 'hash123',
    },
    parecerOriginal
  );
  assert.equal(alucinado.valido, false);

  const acusatorio = verificarLinguagemNeutra('Projeto representa farra e ação de corruptos');
  assert.ok(acusatorio.length >= 2);

  const baixa = validarExtracaoLegislativa(
    {
      id: 'DOC-LEG-3',
      titulo: 'Parecer CFT',
      trecho_literal: 'Parecer da Comissão de Finanças e Tributação ao PL 1087/2025',
      confianca_extracao: 0.72,
      revisado_por_humano: 1,
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      fonte_url: 'https://www.camara.leg.br/',
      coletado_em: '2026-12-21T00:00:00Z',
      raw_sha256: 'hash123',
    },
    parecerOriginal
  );
  assert.equal(baixa.valido, true);
  assert.equal(baixa.requerRevisaoHumana, 1);
  assert.equal(baixa.registroNormalizado.revisado_por_humano, 0);
});

teste('Validador de placar detecta divergência entre placar agregado e lista nominal', () => {
  const ok = validarConsistenciaPlacar(
    { votacao_id: 'camara_vot:1', tipo_votacao: 'nominal', placar_sim: 2, placar_nao: 1, placar_abstencao: 0, placar_obstrucao: 0, placar_outros: 0 },
    [{ id: 1 }, { id: 2 }, { id: 3 }]
  );
  assert.equal(ok.valido, true);

  const diverg = validarConsistenciaPlacar(
    { votacao_id: 'camara_vot:2', tipo_votacao: 'nominal', placar_sim: 5, placar_nao: 1, placar_abstencao: 0, placar_obstrucao: 0, placar_outros: 0 },
    [{ id: 1 }, { id: 2 }]
  );
  assert.equal(diverg.valido, false);
});

teste('Pipeline legislativo ponta a ponta (SQLite -> Cruzamento -> Lacunas/LAI -> Bundle Web) em diretório temporário', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'congresso-mbc-test-'));
  const dbPath = path.join(tmpDir, 'congresso.sqlite');
  const minutasDir = path.join(tmpDir, 'minutas');
  const outJs = path.join(tmpDir, 'dados_congresso.js');

  const resDb = construirBancoLegislativo({ caminhoDb: dbPath });
  assert.ok(resDb.parlamentares >= 500, `Esperava ao menos 500 parlamentares reais, veio ${resDb.parlamentares}`);
  assert.ok(resDb.votacoes >= 10, `Esperava ao menos 10 votações reais, veio ${resDb.votacoes}`);
  assert.ok(resDb.votos_parlamentares >= 100, `Esperava ao menos 100 votos individuais, veio ${resDb.votos_parlamentares}`);
  assert.ok(resDb.liderancas_mesa >= 10, `Esperava ao menos 10 lideranças de Mesa Diretora, veio ${resDb.liderancas_mesa}`);
  assert.ok(resDb.comissoes >= 30, `Esperava ao menos 30 comissões permanentes, veio ${resDb.comissoes}`);
  assert.ok(resDb.comissoes_membros >= 500, `Esperava ao menos 500 membros em comissões, veio ${resDb.comissoes_membros}`);

  const resCruz = executarCruzamentosLegislativos({ caminhoDb: dbPath });
  assert.equal(resCruz.db_emendas_disponivel, true);
  assert.ok(resCruz.parlamentares_vinculados_emendas > 0, 'Esperava parlamentares vinculados ao Radar de Emendas');

  const resLai = gerarLacunasELaiLegislativo({ caminhoDb: dbPath, dirMinutas: minutasDir });
  assert.ok(resLai.totalLacunas >= 0);

  const db = new DatabaseSync(dbPath);
  const naoRascunho = db.prepare("SELECT COUNT(*) AS n FROM pedidos_lai_legislativo WHERE status != 'rascunho_pendente_revisao'").get().n;
  assert.equal(naoRascunho, 0, 'Todas as minutas LAI legislativas devem nascer como rascunho_pendente_revisao');
  db.close();

  const resWeb = gerarDadosCongresso({ caminhoDb: dbPath, caminhoSaida: outJs });
  assert.ok(resWeb.resumo.total_votacoes >= 10);
  assert.equal(fs.existsSync(outJs), true);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

console.log(`\nTotal de testes legislativos executados com sucesso: ${passaram}`);
