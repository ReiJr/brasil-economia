-- Schema Unificado de Rastreabilidade de Emendas Parlamentares
-- Compatível com SQLite (node:sqlite) com proveniência obrigatória em toda tabela.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS municipios (
    codigo_ibge TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    uf TEXT NOT NULL CHECK (length(uf) = 2),
    populacao INTEGER,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS parlamentares (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    cargo TEXT NOT NULL,
    partido TEXT,
    uf TEXT,
    legislatura TEXT,
    email_oficial TEXT,
    url_perfil TEXT,
    em_exercicio INTEGER NOT NULL DEFAULT 1 CHECK (em_exercicio IN (0, 1)),
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS emendas (
    codigo_emenda TEXT PRIMARY KEY,
    ano_emenda INTEGER NOT NULL,
    ano_pago INTEGER,
    data_emissao_empenho TEXT,
    parlamentar_id TEXT NOT NULL REFERENCES parlamentares(id),
    tipo_emenda TEXT NOT NULL,
    valor_alocado REAL NOT NULL CHECK (valor_alocado >= 0),
    valor_empenhado REAL DEFAULT 0,
    valor_liquidado REAL DEFAULT 0,
    valor_pago REAL DEFAULT 0,
    funcao_governo TEXT,
    modalidade_execucao TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS repasses (
    id TEXT PRIMARY KEY,
    codigo_emenda TEXT NOT NULL REFERENCES emendas(codigo_emenda),
    codigo_ibge TEXT NOT NULL REFERENCES municipios(codigo_ibge),
    titular_conta TEXT NOT NULL,
    conta_bancaria_exclusiva INTEGER NOT NULL CHECK (conta_bancaria_exclusiva IN (0, 1)),
    ano_pago INTEGER NOT NULL,
    valor_repassado REAL NOT NULL CHECK (valor_repassado >= 0),
    numero_plano_trabalho TEXT,
    status_execucao TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entidades_cnpj (
    cnpj TEXT PRIMARY KEY CHECK (length(cnpj) = 14),
    razao_social TEXT NOT NULL,
    nome_fantasia TEXT,
    cnae_principal_codigo TEXT,
    cnae_principal_descricao TEXT,
    natureza_juridica TEXT,
    porte TEXT,
    situacao_cadastral TEXT,
    data_abertura TEXT,
    municipio TEXT,
    uf TEXT,
    sancao_ceis_cnep INTEGER NOT NULL DEFAULT 0 CHECK (sancao_ceis_cnep IN (0, 1)),
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS socios_qsa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cnpj TEXT NOT NULL REFERENCES entidades_cnpj(cnpj),
    nome_socio TEXT NOT NULL,
    qualificacao TEXT,
    cpf_cnpj_mascarado TEXT,
    data_entrada TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pagamentos_ponta (
    id TEXT PRIMARY KEY,
    repasse_id TEXT NOT NULL REFERENCES repasses(id),
    cnpj_beneficiario TEXT NOT NULL REFERENCES entidades_cnpj(cnpj),
    nome_beneficiario_extrato TEXT NOT NULL,
    valor_pago REAL NOT NULL CHECK (valor_pago >= 0),
    data_referencia TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contratos_pncp (
    id TEXT PRIMARY KEY,
    numero_controle_pncp TEXT,
    codigo_ibge TEXT NOT NULL REFERENCES municipios(codigo_ibge),
    orgao_contratante TEXT NOT NULL,
    cnpj_contratado TEXT NOT NULL REFERENCES entidades_cnpj(cnpj),
    modalidade TEXT,
    objeto TEXT NOT NULL,
    valor_global REAL CHECK (valor_global >= 0),
    data_assinatura TEXT,
    vigencia_inicio TEXT,
    vigencia_fim TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documentos_fonte (
    id TEXT PRIMARY KEY,
    codigo_ibge TEXT REFERENCES municipios(codigo_ibge),
    cnpj_relacionado TEXT REFERENCES entidades_cnpj(cnpj),
    tipo_documento TEXT NOT NULL,
    titulo TEXT NOT NULL,
    data_publicacao TEXT,
    trecho_literal TEXT NOT NULL,
    pagina TEXT,
    confianca_extracao REAL CHECK (confianca_extracao >= 0 AND confianca_extracao <= 1),
    revisado_por_humano INTEGER NOT NULL DEFAULT 0 CHECK (revisado_por_humano IN (0, 1)),
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS despesas_secretarias_tce (
    id TEXT PRIMARY KEY,
    codigo_ibge TEXT NOT NULL REFERENCES municipios(codigo_ibge),
    periodo_referencia TEXT NOT NULL,
    orgao_secretaria TEXT NOT NULL,
    total_empenhado REAL DEFAULT 0,
    total_liquidado REAL DEFAULT 0,
    total_pago REAL DEFAULT 0,
    qtd_lancamentos INTEGER DEFAULT 0,
    top_fornecedores_json TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lacunas_transparencia (
    id TEXT PRIMARY KEY,
    codigo_emenda TEXT NOT NULL REFERENCES emendas(codigo_emenda),
    repasse_id TEXT REFERENCES repasses(id),
    pagamento_id TEXT REFERENCES pagamentos_ponta(id),
    codigo_ibge TEXT NOT NULL REFERENCES municipios(codigo_ibge),
    tipo_lacuna TEXT NOT NULL,
    severidade TEXT NOT NULL CHECK (severidade IN ('info', 'atencao', 'lacuna_critica')),
    descricao_objetiva TEXT NOT NULL,
    hipoteses_legitimas TEXT NOT NULL,
    orgao_responsavel TEXT NOT NULL,
    canal_lai TEXT NOT NULL,
    detectado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pedidos_lai (
    id TEXT PRIMARY KEY,
    lacuna_id TEXT NOT NULL REFERENCES lacunas_transparencia(id),
    orgao_destino TEXT NOT NULL,
    canal TEXT NOT NULL,
    email_destino TEXT,
    url_canal TEXT,
    email_parlamentar TEXT,
    assunto TEXT NOT NULL,
    minuta_texto TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'rascunho_pendente_revisao'
        CHECK (status IN ('rascunho_pendente_revisao', 'aprovado_para_envio', 'protocolado', 'respondido', 'arquivado')),
    protocolo_oficial TEXT,
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auditoria_buscas (
    id TEXT PRIMARY KEY,
    codigo_emenda TEXT REFERENCES emendas(codigo_emenda),
    codigo_ibge TEXT REFERENCES municipios(codigo_ibge),
    fonte_sistema TEXT NOT NULL,
    status_busca TEXT NOT NULL CHECK (status_busca IN ('BUSCADO_ENCONTRADO', 'BUSCADO_NAO_ENCONTRADO', 'ERRO_TECNICO_FONTE', 'NAO_CONSULTADO_AINDA')),
    qtd_registros INTEGER NOT NULL DEFAULT 0,
    detalhe TEXT NOT NULL,
    fonte_url TEXT,
    verificado_em TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_repasses_emenda ON repasses(codigo_emenda);
CREATE INDEX IF NOT EXISTS idx_auditoria_emenda ON auditoria_buscas(codigo_emenda);
CREATE INDEX IF NOT EXISTS idx_auditoria_mun ON auditoria_buscas(codigo_ibge);
CREATE INDEX IF NOT EXISTS idx_repasses_municipio ON repasses(codigo_ibge);
CREATE INDEX IF NOT EXISTS idx_pagamentos_repasse ON pagamentos_ponta(repasse_id);
CREATE INDEX IF NOT EXISTS idx_pagamentos_cnpj ON pagamentos_ponta(cnpj_beneficiario);
CREATE INDEX IF NOT EXISTS idx_contratos_cnpj_mun ON contratos_pncp(cnpj_contratado, codigo_ibge);
CREATE INDEX IF NOT EXISTS idx_secretarias_mun ON despesas_secretarias_tce(codigo_ibge);
CREATE INDEX IF NOT EXISTS idx_lacunas_emenda ON lacunas_transparencia(codigo_emenda);
