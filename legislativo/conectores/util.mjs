import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function sha256Texto(conteudo) {
  return crypto.createHash('sha256').update(conteudo, 'utf8').digest('hex');
}

export function agoraIso() {
  return new Date().toISOString();
}

export function garantirDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function normTexto(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatarDataIso(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatarDataCompacta(date) {
  return formatarDataIso(date).replace(/-/g, '');
}

export function normalizarVoto(votoBruto) {
  const v = normTexto(votoBruto);
  if (!v) return 'OUTRO';
  if (v === 'sim' || v === 's') return 'SIM';
  if (v === 'nao' || v === 'n') return 'NAO';
  if (v.includes('absten')) return 'ABSTENCAO';
  if (v.includes('obstru')) return 'OBSTRUCAO';
  if (v.includes('art 17') || v.includes('artigo 17') || v.includes('presidente')) return 'ART17';
  if (v.includes('ausen') || v === 'ls' || v === 'mis' || v === 'ncom' || v === 'ap' || v === 'licenca') return 'AUSENTE';
  return 'OUTRO';
}

export function normalizarOrientacao(orientacaoBruta) {
  const o = normTexto(orientacaoBruta);
  if (!o) return 'NAO_INFORMADA';
  if (o === 'sim') return 'SIM';
  if (o === 'nao') return 'NAO';
  if (o.includes('liberado') || o.includes('libera')) return 'LIBERADO';
  if (o.includes('obstru')) return 'OBSTRUCAO';
  if (o.includes('absten')) return 'ABSTENCAO';
  return o.toUpperCase();
}

/**
 * Classifica deterministicamente se uma votação é de mérito principal ou acessória
 * (requerimento de urgência, destaque, retirada de pauta, redação final).
 */
export function classificarVotacao(descricao, siglaTipoProposicao = '') {
  const d = normTexto(descricao);
  const sigla = normTexto(siglaTipoProposicao);

  if (sigla === 'req' || d.includes('requerimento de urgencia') || d.includes('regime de urgencia')) {
    return { eh_votacao_principal: 0, categoria_votacao: 'urgencia' };
  }
  if (
    d.includes('destaque') ||
    d.includes('dvs') ||
    d.includes('mantido o texto') ||
    d.includes('emenda de plenario') ||
    d.includes('emendas de plenario') ||
    d.includes('emenda n') ||
    d.includes('subemenda')
  ) {
    return { eh_votacao_principal: 0, categoria_votacao: 'destaque' };
  }
  if (d.includes('redacao final')) {
    return { eh_votacao_principal: 0, categoria_votacao: 'redacao_final' };
  }
  if (
    d.includes('retirada de pauta') ||
    d.includes('adiamento da discussao') ||
    d.includes('adiamento da votacao') ||
    d.includes('encerramento da discussao') ||
    d.includes('requerimento')
  ) {
    return { eh_votacao_principal: 0, categoria_votacao: 'requerimento' };
  }
  return { eh_votacao_principal: 1, categoria_votacao: 'merito' };
}

export function exigirProvenienca(registro, contexto) {
  const obrigatorios = ['fonte_sistema', 'fonte_url', 'coletado_em', 'raw_sha256'];
  for (const campo of obrigatorios) {
    if (!registro[campo] || String(registro[campo]).trim() === '') {
      throw new Error(`Proveniência incompleta (${campo}) em ${contexto}`);
    }
  }
}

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

export async function fetchJsonComRetry(url, { headers = {}, timeoutMs = 20000, tentativas = 3 } = {}) {
  let ultimoErro = null;
  for (let i = 1; i <= tentativas; i += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'MovimentoBrasilConhece-DiaLegislativo/0.1 (+https://github.com/)',
          Accept: 'application/json',
          ...headers,
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (resp.status === 204 || resp.status === 404) {
        return { _httpStatus: resp.status, dados: [] };
      }
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ao consultar ${url}`);
      }
      const texto = await resp.text();
      return texto ? JSON.parse(texto) : { dados: [] };
    } catch (erro) {
      clearTimeout(timer);
      ultimoErro = erro;
      if (i < tentativas) {
        await new Promise((r) => setTimeout(r, 700 * i));
      }
    }
  }
  throw ultimoErro;
}

export function comoArray(valor) {
  if (Array.isArray(valor)) return valor;
  if (valor === null || valor === undefined) return [];
  return [valor];
}
