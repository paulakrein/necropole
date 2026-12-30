// script.js: desenha o tabuleiro na página, a partir do mapa em game.js

const CASA = 60;      // lado de cada casa
const MOLDURA = 50;   // largura da moldura
const LADO = MAPA.length * CASA;
const TOTAL = LADO + 2 * MOLDURA;

// Espiral quadrada do altar
const ESPIRAL = "M14 46 V14 H46 V46 H23 V23 H37 V37 H30";

// Escada: quatro degraus, do mais escuro (canto externo) ao mais claro.
// Desenhada para o canto superior esquerdo e girada para os demais.
const ESCADA = `
  <path class="degrau-4" d="M0 0H60V60H0Z"/>
  <path class="degrau-3" d="M0 0H60V30L30 60H0Z"/>
  <path class="degrau-2" d="M0 0H60L0 60Z"/>
  <path class="degrau-1" d="M0 0H30L0 30Z"/>`;

function giroDaEscada(linha, coluna) {
  if (linha === 0) return coluna === 0 ? 0 : 90;
  return coluna === 0 ? 270 : 180;
}

// Parede que fecha a câmara no lado externo da casa do tesouro
function fechoDoTesouro(linha, coluna) {
  const [dl, dc] = direcaoDaCamara(linha, coluna);
  if (dl !== 0) {
    const y = dl > 0 ? 0 : CASA;
    return `<line x1="0" y1="${y}" x2="${CASA}" y2="${y}"/>`;
  }
  const x = dc > 0 ? 0 : CASA;
  return `<line x1="${x}" y1="0" x2="${x}" y2="${CASA}"/>`;
}

function conteudo(letra, linha, coluna) {
  switch (letra) {
    case "?": return `<text x="30" y="31">?</text>`;
    case "@": return `<path d="${ESPIRAL}"/>`;
    case "N": return `<line x1="0" y1="0" x2="60" y2="60"/>`;
    case "Z": return `<line x1="60" y1="0" x2="0" y2="60"/>`;
    case "P": return `<path d="M20 16L44 30L20 44Z"/>`;
    case "E": return `<g transform="rotate(${giroDaEscada(linha, coluna)} 30 30)">${ESCADA}</g>`;
    default: return "";
  }
}

function desenharTabuleiro() {
  let casas = "";
  let paredes = ""; // desenhadas por último, por cima das linhas finas

  MAPA.forEach((fileira, linha) => {
    [...fileira].forEach((letra, coluna) => {
      const x = MOLDURA + coluna * CASA;
      const y = MOLDURA + linha * CASA;
      const tipo = TIPOS[letra];
      const abre = `<g class="casa ${tipo}" data-linha="${linha}" data-coluna="${coluna}" transform="translate(${x} ${y})">`;
      const fundo = `<rect width="${CASA}" height="${CASA}"/>`;
      if (tipo === "parede") {
        paredes += `${abre}${fundo}${conteudo(letra)}</g>`;
      } else {
        casas += `${abre}${fundo}${conteudo(letra, linha, coluna)}</g>`;
        if (tipo === "tesouro") {
          paredes += `<g class="fecho" transform="translate(${x} ${y})">${fechoDoTesouro(linha, coluna)}</g>`;
        }
      }
    });
  });

  const a = MOLDURA;
  const b = MOLDURA + LADO;
  const cantos = [[0, 0, a, a], [TOTAL, 0, b, a], [0, TOTAL, a, b], [TOTAL, TOTAL, b, b]]
    .map(([x1, y1, x2, y2]) => `<line class="moldura-canto" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`)
    .join("");

  document.getElementById("tabuleiro").innerHTML = `
    <svg viewBox="-2 -2 ${TOTAL + 4} ${TOTAL + 4}" role="img" aria-label="Tabuleiro do jogo Necrópole">
      <rect class="moldura" width="${TOTAL}" height="${TOTAL}"/>
      ${cantos}${casas}${paredes}
      <rect class="borda" x="${a}" y="${a}" width="${LADO}" height="${LADO}"/>
    </svg>`;
}

desenharTabuleiro();