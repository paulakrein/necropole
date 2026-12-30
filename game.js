// game.js: mapa e regras do jogo (nada de tela aqui)

// ---------- Mapa ----------

// Legenda:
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

const LADOS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAGONAIS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

// Pontos onde o trajeto vira, do centro para fora: [linha, coluna]
const CURVAS = [
  [5, 5], [5, 7], [3, 7], [3, 3], [7, 3],
  [7, 9], [1, 9], [1, 1], [9, 1], [9, 9],
];

// Lista ordenada das 49 casas do trajeto. A posição do peão é um índice nela.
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
const ULTIMA_CASA = TRAJETO.length - 1;

function tipoDaCasa(linha, coluna) {
  const letra = MAPA[linha]?.[coluna];
  return letra ? TIPOS[letra] : null;
}

// As 13 câmaras têm uma casa do trajeto no centro.
function ehCentroDeCamara(linha, coluna) {
  return linha % 2 === 1 && coluna % 2 === 1 && (linha - coluna) % 4 === 0;
}

// Direção da casa de tesouro até o centro da sua câmara.
function direcaoDaCamara(linha, coluna) {
  return LADOS.find(([dl, dc]) => ehCentroDeCamara(linha + dl, coluna + dc));
}

// ---------- Alcance ----------

// Tudo que encosta em uma casa do trajeto:
//   centro da câmara:  tumbas quadradas e, na diagonal, a escada
//   casa vizinha dele: duas tumbas triangulares da mesma câmara
//   entre câmaras:     altares
function alcance(posicao) {
  const [l, c] = TRAJETO[posicao];
  const itens = [];

  if (ehCentroDeCamara(l, c)) {
    for (const [dl, dc] of DIAGONAIS) {
      if (tipoDaCasa(l + dl, c + dc) === "escada") {
        itens.push({ tipo: "escada", id: `escada-${l + dl}-${c + dc}`, linha: l + dl, coluna: c + dc });
      }
    }
  }

  const direcaoCentro = direcaoDaCamara(l, c);

  for (const [dl, dc] of LADOS) {
    const linha = l + dl;
    const coluna = c + dc;
    const tipo = tipoDaCasa(linha, coluna);

    if (tipo === "altar") {
      itens.push({ tipo, id: `altar-${linha}-${coluna}`, linha, coluna });
    } else if (tipo === "tesouro" && ehCentroDeCamara(l, c)) {
      itens.push({ tipo: "tumba", forma: "quadrado", id: `tumba-${linha}-${coluna}`, linha, coluna });
    } else if (tipo === "parede" && direcaoCentro) {
      // A mesma casa tem dois triângulos; "ladoL" e "ladoC" dizem qual é o desta câmara.
      const ladoL = Math.sign(l + direcaoCentro[0] - linha);
      const ladoC = Math.sign(c + direcaoCentro[1] - coluna);
      itens.push({
        tipo: "tumba", forma: "triangulo", linha, coluna, ladoL, ladoC,
        id: `tumba-${linha}-${coluna}-${ladoL}-${ladoC}`,
      });
    }
  }
  return itens;
}

// Tumbas em jogo, conforme o número de jogadores.
function montarTumbas(numeroDeJogadores) {
  const comTriangulos = numeroDeJogadores >= CONFIG.triangulosAPartirDe;
  const tumbas = new Map();
  TRAJETO.forEach((_, posicao) => {
    for (const item of alcance(posicao)) {
      if (item.tipo === "tumba" && (item.forma === "quadrado" || comTriangulos)) {
        tumbas.set(item.id, item);
      }
    }
  });
  return tumbas;
}

// ---------- Partida ----------

// Fases do turno: "dado" -> "mover" -> "interagir"
function novaPartida(numeroDeJogadores) {
  return {
    rodada: 1,
    vez: 0,
    fase: "dado",
    dado: null,
    jogadores: Array.from({ length: numeroDeJogadores }, (_, i) => ({
      nome: `Jogador ${i + 1}`,
      posicao: 0,
    })),
    tumbas: montarTumbas(numeroDeJogadores),
  };
}

function jogadorDaVez(partida) {
  return partida.jogadores[partida.vez];
}

function lancarDado(lados) {
  return 1 + Math.floor(Math.random() * lados);
}

function lancarMovimento(partida) {
  if (partida.fase !== "dado") return;
  partida.dado = lancarDado(CONFIG.dadoMovimento);
  partida.fase = "mover";
}

// Casas onde o peão pode parar com o dado atual.
function destinos(partida) {
  if (partida.fase !== "mover") return [];
  const { posicao } = jogadorDaVez(partida);
  const passos = CONFIG.movimentoExato
    ? [partida.dado]
    : Array.from({ length: partida.dado }, (_, i) => i + 1);
  return passos
    .flatMap((n) => [posicao - n, posicao + n])
    .filter((p) => p >= 0 && p <= ULTIMA_CASA)
    .sort((a, b) => a - b);
}

function mover(partida, destino) {
  if (!destinos(partida).includes(destino)) return false;
  jogadorDaVez(partida).posicao = destino;
  partida.fase = "interagir";
  return true;
}

function ficarParado(partida) {
  if (!CONFIG.podeFicarParado || partida.fase === "interagir") return;
  partida.fase = "interagir";
}

// O que o jogador da vez pode tocar agora (só tumbas ainda em jogo).
function interacoes(partida) {
  return alcance(jogadorDaVez(partida).posicao)
    .filter((item) => item.tipo !== "tumba" || partida.tumbas.has(item.id));
}

function encerrarTurno(partida) {
  if (partida.fase !== "interagir") return;
  partida.vez = (partida.vez + 1) % partida.jogadores.length;
  if (partida.vez === 0) partida.rodada += 1;
  partida.fase = "dado";
  partida.dado = null;
}