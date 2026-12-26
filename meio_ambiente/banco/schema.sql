-- Schema Unificado do Pilar 4: Meio Ambiente — Mitos, Verdades & Responsabilidade Estrutural
-- Compatível com SQLite (node:sqlite) com proveniência obrigatória em toda tabela.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS fontes_oficiais (
    fonte_id TEXT PRIMARY KEY,
    fonte_sistema TEXT NOT NULL,
    orgao_publicador TEXT NOT NULL,
    titulo_base TEXT NOT NULL,
    periodo_referencia TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    arquivo_raw TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS indicadores_ambientais (
    indicador_id TEXT PRIMARY KEY,
    eixo TEXT NOT NULL CHECK (eixo IN ('agua_saneamento', 'clima_emissoes', 'lixo_reciclagem', 'fiscalizacao_estado')),
    titulo TEXT NOT NULL,
    valor REAL NOT NULL,
    unidade TEXT NOT NULL,
    periodo TEXT NOT NULL,
    vetor_responsavel TEXT NOT NULL CHECK (vetor_responsavel IN ('individual', 'empresas_setores', 'estado', 'misto')),
    resumo_cidadao TEXT NOT NULL,
    nota_metodologica TEXT NOT NULL,
    fonte_id TEXT NOT NULL REFERENCES fontes_oficiais(fonte_id),
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comparativos_escala (
    comparativo_id TEXT PRIMARY KEY,
    eixo TEXT NOT NULL CHECK (eixo IN ('agua_saneamento', 'clima_emissoes', 'lixo_reciclagem', 'fiscalizacao_estado')),
    titulo TEXT NOT NULL,
    subtitulo TEXT NOT NULL,
    unidade TEXT NOT NULL,
    soma_esperada_100 INTEGER NOT NULL DEFAULT 0 CHECK (soma_esperada_100 IN (0, 1)),
    itens_json TEXT NOT NULL,
    conclusao_escala TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pautas_congresso_ambiente (
    proposicao_id TEXT PRIMARY KEY,
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso')),
    identificacao TEXT NOT NULL,
    ano INTEGER NOT NULL,
    ementa TEXT NOT NULL,
    situacao TEXT,
    qtd_votacoes INTEGER NOT NULL DEFAULT 0,
    ultima_data_votacao TEXT,
    ultimo_resultado TEXT,
    url_oficial TEXT NOT NULL,
    link_mbc_congresso TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lacunas_ambientais (
    id TEXT PRIMARY KEY,
    eixo TEXT NOT NULL CHECK (eixo IN ('agua_saneamento', 'clima_emissoes', 'lixo_reciclagem', 'fiscalizacao_estado')),
    vetor_cobrado TEXT NOT NULL CHECK (vetor_cobrado IN ('estado', 'empresas_setores', 'estado_e_empresas')),
    severidade TEXT NOT NULL CHECK (severidade IN ('info', 'atencao', 'lacuna_critica')),
    titulo TEXT NOT NULL,
    descricao_objetiva TEXT NOT NULL,
    base_legal TEXT NOT NULL,
    hipoteses_contexto TEXT NOT NULL,
    orgao_responsavel TEXT NOT NULL,
    canal_cobranca TEXT NOT NULL,
    url_canal TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pedidos_lai_ambiental (
    id TEXT PRIMARY KEY,
    lacuna_id TEXT NOT NULL REFERENCES lacunas_ambientais(id),
    orgao_destino TEXT NOT NULL,
    canal TEXT NOT NULL,
    url_canal TEXT NOT NULL,
    base_legal TEXT NOT NULL,
    assunto TEXT NOT NULL,
    minuta_texto TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'rascunho_pendente_revisao'
        CHECK (status IN ('rascunho_pendente_revisao', 'aprovado_para_envio', 'protocolado', 'respondido', 'arquivado')),
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auditoria_buscas (
    id TEXT PRIMARY KEY,
    eixo TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    status_busca TEXT NOT NULL CHECK (
        status_busca IN ('BUSCADO_ENCONTRADO', 'BUSCADO_NAO_ENCONTRADO', 'ERRO_TECNICO_FONTE', 'SNAPSHOT_OFICIAL_AUDITADO')
    ),
    qtd_registros INTEGER NOT NULL DEFAULT 0,
    detalhe TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    verificado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS marcos_legais_plantio (
    marco_id TEXT PRIMARY KEY,
    esfera TEXT NOT NULL CHECK (esfera IN ('municipio_sp', 'estado_sp', 'uniao')),
    tipo_ato TEXT NOT NULL,
    identificacao TEXT NOT NULL,
    orgao_responsavel TEXT NOT NULL,
    resumo_o_que_garante TEXT NOT NULL,
    o_que_falta_pratica TEXT NOT NULL,
    como_cidadao_cobra TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS dossies_tematicos (
    dossie_id TEXT PRIMARY KEY,
    titulo TEXT NOT NULL,
    subtitulo TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ind_eixo ON indicadores_ambientais(eixo);
CREATE INDEX IF NOT EXISTS idx_ind_vetor ON indicadores_ambientais(vetor_responsavel);
CREATE INDEX IF NOT EXISTS idx_comp_eixo ON comparativos_escala(eixo);
CREATE INDEX IF NOT EXISTS idx_lac_eixo ON lacunas_ambientais(eixo);
CREATE INDEX IF NOT EXISTS idx_cong_amb_ano ON pautas_congresso_ambiente(ano);
CREATE INDEX IF NOT EXISTS idx_marcos_esfera ON marcos_legais_plantio(esfera);
