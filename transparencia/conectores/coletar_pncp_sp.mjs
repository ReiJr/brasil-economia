import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  fetchJsonComRetry,
  limparDigitos,
  salvarRaw,
  validarCnpj,
} from './util.mjs';

const PNCP_BASE = 'https://pncp.gov.br/api/consulta/v1/contratos';

/**
 * Coleta contratos reais do PNCP filtrando corretamente pelo parâmetro oficial `cnpjOrgao`
 * (CNPJ do órgão público contratante em SP) + trava de segurança `ufSigla === 'SP'`.
 * Não exige autenticação (API pública de consulta).
 */
export async function main() {
  const dirRaw = path.resolve('transparencia/dados/raw');
  const pilotoPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  const piloto = JSON.parse(fs.readFileSync(pilotoPath, 'utf8'));

  // Limpa contratos antigos (que tinham vindo sem filtro cnpjOrgao) para reconstruir 100% SP
  const contratosMap = new Map();
  const entMap = new Map((piloto.entidades_cnpj || []).map((e) => [e.cnpj, e]));
  const audMap = new Map((piloto.auditoria_buscas || []).map((a) => [a.id, a]));

  // Remove auditorias antigas de PNCP antes de reauditar corretamente por cnpjOrgao
  for (const k of [...audMap.keys()]) {
    if (k.startsWith('AUD-PNCP-')) audMap.delete(k);
  }

  // CNPJs privados reais que queremos cruzar no PNCP (CGU + TCE-SP)
  const cnpjsPrivadosAlvo = new Set(
    piloto.entidades_cnpj
      .filter(
        (e) =>
          String(e.cnae_principal_codigo || '') !== '8411600' &&
          !(e.natureza_juridica || '').toLowerCase().includes('público') &&
          e.fonte_sistema !== 'PNCP'
      )
      .map((e) => e.cnpj)
  );

  // Órgãos públicos reais de SP presentes no nosso banco (prefeituras + Secretaria da Segurança Pública de SP)
  const orgaosSpAlvo = [
    { nome: 'São Paulo — Prefeitura (Capital)', ibge: '3550308', cnpjOrgao: '46395000000139' },
    { nome: 'São Paulo — Secretaria da Segurança Pública (SSP-SP)', ibge: '3550308', cnpjOrgao: '46377800000127' },
    { nome: 'Osasco — Prefeitura Municipal', ibge: '3534401', cnpjOrgao: '46523171000104' },
    { nome: 'Praia Grande — Prefeitura Municipal', ibge: '3541000', cnpjOrgao: '46177531000155' },
    { nome: 'Embu das Artes — Prefeitura Municipal', ibge: '3515004', cnpjOrgao: '46523114000117' },
    { nome: 'Barretos — Prefeitura Municipal', ibge: '3505500', cnpjOrgao: '44780609000104' },
    { nome: 'São Carlos — Prefeitura Municipal', ibge: '3548906', cnpjOrgao: '45358249000101' },
    { nome: 'Mairiporã — Prefeitura Municipal', ibge: '3528502', cnpjOrgao: '46523163000150' },
    { nome: 'Mogi das Cruzes — Prefeitura Municipal', ibge: '3530607', cnpjOrgao: '46523270000188' },
  ];

  const janelas = [
    { inicio: '20250701', fim: '20250930', rotulo: '2025-T3' },
    { inicio: '20260101', fim: '20260331', rotulo: '2026-T1' },
  ];

  console.log(`=== Coleta PNCP SP (parâmetro oficial cnpjOrgao) — ${orgaosSpAlvo.length} órgãos de SP & ${cnpjsPrivadosAlvo.size} CNPJs privados alvo ===`);

  let totalBaixadosSp = 0;
  let matchesCnpjDireto = 0;
  let comCampoEmenda = 0;
  let errosTecnicos = 0;
  const munExist = new Set(piloto.municipios.map((m) => m.codigo_ibge));

  for (const org of orgaosSpAlvo) {
    if (!munExist.has(org.ibge)) continue;
    let contratosOrg = 0;
    let retornadosOrg = 0;
    let matchesOrg = 0;
    let erroOrg = null;
    let urlUltima = null;

    for (const j of janelas) {
      const url = `${PNCP_BASE}?dataInicial=${j.inicio}&dataFinal=${j.fim}&cnpjOrgao=${org.cnpjOrgao}&pagina=1&tamanhoPagina=50`;
      urlUltima = url;
      try {
        const bruto = await fetchJsonComRetry(url, { timeoutMs: 25000, tentativas: 1 });
        const itensRaw = Array.isArray(bruto?.data) ? bruto.data : [];
        // Trava de segurança: mantém apenas registros cuja UF seja SP (ou sem ufSigla mas do cnpjOrgao pedido)
        const itensSp = itensRaw.filter(
          (it) =>
            limparDigitos(it.orgaoEntidade?.cnpj || '') === org.cnpjOrgao &&
            (!it.unidadeOrgao?.ufSigla || it.unidadeOrgao.ufSigla === 'SP')
        );
        retornadosOrg += itensSp.length;
        totalBaixadosSp += itensSp.length;

        if (itensSp.length > 0) {
          const meta = salvarRaw({
            dirRaw,
            subpasta: 'sp/pncp',
            nomeArquivo: `pncp_org_${org.cnpjOrgao}_${j.rotulo}.json`,
            conteudo: itensSp,
            fonteSistema: 'PNCP',
            fonteUrl: url,
          });

          const ordenados = [...itensSp].sort((a, b) => Number(b.valorGlobal || 0) - Number(a.valorGlobal || 0));
          let extras = 0;

          for (const item of ordenados) {
            const cnpj = limparDigitos(item.niFornecedor || '');
            if (!validarCnpj(cnpj)) continue;
            const ehMatch = cnpjsPrivadosAlvo.has(cnpj);
            const temEmendaCampo = Boolean(item.emendaParlamentar);
            if (temEmendaCampo) comCampoEmenda += 1;
            if (!ehMatch && !temEmendaCampo && extras >= 6) continue;

            const id = item.numeroControlePNCP || `PNCP-${org.cnpjOrgao}-${cnpj}-${item.anoContrato}-${item.sequencialContrato}`;
            if (contratosMap.has(id)) continue;

            if (!entMap.has(cnpj)) {
              entMap.set(cnpj, {
                cnpj,
                razao_social: item.nomeRazaoSocialFornecedor || 'NÃO INFORMADO',
                nome_fantasia: null,
                cnae_principal_codigo: null,
                cnae_principal_descricao: null,
                natureza_juridica: null,
                porte: null,
                situacao_cadastral: null,
                data_abertura: null,
                municipio: item.unidadeOrgao?.municipioNome || null,
                uf: 'SP',
                sancao_ceis_cnep: 0,
                fonte_sistema: 'PNCP',
                fonte_url: item.numeroControlePNCP ? `https://pncp.gov.br/app/contratos/${item.numeroControlePNCP}` : url,
                coletado_em: meta.coletado_em,
                raw_sha256: meta.raw_sha256,
              });
            }

            contratosMap.set(id, {
              id,
              numero_controle_pncp: item.numeroControlePNCP || null,
              codigo_ibge: org.ibge,
              orgao_contratante: item.orgaoEntidade?.razaoSocial || org.nome,
              cnpj_contratado: cnpj,
              modalidade: item.tipoContrato?.nome || item.categoriaProcesso?.nome || 'Contrato PNCP',
              objeto: String(item.objetoContrato || 'Objeto não informado no PNCP').slice(0, 500),
              valor_global: Number(item.valorGlobal ?? item.valorInicial ?? 0),
              data_assinatura: item.dataAssinatura || null,
              vigencia_inicio: item.dataVigenciaInicio || null,
              vigencia_fim: item.dataVigenciaFim || null,
              fonte_sistema: 'PNCP',
              fonte_url:
                item.orgaoEntidade?.cnpj && item.anoContrato && item.sequencialContrato
                  ? `https://pncp.gov.br/app/contratos/${limparDigitos(item.orgaoEntidade.cnpj)}/${item.anoContrato}/${Number(item.sequencialContrato)}`
                  : meta.fonte_url,
              coletado_em: meta.coletado_em,
              raw_sha256: meta.raw_sha256,
            });

            contratosOrg += 1;
            if (ehMatch) {
              matchesCnpjDireto += 1;
              matchesOrg += 1;
            } else {
              extras += 1;
            }
          }
          console.log(`  [OK] PNCP ${org.nome} (${j.rotulo}): ${itensSp.length} contratos SP retornados | ${matchesOrg} match(es) CNPJ direto`);
        } else {
          console.log(`  [ZERO] PNCP ${org.nome} (${j.rotulo}): API retornou 0 contratos para cnpjOrgao=${org.cnpjOrgao}`);
        }
      } catch (err) {
        erroOrg = `${err.cause?.code || ''} ${err.message}`.trim();
        errosTecnicos += 1;
        console.warn(`  [ERRO TÉCNICO API] PNCP ${org.nome} (${j.rotulo}): ${erroOrg}`);
      }
      await new Promise((r) => setTimeout(r, 800));
    }

    const audId = `AUD-PNCP-${org.ibge}`;
    const anterior = audMap.get(audId);
    const totalQtd = (anterior?.qtd_registros || 0) + retornadosOrg;
    const statusFinal =
      totalQtd > 0
        ? 'BUSCADO_ENCONTRADO'
        : erroOrg
          ? 'ERRO_TECNICO_FONTE'
          : 'BUSCADO_NAO_ENCONTRADO';
    const detalheFinal =
      statusFinal === 'BUSCADO_ENCONTRADO'
        ? `PNCP consultado por cnpjOrgao (${org.cnpjOrgao}, 2025–2026): ${totalQtd} contrato(s) reais de SP retornados (${matchesOrg} match(es) direto com CNPJs da base). API não aceita filtro direto por CNPJ do fornecedor.`
        : statusFinal === 'ERRO_TECNICO_FONTE'
          ? `Falha técnica na API do PNCP (${erroOrg}) ao consultar cnpjOrgao=${org.cnpjOrgao} — não significa ausência de contratos.`
          : `API do PNCP respondeu normalmente (HTTP 200), mas retornou 0 contratos para cnpjOrgao=${org.cnpjOrgao} em 2025–2026.`;

    audMap.set(audId, {
      id: audId,
      codigo_emenda: null,
      codigo_ibge: org.ibge,
      fonte_sistema: 'PNCP',
      status_busca: statusFinal,
      qtd_registros: totalQtd,
      detalhe: detalheFinal,
      fonte_url: urlUltima,
      verificado_em: agoraIso(),
    });
  }

  piloto.coletado_em = agoraIso();
  piloto.contratos_pncp = [...contratosMap.values()];
  piloto.entidades_cnpj = [...entMap.values()];
  piloto.auditoria_buscas = [...audMap.values()];
  fs.writeFileSync(pilotoPath, JSON.stringify(piloto, null, 2), 'utf8');

  console.log('\n=== Resumo Coleta PNCP SP (Corrigida por cnpjOrgao) ===');
  console.log({
    total_contratos_sp_baixados: totalBaixadosSp,
    total_contratos_sp_gravados: piloto.contratos_pncp.length,
    matches_cnpj_direto: matchesCnpjDireto,
    contratos_com_campo_emenda_preenchido: comCampoEmenda,
    erros_tecnicos_api: errosTecnicos,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('Erro na coleta PNCP:', err);
    process.exit(1);
  });
}
