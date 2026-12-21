import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { construirBanco } from '../banco/construir_banco.mjs';
import { consultarCnpjBrasilApi } from './cnpj_qsa.mjs';
import { consultarContratosPncp } from './pncp_contratos.mjs';
import { consultarQueridoDiario } from './querido_diario.mjs';
import { consultarSancaoCeis } from './cgu_emendas.mjs';

/**
 * Orquestrador do Agente 1 (Busca): enriquece ao vivo os CNPJs e municípios do banco
 * usando APIs públicas oficiais, arquiva em dados/raw/ e reconstrói o banco SQLite.
 */
async function main() {
  const dirRaw = path.resolve('transparencia/dados/raw');
  const caminhoDb = path.resolve('transparencia/dados/processed/radar_emendas.sqlite');

  construirBanco({ caminhoDb });
  const db = new DatabaseSync(caminhoDb);
  const cnpjs = db.prepare('SELECT cnpj, razao_social FROM entidades_cnpj').all();
  const municipios = db.prepare('SELECT codigo_ibge, nome FROM municipios').all();
  db.close();

  console.log(`Iniciando enriquecimento ao vivo de ${cnpjs.length} CNPJs e ${municipios.length} municípios...`);

  for (const row of cnpjs) {
    try {
      const res = await consultarCnpjBrasilApi(row.cnpj, { dirRaw });
      console.log(`  [OK] BrasilAPI CNPJ ${row.cnpj}: ${res.entidade.nome_fantasia || res.entidade.razao_social}`);
    } catch (err) {
      console.warn(`  [AVISO] BrasilAPI CNPJ ${row.cnpj}: ${err.message}`);
    }

    try {
      const ceis = await consultarSancaoCeis(row.cnpj, { dirRaw });
      if (!ceis.ignorado) {
        console.log(`  [OK] CGU CEIS ${row.cnpj}: sancao=${ceis.possuiSancao}`);
      }
    } catch (err) {
      console.warn(`  [AVISO] CGU CEIS ${row.cnpj}: ${err.message}`);
    }
  }

  for (const mun of municipios) {
    try {
      const pncp = await consultarContratosPncp({
        dataInicial: '20240101',
        dataFinal: '20261231',
        codigoMunicipioIbge: mun.codigo_ibge,
        dirRaw,
      });
      console.log(`  [OK] PNCP ${mun.nome} (${mun.codigo_ibge}): ${pncp.contratos.length} contratos`);
    } catch (err) {
      console.warn(`  [AVISO] PNCP ${mun.nome}: ${err.message}`);
    }

    try {
      const qd = await consultarQueridoDiario({
        codigoIbge: mun.codigo_ibge,
        termoBusca: 'Fundo Municipal de Saude',
        dirRaw,
      });
      console.log(`  [OK] Querido Diário ${mun.nome}: ${qd.totalEncontrado} edições`);
    } catch (err) {
      console.warn(`  [AVISO] Querido Diário ${mun.nome}: ${err.message}`);
    }
  }

  const resumo = construirBanco({ caminhoDb });
  console.log('Banco reconstruído após enriquecimento ao vivo:');
  console.log(JSON.stringify(resumo, null, 2));
}

main().catch((err) => {
  console.error('Falha no enriquecimento ao vivo:', err);
  process.exit(1);
});
