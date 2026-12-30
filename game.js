// game.js: dados e regras do tabuleiro (nada de desenho aqui)

// Legenda do mapa:
//   #  trajeto (casa preta)      P  início do trajeto
//   ?  tesouro                   @  altar
//   E  escada                    N  parede diagonal \      Z  parede diagonal /
const MAPA = [
  "E?N@Z?N@Z?E",
  "?#########?",
  "N#Z?N@Z?N#Z",
  "@#?#####?#@",
  "Z#N#Z?N#Z#N",
  "?#@#?P##@#?",
  "N#Z#N?Z?N#Z",
  "@#?#######@",
  "Z#N?Z@N?Z?N",
  "?#########?",
  "E?Z@N?Z@N?E",
];

const TIPOS = {
  "#": "trajeto",
  "P": "inicio",
  "?": "tesouro",
  "@": "altar",
  "E": "escada",
  "N": "parede",
  "Z": "parede",
};

// Pontos onde o trajeto vira, do centro para fora: [linha, coluna]
const CURVAS = [
  [5, 5], [5, 7], [3, 7], [3, 3], [7, 3],
  [7, 9], [1, 9], [1, 1], [9, 1], [9, 9],
];

// Lista ordenada das 49 casas do trajeto.
// O peão será um índice nesta lista: +1 anda para frente, -1 para trás.
function montarTrajeto() {
  const casas = [CURVAS[0]];
  for (let i = 1; i < CURVAS.length; i++) {
    let [l, c] = CURVAS[i - 1];
    const [lFim, cFim] = CURVAS[i];
    while (l !== lFim || c !== cFim) {
      l += Math.sign(lFim - l);
      c += Math.sign(cFim - c);
      casas.push([l, c]);
    }
  }
  return casas;
}

const TRAJETO = montarTrajeto();

function tipoDaCasa(linha, coluna) {
  const letra = MAPA[linha]?.[coluna];
  return letra ? TIPOS[letra] : null;
}

const LADOS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAGONAIS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

// As 13 câmaras têm uma casa do trajeto no centro.
function ehCentroDeCamara(linha, coluna) {
  return linha % 2 === 1 && coluna % 2 === 1 && (linha - coluna) % 4 === 0;
}

// Direção do tesouro até o centro da sua câmara. O lado oposto é fechado por parede.
function direcaoDaCamara(linha, coluna) {
  return LADOS.find(([dl, dc]) => ehCentroDeCamara(linha + dl, coluna + dc));
}

// O que o peão alcança a partir de uma posição do trajeto:
//   tesouro: só do centro da câmara a que pertence
//   altar:   de qualquer casa do trajeto ao lado
//   escada:  só na diagonal
function alcance(posicao) {
  const [l, c] = TRAJETO[posicao];
  const vizinhas = (direcoes) =>
    direcoes.map(([dl, dc]) => ({ linha: l + dl, coluna: c + dc, tipo: tipoDaCasa(l + dl, c + dc) }));
  const noCentro = ehCentroDeCamara(l, c);
  return [
    ...vizinhas(LADOS).filter((casa) => casa.tipo === "altar" || (casa.tipo === "tesouro" && noCentro)),
    ...vizinhas(DIAGONAIS).filter((casa) => casa.tipo === "escada"),
  ];
}