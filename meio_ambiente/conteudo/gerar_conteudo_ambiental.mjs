#!/usr/bin/env node
/**
 * Agente 3 — Criador de Conteúdos Cidadãos do Pilar Meio Ambiente (MBC)
 *
 * Consome EXCLUSIVAMENTE o banco determinístico meio_ambiente.sqlite (Agente 1)
 * para compilar:
 *  - 8 cards de Mitos e Verdades ancorados em indicadores oficiais + escala estrutural
 *  - 4 rotas práticas do Guia "Direito de Cobrar" (Empresas, Prefeituras, Governo Federal, Congresso)
 *  - 14 termos do Glossário Ambiental Cidadão
 *  - Grava meio_ambiente/dados/processed/conteudo_ambiental.json (para auditoria do Agente 2)
 *  - Após aprovação formal do Agente 2, publica saidas/meio_ambiente_web/dados_meio_ambiente.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const PROCESSED_DIR = path.join(ROOT, 'meio_ambiente', 'dados', 'processed');
const DB_PATH = path.join(PROCESSED_DIR, 'meio_ambiente.sqlite');
const CONTEUDO_PATH = path.join(PROCESSED_DIR, 'conteudo_ambiental.json');
const PARECER_PATH = path.join(PROCESSED_DIR, 'parecer_revisor_ambiental.json');
const WEB_OUT_JS = path.join(ROOT, 'saidas', 'meio_ambiente_web', 'dados_meio_ambiente.js');

function montarProveniencias(indMap, ids) {
  const vistas = new Set();
  const lista = [];
  for (const id of ids) {
    const ind = indMap.get(id);
    if (!ind) throw new Error(`Indicador ${id} não encontrado no banco meio_ambiente.sqlite`);
    const chave = `${ind.fonte_sistema}:${ind.raw_sha256}`;
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    lista.push({
      fonte_sistema: ind.fonte_sistema,
      fonte_url: ind.fonte_url,
      periodo: ind.periodo,
      coletado_em: ind.coletado_em,
      raw_sha256: ind.raw_sha256,
    });
  }
  return lista;
}

export function gerarConteudoAmbiental() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error('meio_ambiente.sqlite não encontrado. Execute o Agente 1 primeiro.');
  }

  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const fontes = db.prepare('SELECT * FROM fontes_oficiais ORDER BY fonte_id').all();
  const indicadores = db.prepare('SELECT * FROM indicadores_ambientais ORDER BY eixo, indicador_id').all();
  const comparativos = db.prepare('SELECT * FROM comparativos_escala ORDER BY comparativo_id').all().map((c) => ({
    ...c,
    itens: JSON.parse(c.itens_json),
  }));
  const lacunas = db.prepare('SELECT * FROM lacunas_ambientais ORDER BY id').all();
  const minutasLai = db.prepare('SELECT * FROM pedidos_lai_ambiental ORDER BY id').all();
  const pautasCongresso = db.prepare('SELECT * FROM pautas_congresso_ambiente ORDER BY qtd_votacoes DESC, ano DESC LIMIT 20').all();
  const auditoriaBuscas = db.prepare('SELECT * FROM auditoria_buscas ORDER BY id').all();
  const marcosLegais = db.prepare('SELECT * FROM marcos_legais_plantio ORDER BY esfera, marco_id').all();
  const dossiesRows = db.prepare('SELECT * FROM dossies_tematicos').all();
  db.close();

  const dossieMap = new Map(dossiesRows.map((d) => [d.dossie_id, { ...d, dados: JSON.parse(d.payload_json) }]));
  const dElNino = dossieMap.get('el_nino');
  const dPlantioSp = dossieMap.get('plantio_sp');

  const indMap = new Map(indicadores.map((i) => [i.indicador_id, i]));
  const v = (id) => indMap.get(id)?.valor;

  const mitosVerdades = [
    {
      id: 'mito-01-agua-banho',
      eixo: 'agua_saneamento',
      eixo_label: 'Água & Saneamento',
      mito_comum: '“Se cada cidadão tomar banho de 5 minutos e fechar a torneira, a crise hídrica está resolvida.”',
      veredito: 'MEIA_VERDADE',
      veredito_label: 'Distorção de Escala',
      verdade_curta: `Economizar em casa ajuda sua conta e cria cultura de cuidado, mas o abastecimento urbano soma ${v('IND-AGUA-URBANO')}% da retirada total de água no Brasil — e quase ${v('IND-AGUA-PERDAS-REDE')}% dessa água tratada se perde nos vazamentos da rede antes de chegar à torneira.`,
      escala_individual_vs_vetores: `Segundo a ANA, a irrigação agrícola retira ${v('IND-AGUA-IRRIGACAO')}% de toda a água do país e a soma dos grandes setores produtivos (irrigação, indústria, pecuária, termelétricas e mineração) chega a 74,6%. Já dentro dos ${v('IND-AGUA-URBANO')}% urbanos, o SINISA/SNIS mostra que ${v('IND-AGUA-PERDAS-REDE')}% se perdem na distribuição.`,
      papel_empresas: 'Grandes empreendimentos agrícolas irrigados, indústrias de transformação e concessionárias de saneamento concentram o maior potencial de ganho real ao adotar irrigação eficiente, reúso industrial e redução drástica de vazamentos.',
      papel_estado: 'Cabe à ANA, às agências estaduais e às prefeituras fiscalizar outorgas de uso da água, cobrar eficiência das concessionárias e cumprir a meta do Marco Legal do Saneamento (reduzir perdas para 25% até 2033).',
      contraponto_equilibrado: 'Usar água sem desperdício em casa segue importante, especialmente em períodos de seca local e para reduzir a conta familiar. Por outro lado, a agricultura irrigada produz alimentos e exige crédito e assistência técnica para migrar a sistemas de gotejamento de alta eficiência.',
      como_cobrar: [
        'Protocolar pedido via Lei de Acesso à Informação (LAI) na prefeitura ou agência reguladora exigindo o índice local de perdas na rede e o plano para atingir 25% até 2033.',
        'Consultar outorgas de grande porte e relatórios de qualidade da água na ANA e nos Comitês de Bacia Hidrográfica da sua região.',
        'Acompanhar no módulo Congresso do MBC projetos e emendas sobre infraestrutura hídrica e proteção de nascentes.',
      ],
      comparativo_id: 'COMP-AGUA-RETIRADA',
      indicador_ids: ['IND-AGUA-IRRIGACAO', 'IND-AGUA-URBANO', 'IND-AGUA-PERDAS-REDE'],
      proveniencia: montarProveniencias(indMap, ['IND-AGUA-IRRIGACAO', 'IND-AGUA-URBANO', 'IND-AGUA-PERDAS-REDE']),
    },
    {
      id: 'mito-02-rios-esgoto',
      eixo: 'agua_saneamento',
      eixo_label: 'Água & Saneamento',
      mito_comum: '“Rios urbanos poluídos são culpa principalmente da falta de educação ambiental dos moradores.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `Quase metade de todo o esgoto gerado no Brasil (47,8%) não recebe tratamento adequado — apenas ${v('IND-ESGOTO-TRATADO')}% é tratado segundo o SINISA/SNIS. Isso é um déficit histórico de infraestrutura pública e regulação, não de comportamento individual.`,
      escala_individual_vs_vetores: `Mesmo quando uma família cuida do lixo doméstico, se a rede pública não coleta e trata o esgoto (hoje apenas ${v('IND-ESGOTO-TRATADO')}% tratado no país) ou se efluentes industriais não são fiscalizados, os rios continuam recebendo carga orgânica e química em larga escala.`,
      papel_empresas: 'Indústrias que lançam efluentes em corpos hídricos têm dever legal de tratamento prévio e monitoramento contínuo; concessionárias privadas ou estatais respondem contratualmente pelas metas de coleta e tratamento.',
      papel_estado: 'O Estado (União, estados e municípios) tem obrigação legal sob o Marco Legal do Saneamento (Lei nº 14.026/2020) de garantir 90% de coleta e tratamento de esgoto até 2033, além de fiscalizar lançamentos irregulares.',
      contraponto_equilibrado: 'Não jogar óleo de cozinha ou lixo em bueiros evita entupimentos e alagamentos no bairro. E universalizar saneamento em 5.570 municípios exige planejamento federativo, investimento contínuo e tarifas sociais que protejam famílias de baixa renda.',
      como_cobrar: [
        'Usar a minuta LAI de Saneamento deste módulo para exigir da prefeitura o percentual real de esgoto tratado e o cronograma até 2033.',
        'Acionar o Ministério Público Estadual ou o Tribunal de Contas (TCE) quando obras de saneamento estiverem paralisadas ou metas contratuais forem descumpridas.',
        'Verificar no Radar de Emendas do MBC se parlamentares do seu estado destinaram recursos para saneamento básico no seu município.',
      ],
      comparativo_id: 'COMP-AGUA-RETIRADA',
      indicador_ids: ['IND-ESGOTO-TRATADO', 'IND-AGUA-PERDAS-REDE'],
      proveniencia: montarProveniencias(indMap, ['IND-ESGOTO-TRATADO', 'IND-AGUA-PERDAS-REDE']),
    },
    {
      id: 'mito-03-emissoes-pegada',
      eixo: 'clima_emissoes',
      eixo_label: 'Clima & Emissões',
      mito_comum: '“As emissões climáticas do Brasil vêm sobretudo do carro, do ar-condicionado e da rotina doméstica.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `No Brasil, ${v('IND-GEE-USO-TERRA')}% das emissões brutas de gases de efeito estufa vêm de desmatamento/uso da terra e ${v('IND-GEE-AGROPECUARIA')}% da agropecuária — juntos somam 74%, frente a ${v('IND-GEE-ENERGIA')}% de todo o setor de energia (SEEG 12).`,
      escala_individual_vs_vetores: `A “pegada de carbono pessoal” foi popularizada por campanhas corporativas em países onde energia fóssil domina. No Brasil, nossa matriz elétrica é majoritariamente renovável e o grosso das emissões está concentrado em cadeias de uso da terra (${v('IND-GEE-USO-TERRA')}%) e agropecuária (${v('IND-GEE-AGROPECUARIA')}%).`,
      papel_empresas: 'Grandes frigoríficos, tradings de grãos, bancos financiadores e cadeias varejistas têm capacidade técnica de exigir rastreabilidade completa de fornecedores diretos e indiretos, bloqueando compras ligadas a desmatamento ilegal.',
      papel_estado: 'O Estado precisa manter fiscalização por satélite e em campo, cruzar o Cadastro Ambiental Rural (CAR) com crédito rural oficial (Plano Safra) e investir em transporte público limpo e ferrovia para reduzir os 18% da energia.',
      contraponto_equilibrado: 'Escolhas pessoais (transporte coletivo, eficiência energética, redução de desperdício de alimentos) ajudam a pressionar mercados e economizam dinheiro. Ao mesmo tempo, produtores rurais que cumprem o Código Florestal merecem incentivos e crédito diferenciado frente a quem desmata ilegalmente.',
      como_cobrar: [
        'Exigir transparência de rastreabilidade socioambiental das grandes marcas e redes de supermercados e denunciar propaganda enganosa (greenwashing) no Procon/Senacon.',
        'Cobrar deputados e senadores para que o crédito público subsidiado exija conformidade ambiental comprovada.',
        'Acompanhar no Portal MBC as votações do Congresso ligadas a licenciamento ambiental, mercado de carbono e proteção de biomas.',
      ],
      comparativo_id: 'COMP-CLIMA-EMISSOES',
      indicador_ids: ['IND-GEE-USO-TERRA', 'IND-GEE-AGROPECUARIA', 'IND-GEE-ENERGIA'],
      proveniencia: montarProveniencias(indMap, ['IND-GEE-USO-TERRA', 'IND-GEE-AGROPECUARIA', 'IND-GEE-ENERGIA']),
    },
    {
      id: 'mito-04-desmatamento-estado',
      eixo: 'clima_emissoes',
      eixo_label: 'Clima & Emissões',
      mito_comum: '“Desmatamento é grande demais; não importa o que o Estado faça, nada muda na prática.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `Os satélites do INPE (PRODES) comprovam que política pública funciona: a Amazônia caiu para ${v('IND-DESMAT-AMAZONIA-2025').toLocaleString('pt-BR')} km² em 2025 (-11,08% após -28,09% em 2024). Mas o Cerrado ainda perdeu ${v('IND-DESMAT-CERRADO-2025').toLocaleString('pt-BR')} km² no mesmo ano.`,
      escala_individual_vs_vetores: `Quando o Estado atua com monitoramento (INPE), embargos (IBAMA) e restrição de crédito a áreas irregulares, o desmatamento despenca rapidamente. Quando o Estado se omite ou afrouxa o controle, as taxas disparam — provando que o fator decisivo é governança pública e controle de cadeias econômicas.`,
      papel_empresas: 'Cerca de 97% do desmatamento mapeado pelo MapBiomas Alerta conecta-se à expansão agropecuária. Empresas compradoras e instituições financeiras que auditam sua cadeia eliminam o incentivo econômico da derrubada ilegal.',
      papel_estado: 'A queda na Amazônia prova a força da atuação estatal, mas o volume de 7.235 km² no Cerrado — berço de grandes bacias hidrográficas brasileiras — mostra lacuna grave na proteção legal e na transparência das autorizações estaduais (ASVs).',
      contraponto_equilibrado: 'No Cerrado, o Código Florestal permite maior percentual de supressão legal do que na Amazônia, gerando debate econômico real sobre compensação financeira (Pagamento por Serviços Ambientais) para proprietários que preservam além do mínimo exigido em lei.',
      como_cobrar: [
        'Consultar alertas públicos no TerraBrasilis (INPE) e no MapBiomas Alerta para monitorar seu estado e bioma.',
        'Protocolar pedido LAI nas Secretarias Estaduais de Meio Ambiente pedindo base aberta de Autorizações de Supressão Vegetal (ASV).',
        'Cobrar do Congresso políticas de Pagamento por Serviços Ambientais (PSA) e proteção reforçada ao Cerrado.',
      ],
      comparativo_id: 'COMP-CLIMA-EMISSOES',
      indicador_ids: ['IND-DESMAT-AMAZONIA-2025', 'IND-DESMAT-CERRADO-2025'],
      proveniencia: montarProveniencias(indMap, ['IND-DESMAT-AMAZONIA-2025', 'IND-DESMAT-CERRADO-2025']),
    },
    {
      id: 'mito-05-reciclagem-plastico',
      eixo: 'lixo_reciclagem',
      eixo_label: 'Lixo & Reciclagem',
      mito_comum: '“O Brasil recicla pouco porque a população tem preguiça de separar o lixo em casa.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `Apenas ${v('IND-RSU-RECICLAGEM')}% dos resíduos secos chegam à reciclagem no Brasil — e 65% desse volume é salvo por catadores informais, não por logística reversa das grandes fabricantes nem por coleta seletiva pública. Além disso, ${v('IND-RSU-LIXOES')}% do lixo ainda vai para ~3.000 lixões.`,
      escala_individual_vs_vetores: `De 81,6 milhões de toneladas geradas em 2024 (ABREMA), a coleta seletiva pública recuperou só 2,5 milhões t (contra 4,6 milhões t dos catadores). Mesmo o cidadão que lava e separa tudo frequentemente vê o caminhão misturar os sacos ou faltar infraestrutura na cidade.`,
      papel_empresas: 'A Política Nacional de Resíduos Sólidos (Lei nº 12.305/2010) obriga grandes fabricantes e embaladores a estruturar e financiar a **logística reversa** e redesenhar embalagens para serem realmente recicláveis — responsabilidade que ainda é cumprida muito abaixo do volume colocado no mercado.',
      papel_estado: 'O prazo legal para acabar com todos os lixões venceu em agosto de 2024, mas quase 3.000 continuam abertos. Prefeituras e Estados respondem pela coleta seletiva estruturada, consórcios de aterros sanitários e contratação remunerada de cooperativas de catadores.',
      contraponto_equilibrado: 'Separar recicláveis limpos em casa facilita muito o trabalho e aumenta a renda das cooperativas de catadores onde há coleta. Porém, sem redesenho industrial das embalagens e obrigação fiscalizada de logística reversa, o consumidor sozinho não consegue absorver o volume crescente de descartáveis.',
      como_cobrar: [
        'Enviar a minuta LAI de Logística Reversa e Lixões ao MMA e à prefeitura cobrando o cumprimento da Lei nº 12.305/2010.',
        'Cobrar vereadores e prefeitura pela implantação de coleta seletiva com contratação formal de cooperativas de catadores.',
        'Questionar marcas de alimentos, bebidas e cosméticos sobre metas auditadas de reciclagem real e redução de plástico virgem.',
      ],
      comparativo_id: 'COMP-LIXO-DESTINO',
      indicador_ids: ['IND-RSU-RECICLAGEM', 'IND-RSU-LIXOES'],
      proveniencia: montarProveniencias(indMap, ['IND-RSU-RECICLAGEM', 'IND-RSU-LIXOES']),
    },
    {
      id: 'mito-06-multas-ibama',
      eixo: 'fiscalizacao_estado',
      eixo_label: 'Fiscalização & Estado',
      mito_comum: '“Quando uma grande infração ambiental é flagrada pelo IBAMA, a multa é cobrada e paga rapidamente.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `Mesmo batendo recorde de arrecadação em 2024 (R$ 729 milhões), o IBAMA arrecadou só ${v('IND-IBAMA-ARRECADACAO-2024')}% do valor aplicado no ano. Entre 2020 e 2024, R$ ${String(v('IND-IBAMA-PRESCRICAO')).replace('.', ',')} bilhão em multas prescreveu — mais do que foi pago.`,
      escala_individual_vs_vetores: `O cidadão comum paga uma multa de trânsito em semanas; já nos autos ambientais milionários, o estoque acumulado mostra 39,1% em aberto/disputa e ~24% prescritos ou cancelados, alimentado por um déficit de pessoal no IBAMA (${v('IND-IBAMA-EFETIVO')}% dos cargos previstos preenchidos).`,
      papel_empresas: 'Grandes infratores recorrem sistematicamente na esfera administrativa e judicial explorando a lentidão processual; empresas cumpridoras da lei sofrem concorrência desleal quando a punição a irregulares caduca sem cobrança.',
      papel_estado: 'A omissão estatal aparece claramente na falta de servidores para julgar autos de infração a tempo e na instabilidade do orçamento de fiscalização. Sem concursos, estrutura digital e cobrança efetiva na dívida ativa, a multa perde poder dissuasório.',
      contraponto_equilibrado: 'O direito à ampla defesa e ao contraditório é garantia constitucional e evita abusos contra pequenos produtores autuados indevidamente. O equilíbrio justo é agilizar o julgamento administrativo com equipe suficiente — punindo rápido quem infringiu e liberando rápido quem provou regularidade.',
      como_cobrar: [
        'Consultar a base pública de autos de infração e áreas embargadas em dadosabertos.ibama.gov.br.',
        'Protocolar a minuta LAI do IBAMA pedindo transparência sobre processos próximos da prescrição e o plano de recomposição de servidores.',
        'Pressionar deputados e senadores na votação da Lei Orçamentária Anual (LOA) para proteger verbas de fiscalização ambiental contra cortes.',
      ],
      comparativo_id: 'COMP-IBAMA-MULTAS',
      indicador_ids: ['IND-IBAMA-ARRECADACAO-2024', 'IND-IBAMA-PRESCRICAO', 'IND-IBAMA-EFETIVO'],
      proveniencia: montarProveniencias(indMap, ['IND-IBAMA-ARRECADACAO-2024', 'IND-IBAMA-PRESCRICAO', 'IND-IBAMA-EFETIVO']),
    },
    {
      id: 'mito-07-orcamento-economia',
      eixo: 'fiscalizacao_estado',
      eixo_label: 'Fiscalização & Estado',
      mito_comum: '“Proteger o meio ambiente custa caro demais para o Estado e trava o crescimento econômico do Brasil.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `O gasto federal na Função 18 (Gestão Ambiental) historicamente fica abaixo de ${String(v('IND-ORCAMENTO-AMBIENTAL')).replace('.', ',')}% do PIB — uma fração mínima do orçamento. Já a degradação ambiental gera prejuízos bilionários em secas, enchentes, saúde pública e barreiras comerciais.`,
      escala_individual_vs_vetores: `Enquanto o orçamento ambiental federal opera no limite e sujeito a contingenciamentos, o Brasil depende diretamente da estabilidade climática e hídrica para manter sua agricultura, sua matriz hidrelétrica e suas exportações livres de sanções comerciais.`,
      papel_empresas: 'Setores exportadores modernos já percebem que desmatamento e passivos ambientais fecham mercados externos e encarecem crédito internacional; investir em eficiência e rastreabilidade protege competitividade de longo prazo.',
      papel_estado: 'O Estado define prioridades no Orçamento Geral da União (LOA) e nas emendas parlamentares. Subfinanciar prevenção climática e saneamento sai muito mais caro depois, na forma de reconstrução emergencial pós-desastre e gastos hospitalares no SUS.',
      contraponto_equilibrado: 'Na visão econômica mais cautelosa, licenciamento lento, burocracia redundante e insegurança jurídica realmente atrasam obras úteis (inclusive de energia limpa e saneamento). A resposta eficiente não é desmantelar o controle ambiental, mas modernizar e estruturar os órgãos técnicos com regras claras e prazos previsíveis.',
      como_cobrar: [
        'Cruzar o orçamento ambiental e as prioridades fiscais no módulo Economia e no Radar de Emendas do MBC.',
        'Cobrar prefeituras e governos estaduais por planos públicos de adaptação climática (drenagem, encostas, ondas de calor).',
        'Acompanhar no módulo Congresso como cada bancada vota em matérias de orçamento, licenciamento e transição energética.',
      ],
      comparativo_id: 'COMP-IBAMA-MULTAS',
      indicador_ids: ['IND-ORCAMENTO-AMBIENTAL', 'IND-DESMAT-CERRADO-2025', 'IND-ESGOTO-TRATADO'],
      proveniencia: montarProveniencias(indMap, ['IND-ORCAMENTO-AMBIENTAL', 'IND-DESMAT-CERRADO-2025', 'IND-ESGOTO-TRATADO']),
    },
    {
      id: 'mito-08-poder-cidadao',
      eixo: 'fiscalizacao_estado',
      eixo_label: 'Cidadania & Cobrança',
      mito_comum: '“Se empresas e Estado têm peso muito maior, então o cidadão comum não pode fazer nada.”',
      veredito: 'VERDADE_ESTRUTURAL',
      veredito_label: 'Verdade Estrutural',
      verdade_curta: 'O cidadão sozinho não resolve a crise fechando a torneira, mas como titular do direito constitucional ao meio ambiente equilibrado (Art. 225 CF/88) tem ferramentas reais para cobrar empresas, prefeituras, órgãos federais e parlamentares.',
      escala_individual_vs_vetores: 'Trocar “culpa individual” por “cobrança cívica informada” muda a escala do seu impacto: 1 pedido de LAI, 1 representação fundamentada ao Ministério Público ou 1 pressão organizada sobre deputados e marcas gera efeito coletivo muito maior do que ações domésticas isoladas.',
      papel_empresas: 'Empresas respondem à regulação, à fiscalização estatal, a ações civis públicas e à perda de reputação quando consumidores e investidores exigem provas verificáveis (e não apenas marketing verde).',
      papel_estado: 'O Art. 225 da Constituição Federal impõe ao Poder Público o dever jurídico — não um favor — de defender e preservar o meio ambiente. Quando o Estado se omite, cidadãos e associações podem acionar e-SIC/LAI, Tribunais de Contas, Ministério Público e até Ação Popular.',
      contraponto_equilibrado: 'Mudanças de hábito pessoal continuam úteis para reduzir desperdício local, educar filhos e dar coerência à cobrança pública. A chave é somar bons hábitos no dia a dia com cobrança estrutural sobre quem decide orçamentos, leis e cadeias produtivas.',
      como_cobrar: [
        'Copiar uma das 4 minutas prontas de Lei de Acesso à Informação (LAI) na aba “Como Cobrar & LAI” e protocolar no Fala.BR ou e-SIC municipal.',
        'Denunciar queimadas, desmatamento ou despejo irregular com localização na Linha Verde do IBAMA ou no Ministério Público (MPF/MPE).',
        'Verificar na aba “Congresso & Ambiente” como os projetos ambientais tramitam e escrever diretamente aos parlamentares do seu estado.',
      ],
      comparativo_id: 'COMP-CLIMA-EMISSOES',
      indicador_ids: ['IND-AGUA-IRRIGACAO', 'IND-GEE-USO-TERRA', 'IND-RSU-RECICLAGEM', 'IND-IBAMA-PRESCRICAO'],
      proveniencia: montarProveniencias(indMap, ['IND-AGUA-IRRIGACAO', 'IND-GEE-USO-TERRA', 'IND-RSU-RECICLAGEM', 'IND-IBAMA-PRESCRICAO']),
    },
  ];

  const guiaCobranca = [
    {
      id: 'rota-empresas',
      alvo: 'Grandes Empresas & Cadeias Produtivas',
      badge: 'Vetor Corporativo',
      base_legal: 'Lei nº 12.305/2010 (PNRS — Logística Reversa) · Código de Defesa do Consumidor (art. 37 — publicidade enganosa/greenwashing) · Lei nº 6.938/1981',
      o_que_cobrar: [
        'Comprovação pública e auditada de logística reversa de embalagens colocadas no mercado;',
        'Rastreabilidade de fornecedores diretos e indiretos livre de desmatamento e áreas embargadas pelo IBAMA;',
        'Transparência sobre consumo de água, tratamento de efluentes industriais e metas reais (não promessas genéricas) de redução de emissões.',
      ],
      canais_oficiais: [
        { nome: 'Consumidor.gov.br / Procon (Greenwashing e informações enganosas)', url: 'https://www.consumidor.gov.br/' },
        { nome: 'Consulta Pública de Áreas Embargadas (IBAMA)', url: 'https://servicos.ibama.gov.br/ctf/publico/areasembargadas/ConsultaPublicaAreasEmbargadas.php' },
      ],
    },
    {
      id: 'rota-prefeitura',
      alvo: 'Prefeitura, Estado & Concessionárias (Água, Esgoto e Lixo)',
      badge: 'Dever Estatal Local',
      base_legal: 'Art. 225 CF/88 · Lei nº 14.026/2020 (Marco Legal do Saneamento) · Lei nº 12.305/2010 (Fim dos Lixões)',
      o_que_cobrar: [
        'Redução real das perdas de água na distribuição (hoje ~39,5% no país; meta legal 25% até 2033);',
        'Expansão da coleta e do tratamento efetivo de esgoto (hoje 52,2%; meta legal 90% até 2033);',
        'Encerramento definitivo de lixões e implantação de coleta seletiva com contratação de cooperativas de catadores.',
      ],
      canais_oficiais: [
        { nome: 'Fala.BR — Plataforma Integrada de Ouvidoria e Acesso à Informação (LAI)', url: 'https://falabr.cgu.gov.br/' },
        { nome: 'SINISA — Painel Oficial de Saneamento (Ministério das Cidades)', url: 'https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa' },
      ],
    },
    {
      id: 'rota-uniao',
      alvo: 'Governo Federal, IBAMA, ICMBio e ANA',
      badge: 'Dever Estatal Federal',
      base_legal: 'Art. 225 CF/88 · Lei nº 9.605/1998 · Lei nº 9.433/1997 (Águas) · Lei nº 12.527/2011 (LAI)',
      o_que_cobrar: [
        'Recomposição do efetivo de fiscalização e julgamento no IBAMA/ICMBio para zerar prescrição bilionária de multas;',
        'Transparência ativa de outorgas hídricas de grande porte e de autorizações de supressão vegetal;',
        'Proteção e execução integral do orçamento da Função 18 (Gestão Ambiental) sem contingenciamentos em fiscalização.',
      ],
      canais_oficiais: [
        { nome: 'Linha Verde / Ouvidoria IBAMA (Denúncias e Consultas)', url: 'https://www.gov.br/ibama/pt-br/canais_atendimento/fale-conosco' },
        { nome: 'Sala de Atendimento ao Cidadão — Ministério Público Federal (MPF)', url: 'https://www.mpf.mp.br/mpfservicos' },
      ],
    },
    {
      id: 'rota-congresso',
      alvo: 'Congresso Nacional (Deputados e Senadores)',
      badge: 'Conexão Direta MBC',
      base_legal: 'Art. 48 e Art. 225 CF/88 · Regimentos Internos da Câmara e do Senado',
      o_que_cobrar: [
        'Como seu deputado e senador votam em projetos de licenciamento ambiental, desmatamento, agrotóxicos, água e clima;',
        'Alocação de orçamento federal e emendas parlamentares para saneamento básico, prevenção de desastres e fiscalização ambiental;',
        'Exigência de audiências públicas e estimativas de impacto socioambiental antes de votações em regime de urgência.',
      ],
      canais_oficiais: [
        { nome: 'Abrir Pilar Congresso no Portal MBC (votos nominais)', url: '../congresso/index.html' },
        { nome: 'Abrir Radar de Emendas no Portal MBC (repasses por cidade)', url: '../emendas/index.html' },
      ],
    },
  ];

  const glossario = [
    {
      termo: 'Artigo 225 da Constituição Federal (CF/88)',
      categoria: 'Direito Constitucional',
      o_que_e: 'Artigo da Constituição que garante a todos o direito ao meio ambiente ecologicamente equilibrado e impõe ao Poder Público e à coletividade o dever de defendê-lo e preservá-lo.',
      importancia: 'É a base jurídica que transforma a proteção ambiental em obrigação exigível do Estado — não em favor político.',
    },
    {
      termo: 'Usos Consuntivos da Água',
      categoria: 'Recursos Hídricos (ANA)',
      o_que_e: 'Retirada de água de rios, lagos ou aquíferos em que parte ou totalidade do volume não retorna imediatamente à mesma fonte (ex.: irrigação, abastecimento urbano, indústria).',
      importancia: 'Mostra onde está o maior volume de demanda hídrica no Brasil: mais de 50% na irrigação contra 23,8% no abastecimento urbano.',
    },
    {
      termo: 'Perdas na Distribuição de Água',
      categoria: 'Saneamento (SINISA/SNIS)',
      o_que_e: 'Parcela de água já captada e tratada que se perde em vazamentos de tubulações, erros de medição ou desvios antes de chegar ao consumidor.',
      importancia: 'No Brasil gira em torno de 39,5% — muito acima da meta legal de 25% até 2033.',
    },
    {
      termo: 'Logística Reversa (PNRS — Lei nº 12.305/2010)',
      categoria: 'Resíduos & Empresas',
      o_que_e: 'Instrumento legal que obriga fabricantes, importadores, distribuidores e comerciantes a recolher e dar destinação adequada (reciclagem/reaproveitamento) a embalagens e produtos pós-consumo.',
      importancia: 'Deixa claro na lei que a responsabilidade pelo plástico e embalagens não é só do consumidor final.',
    },
    {
      termo: 'Greenwashing (Maquiagem Verde)',
      categoria: 'Consumo & Transparência',
      o_que_e: 'Prática de marketing em que uma empresa ou instituição divulga imagem sustentável sem comprovação verificável ou escondendo impactos relevantes da sua operação principal.',
      importancia: 'Pode ser questionada via Código de Defesa do Consumidor (Procon/Senacon) quando configurar publicidade enganosa.',
    },
    {
      termo: 'SEEG / tCO₂e (Toneladas de CO₂ Equivalente)',
      categoria: 'Clima & Emissões',
      o_que_e: 'Sistema de Estimativas de Emissões e Remoções de Gases de Efeito Estufa do Observatório do Clima (metodologia IPCC/MCTI), medido em toneladas equivalentes de dióxido de carbono.',
      importancia: 'Permite ver que 74% das emissões brutas brasileiras vêm de desmatamento (46%) e agropecuária (28%).',
    },
    {
      termo: 'PRODES e DETER (INPE)',
      categoria: 'Monitoramento por Satélite',
      o_que_e: 'Sistemas oficiais do Instituto Nacional de Pesquisas Espaciais: o PRODES mede a taxa anual consolidada de desmatamento; o DETER emite alertas diários para apoiar fiscalização em campo.',
      importancia: 'Garante transparência científica pública e independente sobre Amazônia e Cerrado.',
    },
    {
      termo: 'Prescrição de Multas Ambientais',
      categoria: 'Fiscalização & Estado',
      o_que_e: 'Perda do direito do Estado de cobrar uma multa aplicada porque o processo administrativo ficou parado tempo demais sem julgamento definitivo.',
      importancia: 'Entre 2020 e 2024, R$ 1,65 bilhão em multas do IBAMA prescreveu — evidência direta do custo da falta de estrutura estatal.',
    },
    {
      termo: 'Outorga de Direito de Uso de Água',
      categoria: 'Recursos Hídricos',
      o_que_e: 'Autorização formal concedida pelo poder público (ANA ou órgão estadual) para que grandes usuários (irrigação, indústrias, companhias de água) captem determinados volumes de água.',
      importancia: 'Sem fiscalização de outorgas, grandes retiradas podem secar mananciais que abastecem cidades inteiras.',
    },
    {
      termo: 'Função 18 — Gestão Ambiental (SIOP)',
      categoria: 'Orçamento Público',
      o_que_e: 'Classificação oficial do Orçamento Geral da União que agrupa despesas federais destinadas à preservação, conservação, controle ambiental e recuperação de áreas degradadas.',
      importancia: 'Permite ao cidadão comparar o discurso ambiental com o dinheiro real autorizado e executado pelo governo e Congresso.',
    },
    {
      termo: 'Marco Legal do Saneamento (Lei nº 14.026/2020)',
      categoria: 'Legislação',
      o_que_e: 'Lei federal que estabeleceu metas obrigatórias de 99% de atendimento de água potável e 90% de coleta e tratamento de esgoto até 2033, além de regras para encerrar lixões.',
      importancia: 'Dá parâmetros numéricos objetivos para o cidadão cobrar prefeituras e concessionárias.',
    },
    {
      termo: 'CAR (Cadastro Ambiental Rural) e Reserva Legal',
      categoria: 'Uso da Terra',
      o_que_e: 'Registro público eletrônico obrigatório para imóveis rurais, que delimita áreas de preservação permanente (APPs) e a parcela de vegetação nativa que deve ser conservada (Reserva Legal).',
      importancia: 'Cruzar o CAR com satélites permite identificar indícios de desmatamento irregular em áreas protegidas.',
    },
    {
      termo: 'LAI Ambiental (Lei nº 12.527/2011)',
      categoria: 'Cidadania Ativa',
      o_que_e: 'Uso da Lei de Acesso à Informação para exigir gratuitamente de órgãos públicos dados abertos sobre saneamento, multas, licenças, outorgas e orçamento ambiental, com prazo legal de resposta de 20 dias.',
      importancia: 'É uma das ferramentas mais eficazes e acessíveis para qualquer cidadão tirar o Estado da omissão.',
    },
    {
      termo: 'Dever de Fiscalização e Omissão Estatal',
      categoria: 'Responsabilidade Pública',
      o_que_e: 'Situação em que o poder público deixa de cumprir metas legais, preencher cargos essenciais de fiscalização ou aplicar sanções previstas em lei.',
      importancia: 'No MBC, é tratada sempre com dados objetivos, sem rótulos partidários, indicando os canais legais de cobrança.',
    },
  ];

  const elNinoConteudo = {
    titulo: 'El Niño em Português Claro: o que é, como muda o clima no Brasil e o que cobrar',
    subtitulo:
      'Entenda em 2 minutos sem termos complicados: por que o aquecimento do Oceano Pacífico muda chuvas e calor na sua cidade — e por que o Estado não pode usar o El Niño como desculpa para falta de preparo.',
    resumo_3_pontos: [
      'O que é: o aquecimento anormal das águas do Oceano Pacífico perto da linha do Equador, que muda ventos e nuvens de chuva no mundo inteiro.',
      'Como afeta o Brasil: seca forte e risco de incêndios no Norte e Nordeste; chuvas extremas e enchentes no Sul; ondas de calor e temporais irregulares no Sudeste e Centro-Oeste.',
      'O que cobrar: o El Niño é natural, mas hoje vem amplificado pelo aquecimento global. O poder público tem o dever de manter alertas (CEMADEN/Defesa Civil), drenagem urbana, árvores contra ilhas de calor e proteção hídrica.',
    ],
    comparativo_fases: [
      {
        fase: 'El Niño',
        oceano: 'Águas do Pacífico Equatorial mais QUENTES que o normal',
        efeito_brasil: 'Seca severa no Norte/Nordeste · Chuvas muito acima da média no Sul · Ondas de calor no Centro-Sul',
        badge: 'quente',
      },
      {
        fase: 'Fase Neutra',
        oceano: 'Temperatura do Pacífico próxima da média histórica',
        efeito_brasil: 'Regime de chuvas e temperaturas mais próximo do padrão sazonal habitual de cada região',
        badge: 'neutro',
      },
      {
        fase: 'La Niña',
        oceano: 'Águas do Pacífico Equatorial mais FRIAS que o normal',
        efeito_brasil: 'Tendência inversa: mais chuvas no Norte e Nordeste e maior risco de estiagem na Região Sul',
        badge: 'frio',
      },
    ],
    impactos_regionais: dElNino?.dados?.impactos_regionais || [],
    mito_vs_verdade: {
      mito: '“Se houve enchente ou onda de calor recorde, a culpa é só do El Niño — ninguém tem o que fazer.”',
      veredito: 'MITO',
      verdade:
        'O El Niño é um gatilho natural previsível com meses de antecedência por INPE, INMET e CEMADEN. O tamanho da tragédia depende das escolhas humanas: emissões globais que deixam o planeta mais quente, desmatamento que seca o ar, falta de drenagem urbana e cidades sem árvores que viram fornos de asfalto.',
      contraponto_equilibrado:
        'Nenhum governo controla a temperatura do Oceano Pacífico nem impede uma chuva extrema de acontecer. Porém, governos e empresas respondem sim pela prevenção: emitir alertas antecipados, evitar ocupação em áreas de risco, investir em drenagem, ampliar arborização urbana e proteger nascentes reduz drasticamente mortes e prejuízos.',
    },
    como_cobrar_adaptacao: [
      {
        nivel: 'Na sua Cidade (Prefeitura)',
        acao: 'Cobrar Plano de Contingência da Defesa Civil, drenagem preventiva, limpeza de córregos e um Plano Municipal de Arborização para reduzir ilhas de calor.',
      },
      {
        nivel: 'No seu Estado (Governo Estadual)',
        acao: 'Cobrar proteção de mananciais, combate a incêndios florestais (Corpo de Bombeiros/brigadas) e integração com os alertas do CEMADEN.',
      },
      {
        nivel: 'No Brasil (Governo Federal & Congresso)',
        acao: 'Cobrar orçamento contínuo para INPE, INMET, CEMADEN, Defesa Civil Nacional, controle do desmatamento e financiamento de adaptação climática para cidades.',
      },
    ],
    video: {
      id: 'el_nino_mbc',
      titulo: 'Vídeo Explicativo: O que é o El Niño em 90 segundos',
      subtitulo: 'Narração em português do Brasil + diagramas animados + legendas sincronizadas',
      duracao_estimada_seg: 90,
      mp4_rel: 'video/el_nino_explicativo_ptbr.mp4',
      srt_rel: 'video/el_nino_ptbr.srt',
      cenas: [
        {
          id: 'cena-1',
          inicio_seg: 0,
          fim_seg: 18,
          visual: 'oceano',
          kicker: '1/5 · O QUE É?',
          titulo: 'O aquecimento do Pacífico que muda o tempo no Brasil',
          destaque: 'Oceano Pacífico Equatorial mais quente = novos ventos e novas rotas de chuva',
          narracao:
            'Você já ouviu falar que o calor extremo ou a chuva fora de hora são culpa do El Niño? Em linguagem simples, o El Niño acontece quando as águas do Oceano Pacífico, perto da linha do Equador, ficam mais quentes que o normal e mudam os ventos do planeta inteiro.',
        },
        {
          id: 'cena-2',
          inicio_seg: 18,
          fim_seg: 37,
          visual: 'mapa_regioes',
          kicker: '2/5 · EFEITO NO BRASIL',
          titulo: 'Um mesmo fenômeno, efeitos opostos pelo país',
          destaque: 'Norte e Nordeste: seca · Sul: chuvas extremas · Sudeste e Centro-Oeste: ondas de calor',
          narracao:
            'No Brasil, segundo o INPE, o INMET e o CEMADEN, o El Niño não age igual em todo lugar. Ele traz seca severa e risco de queimadas no Norte e no Nordeste, excesso de chuvas e enchentes no Sul, e ondas de calor cada vez mais fortes no Sudeste e no Centro-Oeste.',
        },
        {
          id: 'cena-3',
          inicio_seg: 37,
          fim_seg: 56,
          visual: 'termometro',
          kicker: '3/5 · NATURAL + AQUECIMENTO GLOBAL',
          titulo: 'El Niño é natural, mas hoje entra em um planeta já aquecido',
          destaque: 'Fenômeno natural + emissões globais + desmatamento = extremos mais severos',
          narracao:
            'O El Niño sempre existiu e volta a cada dois a sete anos. A diferença hoje é que ele acontece em cima de um planeta já aquecido pelas emissões de gases de efeito estufa e pelo desmatamento. É como somar um dia quente em cima de uma febre que já existe.',
        },
        {
          id: 'cena-4',
          inicio_seg: 56,
          fim_seg: 74,
          visual: 'cidade_calor',
          kicker: '4/5 · SEM DESCULPA PARA OMISSÃO',
          titulo: 'Previsível com meses de antecedência exige preparo público',
          destaque: 'Cidades sem árvores e sem drenagem sofrem muito mais',
          narracao:
            'Nenhum prefeito controla o Oceano Pacífico, mas o El Niño é avisado com meses de antecedência pelos satélites. Quando faltam árvores nas periferias, drenagem urbana e planos de Defesa Civil, o prejuízo vira tragédia anunciada.',
        },
        {
          id: 'cena-5',
          inicio_seg: 74,
          fim_seg: 90,
          visual: 'acao',
          kicker: '5/5 · O QUE COBRAR AGORA',
          titulo: 'Cobrar adaptação e árvores na sua cidade é seu direito',
          destaque: 'Veja o Guia do Plano de Plantio de São Paulo e baixe as minutas LAI no MBC',
          narracao:
            'Conhecer o El Niño serve para sair do susto e ir para a cobrança: exija planos de adaptação, alertas antecipados e plantio de árvores na sua cidade. Acesse o guia de plantio e as minutas prontas aqui no Movimento Brasil Conhece.',
        },
      ],
    },
    proveniencia: {
      fonte_sistema: dElNino?.fonte_sistema || 'PAINEL_EL_NINO_GOVBR',
      fonte_url: dElNino?.fonte_url || 'https://www.gov.br/cemaden/pt-br',
      coletado_em: dElNino?.coletado_em || new Date().toISOString(),
      raw_sha256: dElNino?.raw_sha256 || '',
    },
  };

  const plantioSpConteudo = {
    titulo: 'Plano de Plantio de São Paulo: o que a lei já garante e como cobrar',
    subtitulo:
      'Levantamento auditado das leis, decretos e planos que já existem em São Paulo — mostrando o que falta na prática, o que é possível fazer agora e como cobrar em cada esfera de governo.',
    kpis_sp: {
      cobertura_total_pct: dPlantioSp?.dados?.sp_cobertura_vegetal_total_pct ?? 48.18,
      cobertura_total_km2: dPlantioSp?.dados?.sp_cobertura_vegetal_total_km2 ?? 735.99,
      zona_rural_pct: dPlantioSp?.dados?.sp_zona_rural_cobertura_pct ?? 79.37,
      zona_urbana_pct: dPlantioSp?.dados?.sp_zona_urbana_cobertura_pct ?? 33.65,
      planaveg_meta_mi_ha: dPlantioSp?.dados?.planaveg_meta_brasil_2030_mi_ha ?? 12.0,
    },
    comparativo_sp_cobertura: {
      titulo: 'O número que engana em São Paulo: cobertura total × Zona Urbana (SVMA / LiDAR)',
      subtitulo: 'Mapeamento Digital da Cobertura Vegetal do Município de São Paulo (SVMA/GeoSampa).',
      unidade: '%',
      itens: [
        { label: 'Zona Rural / Mananciais (31,8% da área)', valor: 79.37, categoria: 'individual' },
        { label: 'Média Total do Município (735,99 km²)', valor: 48.18, categoria: 'misto' },
        { label: 'Zona Urbana Consolidada (68,2% da área)', valor: 33.65, categoria: 'estado' },
      ],
      conclusao_escala:
        'Quase metade da cidade parece verde na média geral só por causa das reservas no extremo Sul e Norte. Onde a população realmente mora (Zona Urbana), a cobertura despenca para 33,65% — com bairros periféricos virando ilhas de calor.',
    },
    marcos_legais: marcosLegais,
    diagnostico_3_colunas: {
      o_que_ja_existe: [
        'PMAU (Plano Municipal de Arborização Urbana — SVMA) com 5 eixos (Conhecer, Envolver, Plantar, Cuidar e Integrar) e foco explícito em reduzir desigualdade nas periferias.',
        'Lei Municipal nº 17.794/2022 + Decreto nº 61.859/2022 modernizando manejo, supressão, compensação ambiental (TCAs) e exigindo espécies nativas.',
        'PlanClima SP (2020–2050) + Plano Diretor (Lei 16.050/2014, rev. Lei 17.975/2023) com Quota Ambiental, jardins de chuva e bosques urbanos.',
        'GeoSampa (mapa oficial aberto da cobertura vegetal), SP156 (canal de pedidos), TCM-SP (Sala do Clima), Refloresta-SP (Estado) e PLANAVEG 2025–2028 (União — 12 mi ha até 2030).',
      ],
      o_que_falta_na_pratica: [
        'Saldo líquido transparente por distrito: falta painel mensal aberto mostrando quantas mudas foram plantadas × quantas árvores foram suprimidas × quantas sobreviveram após 24 meses.',
        'Planejamento territorial ativo: muitos plantios seguem lógica reativa (só onde moradores abrem chamado no SP156) em vez de priorizar automaticamente os bairros mais quentes da periferia.',
        'Agilidade e fiscalização de contratos: demora no atendimento do SP156 entre as 32 Subprefeituras e necessidade de maior transparência no cumprimento dos Termos de Compromisso Ambiental (TCAs).',
        'Execução efetiva do Orçamento Climático e integração entre obras de asfalto/recapeamento e ampliação de canteiros permeáveis.',
      ],
      o_que_e_possivel_fazer_ja: [
        'Cruzar o mapa de ilhas de calor e cobertura vegetal do GeoSampa para fixar cotas obrigatórias de plantio e bosques urbanos nos distritos periféricos mais quentes.',
        'Condicionar pagamento integral de contratos de plantio à sobrevivência comprovada da muda após 12 e 24 meses (evitando “plantio só para foto”).',
        'Direcionar compensações ambientais (TCAs) de grandes empreendimentos prioritariamente para Subprefeituras com déficit arbóreo.',
        'Publicar mensalmente dados abertos (CSV/GeoJSON) por Subprefeitura com protocolos do SP156, mudas plantadas, remoções e custos.',
      ],
    },
    contraponto_equilibrado:
      'Plantar árvores em uma metrópole densa como São Paulo traz desafios reais: calçadas estreitas, fiação aérea, tubulações subterrâneas de água/gás e necessidade de manutenção preventiva contra quedas em temporais. Por isso, o pedido cidadão responsável exige espécie nativa adequada à calçada, manejo técnico (Lei 17.794/2022) e orçamento dedicado — não plantio improvisado.',
    video: {
      id: 'plantio_sp_mbc',
      titulo: 'Vídeo Explicativo: Plano de Plantio de São Paulo — o que a lei já garante e o que falta',
      subtitulo: 'Cidade de São Paulo · Estado (SEMIL) · Governo Federal (PLANAVEG)',
      duracao_estimada_seg: 95,
      mp4_rel: 'video/plantio_sp_explicativo_ptbr.mp4',
      srt_rel: 'video/plantio_sp_ptbr.srt',
      cenas: [
        {
          id: 'sp-1',
          inicio_seg: 0,
          fim_seg: 19,
          visual: 'ilhas_calor',
          kicker: '1/5 · O MAPA REAL DE SÃO PAULO',
          titulo: '48% de verde na média, mas só 33,6% na Zona Urbana',
          destaque: 'Periferias viram ilhas de calor enquanto áreas de manancial puxam a média',
          narracao:
            'Você sabia que São Paulo aparece com quase quarenta e oito por cento de área verde no mapa oficial, mas na zona urbana onde a maioria das pessoas vive esse índice cai para trinta e três vírgula seis por cento? Nas periferias, a falta de árvores transforma ruas inteiras em ilhas de calor.',
        },
        {
          id: 'sp-2',
          inicio_seg: 19,
          fim_seg: 39,
          visual: 'leis_sp',
          kicker: '2/5 · A LEI JÁ EXISTE',
          titulo: 'Não falta papel: SP tem PMAU, Lei 17.794 e PlanClima',
          destaque: 'PMAU · Lei 17.794/2022 · Decreto 61.859/2022 · PlanClima SP · Plano Diretor',
          narracao:
            'A boa notícia é que você não precisa inventar uma lei do zero. São Paulo já tem o Plano Municipal de Arborização Urbana, a Lei dezessete mil setecentos e noventa e quatro de dois mil e vinte e dois, o Decreto sessenta e um mil oitocentos e cinquenta e nove e o PlanClima, que obrigam priorizar árvores nas áreas mais vulneráveis.',
        },
        {
          id: 'sp-3',
          inicio_seg: 39,
          fim_seg: 58,
          visual: 'o_que_falta',
          kicker: '3/5 · ONDE ESTÁ O GARGALO',
          titulo: 'Falta saldo líquido aberto e prioridade nos bairros mais quentes',
          destaque: 'Quantas mudas sobreviveram? Onde estão os TCAs? Quanto demora o SP156?',
          narracao:
            'Então o que falta na prática? Falta publicar mês a mês, por subprefeitura, quantas árvores foram plantadas, quantas foram cortadas e quantas sobreviveram depois de dois anos. E falta sair do plantio só sob demanda no SP156 para atacar direto os bairros com mais calor.',
        },
        {
          id: 'sp-4',
          inicio_seg: 58,
          fim_seg: 77,
          visual: 'tres_esferas',
          kicker: '4/5 · QUEM FAZ O QUÊ?',
          titulo: 'Município, Estado e União têm papéis claros',
          destaque: 'Prefeitura: calçadas e praças · Estado: Refloresta-SP · União: PLANAVEG (12 mi ha)',
          narracao:
            'Para cobrar certo, divida em três níveis: a Prefeitura de São Paulo cuida das calçadas, praças, parques locais e TCAs. O Estado, pela SEMIL, toca o Refloresta-SP e os mananciais. E o Governo Federal coordena o PLANAVEG de doze milhões de hectares e o financiamento climático para cidades.',
        },
        {
          id: 'sp-5',
          inicio_seg: 77,
          fim_seg: 95,
          visual: 'acao',
          kicker: '5/5 · HORA DE COBRAR',
          titulo: 'Use o Boletim Prático e as 3 minutas LAI prontas',
          destaque: 'GeoSampa → SP156 → e-SIC SP → CADES / TCM-SP → Estado e União',
          narracao:
            'Quer cobrar agora mesmo? Abra o nosso Boletim Como Cobrar o Plano de Plantio aqui no portal, copie as minutas prontas de Lei de Acesso à Informação para São Paulo, Estado e União e compartilhe com seu bairro.',
        },
      ],
    },
    proveniencia: {
      fonte_sistema: dPlantioSp?.fonte_sistema || 'SVMA_SP_SEMIL_PLANAVEG',
      fonte_url: dPlantioSp?.fonte_url || 'https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/',
      coletado_em: dPlantioSp?.coletado_em || new Date().toISOString(),
      raw_sha256: dPlantioSp?.raw_sha256 || '',
    },
  };

  const minutasPlantioIds = new Set([
    'LAI-LAC-SP-05-ARBORIZACAO-PMAU',
    'LAI-LAC-SP-06-REFLORESTA-ESTADUAL',
    'LAI-LAC-FED-07-PLANAVEG-UNIAO',
  ]);
  const minutasPlantio = minutasLai.filter((m) => minutasPlantioIds.has(m.id));

  const boletimPlantioSp = {
    id: 'boletim_como_cobrar_plantio_sp',
    numero: 'Boletim Ambiental #01 · São Paulo',
    titulo: 'Como Cobrar um Plano de Plantio de Árvores: Passo a Passo Cidadão (São Paulo · Estado · União)',
    subtitulo:
      'Guia prático de bolso com vídeo, mapa de competências e 3 minutas prontas de Lei de Acesso à Informação (LAI) para cobrar Prefeitura de SP, Governo Estadual e Governo Federal com base legal.',
    resumo_whatsapp: `🌳 *Boletim MBC — Como Cobrar Plantio de Árvores (São Paulo)*\n\nNa Zona Urbana de SP, a cobertura vegetal cai para 33,65% (SVMA/GeoSampa) e periferias viram ilhas de calor — mas as leis JÁ existem (PMAU, Lei 17.794/2022, Decreto 61.859/2022, PlanClima SP, Refloresta-SP e PLANAVEG).\n\n✅ 5 passos práticos (GeoSampa → SP156 → e-SIC SP → CADES/TCM-SP → Estado/União)\n✅ 3 minutas LAI prontas para copiar\n✅ Vídeo explicativo narrado\n\nAcesse grátis: brasilconhece.com.br/meio_ambiente/boletim-plantio-sp.html`,
    passos_praticos_sp: [
      {
        passo: 1,
        titulo: 'Verifique seu bairro no GeoSampa (2 minutos)',
        detalhe: 'Abra o portal oficial GeoSampa da Prefeitura de SP, ative as camadas "Meio Ambiente → Cobertura Vegetal" e "Mapeamento Arbóreo" para ver o déficit real do seu distrito.',
        url: 'https://geosampa.prefeitura.sp.gov.br/',
        url_label: 'Abrir GeoSampa Oficial',
      },
      {
        passo: 2,
        titulo: 'Protocole pedido de plantio na calçada/praça via SP156',
        detalhe: 'Pelo portal ou app SP156, solicite plantio de árvore em passeio público ou praça. Guarde sempre o número do protocolo e a data — isso gera prova oficial se houver demora.',
        url: 'https://sp156.prefeitura.sp.gov.br/',
        url_label: 'Abrir Portal SP156',
      },
      {
        passo: 3,
        titulo: 'Envie a Minuta LAI nº 1 no e-SIC Prefeitura de SP',
        detalhe: 'Cobre da SVMA e da sua Subprefeitura o saldo líquido (plantadas × removidas), taxa de sobrevivência após 24 meses e o destino das compensações ambientais (TCAs). Prazo legal de resposta: 20 dias.',
        url: 'https://esic.prefeitura.sp.gov.br/',
        url_label: 'Abrir e-SIC São Paulo',
      },
      {
        passo: 4,
        titulo: 'Acione CADES, Sala do Clima do TCM-SP, Vereadores e MP-SP',
        detalhe: 'Leve o protocolo SP156 e a resposta (ou silêncio) do e-SIC ao Conselho Regional de Meio Ambiente da sua Subprefeitura (CADES), à Sala do Clima do TCM-SP ou ao Ministério Público de SP (GAEMA).',
        url: 'https://portal.tcm.sp.gov.br/',
        url_label: 'Portal TCM-SP / Sala do Clima',
      },
      {
        passo: 5,
        titulo: 'Cobre Estado (SEMIL) e Governo Federal (MMA / Congresso)',
        detalhe: 'Use as Minutas LAI nº 2 (SIC.SP — Refloresta-SP/mananciais) e nº 3 (Fala.BR — PLANAVEG 2025–2028 e recursos federais para arborização urbana) e acompanhe os votos no Congresso MBC.',
        url: 'https://falabr.cgu.gov.br/',
        url_label: 'Abrir Fala.BR Federal',
      },
    ],
    matriz_esferas: [
      {
        esfera: 'Cidade (Prefeitura de São Paulo)',
        o_que_responde: 'Arborização de calçadas, praças, parques municipais, manejo/poda, compensações de obras (TCAs) e metas do PMAU e PlanClima SP.',
        orgaos: 'SVMA · 32 Subprefeituras · CADES · Câmara Municipal · TCM-SP',
        canais: 'SP156 · e-SIC SP · Ouvidoria Geral · Sala do Clima TCM-SP',
      },
      {
        esfera: 'Estado (Governo de São Paulo)',
        o_que_responde: 'Proteção de mananciais (Guarapiranga, Billings, Cantareira), parques estaduais, restauração de bacias, PSA e conversão de multas (Refloresta-SP / Nascentes).',
        orgaos: 'SEMIL · Fundação Florestal · CETESB · ALESP · MP-SP (GAEMA)',
        canais: 'SIC.SP · Ouvidoria SEMIL · MP-SP',
      },
      {
        esfera: 'União (Governo Federal & Congresso)',
        o_que_responde: 'Meta nacional de 12 milhões de hectares (PLANAVEG 2025–2028), Fundo Clima, FNMA, PAC Cidades Verdes, IBAMA/INPE e leis nacionais de adaptação.',
        orgaos: 'MMA · CONAVEG · IBAMA · Câmara dos Deputados · Senado Federal · MPF',
        canais: 'Fala.BR · Pilar Congresso MBC · Radar de Emendas MBC',
      },
    ],
    minutas_lai: minutasPlantio,
    video: {
      id: 'boletim_cobrar_plantio_sp_mbc',
      titulo: 'Vídeo-Boletim: Como Cobrar Plantio de Árvores em 5 Passos (SP · Estado · União)',
      subtitulo: 'Roteiro cidadão direto ao ponto — sem juridiquês, com base legal e canais oficiais',
      duracao_estimada_seg: 85,
      mp4_rel: 'video/boletim_cobrar_plantio_sp_ptbr.mp4',
      srt_rel: 'video/boletim_cobrar_plantio_sp_ptbr.srt',
      cenas: [
        {
          id: 'bol-1',
          inicio_seg: 0,
          fim_seg: 16,
          visual: 'abertura_boletim',
          kicker: 'BOLETIM MBC · PASSO 1',
          titulo: 'Veja o déficit verde da sua rua no GeoSampa',
          destaque: 'Antes de cobrar, pegue o dado oficial do seu distrito em 2 minutos',
          narracao:
            'Quer cobrar mais árvores no seu bairro com força de lei? O primeiro passo em São Paulo leva dois minutos: abra o mapa oficial GeoSampa e confira a cobertura vegetal do seu distrito.',
        },
        {
          id: 'bol-2',
          inicio_seg: 16,
          fim_seg: 33,
          visual: 'sp156',
          kicker: 'PASSO 2 · REGISTRO FORMAL',
          titulo: 'Abra pedido no SP156 e guarde o protocolo',
          destaque: 'Pedido sem protocolo some; protocolo vira prova administrativa',
          narracao:
            'Segundo passo: abra o pedido de plantio de árvore na calçada ou praça pelo SP156 e anote o número do protocolo. Sem protocolo, a cobrança fica só na reclamação; com protocolo, o prazo passa a ser auditável.',
        },
        {
          id: 'bol-3',
          inicio_seg: 33,
          fim_seg: 51,
          visual: 'lai_copiar',
          kicker: 'PASSO 3 · LEI DE ACESSO À INFORMAÇÃO',
          titulo: 'Cobre saldo líquido e TCAs no e-SIC São Paulo',
          destaque: 'Prazo legal de 20 dias (Lei 12.527/2011) · Minuta pronta neste boletim',
          narracao:
            'Terceiro passo: copie a nossa minuta pronta e envie gratuitamente no e-SIC da Prefeitura de São Paulo. Pergunte quantas mudas foram plantadas, quantas árvores foram cortadas e quantas sobreviveram na sua subprefeitura. A lei dá vinte dias para resposta.',
        },
        {
          id: 'bol-4',
          inicio_seg: 51,
          fim_seg: 69,
          visual: 'controle_social',
          kicker: 'PASSO 4 · CONTROLE & ESCALADA',
          titulo: 'Leve para o CADES, TCM-SP, Vereadores e Estado/União',
          destaque: 'Município (CADES/TCM) · Estado (SIC.SP/SEMIL) · União (Fala.BR/PLANAVEG)',
          narracao:
            'Quarto passo: se a resposta não vier ou faltar execução, leve o protocolo ao conselho CADES da sua região, à Sala do Clima do Tribunal de Contas do Município e acione também o Estado via SIC-SP e o Governo Federal via Fala ponto BR.',
        },
        {
          id: 'bol-5',
          inicio_seg: 69,
          fim_seg: 85,
          visual: 'compartilhar',
          kicker: 'PASSO 5 · AÇÃO COLETIVA',
          titulo: 'Uma pessoa incomoda; um bairro informado transforma',
          destaque: 'Copie o resumo de WhatsApp e envie no grupo da sua rua ou escola',
          narracao:
            'Um pedido isolado já faz diferença, mas dez vizinhos cobrando juntos com base na Lei dezessete mil setecentos e noventa e quatro mudam a prioridade da subprefeitura. Compartilhe este boletim agora no grupo do seu bairro.',
        },
      ],
    },
    nota_nao_acusacao:
      'Boletim consultivo, educativo e apartidário do Movimento Brasil Conhece (MBC). Todas as minutas LAI nascem em status rascunho_pendente_revisao para revisão humana antes do protocolo oficial. Não constitui acusação contra gestores, servidores ou empresas específicas.',
    proveniencia: {
      fonte_sistema: dPlantioSp?.fonte_sistema || 'SVMA_SP_SEMIL_PLANAVEG',
      fonte_url: dPlantioSp?.fonte_url || 'https://www.prefeitura.sp.gov.br/cidade/secretarias/meio_ambiente/arborizacao_urbana/',
      coletado_em: dPlantioSp?.coletado_em || new Date().toISOString(),
      raw_sha256: dPlantioSp?.raw_sha256 || '',
    },
  };

  const payload = {
    versao_schema: '1.1.0',
    gerado_em_utc: new Date().toISOString(),
    protocolo: 'meio_ambiente/PROTOCOLO_AMBIENTAL.md',
    resumo: {
      total_fontes_oficiais: fontes.length,
      total_indicadores: indicadores.length,
      total_mitos_verdades: mitosVerdades.length,
      total_comparativos: comparativos.length,
      total_marcos_legais_plantio: marcosLegais.length,
      total_lacunas: lacunas.length,
      total_minutas_lai: minutasLai.length,
      total_pautas_congresso: pautasCongresso.length,
      total_termos_glossario: glossario.length,
      total_videos_explicativos: 3,
      kpis_destaque: {
        agua_irrigacao_pct: v('IND-AGUA-IRRIGACAO'),
        agua_perdas_rede_pct: v('IND-AGUA-PERDAS-REDE'),
        esgoto_tratado_pct: v('IND-ESGOTO-TRATADO'),
        gee_uso_terra_agro_pct: Number((v('IND-GEE-USO-TERRA') + v('IND-GEE-AGROPECUARIA')).toFixed(1)),
        reciclagem_secos_pct: v('IND-RSU-RECICLAGEM'),
        lixoes_inadequado_pct: v('IND-RSU-LIXOES'),
        ibama_prescricao_bi: v('IND-IBAMA-PRESCRICAO'),
        ibama_efetivo_pct: v('IND-IBAMA-EFETIVO'),
        sp_cobertura_urbana_pct: v('IND-SP-COBERTURA-URBANA'),
      },
    },
    fontes_oficiais: fontes,
    indicadores,
    comparativos,
    mitos_verdades: mitosVerdades,
    el_nino: elNinoConteudo,
    plantio_sp: plantioSpConteudo,
    boletim_plantio_sp: boletimPlantioSp,
    guia_cobranca: guiaCobranca,
    lacunas,
    minutas_lai: minutasLai,
    pautas_congresso: pautasCongresso,
    glossario,
    auditoria_buscas: auditoriaBuscas,
  };

  fs.mkdirSync(PROCESSED_DIR, { recursive: true });
  fs.writeFileSync(CONTEUDO_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return payload;
}

function fmtTempoSrt(seg) {
  const sTotal = Math.max(0, Math.floor(seg));
  const h = String(Math.floor(sTotal / 3600)).padStart(2, '0');
  const m = String(Math.floor((sTotal % 3600) / 60)).padStart(2, '0');
  const s = String(sTotal % 60).padStart(2, '0');
  return `${h}:${m}:${s},000`;
}

function gerarArquivoSrt(videoObj) {
  return (videoObj?.cenas || [])
    .map((c, idx) => `${idx + 1}\n${fmtTempoSrt(c.inicio_seg)} --> ${fmtTempoSrt(c.fim_seg)}\n${c.narracao}\n`)
    .join('\n');
}

export function publicarBundleWeb() {
  if (!fs.existsSync(PARECER_PATH)) {
    throw new Error('Parecer do Agente 2 não encontrado. Rode auditar_meio_ambiente.mjs antes de publicar.');
  }
  const parecer = JSON.parse(fs.readFileSync(PARECER_PATH, 'utf8'));
  if (!parecer.aprovado) {
    throw new Error(`Publicação bloqueada pelo Agente 2 (veredito: ${parecer.veredito}, ${parecer.total_erros} erro(s)).`);
  }

  const conteudo = JSON.parse(fs.readFileSync(CONTEUDO_PATH, 'utf8'));
  conteudo.parecer_agente2 = {
    veredito: parecer.veredito,
    gerado_em_utc: parecer.gerado_em_utc,
    checks_aprovados: parecer.checks_aprovados,
    total_checks: parecer.total_checks,
    advogado_do_diabo: parecer.advogado_do_diabo,
    ressalvas_metodologicas: parecer.ressalvas_metodologicas,
  };

  const webDir = path.dirname(WEB_OUT_JS);
  const videoDir = path.join(webDir, 'video');
  fs.mkdirSync(videoDir, { recursive: true });

  // Exportar arquivos de legenda .srt determinísticos para os 3 vídeos explicativos
  for (const vid of [conteudo.el_nino?.video, conteudo.plantio_sp?.video, conteudo.boletim_plantio_sp?.video]) {
    if (vid?.srt_rel) {
      fs.writeFileSync(path.join(webDir, vid.srt_rel), gerarArquivoSrt(vid), 'utf8');
    }
  }

  const js = `/* Gerado automaticamente pelo pipeline determinístico do Pilar Meio Ambiente (MBC) — Aprovado pelo Agente 2 */\nwindow.MEIO_AMBIENTE_MBC_DATA = ${JSON.stringify(conteudo, null, 2)};\n`;
  fs.writeFileSync(WEB_OUT_JS, js, 'utf8');
  return { arquivo: WEB_OUT_JS, bytes: Buffer.byteLength(js, 'utf8'), veredito_agente2: parecer.veredito };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const modoPublicar = process.argv.includes('--publicar');
    if (modoPublicar) {
      const pub = publicarBundleWeb();
      console.log(JSON.stringify({ agente: 'Agente 3 — Publicação Web Ambiental', ...pub }, null, 2));
    } else {
      const payload = gerarConteudoAmbiental();
      console.log(JSON.stringify({ agente: 'Agente 3 — Compilação de Conteúdo Ambiental', resumo: payload.resumo, saida: CONTEUDO_PATH }, null, 2));
    }
  } catch (err) {
    console.error('ERRO no Agente 3 (Conteúdo Ambiental):', err.message);
    process.exit(1);
  }
}
