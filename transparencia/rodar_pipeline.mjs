import { construirBanco } from './banco/construir_banco.mjs';
import { executarCruzamentos } from './banco/cruzar_fontes.mjs';
import { gerarLacunasELai } from './lai/gerar_lacunas_e_lai.mjs';
import { gerarDadosRadar } from '../saidas/radar_emendas/gerar_dados_radar.mjs';

console.log('1/4 Construindo banco SQLite determinístico...');
const resBanco = construirBanco();
console.log(JSON.stringify(resBanco, null, 2));

console.log('\n2/4 Executando cruzamentos automáticos (Agente 2 — CGU × PNCP × TCE-SP × RFB/QSA)...');
const resCruz = executarCruzamentos();
console.log(JSON.stringify(resCruz, null, 2));

console.log('\n3/4 Detectando lacunas de transparência e gerando minutas LAI (Agente 4)...');
const resLai = gerarLacunasELai();
console.log(JSON.stringify(resLai, null, 2));

console.log('\n4/4 Compilando bundle estático do Radar de Emendas (Agente 5)...');
const resWeb = gerarDadosRadar();
console.log(JSON.stringify(resWeb, null, 2));

console.log('\nPipeline completo concluído com sucesso.');
