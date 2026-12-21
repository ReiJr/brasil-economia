import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function limparDigitos(valor) {
  return String(valor ?? '').replace(/\D+/g, '');
}

export function limparCnpj(valor) {
  const digitos = limparDigitos(valor);
  return digitos.length === 14 ? digitos : digitos.padStart(14, '0').slice(-14);
}

/**
 * Valida CNPJ de 14 dígitos pelos dígitos verificadores oficiais (módulo 11).
 */
export function validarCnpj(valor) {
  const cnpj = limparDigitos(valor);
  if (cnpj.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(cnpj)) return false;

  const calcDigito = (base, pesos) => {
    let soma = 0;
    for (let i = 0; i < pesos.length; i += 1) {
      soma += Number(base[i]) * pesos[i];
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const d1 = calcDigito(cnpj.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calcDigito(cnpj.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return Number(cnpj[12]) === d1 && Number(cnpj[13]) === d2;
}

export function formatarCnpj(valor) {
  const cnpj = limparDigitos(valor);
  if (cnpj.length !== 14) return String(valor ?? '');
  return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12, 14)}`;
}

/**
 * Preserva conformidade com a LGPD mascarando CPFs completos em ***XXX.XXX-**.
 */
export function mascararCpfLgpd(valor) {
  if (!valor) return null;
  const texto = String(valor).trim();
  if (texto.includes('*')) return texto;
  const digitos = limparDigitos(texto);
  if (digitos.length === 11) {
    return `***${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-**`;
  }
  if (digitos.length === 14) {
    return formatarCnpj(digitos);
  }
  return '***';
}

export function sha256Texto(conteudo) {
  return crypto.createHash('sha256').update(conteudo, 'utf8').digest('hex');
}

export function agoraIso() {
  return new Date().toISOString();
}

export function garantirDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

/**
 * Carrega variáveis de um arquivo .env local sem sobrescrever variáveis já definidas
 * e sem nunca imprimir valores sensíveis.
 */
export function carregarDotEnv(caminhoEnv = path.resolve('.env')) {
  if (!fs.existsSync(caminhoEnv)) return false;
  const linhas = fs.readFileSync(caminhoEnv, 'utf8').split(/\r?\n/);
  for (const linha of linhas) {
    const limpa = linha.trim();
    if (!limpa || limpa.startsWith('#')) continue;
    const eq = limpa.indexOf('=');
    if (eq <= 0) continue;
    const chave = limpa.slice(0, eq).trim();
    let valor = limpa.slice(eq + 1).trim();
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    if (!process.env[chave]) {
      process.env[chave] = valor;
    }
  }
  return true;
}

/**
 * Grava arquivo bruto imutável em dados/raw/ e registra sua proveniência em manifesto_raw.json.
 */
export function salvarRaw({ dirRaw, subpasta, nomeArquivo, conteudo, fonteSistema, fonteUrl }) {
  const destinoDir = subpasta ? path.join(dirRaw, subpasta) : dirRaw;
  garantirDir(destinoDir);
  const texto = typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo, null, 2);
  const hash = sha256Texto(texto);
  const coletadoEm = agoraIso();
  const caminhoArquivo = path.join(destinoDir, nomeArquivo);
  fs.writeFileSync(caminhoArquivo, texto, 'utf8');

  const manifestoPath = path.join(dirRaw, 'manifesto_raw.json');
  let manifesto = [];
  if (fs.existsSync(manifestoPath)) {
    try {
      manifesto = JSON.parse(fs.readFileSync(manifestoPath, 'utf8'));
    } catch {
      manifesto = [];
    }
  }

  const entrada = {
    arquivo: path.relative(dirRaw, caminhoArquivo).replace(/\\/g, '/'),
    fonte_sistema: fonteSistema,
    fonte_url: fonteUrl,
    coletado_em: coletadoEm,
    raw_sha256: hash,
    bytes: Buffer.byteLength(texto, 'utf8'),
  };

  const idx = manifesto.findIndex((item) => item.arquivo === entrada.arquivo);
  if (idx >= 0) manifesto[idx] = entrada;
  else manifesto.push(entrada);

  fs.writeFileSync(manifestoPath, JSON.stringify(manifesto, null, 2), 'utf8');
  return { caminhoArquivo, ...entrada };
}

export async function fetchJsonComRetry(url, { headers = {}, timeoutMs = 15000, tentativas = 2 } = {}) {
  let ultimoErro = null;
  for (let i = 1; i <= tentativas; i += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'BrasilEconomia-RadarEmendas/0.1 (+https://github.com/)',
          Accept: 'application/json',
          ...headers,
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ao consultar ${url}`);
      }
      if (resp.status === 204) {
        return { data: [], totalRegistros: 0 };
      }
      const texto = await resp.text();
      return texto ? JSON.parse(texto) : { data: [], totalRegistros: 0 };
    } catch (erro) {
      clearTimeout(timer);
      ultimoErro = erro;
      if (i < tentativas) {
        await new Promise((r) => setTimeout(r, 600 * i));
      }
    }
  }
  throw ultimoErro;
}

export function exigirProvenienca(registro, contexto) {
  const obrigatorios = ['fonte_sistema', 'fonte_url', 'coletado_em', 'raw_sha256'];
  for (const campo of obrigatorios) {
    if (!registro[campo] || String(registro[campo]).trim() === '') {
      throw new Error(`Proveniência incompleta (${campo}) em ${contexto}`);
    }
  }
}
