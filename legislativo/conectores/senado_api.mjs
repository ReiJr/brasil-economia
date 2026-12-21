import {
  agoraIso,
  classificarVotacao,
  comoArray,
  fetchJsonComRetry,
  normTexto,
  normalizarVoto,
  salvarRaw,
} from './util.mjs';
import { detectarTemaFiscal, mapearLinksEconomia } from './camara_api.mjs';

const SENADO_BASE = 'https://legis.senado.leg.br/dadosabertos';

export async function coletarSenado({
  dataInicio,
  dataFim,
  dataFimCompacta,
  maxVotacoes = 25,
  maxMaterias = 30,
  dirRaw,
  subpastaRaw,
}) {
  const resultado = {
    parlamentares: [],
    sessoes: [],
    pauta_itens: [],
    proposicoes: [],
    votacoes: [],
    votos: [],
    orientacoes: [],
    auditoria: [],
  };

  const parlMap = new Map();
  const materiasParaDetalhar = new Map();

  // 1. Senadores em exercício
  const urlSen = `${SENADO_BASE}/senador/lista/atual.json`;
  try {
    const bruto = await fetchJsonComRetry(urlSen, { timeoutMs: 25000, tentativas: 3 });
    const lista = comoArray(bruto?.ListaParlamentarEmExercicio?.Parlamentares?.Parlamentar);
    const meta = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/senado`,
      nomeArquivo: 'senadores_ativos.json',
      conteudo: bruto,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: urlSen,
    });

    for (const s of lista) {
      const idp = s?.IdentificacaoParlamentar || {};
      const cod = String(idp.CodigoParlamentar || '').trim();
      if (!cod) continue;
      const pid = `senado:${cod}`;
      const uf = idp.UfParlamentar || null;
      parlMap.set(pid, {
        parlamentar_id: pid,
        casa: 'senado',
        id_externo: cod,
        nome: idp.NomeParlamentar || idp.NomeCompletoParlamentar || `Senador ${cod}`,
        nome_civil: idp.NomeCompletoParlamentar || null,
        cargo: 'Senador(a) da República',
        partido: idp.SiglaPartidoParlamentar || 'S/PARTIDO',
        uf,
        legislatura: '57',
        email_oficial: idp.EmailParlamentar || null,
        url_perfil: idp.UrlPaginaParlamentar || `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${cod}`,
        url_foto: idp.UrlFotoParlamentar || null,
        em_exercicio: 1,
        emendas_parlamentar_id: uf ? `SEN-${uf}-${cod}` : null,
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: idp.UrlPaginaParlamentar || urlSen,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      });
    }

    resultado.auditoria.push({
      id: `AUD-SENADO-SENS-${dataFim}`,
      casa: 'senado',
      escopo: 'senadores_ativos',
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      status_busca: lista.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: lista.length,
      detalhe: `Cadastro oficial de senadores em exercício no Senado Federal (${lista.length} registros).`,
      fonte_url: urlSen,
      verificado_em: meta.coletado_em,
    });
  } catch (err) {
    resultado.auditoria.push({
      id: `AUD-SENADO-SENS-${dataFim}`,
      casa: 'senado',
      escopo: 'senadores_ativos',
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      status_busca: 'ERRO_TECNICO_FONTE',
      qtd_registros: 0,
      detalhe: `Erro ao consultar senadores no Senado Federal: ${err.message}`,
      fonte_url: urlSen,
      verificado_em: agoraIso(),
    });
  }

  // 2. Agenda do Plenário (mês de referência)
  const urlAgenda = `${SENADO_BASE}/plenario/agenda/mes/${dataFimCompacta}.json`;
  try {
    const agJson = await fetchJsonComRetry(urlAgenda, { timeoutMs: 25000, tentativas: 2 });
    const sessoesRaw = comoArray(agJson?.AgendaPlenario?.Sessoes?.Sessao);
    const metaAg = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/senado`,
      nomeArquivo: `agenda_plenario_${dataFimCompacta}.json`,
      conteudo: agJson,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: urlAgenda,
    });

    for (const ses of sessoesRaw.slice(0, 15)) {
      const codSes = ses.CodigoSessao || `${ses.DataSessao || dataFim}_${resultado.sessoes.length + 1}`;
      const sid = `senado_ses:${codSes}`;
      const dataIni = ses.DataSessao
        ? `${ses.DataSessao}T${ses.HoraInicio || '14:00:00'}`
        : `${dataFim}T14:00:00`;

      resultado.sessoes.push({
        id: sid,
        casa: 'senado',
        data_inicio: dataIni,
        data_fim: null,
        tipo_evento: ses.TipoSessao || 'Sessão Deliberativa Ordinária',
        situacao: ses.SituacaoSessao || null,
        orgao: 'Plenário do Senado Federal',
        descricao: ses.DescricaoSessao || ses.TipoSessao || 'Sessão do Plenário do Senado Federal',
        url_oficial: `https://www25.senado.leg.br/web/atividade/sessao-plenaria/-/pauta/${String(ses.DataSessao || dataFim).replace(/-/g, '')}`,
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: urlAgenda,
        coletado_em: metaAg.coletado_em,
        raw_sha256: metaAg.raw_sha256,
      });

      const materias = comoArray(ses?.Materias?.Materia);
      for (let i = 0; i < materias.length; i += 1) {
        const m = materias[i];
        const codMat = m.CodigoMateria ? String(m.CodigoMateria) : null;
        const propId = codMat ? `senado_mat:${codMat}` : null;
        const ident = m.IdentificacaoMateria || `${m.SiglaMateria || 'MAT'} ${m.NumeroMateria || ''}/${m.AnoMateria || ''}`.trim();
        if (codMat) {
          materiasParaDetalhar.set(codMat, {
            codigo: codMat,
            identificacao: ident,
            sigla: m.SiglaMateria || null,
            numero: m.NumeroMateria || null,
            ano: m.AnoMateria || null,
            ementa: m.EmentaMateria || m.Ementa || null,
          });
        }
        resultado.pauta_itens.push({
          id: `senado_pauta:${codSes}:${i + 1}`,
          sessao_id: sid,
          proposicao_id: propId,
          ordem: Number(m.NumeroOrdem || i + 1),
          titulo_item: ident,
          regime: m.TipoApreciacao || null,
          situacao_item: m.SituacaoItem || null,
          relator_nome: m.Relator || null,
          relator_parlamentar_id: null,
          fonte_sistema: 'SENADO_DADOS_ABERTOS',
          fonte_url: urlAgenda,
          coletado_em: metaAg.coletado_em,
          raw_sha256: metaAg.raw_sha256,
        });
      }
    }

    resultado.auditoria.push({
      id: `AUD-SENADO-AGENDA-${dataFim}`,
      casa: 'senado',
      escopo: `agenda_plenario_${dataFimCompacta}`,
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      status_busca: sessoesRaw.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: sessoesRaw.length,
      detalhe: `${sessoesRaw.length} sessões do Plenário do Senado e ${resultado.pauta_itens.length} itens de pauta coletados.`,
      fonte_url: urlAgenda,
      verificado_em: metaAg.coletado_em,
    });
  } catch (err) {
    resultado.auditoria.push({
      id: `AUD-SENADO-AGENDA-${dataFim}`,
      casa: 'senado',
      escopo: `agenda_plenario_${dataFimCompacta}`,
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      status_busca: 'ERRO_TECNICO_FONTE',
      qtd_registros: 0,
      detalhe: `Erro ao consultar agenda do Plenário do Senado: ${err.message}`,
      fonte_url: urlAgenda,
      verificado_em: agoraIso(),
    });
  }

  // 3. Votações nominais e simbólicas do Senado (API moderna /votacao)
  const urlVot = `${SENADO_BASE}/votacao?dataInicio=${dataInicio}&dataFim=${dataFim}`;
  try {
    const vRaw = await fetchJsonComRetry(urlVot, { timeoutMs: 25000, tentativas: 3 });
    const listaVots = Array.isArray(vRaw)
      ? vRaw
      : comoArray(vRaw?.ListaVotacoes?.Votacoes?.Votacao || vRaw?.dados);

    const metaV = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/senado`,
      nomeArquivo: `votacoes_${dataInicio}_${dataFim}.json`,
      conteudo: vRaw,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: urlVot,
    });

    // Ordenar da mais recente para a mais antiga
    const ordenadas = [...listaVots].sort((a, b) =>
      String(b.dataSessao || b.dataHoraInicio || '').localeCompare(String(a.dataSessao || a.dataHoraInicio || ''))
    );

    let qtdNominais = 0;

    for (const v of ordenadas.slice(0, maxVotacoes)) {
      const codVot = String(v.codigoSessaoVotacao || v.codigoVotacao || v.sequencialSessao || '').trim();
      if (!codVot) continue;
      const vid = `senado_vot:${codVot}`;

      const codMat = v.codigoMateria ? String(v.codigoMateria) : null;
      const propId = codMat ? `senado_mat:${codMat}` : null;
      if (codMat) {
        materiasParaDetalhar.set(codMat, {
          codigo: codMat,
          identificacao: v.identificacao || `${v.sigla || 'MAT'} ${v.numero || ''}/${v.ano || ''}`.trim(),
          sigla: v.sigla || null,
          numero: v.numero || null,
          ano: v.ano || null,
          ementa: v.ementa || v.descricaoVotacao || null,
        });
      }

      const votosArr = comoArray(v.votos);
      let pSim = 0;
      let pNao = 0;
      let pAbst = 0;
      let pObstr = 0;
      let pOutros = 0;

      for (const vt of votosArr) {
        const codParl = String(vt.codigoParlamentar || '').trim();
        if (!codParl) continue;
        const pid = `senado:${codParl}`;
        if (!parlMap.has(pid)) {
          const uf = vt.siglaUF || null;
          parlMap.set(pid, {
            parlamentar_id: pid,
            casa: 'senado',
            id_externo: codParl,
            nome: vt.nomeParlamentar || `Senador ${codParl}`,
            nome_civil: null,
            cargo: 'Senador(a) da República',
            partido: vt.siglaPartido || 'S/PARTIDO',
            uf,
            legislatura: '57',
            email_oficial: null,
            url_perfil: `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${codParl}`,
            url_foto: null,
            em_exercicio: 0,
            emendas_parlamentar_id: uf ? `SEN-${uf}-${codParl}` : null,
            fonte_sistema: 'SENADO_DADOS_ABERTOS',
            fonte_url: urlVot,
            coletado_em: metaV.coletado_em,
            raw_sha256: metaV.raw_sha256,
          });
        }

        const vBruto = String(vt.siglaVotoParlamentar || vt.descricaoVotoParlamentar || '').trim();
        const vNorm = normalizarVoto(vBruto);
        if (vNorm === 'SIM') pSim += 1;
        else if (vNorm === 'NAO') pNao += 1;
        else if (vNorm === 'ABSTENCAO') pAbst += 1;
        else if (vNorm === 'OBSTRUCAO') pObstr += 1;
        else pOutros += 1;

        resultado.votos.push({
          votacao_id: vid,
          parlamentar_id: pid,
          voto_bruto: vBruto || 'N/I',
          voto_normalizado: vNorm,
          partido_no_dia: vt.siglaPartido || vt.siglaPartidoParlamentar || null,
          uf_no_dia: vt.siglaUF || vt.siglaUFParlamentar || null,
          alinhado_partido: null,
          fonte_sistema: 'SENADO_DADOS_ABERTOS',
          fonte_url: urlVot,
          coletado_em: metaV.coletado_em,
          raw_sha256: metaV.raw_sha256,
        });
      }

      const secreta = v.votacaoSecreta === 'S' || v.votacaoSecreta === true;
      const tipoVotacao = secreta ? 'secreta' : votosArr.length > 0 ? 'nominal' : 'simbolica';
      if (tipoVotacao === 'nominal') qtdNominais += 1;

      // Se for secreta ou sem votos individuais mas com totais informados pela API
      if (votosArr.length === 0) {
        pSim = Number(v.totalVotosSim || 0);
        pNao = Number(v.totalVotosNao || 0);
        pAbst = Number(v.totalVotosAbstencao || 0);
      }

      const desc = v.descricaoVotacao || v.identificacao || 'Votação no Plenário do Senado Federal';
      const cls = classificarVotacao(desc, v.sigla || '');
      const resTxt = String(v.resultadoVotacao || '').toUpperCase();
      const aprovacao = resTxt === 'A' || normTexto(resTxt).includes('aprovad')
        ? 1
        : resTxt === 'R' || normTexto(resTxt).includes('rejeitad')
          ? 0
          : null;
      const dataHora = v.dataSessao || `${dataFim}T16:00:00`;

      resultado.votacoes.push({
        votacao_id: vid,
        casa: 'senado',
        id_externo: codVot,
        data_hora: dataHora,
        data_dia: String(dataHora).slice(0, 10),
        proposicao_id: propId,
        sigla_orgao: 'PLEN-SF',
        descricao_oficial: desc,
        aprovacao,
        resultado_texto: aprovacao === 1 ? 'Aprovada' : aprovacao === 0 ? 'Rejeitada' : (v.resultadoVotacao || 'Registrada'),
        tipo_votacao: tipoVotacao,
        eh_votacao_principal: cls.eh_votacao_principal,
        categoria_votacao: cls.categoria_votacao,
        placar_sim: pSim,
        placar_nao: pNao,
        placar_abstencao: pAbst,
        placar_obstrucao: pObstr,
        placar_outros: pOutros,
        total_votos_nominais: votosArr.length,
        url_oficial: codMat
          ? `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`
          : 'https://www25.senado.leg.br/web/atividade/votacoes-nominais',
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: urlVot,
        coletado_em: metaV.coletado_em,
        raw_sha256: metaV.raw_sha256,
      });
    }

    resultado.auditoria.push({
      id: `AUD-SENADO-VOTACOES-${dataFim}`,
      casa: 'senado',
      escopo: `votacoes_${dataInicio}_${dataFim}`,
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      status_busca: listaVots.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: resultado.votacoes.length,
      detalhe: `${resultado.votacoes.length} votações do Senado Federal coletadas (${qtdNominais} nominais, ${resultado.votos.length} votos individuais).`,
      fonte_url: urlVot,
      verificado_em: metaV.coletado_em,
    });
  } catch (err) {
    resultado.auditoria.push({
      id: `AUD-SENADO-VOTACOES-${dataFim}`,
      casa: 'senado',
      escopo: `votacoes_${dataInicio}_${dataFim}`,
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      status_busca: 'ERRO_TECNICO_FONTE',
      qtd_registros: 0,
      detalhe: `Erro ao consultar votações do Senado Federal: ${err.message}`,
      fonte_url: urlVot,
      verificado_em: agoraIso(),
    });
  }

  // 4. Detalhar matérias do Senado
  const codsMat = [...materiasParaDetalhar.keys()].slice(0, maxMaterias);
  for (const codMat of codsMat) {
    const infoBase = materiasParaDetalhar.get(codMat);
    const urlMat = `${SENADO_BASE}/materia/${codMat}.json`;
    try {
      const mJson = await fetchJsonComRetry(urlMat, { timeoutMs: 20000, tentativas: 2 });
      const mat = mJson?.DetalheMateria?.Materia;
      const metaM = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/senado/materias`,
        nomeArquivo: `materia_${codMat}.json`,
        conteudo: mJson,
        fonteSistema: 'SENADO_DADOS_ABERTOS',
        fonteUrl: urlMat,
      });

      const idm = mat?.IdentificacaoMateria || {};
      const dadosBas = mat?.DadosBasicosMateria || {};
      const assuntos = [
        mat?.Assunto?.AssuntoEspecifico?.Descricao,
        mat?.Assunto?.AssuntoGeral?.Descricao,
      ].filter(Boolean);

      const sigla = idm.SiglaSubtipoMateria || infoBase.sigla || 'MAT';
      const numero = String(idm.NumeroMateria || infoBase.numero || '0');
      const ano = Number(idm.AnoMateria || infoBase.ano || new Date().getUTCFullYear());
      const ident = idm.DescricaoIdentificacaoMateria || infoBase.identificacao || `${sigla} ${numero}/${ano}`;
      const ementa = dadosBas.EmentaMateria || infoBase.ementa || 'Ementa não informada pela fonte oficial.';
      const situacao = mat?.SituacaoAtual?.Autuacoes?.Autuacao?.Situacao?.DescricaoSituacao || null;
      const textoAnalise = `${sigla} ${ementa} ${dadosBas.ExplicacaoEmentaMateria || ''}`;
      const temFiscal = detectarTemaFiscal(textoAnalise, assuntos);
      const linksEco = mapearLinksEconomia(textoAnalise, assuntos);
      const textoNorm = normTexto(`${ementa} ${dadosBas.ExplicacaoEmentaMateria || ''}`);
      const temEstImp =
        textoNorm.includes('impacto orcamentario') ||
        textoNorm.includes('impacto financeiro') ||
        textoNorm.includes('adequacao financeira')
          ? 1
          : 0;

      resultado.proposicoes.push({
        proposicao_id: `senado_mat:${codMat}`,
        casa: 'senado',
        id_externo: codMat,
        sigla_tipo: sigla,
        numero,
        ano,
        identificacao: ident,
        ementa,
        ementa_detalhada: dadosBas.ExplicacaoEmentaMateria || null,
        situacao,
        temas_json: JSON.stringify(assuntos),
        regime_tramitacao: null,
        url_inteiro_teor: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        url_oficial: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        tem_tema_fiscal: temFiscal,
        tem_estimativa_impacto: temEstImp,
        tem_parecer_publico: 1,
        links_economia_json: JSON.stringify(linksEco),
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        coletado_em: metaM.coletado_em,
        raw_sha256: metaM.raw_sha256,
      });
    } catch {
      // Fallback determinístico com os metadados oficiais vindos da votação/agenda
      const ementa = infoBase.ementa || 'Ementa não informada pela fonte oficial.';
      const metaFb = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/senado/materias`,
        nomeArquivo: `materia_${codMat}_fallback.json`,
        conteudo: infoBase,
        fonteSistema: 'SENADO_DADOS_ABERTOS',
        fonteUrl: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
      });
      resultado.proposicoes.push({
        proposicao_id: `senado_mat:${codMat}`,
        casa: 'senado',
        id_externo: codMat,
        sigla_tipo: infoBase.sigla || 'MAT',
        numero: String(infoBase.numero || '0'),
        ano: Number(infoBase.ano || new Date().getUTCFullYear()),
        identificacao: infoBase.identificacao || `MAT ${codMat}`,
        ementa,
        ementa_detalhada: null,
        situacao: null,
        temas_json: '[]',
        regime_tramitacao: null,
        url_inteiro_teor: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        url_oficial: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        tem_tema_fiscal: detectarTemaFiscal(ementa, []),
        tem_estimativa_impacto: 0,
        tem_parecer_publico: 0,
        links_economia_json: JSON.stringify(mapearLinksEconomia(ementa, [])),
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        coletado_em: metaFb.coletado_em,
        raw_sha256: metaFb.raw_sha256,
      });
    }
  }

  resultado.parlamentares = [...parlMap.values()];
  return resultado;
}
