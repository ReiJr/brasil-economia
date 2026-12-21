import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { agoraIso, garantirDir, normTexto } from '../conectores/util.mjs';

const CANAIS_LAI = {
  camara: {
    orgao: 'Câmara dos Deputados — Serviço de Informação ao Cidadão (SIC)',
    canal: 'e-SIC Câmara dos Deputados',
    url: 'https://www.camara.leg.br/transparencia/acesso-a-informacao',
  },
  senado: {
    orgao: 'Senado Federal — Serviço de Informação ao Cidadão (e-SIC)',
    canal: 'e-SIC Senado Federal',
    url: 'https://www12.senado.leg.br/transparencia/lai',
  },
};

function montarMinutaLai({ orgao, canal, urlCanal, assunto, contextoFactual, pedidoObjetivo }) {
  return [
    `Ao ${orgao}`,
    `Canal oficial: ${canal} (${urlCanal})`,
    `Assunto: ${assunto}`,
    '',
    'Prezada equipe do Serviço de Informação ao Cidadão,',
    '',
    'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação), especialmente em seu art. 8º, § 3º, incisos II e III (acesso em formato aberto, estruturado e legível por máquina), solicito, em caráter estritamente informativo e cidadão, o esclarecimento ou a indicação de link oficial aberto referente ao seguinte registro legislativo:',
    '',
    `Contexto factual consultado: ${contextoFactual}`,
    '',
    `Informação solicitada: ${pedidoObjetivo}`,
    '',
    'Caso o documento ou detalhamento já esteja publicado em outro endereço oficial ou tenha seguido rito regimental específico (ex.: acordo de lideranças ou parecer oral em plenário), agradeço a indicação da referência oficial para correta documentação pública.',
    '',
    'Atenciosamente,',
    '[NOME COMPLETO DO(A) SOLICITANTE — REVISAR ANTES DE PROTOCOLAR]',
    '[E-MAIL PARA RESPOSTA]',
    '',
    '---',
    'AVISO MBC: Minuta gerada automaticamente pelo Agente 4 (legislativo/) em status rascunho_pendente_revisao. Não protocolar sem revisão humana.',
  ].join('\n');
}

