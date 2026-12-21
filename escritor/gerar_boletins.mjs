#!/usr/bin/env node
/**
 * Gerador de Boletins Cross-Pilar do Movimento Brasil Conhece (MBC)
 *
 * Modos:
 *   1. Determinístico (padrão, 100% offline, zero API externa):
 *      node escritor/gerar_boletins.mjs
 *
 *   2. Enriquecimento opcional com Azure AI Foundry (gera rascunho_pendente_revisao):
 *      AZURE_AI_ENDPOINT=... AZURE_AI_API_KEY=... AZURE_AI_DEPLOYMENT=gpt-4o-mini \
 *      node escritor/gerar_boletins.mjs --com-ia
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { montarDossies } from './dossie/montar_dossie.mjs';
import { validarBoletim } from './validador_editorial.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'escritor', 'dados', 'boletins.json');

const NOTA_PADRAO =
  'Síntese estritamente consultiva, apartidária e auditável (Movimento Brasil Conhece). Todos os números vêm diretamente das bases oficiais do IBGE, BCB, Tesouro Nacional, CGU, Transferegov, PNCP, Câmara e Senado. A presença conjunta de votos nominais e emendas parlamentares na mesma plataforma tem caráter informativo e NÃO estabelece nexo causal nem constitui acusação.';

function fmtNum(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

function fmtPct(n, dec = 2) {
  if (n === null || n === undefined) return '—';
  return `${Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}%`;
}

function fmtBi(v) {
  const n = Number(v || 0);
  if (n >= 1e9) return `R$ ${(n / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bilhões`;
  if (n >= 1e6) return `R$ ${(n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} milhões`;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

function redigirBoletimFiscal(d) {
  const fc = d.fatos_congresso;
  const fe = d.fatos_economia;
  const fm = d.fatos_emendas;
  const adct113 = (fc.lacunas_legislativas || []).find((l) => String(l.tipo_lacuna).includes('113'))?.total || 0;
  const exemplosFiscais = (fc.votacoes_fiscais || [])
    .filter((v) => v.identificacao)
    .slice(0, 3)
    .map((v) => `${v.identificacao} (${v.casa === 'senado' ? 'Senado' : 'Câmara'}, ${v.data_dia})`);

  return {
    id: 'boletim_fiscal_congresso_economia',
    dossie_id: d.dossie_id,
    tema: d.tema,
    publicado_em: d.gerado_em_utc,
    status: 'sintese_deterministica',
    origem_redacao: 'sintese_deterministica',
    titulo: 'Pauta fiscal no Congresso, juros reais e orçamento: ligando os 3 pilares',
    subtitulo: `Como ${fmtNum(fc.total_votacoes_fiscais_mapeadas)} votações de tema fiscal no Congresso dialogam com a Dívida Bruta de ${fmtPct(fe.dbgg_2026_out_pct, 1)} e ${fmtBi(fm.total_alocado)} em emendas rastreadas.`,
    pilares: ['congresso', 'economia', 'emendas'],
    blocos: {
      congresso: {
        titulo: '1. O que aconteceu no Congresso Nacional',
        texto: `Na janela oficial auditada (${fc.periodo_inicio} a ${fc.periodo_fim}), foram registradas ${fmtNum(fc.total_votacoes_janela)} votações em plenário, incluindo ${fmtNum(fc.total_votacoes_fiscais_mapeadas)} deliberações com impacto fiscal, tributário ou orçamentário mapeado.${exemplosFiscais.length ? ` Entre os itens indexados estão: ${exemplosFiscais.join('; ')}.` : ''}`,
        destaques: [
          `${fmtNum(fc.total_votacoes_fiscais_mapeadas)} votações de tema fiscal mapeadas na janela`,
          `Janela oficial: ${fc.periodo_inicio} a ${fc.periodo_fim}`,
        ],
        link_portal: '../congresso/index.html?tema=economia_fiscal',
      },
      economia: {
        titulo: '2. Como isso conversa com a Economia Brasileira',
        texto: `Os indicadores oficiais mais recentes apontam Dívida Bruta (DBGG) em ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB, juros nominais de ${fmtPct(fe.juros_nominais_2026_pct_pib, 2)} do PIB, juro real ex-post de ${fmtPct(fe.juro_real_2026_out_pct, 2)}, resultado primário do Tesouro em ${fmtPct(fe.primario_rtn_2026_pct_pib, 2)} do PIB e investimento federal em obras (GND 4) de ${fmtPct(fe.gnd4_2026_pct, 2)} do PIB.`,
        visao_ortodoxa:
          'Pela leitura ortodoxa / novo-keynesiana (NK), medidas aprovadas no Congresso que ampliam gastos ou renúncias sem compensação crível elevam o prêmio de risco e o juro neutro, mantendo a Selic elevada e comprimindo o investimento privado (FBKF).',
        visao_heterodoxa:
          'Pela leitura heterodoxa / pós-keynesiana (SFC), com o déficit primário próximo de zero, o principal motor da dívida são os próprios juros nominais elevados; cortes lineares que comprimem obras públicas (GND 4) reduzem o PIB e podem piorar a arrecadação.',
        link_portal: '../economia/index.html?tab=tab-juros',
      },
      emendas: {
        titulo: '3. Contexto do Orçamento e Emendas Parlamentares',
        texto: `No recorte consultivo do Radar de Emendas (2024–2026), estão mapeadas ${fmtNum(fm.total_emendas)} emendas totalizando ${fmtBi(fm.total_alocado)} alocados, ${fmtBi(fm.total_empenhado)} empenhados e ${fmtBi(fm.total_executado)} executados (${fmtPct(fm.taxa_execucao_pct, 1)} do alocado). O acompanhamento mostra quanto do orçamento aprovado pelo Legislativo efetivamente chega à ponta nos municípios.`,
        destaques: [
          `${fmtBi(fm.total_alocado)} alocados em ${fmtNum(fm.total_emendas)} emendas`,
          `Execução registrada: ${fmtPct(fm.taxa_execucao_pct, 1)} do valor alocado`,
        ],
        link_portal: '../emendas/index.html',
      },
      transparencia_lai: {
        titulo: '4. O que ainda falta saber (Transparência & LAI)',
        texto: `A transparência ativa ainda apresenta lacunas objetivas: no Congresso foram sinalizadas proposições fiscais sem estimativa de impacto indexada na API (Art. 113 do ADCT: ${fmtNum(adct113)} ocorrências na janela); nas emendas, o Radar mapeia ${fmtNum(fm.total_lacunas)} lacunas objetivas com ${fmtNum(fm.total_minutas_lai)} minutas prontas para revisão humana via Lei de Acesso à Informação.`,
        acoes_cidada: [
          'Abrir as votações fiscais no pilar Congresso e conferir o texto oficial de cada proposição',
          'Testar cenários fiscais e de investimento (GND 4) no Simulador Econômico 2027–2036',
          'Consultar as minutas LAI prontas no Radar de Emendas e no Congresso antes de protocolar no e-SIC',
        ],
        link_portal: '../emendas/index.html?tab=tab-lai',
      },
    },
    resumo_whatsapp: `📊 *Boletim MBC — Congresso, Economia e Orçamento*\n\n🏛️ Congresso (${fc.periodo_inicio} a ${fc.periodo_fim}): ${fmtNum(fc.total_votacoes_fiscais_mapeadas)} votações de tema fiscal mapeadas.\n📈 Economia (dados oficiais): Dívida Bruta ${fmtPct(fe.dbgg_2026_out_pct, 1)} do PIB | Juro real ${fmtPct(fe.juro_real_2026_out_pct, 2)} | Primário ${fmtPct(fe.primario_rtn_2026_pct_pib, 2)} do PIB.\n💰 Emendas (2024–2026): ${fmtBi(fm.total_alocado)} alocados (${fmtPct(fm.taxa_execucao_pct, 1)} executados).\n\nVeja as duas visões econômicas e todas as fontes oficiais no Movimento Brasil Conhece.`,
    nota_nao_acusacao: NOTA_PADRAO,
    fontes_oficiais: d.fontes_oficiais,
  };
}

function redigirBoletimCruzamento(d) {
  const fc = d.fatos_cruzamento;
  const fl = d.fatos_lacunas;
  const fe = d.fatos_economia;
  const topUf = (fc.amostra_cobertura_ufs || [])[0];

  return {
    id: 'boletim_cruzamento_votos_emendas',
    dossie_id: d.dossie_id,
    tema: d.tema,
    publicado_em: d.gerado_em_utc,
    status: 'sintese_deterministica',
    origem_redacao: 'sintese_deterministica',
    titulo: 'Votos nominais e emendas no mesmo cadastro: o que os dados abertos mostram',
    subtitulo: `O MBC já vincula ${fmtNum(fc.total_vinculados_radar_emendas)} parlamentares entre Câmara/Senado e o Radar de Emendas usando chave oficial única — sem juízo moral nem acusações.`,
    pilares: ['congresso', 'emendas', 'economia'],
    blocos: {
      congresso: {
        titulo: '1. Cadastro Único do Parlamento (Câmara + Senado)',
        texto: `A base legislativa reúne ${fmtNum(fc.total_parlamentares_congresso)} parlamentares ativos com identificadores oficiais da Câmara e do Senado. Deste total, ${fmtNum(fc.total_vinculados_radar_emendas)} já estão vinculados deterministicamente ao Radar de Emendas, sendo ${fmtNum(fc.total_com_emendas_ativas)} com emendas ativas no recorte e ${fmtNum(fc.total_com_votos_e_emendas)} com votos nominais e emendas consultáveis no mesmo perfil.`,
        destaques: [
          `${fmtNum(fc.total_vinculados_radar_emendas)} parlamentares com ponte canônica Congresso × Emendas`,
          `${fmtNum(fc.total_com_votos_e_emendas)} com votos nominais e emendas na mesma tela`,
        ],
        link_portal: '../congresso/index.html?tab=tab-parlamentares',
      },
      economia: {
        titulo: '2. Por que a qualidade do gasto importa na Macroeconomia',
        texto: `Com o investimento público federal (GND 4) em ${fmtPct(fe.gnd4_2026_pct, 2)} do PIB e a taxa de investimento total do país (FBKF) em ${fmtPct(fe.fbkf_2025_pct, 2)} do PIB frente a uma Dívida Bruta de ${fmtPct(fe.dbgg_2026_out_pct, 1)}, o destino e a rastreabilidade de cada real orçamentário ganham peso estrutural.`,
        visao_ortodoxa:
          'Economistas de linha ortodoxa destacam que recursos fragmentados sem avaliação de retorno e sem transparência reduzem a eficiência alocativa do Estado e dificultam a consolidação fiscal.',
        visao_heterodoxa:
          'Economistas de linha desenvolvimentista/heterodoxa ressaltam que o investimento público descentralizado em infraestrutura e serviços nos municípios pode gerar forte efeito multiplicador local — desde que planejado, transparente e efetivamente executado.',
        link_portal: '../economia/index.html?tab=tab-tetos',
      },
      emendas: {
        titulo: '3. Cobertura Atual do Radar de Emendas',
        texto: `A base de emendas permite filtrar repasses por estado, município, partido e parlamentar.${topUf ? ` No recorte atual, ${topUf.uf} lidera a cobertura coletada com ${fmtNum(topUf.municipios)} municípios e ${fmtBi(topUf.valor_repassado)} em repasses mapeados.` : ''} Em todas as telas, o portal preserva estritamente que emendas impositivas são instrumentos constitucionais e sua exibição conjunta a votos nominais é puramente informativa.`,
        destaques: [
          'Chave oficial única evita homônimos e duplicidades',
          'Dados de fornecedores (CNPJ) respeitam a LGPD (zero CPF completo)',
        ],
        link_portal: '../emendas/index.html?tab=tab-bancada',
      },
      transparencia_lai: {
        titulo: '4. Onde a Transparência Ativa Precisa Avançar',
        texto: `Somando os dois módulos, o MBC identificou ${fmtNum(fl.legislativo_total)} lacunas legislativas (como votações simbólicas sem registro individual ou ausência de estimativa fiscal na API) e ${fmtNum(fl.emendas_total)} lacunas na execução de emendas, gerando ${fmtNum(fl.minutas_lai_totais)} minutas LAI pendentes de revisão humana.`,
        acoes_cidada: [
          'Pesquisar seu deputado ou senador na aba Parlamentares (Votos × Emendas)',
          'Verificar o status de execução e as lacunas objetivas do seu município',
        ],
        link_portal: '../congresso/index.html?tab=tab-lai',
      },
    },
    resumo_whatsapp: `🔎 *Boletim MBC — Votos × Emendas com Dados Abertos*\n\n✅ ${fmtNum(fc.total_vinculados_radar_emendas)} parlamentares já conectados entre Congresso e Radar de Emendas pelo cadastro oficial.\n📋 ${fmtNum(fl.minutas_lai_totais)} minutas LAI prontas para revisão cidadã onde faltam dados públicos.\nℹ️ Ferramenta 100% consultiva e apartidária: fatos oficiais com link primário, sem acusações.`,
    nota_nao_acusacao: NOTA_PADRAO,
    fontes_oficiais: d.fontes_oficiais,
  };
}

function redigirBoletimPanorama(d) {
  const fc = d.fatos_congresso;
  const fe = d.fatos_economia;
  const fm = d.fatos_emendas;

  return {
    id: 'boletim_panorama_mbc',
    dossie_id: d.dossie_id,
    tema: d.tema,
    publicado_em: d.gerado_em_utc,
    status: 'sintese_deterministica',
    origem_redacao: 'sintese_deterministica',
    titulo: 'Panorama Brasil Conhece: o retrato auditado dos 3 pilares em 2 minutos',
    subtitulo: `Resumo cidadão conectando ${fmtNum(fc.total_votacoes)} votações no Congresso, 38 anos de séries econômicas e ${fmtNum(fm.total_municipios)} municípios no Radar de Emendas.`,
    pilares: ['congresso', 'economia', 'emendas'],
    blocos: {
      congresso: {
        titulo: '1. Pulso do Congresso Nacional',
        texto: `Entre ${fc.periodo_inicio} e ${fc.periodo_fim}, o MBC auditou ${fmtNum(fc.total_sessoes)} sessões plenárias, ${fmtNum(fc.total_pauta_itens)} itens de pauta e ${fmtNum(fc.total_votacoes)} votações (${fmtNum(fc.total_nominais)} nominais, somando ${fmtNum(fc.total_votos_individuais)} votos individuais com hash SHA-256).`,
        destaques: [
          `${fmtNum(fc.total_votos_individuais)} votos individuais conferidos contra o placar oficial`,
          `${fmtNum(fc.total_pauta_itens)} itens de pauta indexados`,
        ],
        link_portal: '../congresso/index.html',
      },
      economia: {
        titulo: '2. Pulso da Economia Brasileira (1989–2026*)',
        texto: `De 1990 a 2024, o PIB per capita brasileiro cresceu em média ${fmtPct(fe.cagr_pib_pc_1990_2024, 2)} ao ano e o índice de produtividade (PTF, base 1990=100) ficou em ${fe.tfp_brasil_2023_base1990 ?? '—'}. Em 2026*, o mercado de trabalho registra desocupação de ${fmtPct(fe.desocupacao_2026_out_pct, 1)} com informalidade de ${fmtPct(fe.informalidade_ult_pct, 1)}, convivendo com juro real de ${fmtPct(fe.juro_real_2026_out_pct, 2)}.`,
        visao_ortodoxa:
          'A visão ortodoxa atribui o baixo crescimento de longo prazo a gargalos de produtividade (PTF), baixa poupança doméstica, insegurança jurídica/tributária e desequilíbrios fiscais que encarecem o crédito.',
        visao_heterodoxa:
          'A visão heterodoxa destaca a desindustrialização precoce, os juros reais cronicamente altos que inibem o investimento produtivo e a queda histórica do investimento público em infraestrutura.',
        link_portal: '../economia/index.html?tab=tab-brasil',
      },
      emendas: {
        titulo: '3. Pulso do Orçamento na Ponta (Emendas)',
        texto: `O Radar acompanha ${fmtNum(fm.total_emendas)} emendas distribuídas por ${fmtNum(fm.total_municipios)} municípios, somando ${fmtBi(fm.total_alocado)} alocados e ${fmtBi(fm.total_executado)} com execução registrada nas bases públicas federais e estaduais consultadas.`,
        destaques: [
          `${fmtNum(fm.total_municipios)} municípios consultáveis por busca direta`,
          'Trilha completa: Emenda → Repasse → Contrato PNCP / Secretaria TCE',
        ],
        link_portal: '../emendas/index.html',
      },
      transparencia_lai: {
        titulo: '4. Como o Cidadão Pode Usar Esses Dados Hoje',
        texto: 'Todo o portal funciona sem anúncios, sem rastreadores e com modo offline (PWA). Além da consulta direta no navegador, os mesmos dados alimentam o contrato aberto api/v1 e as 11 ferramentas do MCP Server do MBC.',
        acoes_cidada: [
          'Use a Busca Global na Home para encontrar sua cidade, deputado ou termo econômico',
          'Alterne para o Modo Aprofundado/Auditoria para baixar CSV/JSON e conferir hashes SHA-256',
        ],
        link_portal: '../sobre/index.html',
      },
    },
    resumo_whatsapp: `🇧🇷 *Panorama Movimento Brasil Conhece (MBC)*\n\n🏛️ Congresso: ${fmtNum(fc.total_votacoes)} votações (${fmtNum(fc.total_votos_individuais)} votos nominais)\n📈 Economia: Desocupação ${fmtPct(fe.desocupacao_2026_out_pct, 1)} | Juro real ${fmtPct(fe.juro_real_2026_out_pct, 2)} | DBGG ${fmtPct(fe.dbgg_2026_out_pct, 1)}\n💰 Emendas: ${fmtBi(fm.total_alocado)} em ${fmtNum(fm.total_municipios)} municípios\n\nDados 100% oficiais, auditáveis e sem viés partidário.`,
    nota_nao_acusacao: NOTA_PADRAO,
    fontes_oficiais: d.fontes_oficiais,
  };
}

async function enriquecerComAzureAiFoundry(dossie, boletimBase) {
  const endpoint = process.env.AZURE_AI_ENDPOINT;
  const apiKey = process.env.AZURE_AI_API_KEY;
  const deployment = process.env.AZURE_AI_DEPLOYMENT || 'gpt-4o-mini';

  if (!endpoint || !apiKey) {
    throw new Error('Defina AZURE_AI_ENDPOINT e AZURE_AI_API_KEY para usar --com-ia.');
  }

  const promptPath = path.join(ROOT, 'escritor', 'agentes', '01_agente_escritor_mbc.md');
  const systemPrompt = fs.readFileSync(promptPath, 'utf8');
  const url = `${endpoint.replace(/\/$/, '')}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=2024-10-21`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Reescreva em linguagem cidadã clara o boletim abaixo usando EXCLUSIVAMENTE os números do dossiê fornecido. Mantenha o mesmo schema JSON, status="rascunho_pendente_revisao" e origem_redacao="azure_ai_foundry".\n\nDOSSIE:\n${JSON.stringify(dossie)}\n\nESTRUTURA BASE:\n${JSON.stringify(boletimBase)}`,
        },
      ],
    }),
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`Azure AI Foundry HTTP ${resp.status}: ${body.slice(0, 240)}`);
  }

  const json = await resp.json();
  const content = json.choices?.[0]?.message?.content;
  const parsed = JSON.parse(content);
  parsed.status = 'rascunho_pendente_revisao';
  parsed.origem_redacao = 'azure_ai_foundry';
  parsed.fontes_oficiais = dossie.fontes_oficiais;
  parsed.nota_nao_acusacao = NOTA_PADRAO;
  return parsed;
}

export async function gerarBoletins({ comIa = false, outFile = OUT_FILE } = {}) {
  const { gerado_em_utc, dossies } = montarDossies();
  const mapa = new Map(dossies.map((d) => [d.dossie_id, d]));

  const boletinsBase = [
    redigirBoletimFiscal(mapa.get('dossie_fiscal_congresso_economia')),
    redigirBoletimCruzamento(mapa.get('dossie_cruzamento_votos_emendas')),
    redigirBoletimPanorama(mapa.get('dossie_panorama_mbc')),
  ];

  const boletinsFinais = [];
  for (const base of boletinsBase) {
    let candidato = base;
    if (comIa) {
      candidato = await enriquecerComAzureAiFoundry(mapa.get(base.dossie_id), base);
    }
    const check = validarBoletim(candidato);
    if (!check.valido) {
      throw new Error(`Boletim ${candidato.id} reprovado pelo Gate Editorial:\n - ${check.erros.join('\n - ')}`);
    }
    boletinsFinais.push(candidato);
  }

  const payload = {
    meta: {
      gerado_em_utc,
      versao_schema: '1.0.0',
      protocolo: 'escritor/PROTOCOLO_ESCRITOR.md',
      modo_geracao: comIa ? 'azure_ai_foundry' : 'sintese_deterministica',
      total_boletins: boletinsFinais.length,
      aviso_editorial: NOTA_PADRAO,
    },
    boletins: boletinsFinais,
  };

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const comIa = process.argv.includes('--com-ia');
  gerarBoletins({ comIa })
    .then((res) => {
      console.log(`Boletins MBC gerados e validados (${res.meta.total_boletins}, modo=${res.meta.modo_geracao}):`);
      for (const b of res.boletins) {
        console.log(`  • [${b.status}] ${b.id} — ${b.titulo}`);
      }
    })
    .catch((err) => {
      console.error(`ERRO: ${err.message}`);
      process.exit(1);
    });
}
