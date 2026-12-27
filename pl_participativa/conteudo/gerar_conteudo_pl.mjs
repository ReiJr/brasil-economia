#!/usr/bin/env node
/**
 * Agente 3 — Compilador de Conteúdo do Pilar PL Participativa (MBC)
 * Lê pl_participativa.sqlite e gera pl_participativa/dados/processed/conteudo_participativo.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const PROC_DIR = path.join(ROOT, 'pl_participativa', 'dados', 'processed');
const DB_PATH = path.join(PROC_DIR, 'pl_participativa.sqlite');
const OUT_JSON = path.join(PROC_DIR, 'conteudo_participativo.json');

export function gerarConteudoParticipativo() {
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const fontes = db.prepare('SELECT * FROM fontes_raw ORDER BY arquivo').all();
  const sugs = db
    .prepare('SELECT * FROM sugs_senado ORDER BY ano DESC, data_apresentacao DESC, id_processo DESC')
    .all();
  const ufsTse = db.prepare('SELECT * FROM eleitorado_tse ORDER BY eleitores DESC').all();
  const propostasRaw = db.prepare('SELECT * FROM propostas_mbc').all();
  db.close();

  const propostas = propostasRaw.map((p) => ({
    ...p,
    artigos: JSON.parse(p.artigos_json || '[]'),
  }));

  const emTramitacao = sugs.filter((s) => s.tramitando === 1);
  const aprovadasOuPl = sugs.filter(
    (s) => s.virou_proposicao === 1 || /TRANSFORMAD|APROVAD|CONVERTID|CONCLU/.test(String(s.situacao_atual || '').toUpperCase())
  );
  const paradasMais90 = emTramitacao.filter((s) => Number(s.dias_na_situacao || 0) >= 90);
  const mediaDiasTramitando = emTramitacao.length
    ? Math.round(emTramitacao.reduce((acc, s) => acc + Number(s.dias_na_situacao || 0), 0) / emTramitacao.length)
    : 0;

  const situacoesCount = new Map();
  const temasCount = new Map();
  for (const s of sugs) {
    situacoesCount.set(s.situacao_atual, (situacoesCount.get(s.situacao_atual) || 0) + 1);
    temasCount.set(s.tema_cidadao, (temasCount.get(s.tema_cidadao) || 0) + 1);
  }

  const caminhosConstitucionais = [
    {
      id: 'ecidadania_senado',
      titulo: '1. Ideia Legislativa no Senado (e-Cidadania)',
      badge: '100% digital hoje · Gov.br',
      tom: 'emerald',
      base_legal: 'Resolução do Senado Federal nº 19/2015',
      meta_apoios: '20.000 apoios em até 4 meses',
      quem_pode: 'Qualquer cidadão brasileiro com conta Gov.br gratuita.',
      vantagem: 'É o caminho mais rápido e 100% online com validação oficial feita pelo próprio Senado (zero risco de fraude ou LGPD).',
      limite_honesto: 'Ao virar Sugestão Legislativa (SUG), depende do presidente da CDH designar relator e colocar em pauta — por isso criamos o Rastreador de SUGs ao vivo aqui no portal.',
      url_oficial: 'https://www12.senado.leg.br/ecidadania/principalideia',
      url_label: 'Abrir e-Cidadania Oficial',
    },
    {
      id: 'clp_camara',
      titulo: '2. Comissão de Legislação Participativa (Câmara · CLP)',
      badge: '0 assinaturas · Via Associação/ONG',
      tom: 'blue',
      base_legal: 'Regimento Interno da Câmara dos Deputados (Art. 32, XII)',
      meta_apoios: 'Sem mínimo de assinaturas (exige entidade civil registrada)',
      quem_pode: 'Associações civis, ONGs, sindicatos e entidades de classe (partidos políticos não podem).',
      vantagem: 'Se aprovada pelos deputados da CLP, a própria Comissão assina e protocola a proposta como Projeto de Lei oficial na Câmara.',
      limite_honesto: 'Cidadãos individuais não podem enviar sozinhos — é preciso enviar por meio de uma associação com estatuto social e ata de diretoria vigente.',
      url_oficial: 'https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/clp',
      url_label: 'Ver CLP da Câmara',
    },
    {
      id: 'municipal_5pct',
      titulo: '3. Iniciativa Popular Municipal (Sua Cidade)',
      badge: 'Art. 29, XIII CF/88 · 5% do eleitorado',
      tom: 'gold',
      base_legal: 'Constituição Federal (Art. 29, XIII) + Lei Orgânica do Município',
      meta_apoios: 'Pelo menos 5% dos eleitores do município',
      quem_pode: 'Eleitores regulares do município sobre temas de interesse local (ex.: arborização, transparência municipal, transporte).',
      vantagem: 'Meta muito mais alcançável em cidades pequenas e médias, impacto direto no bairro e direito a defesa na tribuna da Câmara Municipal.',
      limite_honesto: 'Não pode criar cargos nem aumentar despesa exclusiva do Prefeito. Confira a Lei Orgânica local para saber se aceita assinatura digital Gov.br ou exige folhas físicas.',
      url_oficial: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
      url_label: 'Ler Art. 29 da Constituição',
    },
    {
      id: 'federal_1pct',
      titulo: '4. Iniciativa Popular Federal (Câmara dos Deputados)',
      badge: 'Art. 61, § 2º CF/88 · ~1,59 mi eleitores',
      tom: 'slate',
      base_legal: 'Constituição Federal (Art. 61, § 2º) + Lei nº 9.709/1998',
      meta_apoios: '1% do eleitorado nacional (~1,59 milhão) em ≥ 5 estados (mín. 0,3% cada)',
      quem_pode: 'Eleitores de todo o país em assunto único de competência do Congresso Nacional.',
      vantagem: 'Força política histórica e garantia legal (Lei 9.709/98, art. 13, § 2º) de que o projeto não pode ser rejeitado por erro de forma.',
      limite_honesto: 'A lei federal ainda exige coleta física (assinatura de próprio punho + título de eleitor), tornando a logística pesada sem grande rede nacional.',
      url_oficial: 'https://www.planalto.gov.br/ccivil_03/leis/l9709.htm',
      url_label: 'Ler Lei nº 9.709/1998',
    },
  ];

  const glossario = [
    {
      termo: 'Sugestão Legislativa (SUG)',
      categoria: 'Senado Federal',
      o_que_e: 'É o status oficial que uma Ideia Legislativa ganha no Senado depois de alcançar 20.000 apoios no portal e-Cidadania em até 4 meses.',
      importancia: 'A partir desse momento, a proposta ganha número oficial (ex.: SUG 26/2026) e entra na Comissão de Direitos Humanos e Legislação Participativa (CDH) para virar Projeto de Lei.',
    },
    {
      termo: 'Iniciativa Privativa (Art. 61, § 1º CF/88)',
      categoria: 'Limites Constitucionais',
      o_que_e: 'Lista de assuntos que a Constituição reserva exclusivamente ao Presidente da República, Governadores, Prefeitos ou Tribunais — como criar cargos públicos ou alterar a estrutura interna de ministérios e secretarias.',
      importancia: 'Se um projeto popular invadir iniciativa privativa, pode ser barrado por inconstitucionalidade formal na CCJ. Focar em transparência, direitos e regras gerais evita esse vício.',
    },
    {
      termo: 'Unidade de Matéria (Assunto Único)',
      categoria: 'Lei nº 9.709/1998',
      o_que_e: 'Regra do art. 13, § 1º da Lei nº 9.709/1998 que obriga todo projeto de iniciativa popular a tratar de apenas um assunto específico.',
      importancia: 'Misturar temas diferentes (ex.: meio ambiente + código penal no mesmo texto) invalida o protocolo de iniciativa popular.',
    },
    {
      termo: 'Arquivamento por Fim de Legislatura (Art. 332 RISF)',
      categoria: 'Tramitação no Senado',
      o_que_e: 'Regra regimental que arquiva automaticamente, ao fim do mandato de 4 anos da legislatura, as proposições e SUGs que não concluíram sua tramitação.',
      importancia: 'Explica por que monitorar quantos dias uma SUG está parada na CDH é essencial para cobrar pauta antes do fim do ciclo de 4 anos.',
    },
    {
      termo: 'Técnica Legislativa (LC nº 95/1998)',
      categoria: 'Redação de Leis',
      o_que_e: 'Lei Complementar que define o padrão oficial de escrita de leis no Brasil: Ementa, Artigos (Art. 1º), Parágrafos (§ 1º), Incisos (I, II), Alíneas (a, b) e Cláusula de Vigência.',
      importancia: 'Escrever já no formato da LC 95/1998 facilita a análise por relatores e reduz o risco de descaracterização da proposta.',
    },
    {
      termo: 'Comissão de Legislação Participativa (CLP)',
      categoria: 'Câmara dos Deputados',
      o_que_e: 'Comissão permanente da Câmara que recebe sugestões de projetos de lei enviadas por associações civis, ONGs e sindicatos.',
      importancia: 'Permite transformar uma proposta da sociedade civil em Projeto de Lei federal sem precisar reunir 1,59 milhão de assinaturas em papel.',
    },
  ];

  const payload = {
    meta: {
      pilar: 'pl_participativa',
      gerado_em: new Date().toISOString(),
      versao: '1.0.0',
      aviso_metodologico:
        'Ferramenta educativa, apartidária e 100% consultiva. Na Fase 1, o Portal MBC não coleta nem armazena CPF, título de eleitor ou assinaturas (conformidade plena com a LGPD). O rastreador de SUGs exibe exclusivamente dados oficiais da API do Senado Federal sem emitir acusações.',
      fontes,
    },
    resumo: {
      total_sugs_monitoradas: sugs.length,
      sugs_em_tramitacao: emTramitacao.length,
      sugs_aprovadas_ou_pl: aprovadasOuPl.length,
      sugs_paradas_mais_90d: paradasMais90.length,
      media_dias_situacao: mediaDiasTramitando,
      total_propostas_piloto: propostas.length,
      eleitorado_brasil_tse: 158700000,
      meta_1_pct_federal: 1587000,
      meta_senado_ecidadania: 20000,
    },
    caminhos_constitucionais: caminhosConstitucionais,
    propostas_piloto: propostas,
    sugs_senado: sugs,
    situacoes_resumo: [...situacoesCount.entries()]
      .map(([situacao, total]) => ({ situacao, total }))
      .sort((a, b) => b.total - a.total),
    temas_resumo: [...temasCount.entries()]
      .map(([tema, total]) => ({ tema, total }))
      .sort((a, b) => b.total - a.total),
    eleitorado_tse: {
      ano_referencia: 2026,
      total_brasil: 158700000,
      meta_1_pct_federal: 1587000,
      ufs: ufsTse,
    },
    glossario,
  };

  fs.mkdirSync(PROC_DIR, { recursive: true });
  fs.writeFileSync(OUT_JSON, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return payload;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const p = gerarConteudoParticipativo();
  console.log(
    `OK: conteudo_participativo.json gerado (${p.resumo.total_sugs_monitoradas} SUGs, ${p.resumo.sugs_em_tramitacao} tramitando, ${p.resumo.total_propostas_piloto} propostas-piloto).`
  );
}
