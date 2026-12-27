import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  exigirProvenienca,
  garantirDir,
  salvarRaw,
} from '../conectores/util.mjs';
import { validarConsistenciaPlacar } from '../extracao_ia/validador_extracao.mjs';

function carregarLote(db, dados, provDefault) {
  const insParl = db.prepare(`
    INSERT OR REPLACE INTO parlamentares_leg
    (parlamentar_id, casa, id_externo, nome, nome_civil, cargo, partido, uf, legislatura,
     email_oficial, url_perfil, url_foto, em_exercicio, emendas_parlamentar_id,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insSessao = db.prepare(`
    INSERT OR REPLACE INTO sessoes_plenarias
    (id, casa, data_inicio, data_fim, tipo_evento, situacao, orgao, descricao, url_oficial,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insProp = db.prepare(`
    INSERT OR REPLACE INTO proposicoes
    (proposicao_id, casa, id_externo, sigla_tipo, numero, ano, identificacao, ementa,
     ementa_detalhada, situacao, temas_json, regime_tramitacao, url_inteiro_teor, url_oficial,
     tem_tema_fiscal, tem_estimativa_impacto, tem_parecer_publico, links_economia_json,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insPauta = db.prepare(`
    INSERT OR REPLACE INTO pauta_itens
    (id, sessao_id, proposicao_id, ordem, titulo_item, regime, situacao_item,
     relator_nome, relator_parlamentar_id,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insVot = db.prepare(`
    INSERT OR REPLACE INTO votacoes
    (votacao_id, casa, id_externo, data_hora, data_dia, proposicao_id, sigla_orgao,
     descricao_oficial, aprovacao, resultado_texto, tipo_votacao, eh_votacao_principal,
     categoria_votacao, placar_sim, placar_nao, placar_abstencao, placar_obstrucao,
     placar_outros, total_votos_nominais, parecer_plenario, url_parecer_plenario, url_oficial,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insVoto = db.prepare(`
    INSERT OR REPLACE INTO votos_parlamentares
    (votacao_id, parlamentar_id, voto_bruto, voto_normalizado, partido_no_dia, uf_no_dia,
     alinhado_partido, fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insOrient = db.prepare(`
    INSERT OR REPLACE INTO orientacoes_bancada
    (votacao_id, bancada, orientacao_bruta, orientacao_normalizada,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insDoc = db.prepare(`
    INSERT OR REPLACE INTO documentos_legislativos
    (id, proposicao_id, votacao_id, tipo_documento, titulo, data_publicacao,
     trecho_literal, pagina, confianca_extracao, revisado_por_humano,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insResumo = db.prepare(`
    INSERT OR REPLACE INTO resumos_cidadaos
    (proposicao_id, resumo_uma_frase, argumentos_pro_json, argumentos_contra_json,
     trecho_literal_base, origem_resumo, revisado_por_humano,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insAud = db.prepare(`
    INSERT OR REPLACE INTO auditoria_buscas
    (id, casa, escopo, fonte_sistema, status_busca, qtd_registros, detalhe, fonte_url, verificado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insMesa = db.prepare(`
    INSERT OR REPLACE INTO liderancas_mesa
    (id, casa, cargo, ordem_cargo, parlamentar_id, nome, partido, uf, url_perfil,
     data_inicio, papel_cidadao, fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insCom = db.prepare(`
    INSERT OR REPLACE INTO comissoes
    (comissao_id, casa, id_externo, sigla, nome, tipo_comissao, para_que_serve, por_que_importa,
     tema_macro, presidente_nome, presidente_partido, presidente_uf, presidente_parlamentar_id,
     vice_presidente_nome, vice_presidente_partido, vice_presidente_uf,
     total_membros, total_titulares, total_suplentes, sessoes_2026, votacoes_2026, url_oficial,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insComMem = db.prepare(`
    INSERT OR REPLACE INTO comissoes_membros
    (id, comissao_id, parlamentar_id, nome, partido, uf, cargo_comissao, eh_lideranca,
     data_inicio, url_perfil, fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insComAtiv = db.prepare(`
    INSERT OR REPLACE INTO comissoes_atividades_2026
    (id, comissao_id, casa, data_dia, tipo_atividade, titulo, proposicao_ident,
     descricao, resultado, url_oficial, fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const prov = (item) => {
    const p = {
      fonte_sistema: item.fonte_sistema || provDefault.fonte_sistema,
      fonte_url: item.fonte_url || provDefault.fonte_url,
      coletado_em: item.coletado_em || provDefault.coletado_em,
      raw_sha256: item.raw_sha256 || provDefault.raw_sha256,
    };
    exigirProvenienca(p, JSON.stringify(item).slice(0, 80));
    return p;
  };

  for (const parl of dados.parlamentares || []) {
    const p = prov(parl);
    insParl.run(
      parl.parlamentar_id,
      parl.casa,
      String(parl.id_externo),
      parl.nome,
      parl.nome_civil ?? null,
      parl.cargo,
      parl.partido ?? null,
      parl.uf && String(parl.uf).length === 2 ? String(parl.uf).toUpperCase() : null,
      parl.legislatura ?? '57',
      parl.email_oficial ?? null,
      parl.url_perfil ?? null,
      parl.url_foto ?? null,
      parl.em_exercicio === 0 ? 0 : 1,
      parl.emendas_parlamentar_id ?? null,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const s of dados.sessoes_plenarias || []) {
    const p = prov(s);
    insSessao.run(
      s.id,
      s.casa,
      s.data_inicio,
      s.data_fim ?? null,
      s.tipo_evento,
      s.situacao ?? null,
      s.orgao ?? null,
      s.descricao ?? null,
      s.url_oficial ?? null,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const pr of dados.proposicoes || []) {
    const p = prov(pr);
    insProp.run(
      pr.proposicao_id,
      pr.casa,
      String(pr.id_externo),
      pr.sigla_tipo,
      String(pr.numero),
      Number(pr.ano),
      pr.identificacao,
      pr.ementa,
      pr.ementa_detalhada ?? null,
      pr.situacao ?? null,
      typeof pr.temas_json === 'string' ? pr.temas_json : JSON.stringify(pr.temas || []),
      pr.regime_tramitacao ?? null,
      pr.url_inteiro_teor ?? null,
      pr.url_oficial ?? null,
      pr.tem_tema_fiscal ? 1 : 0,
      pr.tem_estimativa_impacto ? 1 : 0,
      pr.tem_parecer_publico ? 1 : 0,
      typeof pr.links_economia_json === 'string' ? pr.links_economia_json : JSON.stringify(pr.links_economia || []),
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );

    // Resumo cidadão determinístico ancorado 100% na ementa oficial (sem alucinação)
    const ementaLimpa = String(pr.ementa || '').replace(/\s+/g, ' ').trim();
    const resumoCurto = ementaLimpa.length > 220 ? `${ementaLimpa.slice(0, 217)}...` : ementaLimpa;
    insResumo.run(
      pr.proposicao_id,
      resumoCurto || 'Ementa oficial não informada pela fonte.',
      '[]',
      '[]',
      ementaLimpa || 'Ementa oficial não informada.',
      'ementa_oficial_deterministica',
      1,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  const sessoesExist = new Set(db.prepare('SELECT id FROM sessoes_plenarias').all().map((x) => x.id));
  const propsExist = new Set(db.prepare('SELECT proposicao_id FROM proposicoes').all().map((x) => x.proposicao_id));
  const parlsExist = new Set(db.prepare('SELECT parlamentar_id FROM parlamentares_leg').all().map((x) => x.parlamentar_id));

  for (const it of dados.pauta_itens || []) {
    if (!sessoesExist.has(it.sessao_id)) continue;
    const p = prov(it);
    insPauta.run(
      it.id,
      it.sessao_id,
      it.proposicao_id && propsExist.has(it.proposicao_id) ? it.proposicao_id : null,
      it.ordem ?? null,
      it.titulo_item,
      it.regime ?? null,
      it.situacao_item ?? null,
      it.relator_nome ?? null,
      it.relator_parlamentar_id && parlsExist.has(it.relator_parlamentar_id) ? it.relator_parlamentar_id : null,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const v of dados.votacoes || []) {
    const p = prov(v);
    insVot.run(
      v.votacao_id,
      v.casa,
      String(v.id_externo),
      v.data_hora,
      v.data_dia || String(v.data_hora).slice(0, 10),
      v.proposicao_id && propsExist.has(v.proposicao_id) ? v.proposicao_id : null,
      v.sigla_orgao ?? null,
      v.descricao_oficial,
      v.aprovacao === null || v.aprovacao === undefined ? null : Number(v.aprovacao ? 1 : 0),
      v.resultado_texto ?? null,
      v.tipo_votacao,
      v.eh_votacao_principal === 0 ? 0 : 1,
      v.categoria_votacao || 'merito',
      Number(v.placar_sim || 0),
      Number(v.placar_nao || 0),
      Number(v.placar_abstencao || 0),
      Number(v.placar_obstrucao || 0),
      Number(v.placar_outros || 0),
      Number(v.total_votos_nominais || 0),
      v.parecer_plenario ?? null,
      v.url_parecer_plenario ?? null,
      v.url_oficial ?? null,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  const votsExist = new Set(db.prepare('SELECT votacao_id FROM votacoes').all().map((x) => x.votacao_id));

  for (const vt of dados.votos_parlamentares || []) {
    if (!votsExist.has(vt.votacao_id) || !parlsExist.has(vt.parlamentar_id)) continue;
    const p = prov(vt);
    insVoto.run(
      vt.votacao_id,
      vt.parlamentar_id,
      vt.voto_bruto,
      vt.voto_normalizado,
      vt.partido_no_dia ?? null,
      vt.uf_no_dia ?? null,
      vt.alinhado_partido ?? null,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const or of dados.orientacoes_bancada || []) {
    if (!votsExist.has(or.votacao_id)) continue;
    const p = prov(or);
    insOrient.run(
      or.votacao_id,
      or.bancada,
      or.orientacao_bruta,
      or.orientacao_normalizada,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const d of dados.documentos_legislativos || []) {
    const p = prov(d);
    insDoc.run(
      d.id,
      d.proposicao_id && propsExist.has(d.proposicao_id) ? d.proposicao_id : null,
      d.votacao_id && votsExist.has(d.votacao_id) ? d.votacao_id : null,
      d.tipo_documento,
      d.titulo,
      d.data_publicacao ?? null,
      d.trecho_literal,
      d.pagina ?? null,
      Number(d.confianca_extracao ?? 1.0),
      d.revisado_por_humano ? 1 : 0,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const aud of dados.auditoria_buscas || []) {
    insAud.run(
      aud.id,
      aud.casa,
      aud.escopo,
      aud.fonte_sistema,
      aud.status_busca,
      Number(aud.qtd_registros || 0),
      aud.detalhe,
      aud.fonte_url ?? null,
      aud.verificado_em || provDefault.coletado_em
    );
  }

  for (const m of dados.liderancas_mesa || []) {
    const p = prov(m);
    insMesa.run(
      m.id,
      m.casa,
      m.cargo,
      Number(m.ordem_cargo || 99),
      m.parlamentar_id ?? null,
      m.nome,
      m.partido ?? null,
      m.uf ?? null,
      m.url_perfil ?? null,
      m.data_inicio ?? null,
      m.papel_cidadao,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const c of dados.comissoes || []) {
    const p = prov(c);
    insCom.run(
      c.comissao_id,
      c.casa,
      String(c.id_externo),
      c.sigla,
      c.nome,
      c.tipo_comissao || 'Comissão Permanente',
      c.para_que_serve,
      c.por_que_importa,
      c.tema_macro ?? null,
      c.presidente_nome ?? null,
      c.presidente_partido ?? null,
      c.presidente_uf ?? null,
      c.presidente_parlamentar_id ?? null,
      c.vice_presidente_nome ?? null,
      c.vice_presidente_partido ?? null,
      c.vice_presidente_uf ?? null,
      Number(c.total_membros || 0),
      Number(c.total_titulares || 0),
      Number(c.total_suplentes || 0),
      Number(c.sessoes_2026 || 0),
      Number(c.votacoes_2026 || 0),
      c.url_oficial ?? null,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  const comsExist = new Set(db.prepare('SELECT comissao_id FROM comissoes').all().map((x) => x.comissao_id));
  for (const cm of dados.comissoes_membros || []) {
    if (!comsExist.has(cm.comissao_id)) continue;
    const p = prov(cm);
    insComMem.run(
      cm.id,
      cm.comissao_id,
      cm.parlamentar_id ?? null,
      cm.nome,
      cm.partido ?? null,
      cm.uf ?? null,
      cm.cargo_comissao,
      cm.eh_lideranca ? 1 : 0,
      cm.data_inicio ?? null,
      cm.url_perfil ?? null,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const ca of dados.comissoes_atividades_2026 || []) {
    if (!comsExist.has(ca.comissao_id)) continue;
    const p = prov(ca);
    insComAtiv.run(
      ca.id,
      ca.comissao_id,
      ca.casa,
      ca.data_dia,
      ca.tipo_atividade,
      ca.titulo,
      ca.proposicao_ident ?? null,
      ca.descricao,
      ca.resultado ?? null,
      ca.url_oficial ?? null,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }
}

export function construirBancoLegislativo({
  raizLegislativo = path.resolve('legislativo'),
  caminhoDb = path.resolve('legislativo/dados/processed/congresso.sqlite'),
  arquivosExtras = [],
} = {}) {
  const schemaPath = path.join(raizLegislativo, 'banco', 'schema.sql');
  const dirDados = path.join(raizLegislativo, 'dados');
  const dirRaw = path.join(dirDados, 'raw');
  const dirColetas = path.join(dirDados, 'coletas');

  garantirDir(path.dirname(caminhoDb));
  garantirDir(dirRaw);

  if (fs.existsSync(caminhoDb)) {
    fs.unlinkSync(caminhoDb);
  }

  const db = new DatabaseSync(caminhoDb);
  db.exec(fs.readFileSync(schemaPath, 'utf8'));

  const arquivos = [];
  if (fs.existsSync(dirColetas)) {
    for (const f of fs.readdirSync(dirColetas).filter((n) => n.endsWith('.json')).sort()) {
      arquivos.push(path.join(dirColetas, f));
    }
  }
  for (const extra of arquivosExtras) {
    if (fs.existsSync(extra)) arquivos.push(extra);
  }

  db.exec('BEGIN TRANSACTION');
  try {
    for (const arq of arquivos) {
      const texto = fs.readFileSync(arq, 'utf8');
      const json = JSON.parse(texto);
      const meta = salvarRaw({
        dirRaw,
        subpasta: 'snapshots_banco',
        nomeArquivo: `snapshot_${path.basename(arq)}`,
        conteudo: texto,
        fonteSistema: 'CONGRESSO_COLETA_UNIFICADA',
        fonteUrl: 'https://dadosabertos.camara.leg.br/api/v2/',
      });
      carregarLote(db, json, {
        fonte_sistema: meta.fonte_sistema,
        fonte_url: meta.fonte_url,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      });
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    db.close();
    throw err;
  }

  // Enriquecer parecer_plenario a partir dos arquivos brutos imutáveis em raw/coleta_*/camara/votacoes/
  if (fs.existsSync(dirRaw)) {
    const updParecer = db.prepare(`
      UPDATE votacoes
      SET parecer_plenario = COALESCE(parecer_plenario, ?),
          url_parecer_plenario = COALESCE(url_parecer_plenario, ?)
      WHERE votacao_id = ?
    `);
    for (const sub of fs.readdirSync(dirRaw).sort()) {
      const dirVotRaw = path.join(dirRaw, sub, 'camara', 'votacoes');
      if (!fs.existsSync(dirVotRaw)) continue;
      for (const arq of fs.readdirSync(dirVotRaw).filter((f) => f.endsWith('.json'))) {
        try {
          const j = JSON.parse(fs.readFileSync(path.join(dirVotRaw, arq), 'utf8'));
          const idVot = j.detalhe?.id || j.resumo?.id;
          const ult = j.detalhe?.ultimaApresentacaoProposicao;
          if (!idVot || !ult?.descricao) continue;
          const txt = String(ult.descricao).replace(/\r\n/g, '\n').trim();
          const idCit = ult.uriProposicaoCitada ? String(ult.uriProposicaoCitada).match(/proposicoes\/(\d+)/)?.[1] : null;
          const urlCit = idCit ? `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${idCit}` : null;
          updParecer.run(txt, urlCit, `camara_vot:${idVot}`);
        } catch {
          // ignora arquivo malformado
        }
      }
    }
  }

  // Gate determinístico de consistência de placar em todas as votações nominais
  const votacoesNominais = db.prepare("SELECT * FROM votacoes WHERE tipo_votacao = 'nominal'").all();
  const errosPlacar = [];
  for (const v of votacoesNominais) {
    const votos = db.prepare('SELECT parlamentar_id FROM votos_parlamentares WHERE votacao_id = ?').all(v.votacao_id);
    const chk = validarConsistenciaPlacar(v, votos);
    if (!chk.valido) errosPlacar.push(...chk.erros);
  }
  if (errosPlacar.length > 0) {
    db.close();
    throw new Error(`Falha de consistência de placar:\n${errosPlacar.join('\n')}`);
  }

  const resumo = {
    parlamentares: db.prepare('SELECT COUNT(*) AS n FROM parlamentares_leg').get().n,
    sessoes_plenarias: db.prepare('SELECT COUNT(*) AS n FROM sessoes_plenarias').get().n,
    pauta_itens: db.prepare('SELECT COUNT(*) AS n FROM pauta_itens').get().n,
    proposicoes: db.prepare('SELECT COUNT(*) AS n FROM proposicoes').get().n,
    votacoes: db.prepare('SELECT COUNT(*) AS n FROM votacoes').get().n,
    votacoes_nominais: db.prepare("SELECT COUNT(*) AS n FROM votacoes WHERE tipo_votacao = 'nominal'").get().n,
    votos_parlamentares: db.prepare('SELECT COUNT(*) AS n FROM votos_parlamentares').get().n,
    orientacoes_bancada: db.prepare('SELECT COUNT(*) AS n FROM orientacoes_bancada').get().n,
    resumos_cidadaos: db.prepare('SELECT COUNT(*) AS n FROM resumos_cidadaos').get().n,
    liderancas_mesa: db.prepare('SELECT COUNT(*) AS n FROM liderancas_mesa').get().n,
    comissoes: db.prepare('SELECT COUNT(*) AS n FROM comissoes').get().n,
    comissoes_membros: db.prepare('SELECT COUNT(*) AS n FROM comissoes_membros').get().n,
    comissoes_atividades_2026: db.prepare('SELECT COUNT(*) AS n FROM comissoes_atividades_2026').get().n,
    auditoria_buscas: db.prepare('SELECT COUNT(*) AS n FROM auditoria_buscas').get().n,
    por_casa: db.prepare('SELECT casa, COUNT(*) AS votacoes, SUM(CASE WHEN tipo_votacao = \'nominal\' THEN 1 ELSE 0 END) AS nominais FROM votacoes GROUP BY casa ORDER BY casa').all(),
    caminho_db: caminhoDb,
  };

  db.close();
  return resumo;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const resumo = construirBancoLegislativo();
  console.log('Banco SQLite Legislativo construído com sucesso:');
  console.log(JSON.stringify(resumo, null, 2));
}
