import { construirBancoLegislativo } from './banco/construir_banco.mjs';
import { executarCruzamentosLegislativos } from './banco/cruzar_pilares.mjs';
import { gerarLacunasELaiLegislativo } from './lai/gerar_lacunas_legislativas.mjs';
import { gerarDadosCongresso } from '../saidas/congresso_web/gerar_dados_congresso.mjs';

console.log('1/4 Construindo banco SQLite legislativo determinístico (congresso.sqlite)...');
const resBanco = construirBancoLegislativo();
console.log(JSON.stringify(resBanco, null, 2));

console.log('\n2/4 Executando cruzamentos automáticos (Agente 2 — Votos × Orientação × Emendas × Economia)...');
const resCruz = executarCruzamentosLegislativos();
console.log(JSON.stringify(resCruz, null, 2));

console.log('\n3/4 Detectando lacunas de transparência legislativa e gerando minutas LAI (Agente 4)...');
const resLai = gerarLacunasELaiLegislativo();
console.log(JSON.stringify(resLai, null, 2));

console.log('\n4/4 Compilando bundle estático do Dia Legislativo Federal (Agente 5)...');
const resWeb = gerarDadosCongresso();
console.log(JSON.stringify(resWeb, null, 2));

console.log('\nPipeline legislativo completo concluído com sucesso.');
