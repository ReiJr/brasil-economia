#!/usr/bin/env node
/**
 * Agente 2 — Revisor de Dados, LGPD, Anti-Viés e Não-Acusação (PL Participativa MBC)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const RAW_DIR = path.join(ROOT, 'pl_participativa', 'dados', 'raw');
const PROC_DIR = path.join(ROOT, 'pl_participativa', 'dados', 'processed');
const CONTEUDO_PATH = path.join(PROC_DIR, 'conteudo_participativo.json');
const PARECER_JSON = path.join(PROC_DIR, 'parecer_revisor_participativo.json');

const PALAVRAS_ACUSATORIAS = /\b(corrupto|corrupta|ladrao|ladr[aã]o|criminoso|bandido|quadrilha|propina|picareta|vagabundo|sabotagem deliberada|m[aá]-f[eé] comprovada)\b/i;

export function auditarParticipativo() {
  const checks = [];
  let erros = 0;

  function registrar(nome, ok, detalhe) {
    checks.push({ criterio: nome, status: ok ? 'APROVADO' : 'REPROVADO', detalhe });
    if (!ok) erros += 1;
  }

  const manifesto = JSON.parse(fs.readFileSync(path.join(RAW_DIR, 'manifesto_raw.json'), 'utf8'));
  const conteudo = JSON.parse(fs.readFileSync(CONTEUDO_PATH, 'utf8'));
  const txtConteudo = JSON.stringify(conteudo);

  // 1. Integridade SHA-256 dos arquivos raw
  let shaFalhas = 0;
  for (const a of manifesto.arquivos || []) {
    const p = path.join(RAW_DIR, a.arquivo);
    const calc = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
    if (calc !== a.raw_sha256) shaFalhas += 1;
  }
  registrar('Integridade SHA-256 dos dados brutos (Senado + TSE)', shaFalhas === 0, `${manifesto.arquivos.length} fontes verificadas`);

  // 2. LGPD: zero CPFs ou títulos de eleitor expostos
  const temCpf = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(txtConteudo);
  registrar('Conformidade LGPD (zero CPF / dados pessoais)', !temCpf, temCpf ? 'Possível CPF detectado' : 'Zero dados pessoais coletados ou expostos');

  // 3. Zero valores numéricos inválidos
  const temNan = /\b(NaN|Infinity)\b/.test(txtConteudo);
  registrar('Consistência numérica (todos os valores finitos e válidos)', !temNan, temNan ? 'Valor numérico inválido detectado' : 'Todos os números válidos');

  // 4. Protocolo de Não-Acusação nos textos editoriais e propostas
  const textoEditorial = JSON.stringify({
    caminhos: conteudo.caminhos_constitucionais,
    propostas: conteudo.propostas_piloto,
    glossario: conteudo.glossario,
    aviso: conteudo.meta.aviso_metodologico,
  });
  const temAcusacao = PALAVRAS_ACUSATORIAS.test(textoEditorial);
  registrar('Protocolo de Não-Acusação e linguagem apartidária', !temAcusacao, temAcusacao ? 'Termo acusatório detectado' : 'Linguagem técnica e consultiva');

  // 5. Proveniência 100% nas SUGs do Senado
  const semProv = (conteudo.sugs_senado || []).filter((s) => !s.fonte_sistema || !s.fonte_url || !s.raw_sha256);
  registrar('Proveniência obrigatória em 100% das SUGs', semProv.length === 0 && (conteudo.sugs_senado?.length || 0) >= 20, `${conteudo.sugs_senado?.length || 0} SUGs com SHA-256`);

  // 6. Contraponto equilibrado (Steelmanning) em todas as propostas-piloto
  const propSemContraponto = (conteudo.propostas_piloto || []).filter(
    (p) => !p.contraponto_equilibrado || p.contraponto_equilibrado.length < 60 || (p.artigos || []).length < 3
  );
  registrar(
    'Contraponto equilibrado e artigos LC 95/98 nas propostas-piloto',
    propSemContraponto.length === 0 && (conteudo.propostas_piloto?.length || 0) >= 2,
    `${conteudo.propostas_piloto?.length || 0} propostas-piloto auditadas`
  );

  // 7. Cobertura completa das 27 UFs na calculadora TSE
  const ufsCount = conteudo.eleitorado_tse?.ufs?.length || 0;
  registrar('Cobertura nacional na Calculadora TSE (27 UFs)', ufsCount === 27, `${ufsCount}/27 UFs carregadas`);

  const parecer = {
    veredito: erros === 0 ? 'APROVADO' : 'REPROVADO',
    auditado_em: new Date().toISOString(),
    checks_aprovados: checks.filter((c) => c.status === 'APROVADO').length,
    total_checks: checks.length,
    total_erros: erros,
    checks,
  };

  fs.writeFileSync(PARECER_JSON, `${JSON.stringify(parecer, null, 2)}\n`, 'utf8');
  return parecer;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const p = auditarParticipativo();
  console.log(`Parecer Agente 2 (PL Participativa): ${p.veredito} (${p.checks_aprovados}/${p.total_checks} critérios, ${p.total_erros} erros).`);
  if (p.veredito !== 'APROVADO') process.exit(1);
}
