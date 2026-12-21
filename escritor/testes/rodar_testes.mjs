import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { montarDossies } from '../dossie/montar_dossie.mjs';
import { validarBoletim } from '../validador_editorial.mjs';
import { gerarBoletins } from '../gerar_boletins.mjs';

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

    console.log('\nTotal de testes do módulo escritor/ aprovados: 6/6');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(`FAIL : ${err.message}`);
  process.exit(1);
});