export function gerarLacunasELaiLegislativo({
  caminhoDb = path.resolve('legislativo/dados/processed/congresso.sqlite'),
  dirMinutas = path.resolve('legislativo/lai/minutas_geradas'),
} = {}) {
  garantirDir(dirMinutas);
  const db = new DatabaseSync(caminhoDb);
  const agora = agoraIso();

  db.exec('DELETE FROM pedidos_lai_legislativo; DELETE FROM lacunas_legislativas;');

  const insLac = db.prepare(`
    INSERT INTO lacunas_legislativas
    (id, casa, votacao_id, proposicao_id, parlamentar_id, tipo_lacuna, severidade,
     descricao_objetiva, hipoteses_legitimas, orgao_responsavel, canal_lai, detectado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insLai = db.prepare(`
    INSERT INTO pedidos_lai_legislativo
    (id, lacuna_id, orgao_destino, canal, url_canal, assunto, minuta_texto,
     status, protocolo_oficial, criado_em, atualizado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'rascunho_pendente_revisao', NULL, ?, ?)
  `);

  const votacoes = db.prepare(`
    SELECT v.*, p.identificacao AS prop_ident, p.ementa AS prop_ementa
    FROM votacoes v
    LEFT JOIN proposicoes p ON p.proposicao_id = v.proposicao_id
    ORDER BY v.data_hora DESC
  `).all();

  const orientCount = new Map(
    db.prepare('SELECT votacao_id, COUNT(*) AS n FROM orientacoes_bancada GROUP BY votacao_id').all().map((r) => [r.votacao_id, r.n])
  );

  let totalLacunas = 0;
  let totalMinutas = 0;

  // 1. Votações principais simbólicas (sem lista nominal individual)
  for (const v of votacoes) {
    const canalInfo = CANAIS_LAI[v.casa] || CANAIS_LAI.camara;
    const refProp = v.prop_ident ? `${v.prop_ident} — ` : '';

    if (v.tipo_votacao === 'simbolica' && v.eh_votacao_principal === 1) {
      const lacId = `LAC-SIMB-${v.votacao_id}`;
      insLac.run(
        lacId,
        v.casa,
        v.votacao_id,
        v.proposicao_id ?? null,
        null,
        'VOTACAO_SIMBOLICA_SEM_REGISTRO_NOMINAL',
        'atencao',
        `Deliberação principal registrada em ${v.data_dia} (${refProp}${v.descricao_oficial.slice(0, 140)}) ocorreu em formato simbólico, sem lista individual de voto por parlamentar na API de Dados Abertos.`,
        'Hipóteses legítimas: aprovação por consenso ou acordo de lideranças previsto no Regimento Interno (RICD/RISF), situação em que a votação nominal só é obrigatória mediante requerimento de verificação de votação ou quórum constitucional específico.',
        canalInfo.orgao,
        canalInfo.canal,
        agora
      );
      totalLacunas += 1;

      if (totalMinutas < 15) {
        const laiId = `LAI-LEG-${lacId}`;
        const assunto = `Solicitação de referência de ata e manifestações partidárias — ${v.prop_ident || v.id_externo} (${v.data_dia})`;
        const minuta = montarMinutaLai({
          orgao: canalInfo.orgao,
          canal: canalInfo.canal,
          urlCanal: canalInfo.url,
          assunto,
          contextoFactual: `Votação simbólica registrada em ${v.data_dia} (${v.votacao_id}): "${v.descricao_oficial}".`,
          pedidoObjetivo: 'Link aberto para a ata oficial da sessão, registro de eventuais votos contrários declarados em ata e notas taquigráficas correspondentes à deliberação.',
        });
        insLai.run(laiId, lacId, canalInfo.orgao, canalInfo.canal, canalInfo.url, assunto, minuta, agora, agora);
        fs.writeFileSync(path.join(dirMinutas, `${laiId.replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`), minuta, 'utf8');
        totalMinutas += 1;
      }
    }

    // 2. Votação nominal na Câmara sem orientações de bancada publicadas na API
    if (v.casa === 'camara' && v.tipo_votacao === 'nominal' && (orientCount.get(v.votacao_id) || 0) === 0) {
      const lacId = `LAC-ORIENT-${v.votacao_id}`;
      insLac.run(
        lacId,
        v.casa,
        v.votacao_id,
        v.proposicao_id ?? null,
        null,
        'SEM_ORIENTACAO_BANCADA_PUBLICADA',
        'info',
        `Votação nominal em ${v.data_dia} (${refProp}${v.descricao_oficial.slice(0, 120)}) retornou votos individuais, mas sem orientações partidárias estruturadas no endpoint /orientacoes.`,
        'Hipóteses legítimas: liberação geral das bancadas, votação sem encaminhamento prévio formal ou atraso de sincronização do endpoint de orientações.',
        canalInfo.orgao,
        canalInfo.canal,
        agora
      );
      totalLacunas += 1;
    }
  }

  // 3. Proposições fiscais/tributárias sem menção a estimativa de impacto orçamentário (art. 113 ADCT)
  // e proposições em urgência sem parecer público vinculado
  const proposicoes = db.prepare('SELECT * FROM proposicoes ORDER BY ano DESC, identificacao ASC').all();
  for (const pr of proposicoes) {
    const canalInfo = CANAIS_LAI[pr.casa] || CANAIS_LAI.camara;

    if (pr.tem_tema_fiscal === 1 && pr.tem_estimativa_impacto === 0) {
      const lacId = `LAC-ADCT113-${pr.proposicao_id}`;
      insLac.run(
        lacId,
        pr.casa,
        null,
        pr.proposicao_id,
        null,
        'SEM_ESTIMATIVA_IMPACTO_FISCAL',
        'atencao',
        `${pr.identificacao} aborda tema fiscal, tributário ou orçamentário, mas não foi localizada menção estruturada a estimativa de impacto orçamentário-financeiro (art. 113 do ADCT) nos metadados retornados pela API.`,
        'Hipóteses legítimas: a estimativa pode constar apenas dentro do PDF do parecer da Comissão de Finanças/CAE, em nota técnica da CONOF/IFI não indexada na ementa, ou a matéria pode não criar despesa obrigatória nem renúncia de receita.',
        canalInfo.orgao,
        canalInfo.canal,
        agora
      );
      totalLacunas += 1;

      if (totalMinutas < 25) {
        const laiId = `LAI-LEG-${lacId}`;
        const assunto = `Nota técnica / estimativa de impacto orçamentário (art. 113 ADCT) — ${pr.identificacao}`;
        const minuta = montarMinutaLai({
          orgao: canalInfo.orgao,
          canal: canalInfo.canal,
          urlCanal: canalInfo.url,
          assunto,
          contextoFactual: `Proposição ${pr.identificacao} (${pr.url_oficial || pr.fonte_url}), com ementa: "${pr.ementa}".`,
          pedidoObjetivo: 'Indicação de link público ou disponibilização em formato aberto da estimativa de impacto orçamentário-financeiro ou nota técnica de adequação financeira elaborada durante a tramitação da matéria, se existente.',
        });
        insLai.run(laiId, lacId, canalInfo.orgao, canalInfo.canal, canalInfo.url, assunto, minuta, agora, agora);
        fs.writeFileSync(path.join(dirMinutas, `${laiId.replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`), minuta, 'utf8');
        totalMinutas += 1;
      }
    }

    if (normTexto(pr.regime_tramitacao).includes('urgencia') && pr.tem_parecer_publico === 0) {
      const lacId = `LAC-URG-${pr.proposicao_id}`;
      insLac.run(
        lacId,
        pr.casa,
        null,
        pr.proposicao_id,
        null,
        'URGENCIA_SEM_PARECER_PUBLICO',
        'atencao',
        `${pr.identificacao} tramita em regime de urgência sem link de inteiro teor/parecer estruturado localizado na resposta da API.`,
        'Hipóteses legítimas: parecer proferido oralmente em plenário (previsto regimentalmente em regime de urgência) ou publicação recente ainda em processamento no portal.',
        canalInfo.orgao,
        canalInfo.canal,
        agora
      );
      totalLacunas += 1;
    }
  }

  db.close();
  return {
    totalLacunas,
    totalMinutasLai: totalMinutas,
    dirMinutas,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = gerarLacunasELaiLegislativo();
  console.log('Detecção de lacunas legislativas e minutas LAI concluída:');
  console.log(JSON.stringify(res, null, 2));
}
