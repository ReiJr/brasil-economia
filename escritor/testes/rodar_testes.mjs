import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { montarDossies } from '../dossie/montar_dossie.mjs';
import { validarBoletim, validarArtigo } from '../validador_editorial.mjs';
import { gerarBoletins } from '../gerar_boletins.mjs';
import { gerarArtigoDiario } from '../gerar_artigo_diario.mjs';
import { buscarMarcoCivico } from '../calendario_civico_br.mjs';
import { montarLegendas, validarLegendaSocial } from '../social/publicar_redes_sociais.mjs';

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mbc-escritor-test-'));

  try {
    // Teste 1: Montador determinístico cruza as 3 bases reais
    const dossiesRes = montarDossies({ outDir: path.join(tmpDir, 'dossies') });
    assert.equal(dossiesRes.total_dossies, 3, 'Deve gerar 3 dossiês determinísticos');
    for (const d of dossiesRes.dossies) {
      assert.equal(d.fontes_oficiais.length, 3, 'Cada dossiê deve citar as 3 fontes oficiais');
      for (const f of d.fontes_oficiais) {
        assert.equal(f.raw_sha256.length, 64, 'Hash SHA-256 deve ter 64 caracteres');
      }
    }
    console.log('PASS : Montador determinístico cruza Economia + Emendas + Congresso com hashes SHA-256');

    // Teste 2: Gerador determinístico produz 3 boletins aprovados pelo Gate Editorial
    const outFile = path.join(tmpDir, 'boletins.json');
    const res = await gerarBoletins({ comIa: false, outFile });
    assert.equal(res.boletins.length, 3, 'Deve gerar 3 boletins');
    for (const b of res.boletins) {
      const v = validarBoletim(b);
      assert.equal(v.valido, true, `Boletim ${b.id} deveria ser válido: ${v.erros.join('; ')}`);
    }
    console.log('PASS : Gerador de boletins produz 3 sínteses aprovadas pelo Gate Editorial');

    // Teste 3: Gate rejeita linguagem acusatória e falsa causalidade voto <-> emenda
    const boletimAcusatorio = structuredClone(res.boletins[0]);
    boletimAcusatorio.blocos.emendas.texto += ' O parlamentar votou sim porque recebeu emenda em esquema corrupto.';
    const checkAcus = validarBoletim(boletimAcusatorio);
    assert.equal(checkAcus.valido, false, 'Gate deve rejeitar linguagem acusatória/falsa causalidade');
    assert.ok(checkAcus.erros.some((e) => e.includes('acusacao_corrupcao')), 'Deve sinalizar acusacao_corrupcao');
    assert.ok(checkAcus.erros.some((e) => e.includes('falsa_causalidade_emenda')), 'Deve sinalizar falsa_causalidade_emenda');
    console.log('PASS : Gate editorial bloqueia acusações e falsa causalidade entre votos e emendas');

    // Teste 4: Gate rejeita quebra de simetria econômica
    const boletimEnviesado = structuredClone(res.boletins[0]);
    boletimEnviesado.blocos.economia.visao_heterodoxa = '';
    const checkSim = validarBoletim(boletimEnviesado);
    assert.equal(checkSim.valido, false, 'Gate deve rejeitar ausência de visão heterodoxa');
    console.log('PASS : Gate editorial exige simetria econômica (ortodoxia + heterodoxia)');

    // Teste 5: Gate rejeita vazamento de CPF completo (LGPD)
    const boletimCpf = structuredClone(res.boletins[0]);
    boletimCpf.resumo_whatsapp += ' CPF 123.456.789-00';
    const checkCpf = validarBoletim(boletimCpf);
    assert.equal(checkCpf.valido, false, 'Gate deve rejeitar CPF completo (LGPD)');
    console.log('PASS : Gate editorial bloqueia CPF completo (LGPD)');

    // Teste 6: Gate impede que rascunho de IA pule revisão humana
    const boletimIa = structuredClone(res.boletins[0]);
    boletimIa.origem_redacao = 'azure_ai_foundry';
    boletimIa.status = 'sintese_deterministica';
    const checkIa = validarBoletim(boletimIa);
    assert.equal(checkIa.valido, false, 'Boletim gerado por IA não pode usar status sintese_deterministica');
    console.log('PASS : Gate editorial exige revisão humana para rascunhos gerados por Azure AI Foundry');

    // Teste 7: Calendário Cívico reconhece feriados nacionais (ex.: Natal e Tiradentes)
    const natal = buscarMarcoCivico('2026-12-25');
    const tiradentes = buscarMarcoCivico('2026-04-21');
    assert.ok(natal && natal.tipo === 'feriado_nacional', 'Calendário deve identificar Natal');
    assert.ok(tiradentes && tiradentes.tipo === 'feriado_nacional', 'Calendário deve identificar Tiradentes');
    console.log('PASS : Calendário Cívico Brasileiro identifica feriados nacionais e datas históricas');

    // Teste 8: Agente Editor Diário gera acervo inaugural (5 trilhas) + pauta agendada (25/12) + feriado nacional (21/04)
    const artigosFile = path.join(tmpDir, 'artigos_diarios.json');
    const seedRes = await gerarArtigoDiario({ dataIso: '2026-12-21', seedInicial: true, comIa: false, outFile: artigosFile });
    assert.equal(seedRes.total_acervo, 5, 'Seed inicial deve gerar 5 artigos (1 por trilha)');
    const pauta25Res = await gerarArtigoDiario({ dataIso: '2026-12-25', comIa: false, outFile: artigosFile });
    assert.equal(pauta25Res.gerados[0].id, 'artigo_2026-12-25_economia_equipe_lula_iv', 'Em 25/12 deve priorizar pauta agendada do Estudo 08');
    const tiradentesRes = await gerarArtigoDiario({ dataIso: '2026-04-21', comIa: false, outFile: artigosFile });
    assert.equal(tiradentesRes.gerados[0].trilha, 'data_civica', 'Em 21/04 deve gerar automaticamente trilha data_civica');
    console.log('PASS : Agente Editor Diário gera 5 trilhas, respeita pauta agendada (25/12) e prioriza feriado nacional');

    // Teste 9: Gate editorial de artigos bloqueia recomendação financeira irregular e acusação
    const artIrregular = structuredClone(seedRes.gerados[1]);
    artIrregular.dica_cidada.passos.push('Compre ações agora com garantia de lucro!');
    const checkFin = validarArtigo(artIrregular);
    assert.equal(checkFin.valido, false, 'Gate deve bloquear recomendação financeira irregular');
    assert.ok(checkFin.erros.some((e) => e.includes('recomendacao_ativo_irregular')));
    console.log('PASS : Gate editorial de artigos bloqueia recomendação financeira irregular');

    // Teste 10: Publicador social gera legendas válidas (FB + IG + Reels) e bloqueia conteúdo irregular
    const pacoteSocial = montarLegendas(seedRes.gerados[0]);
    assert.equal(pacoteSocial.slidesUrls.length, 4, 'Carrossel deve ter exatamente 4 slides');
    assert.equal(validarLegendaSocial(pacoteSocial.legendaFacebook, 'facebook').aprovado, true);
    assert.equal(validarLegendaSocial(pacoteSocial.legendaInstagram, 'instagram').aprovado, true);
    assert.equal(validarLegendaSocial(pacoteSocial.legendaReels, 'reels').aprovado, true);
    assert.equal(
      validarLegendaSocial(`${pacoteSocial.legendaInstagram} Compre ações de XYZ com retorno garantido!`, 'instagram').aprovado,
      false,
      'Gate social deve rejeitar recomendação financeira irregular'
    );
    console.log('PASS : Publicador social gera legendas FB/IG/Reels válidas e aplica Gate Editorial');

    // Teste 11: Schema Multimídia v2.0.0 completo (gráfico real, exemplo prático, fluxo 4 etapas, roteiro Reels)
    for (const art of seedRes.gerados) {
      assert.equal(art.versao_schema, '2.0.0', `Artigo ${art.id} deve usar schema 2.0.0`);
      assert.ok(art.grafico_principal?.dados?.length >= 2, `Artigo ${art.id} deve conter grafico_principal com dados reais`);
      assert.ok(art.exemplo_pratico?.passos_calculo?.length >= 2, `Artigo ${art.id} deve conter exemplo_pratico`);
      assert.ok(art.infografico_fluxo?.etapas?.length >= 3, `Artigo ${art.id} deve conter infografico_fluxo`);
      assert.ok(art.acoes_no_portal?.length >= 2, `Artigo ${art.id} deve conter acoes_no_portal`);
      assert.ok(art.roteiro_reels?.cenas?.length >= 4, `Artigo ${art.id} deve conter roteiro_reels`);
    }
    console.log('PASS : Agente 04 produz artigos v2.0.0 com gráfico real, exemplo prático, fluxo, ações e roteiro Reels');

    console.log('\nTotal de testes do módulo escritor/ aprovados: 11/11');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(`FAIL : ${err.message}`);
  process.exit(1);
});
