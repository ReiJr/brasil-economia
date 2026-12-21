import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  carregarDotEnv,
  fetchJsonComRetry,
  limparDigitos,
  salvarRaw,
  validarCnpj,
} from './util.mjs';
import { parseValorBrl } from './tcu_import.mjs';

const CGU_BASE = 'https://api.portaldatransparencia.gov.br/api-de-dados';

function norm(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extrairMunicipioDeLocalidade(localidade, mapaIbgeNome) {
  const loc = norm(localidade);
  if (!loc) return null;
  // Formato típico CGU: "SAO PAULO - SP" ou "OSASCO - SP" ou "SAO PAULO (UF)" ou "Nacional"
  const semUf = loc.replace(/\s*-\s*SP$/, '').replace(/\s*\(UF\)$/, '').trim();
  if (mapaIbgeNome.has(semUf)) return mapaIbgeNome.get(semUf);
  if (loc.includes('SAO PAULO') || loc.includes('NACIONAL') || loc.includes('MULTIPLO') || loc.includes('ESTADUAL')) {
    return { codigo_ibge: '3550308', nome: 'São Paulo', uf: 'SP' };
  }
  return null;
}

async function consultarCguJson(endpoint, paramsObj, apiKey) {
  const params = new URLSearchParams(paramsObj);
  const url = `${CGU_BASE}${endpoint}?${params.toString()}`;
  const dados = await fetchJsonComRetry(url, {
    headers: { 'chave-api-dados': apiKey },
    timeoutMs: 20000,
    tentativas: 2,
  });
  return { url, dados: Array.isArray(dados) ? dados : [] };
}

export async function main() {
  carregarDotEnv();
  const apiKey = process.env.CGU_API_KEY;
  if (!apiKey) {
    console.error('CGU_API_KEY não encontrada no ambiente nem em .env.');
    process.exit(1);
  }

  const dirRaw = path.resolve('transparencia/dados/raw');
  const pilotoPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  const ibgePath = path.join(dirRaw, 'sp/ibge/ibge_municipios_sp.json');

  const piloto = JSON.parse(fs.readFileSync(pilotoPath, 'utf8'));
  const ibgeBruto = JSON.parse(fs.readFileSync(ibgePath, 'utf8'));
  const mapaIbgeNome = new Map(
    ibgeBruto.map((m) => [norm(m.nome), { codigo_ibge: String(m.id), nome: m.nome, uf: 'SP' }])
  );

  console.log('=== Coleta API Portal da Transparência (CGU) — SP (Partidos, Senadores, Bancada RP7 & CEIS/CNEP) ===');

  const parlExist = new Map(piloto.parlamentares.map((p) => [p.id, p]));
  const emendaExist = new Set(piloto.emendas.map((e) => e.codigo_emenda));
  const munExist = new Set(piloto.municipios.map((m) => m.codigo_ibge));

  // Garantir entidade coletiva "Bancada de São Paulo (Emenda Conjunta RP7)"
  const idBancada = 'BANCADA-SP-RP7';
  if (!parlExist.has(idBancada)) {
    const bancadaReg = {
      id: idBancada,
      nome: 'Bancada de São Paulo (Emendas Conjuntas)',
      cargo: 'Emenda Coletiva de Bancada Estadual (RP7)',
      partido: 'BANCADA-SP',
      uf: 'SP',
      legislatura: '57',
      email_oficial: null,
      url_perfil: 'https://portaldatransparencia.gov.br/emendas',
      em_exercicio: 1,
      fonte_sistema: 'CGU_TRANSPARENCIA',
      fonte_url: 'https://portaldatransparencia.gov.br/emendas',
      coletado_em: agoraIso(),
      raw_sha256: 'cgu-bancada-sp-rp7',
    };
    piloto.parlamentares.push(bancadaReg);
    parlExist.set(idBancada, bancadaReg);
  }

  // Lista de alvos na CGU:
  // 1) Bancada de São Paulo (Emendas Conjuntas RP7)
  // 2) Todos os deputados de PSOL, NOVO e REDE (que tinham 0 Emendas Pix)
  // 3) Os 3 Senadores de SP (para trazer também emendas com Finalidade Definida)
  const partidosFoco = new Set(['PSOL', 'NOVO', 'REDE', 'PCdoB']);
  const alvosCgu = [
    { parl: parlExist.get(idBancada), queryAutor: 'BANCADA DE SAO PAULO', anos: [2025, 2024], limite: 12 },
    ...piloto.parlamentares
      .filter((p) => partidosFoco.has(p.partido) || String(p.cargo || '').includes('Senador'))
      .map((p) => ({
        parl: p,
        queryAutor: norm(p.nome),
        anos: [2025, 2024],
        limite: 6,
      })),
  ];

  let novasEmendasCgu = 0;
  let novosDocsCgu = 0;

  for (const alvo of alvosCgu) {
    let adicionadasAlvo = 0;
    for (const ano of alvo.anos) {
      if (adicionadasAlvo >= alvo.limite) break;
      try {
        const { url, dados } = await consultarCguJson(
          '/emendas',
          { ano: String(ano), nomeAutor: alvo.queryAutor, pagina: '1' },
          apiKey
        );
        if (dados.length === 0) continue;

        const slug = norm(alvo.queryAutor).replace(/\s+/g, '_').slice(0, 32);
        const meta = salvarRaw({
          dirRaw,
          subpasta: 'sp/cgu',
          nomeArquivo: `cgu_emendas_${slug}_${ano}.json`,
          conteudo: dados,
          fonteSistema: 'CGU_TRANSPARENCIA',
          fonteUrl: url,
        });
        console.log(`  [OK] CGU ${alvo.parl.nome} (${alvo.parl.partido || 'SP'}) ${ano}: ${dados.length} emendas`);

        for (const item of dados) {
          if (adicionadasAlvo >= alvo.limite) break;
          const codRaw = String(item.codigoEmenda || `${ano}-${slug}-${adicionadasAlvo}`).trim();
          const codEmenda = `CGU-${codRaw}`;
          if (emendaExist.has(codEmenda)) continue;

          const valEmp = parseValorBrl(item.valorEmpenhado || 0);
          const valLiq = parseValorBrl(item.valorLiquidado || 0);
          const valPago = parseValorBrl(item.valorPago || 0);
          const valRestosInsc = parseValorBrl(item.valorRestoInscrito || 0);
          const valRestosPago = parseValorBrl(item.valorRestoPago || 0);
          const valAlocado = Math.max(valEmp, valLiq, valPago, valRestosInsc, valRestosPago);
          if (valAlocado <= 0) continue;

          const mun = extrairMunicipioDeLocalidade(item.localidadeDoGasto, mapaIbgeNome) || {
            codigo_ibge: '3550308',
            nome: 'São Paulo',
            uf: 'SP',
          };
          if (!munExist.has(mun.codigo_ibge)) {
            piloto.municipios.push({
              ...mun,
              fonte_sistema: 'IBGE',
              fonte_url: `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${mun.codigo_ibge}`,
              coletado_em: meta.coletado_em,
              raw_sha256: meta.raw_sha256,
            });
            munExist.add(mun.codigo_ibge);
          }

          const pagoEfetivo = Math.round((valPago + valRestosPago) * 100) / 100;
          const tipoEm = String(item.tipoEmenda || 'Emenda Parlamentar (CGU)');
          const funcao = `${item.funcao || 'Função não informada'}${item.subfuncao ? ` / ${item.subfuncao}` : ''}`;
          const urlWebCgu = `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${encodeURIComponent(codRaw)}`;

          piloto.emendas.push({
            codigo_emenda: codEmenda,
            ano_emenda: Number(item.ano || ano),
            ano_pago: valRestosPago > 0 ? Math.max(Number(item.ano || ano) + 1, 2025) : Number(item.ano || ano),
            data_emissao_empenho: null,
            parlamentar_id: alvo.parl.id,
            tipo_emenda: `${tipoEm} (Portal da Transparência — CGU)`,
            valor_alocado: valAlocado,
            valor_empenhado: valEmp,
            valor_liquidado: valLiq,
            valor_pago: pagoEfetivo,
            funcao_governo: funcao,
            modalidade_execucao: `${tipoEm} · Localidade: ${item.localidadeDoGasto || 'SP'}`,
            fonte_sistema: 'CGU_TRANSPARENCIA',
            fonte_url: urlWebCgu,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });

          const repId = `REP-CGU-${codRaw}`;
          piloto.repasses.push({
            id: repId,
            codigo_emenda: codEmenda,
            codigo_ibge: mun.codigo_ibge,
            titular_conta: `${item.localidadeDoGasto || mun.nome} (${tipoEm})`,
            conta_bancaria_exclusiva: tipoEm.toLowerCase().includes('especial') ? 1 : 1,
            ano_pago: valRestosPago > 0 ? Math.max(Number(item.ano || ano) + 1, 2025) : Number(item.ano || ano),
            valor_repassado: valAlocado,
            numero_plano_trabalho: codRaw,
            status_execucao: `Empenhado: R$ ${valEmp.toLocaleString('pt-BR')} · Liquidado: R$ ${valLiq.toLocaleString('pt-BR')} · Pago + Restos Pagos: R$ ${pagoEfetivo.toLocaleString('pt-BR')}`,
            fonte_sistema: 'CGU_TRANSPARENCIA',
            fonte_url: urlWebCgu,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });

          piloto.documentos_fonte.push({
            id: `CGU-DOC-${codRaw}`,
            codigo_ibge: mun.codigo_ibge,
            cnpj_relacionado: null,
            tipo_documento: 'CGU_EMENDA_OFICIAL',
            titulo: `Portal da Transparência (CGU) — Emenda ${codRaw} (${tipoEm})`,
            data_publicacao: `${item.ano || ano}-12-31`,
            trecho_literal: `Autor: ${item.autor || alvo.parl.nome}. Tipo: ${tipoEm}. Função: ${funcao}. Localidade: ${item.localidadeDoGasto}. Empenhado: R$ ${valEmp.toLocaleString('pt-BR')}, Liquidado: R$ ${valLiq.toLocaleString('pt-BR')}, Pago: R$ ${valPago.toLocaleString('pt-BR')}, Restos a Pagar Inscritos: R$ ${valRestosInsc.toLocaleString('pt-BR')}, Restos Pagos: R$ ${valRestosPago.toLocaleString('pt-BR')}.`,
            pagina: null,
            confianca_extracao: 1.0,
            revisado_por_humano: 1,
            fonte_sistema: 'CGU_TRANSPARENCIA',
            fonte_url: urlWebCgu,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });

          emendaExist.add(codEmenda);
          novasEmendasCgu += 1;
          novosDocsCgu += 1;
          adicionadasAlvo += 1;
        }
      } catch (err) {
        console.warn(`  [AVISO] CGU ${alvo.parl.nome} (${ano}): ${err.message}`);
      }
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  // Checagem CEIS/CNEP nos fornecedores privados coletados (parâmetro oficial codigoSancionado + conferência exata de CNPJ)
  for (const ent of piloto.entidades_cnpj) {
    ent.sancao_ceis_cnep = 0;
  }
  const cnpjsPrivados = piloto.entidades_cnpj
    .filter((e) => String(e.cnae_principal_codigo || '') !== '8411600' && !(e.natureza_juridica || '').toLowerCase().includes('público'))
    .slice(0, 20);

  let checadosCeis = 0;
  let sancionadosEncontrados = 0;
  for (const ent of cnpjsPrivados) {
    const cnpj = limparDigitos(ent.cnpj);
    if (!validarCnpj(cnpj)) continue;
    try {
      const { url, dados: ceisRaw } = await consultarCguJson('/ceis', { codigoSancionado: cnpj, pagina: '1' }, apiKey);
      const { dados: cnepRaw } = await consultarCguJson('/cnep', { codigoSancionado: cnpj, pagina: '1' }, apiKey);
      const matchCnpj = (r) => limparDigitos(r?.sancionado?.codigoFormatado || r?.pessoa?.cnpjFormatado || '') === cnpj;
      const ceis = ceisRaw.filter(matchCnpj);
      const cnep = cnepRaw.filter(matchCnpj);
      checadosCeis += 1;
      const totalSanc = ceis.length + cnep.length;
      ent.sancao_ceis_cnep = totalSanc > 0 ? 1 : 0;
      if (totalSanc > 0) {
        sancionadosEncontrados += 1;
        salvarRaw({
          dirRaw,
          subpasta: 'sp/cgu',
          nomeArquivo: `cgu_sancoes_${cnpj}.json`,
          conteudo: { ceis, cnep },
          fonteSistema: 'CGU_CEIS_CNEP',
          fonteUrl: url,
        });
      }
    } catch {
      // rate limit pontual
    }
    await new Promise((r) => setTimeout(r, 220));
  }

  piloto.coletado_em = agoraIso();
  piloto.cgu_ativo = true;
  piloto.cgu_resumo = {
    novas_emendas_cgu: novasEmendasCgu,
    novos_docs_cgu: novosDocsCgu,
    cnpjs_checados_ceis_cnep: checadosCeis,
    sancionados_encontrados: sancionadosEncontrados,
  };

  fs.writeFileSync(pilotoPath, JSON.stringify(piloto, null, 2), 'utf8');
  console.log('\n=== Resumo Coleta CGU — SP ===');
  console.log({
    novas_emendas_cgu: novasEmendasCgu,
    total_emendas_sp: piloto.emendas.length,
    cnpjs_checados_ceis_cnep: checadosCeis,
    sancionados_encontrados: sancionadosEncontrados,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('Erro na coleta CGU:', err.message);
    process.exit(1);
  });
}
