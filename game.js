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

// O que o peão alcança a partir de uma posição do trajeto:
// tesouros e altares nos quatro lados; escadas só na diagonal.
function alcance(posicao) {
  const [l, c] = TRAJETO[posicao];
  const lados = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const diagonais = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const achar = (direcoes, tipos) =>
    direcoes
      .map(([dl, dc]) => ({ linha: l + dl, coluna: c + dc, tipo: tipoDaCasa(l + dl, c + dc) }))
      .filter((casa) => tipos.includes(casa.tipo));
  return [...achar(lados, ["tesouro", "altar"]), ...achar(diagonais, ["escada"])];
}