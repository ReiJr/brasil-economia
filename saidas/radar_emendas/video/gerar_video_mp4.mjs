import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Script opcional para renderizar um arquivo .MP4 autônomo (para YouTube/Instagram/WhatsApp)
 * com voz feminina neural (Gemini TTS - voz Kore em pt-BR) e legendas queimadas (.srt).
 *
 * Pré-requisitos locais:
 *   1. CLI `gemini-api` configurada com GEMINI_API_KEY
 *   2. `ffmpeg` instalado no PATH
 *
 * Uso: node saidas/radar_emendas/video/gerar_video_mp4.mjs
 */
const dir = path.resolve('saidas/radar_emendas/video');
const srtPath = path.join(dir, 'legendas_ptbr.srt');
const wavPath = path.join(dir, 'narracao_feminina_ptbr.wav');
const mp4Path = path.join(dir, 'radar_emendas_explicativo_ptbr.mp4');

const textoNarracao = fs
  .readFileSync(srtPath, 'utf8')
  .split(/\r?\n/)
  .filter((l) => l.trim() && !/^\d+$/.test(l.trim()) && !l.includes('-->'))
  .join(' ');

console.log('1/2 Gerando áudio em voz feminina PT-BR via gemini-api tts (voz Kore)...');
execFileSync('gemini-api', ['tts', textoNarracao, '-v', 'Kore', '--language', 'pt-BR', '--out', wavPath], {
  stdio: 'inherit',
});

console.log('2/2 Montando vídeo 1080p legendado via ffmpeg...');
const srtEsc = srtPath.replace(/\\/g, '/').replace(/:/g, '\\:');
execFileSync(
  'ffmpeg',
  [
    '-y',
    '-f', 'lavfi',
    '-i', 'color=c=#0f172a:s=1920x1080:r=30',
    '-i', wavPath,
    '-vf', `subtitles='${srtEsc}':force_style='FontName=Arial,FontSize=28,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=3,Outline=2,Alignment=2,MarginV=70'`,
    '-c:v', 'libx264',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    mp4Path,
  ],
  { stdio: 'inherit' }
);

console.log(`Vídeo gerado com sucesso: ${mp4Path}`);
