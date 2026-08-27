/**
 * Gera os ícones do PWA sem depender de biblioteca de imagem.
 *
 * São PLACEHOLDER: um prato visto de cima, desenhado por matemática de
 * distância. Servem para o app instalar com ícone próprio desde já, e devem ser
 * trocados pela exportação do Figma quando a identidade existir. Trocar é só
 * substituir os PNG em public/icons, sem mexer em código.
 *
 * Roda com: node scripts/gerar-icones.mjs
 */

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const CORES = {
  fundo: [47, 107, 79], // verde do acento
  prato: [248, 246, 240], // creme
  comida: [226, 143, 74], // laranja quente
};

const TABELA_CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (const b of buf) c = TABELA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(tipo, dados) {
  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);
  const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tamanho, corpo, crc]);
}

/** Codifica RGB (color type 2, 8 bits) num PNG mínimo e válido. */
function png(largura, altura, pixel) {
  const linhas = Buffer.alloc(altura * (1 + largura * 3));
  let i = 0;
  for (let y = 0; y < altura; y++) {
    linhas[i++] = 0; // filtro none
    for (let x = 0; x < largura; x++) {
      const [r, g, b] = pixel(x, y);
      linhas[i++] = r;
      linhas[i++] = g;
      linhas[i++] = b;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largura, 0);
  ihdr.writeUInt32BE(altura, 4);
  ihdr[8] = 8; // profundidade
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(linhas, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Desenha o prato. `escala` encolhe a marca para caber na área segura do
 * formato maskable, que o Android recorta num círculo de 80% do lado.
 */
function desenhar(tamanho, escala = 1) {
  const centro = tamanho / 2;
  const raioPrato = tamanho * 0.34 * escala;
  const raioBorda = tamanho * 0.26 * escala;
  const raioComida = tamanho * 0.17 * escala;
  // Antialias de 1,5 pixel, senão a borda do círculo fica serrilhada.
  const suave = tamanho * 0.006;

  const mistura = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const cobertura = (d, raio) =>
    Math.min(1, Math.max(0, (raio - d) / suave + 0.5));

  return (x, y) => {
    const d = Math.hypot(x + 0.5 - centro, y + 0.5 - centro);

    let cor = CORES.fundo;
    cor = mistura(cor, CORES.prato, cobertura(d, raioPrato));
    cor = mistura(cor, CORES.fundo, cobertura(d, raioBorda));
    cor = mistura(cor, CORES.comida, cobertura(d, raioComida));
    return cor;
  };
}

mkdirSync('public/icons', { recursive: true });

const saidas = [
  ['public/icons/icon-192.png', 192, 1],
  ['public/icons/icon-512.png', 512, 1],
  ['public/icons/icon-maskable-512.png', 512, 0.72],
  ['public/icons/apple-touch-icon.png', 180, 1],
];

for (const [caminho, tamanho, escala] of saidas) {
  writeFileSync(caminho, png(tamanho, tamanho, desenhar(tamanho, escala)));
  console.log('gerado', caminho, tamanho + 'x' + tamanho);
}
