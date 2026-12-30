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

// ---------- Baralho ----------

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// Todos os pares de hieróglifos, em ordem que usa cada símbolo por igual.
function paresDeHieroglifos() {
  const roda = [...CONFIG.hieroglifos];
  const pares = [];
  for (let volta = 0; volta < roda.length - 1; volta++) {
    for (let i = 0; i < roda.length / 2; i++) {
      pares.push([roda[i], roda[roda.length - 1 - i]]);
    }
    roda.splice(1, 0, roda.pop());
  }
  return pares;
}

// As cartas são sempre as mesmas; só a ordem muda a cada partida.
function montarBaralho() {
  const pares = paresDeHieroglifos();
  const cartas = [];
  for (const raridade of CONFIG.raridades) {
    for (let i = 0; i < raridade.cartas; i++) {
      cartas.push({
        id: cartas.length + 1,
        nome: raridade.tesouros[i % raridade.tesouros.length],
        raridade: raridade.nome,
        dado: raridade.dado,
        valor: raridade.valor,
        hieroglifos: pares[cartas.length % pares.length],
      });
    }
  }
  return cartas;
}

// Compra a carta do topo. Se o baralho acabou, embaralha o descarte.
function comprarCarta(partida) {
  if (partida.baralho.length === 0) {
    partida.baralho = embaralhar(partida.descarte);
    partida.descarte = [];
  }
  return partida.baralho.pop() ?? null;
}

function totalDeOuro(jogador) {
  return jogador.mao.reduce((soma, carta) => soma + carta.valor, 0);
}

// ---------- Deuses ----------

// Distribui um deus para cada altar do mapa: id do altar -> deus.
function montarAltares() {
  const altares = [];
  MAPA.forEach((fileira, linha) => {
    [...fileira].forEach((letra, coluna) => {
      if (TIPOS[letra] === "altar") altares.push({ id: `altar-${linha}-${coluna}`, linha, coluna });
    });
  });
  const deuses = CONFIG.sortearDeuses ? embaralhar(CONFIG.deuses) : CONFIG.deuses;
  return new Map(altares.map((altar, i) => [altar.id, { ...altar, deus: deuses[i] }]));
}

// Chance (0 a 1) de o dado da oferenda superar o dado do deus.
function chanceDaOferenda(dadoDaOferenda) {
  let vitorias = 0;
  for (let deus = 1; deus <= CONFIG.dadoDoDeus; deus++) {
    vitorias += Math.max(0, dadoDaOferenda - deus);
  }
  return vitorias / (CONFIG.dadoDoDeus * dadoDaOferenda);
}

// ---------- Partida ----------

// Fases do turno: "dado" -> "mover" -> "interagir" -> ("pedra") -> "fim"
// "pedra" só ocorre quando a oferenda é aceita e falta escolher o hieróglifo.
function novaPartida(numeroDeJogadores) {
  return {
    rodada: 1,
    vez: 0,
    fase: "dado",
    dado: null,
    jogadores: Array.from({ length: numeroDeJogadores }, (_, i) => ({
      nome: `Jogador ${i + 1}`,
      posicao: 0,
      mao: [],     // secreta
      pedras: [],  // pública
    })),
    altares: montarAltares(),
    oferenda: null,  // resultado da oferenda deste turno
    baralho: embaralhar(montarBaralho()),
    descarte: [],
    aviso: "",       // último acontecimento, visível para todos
    cartaNova: null, // id da carta comprada neste turno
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
  if (!CONFIG.podeFicarParado || !["dado", "mover"].includes(partida.fase)) return;
  partida.fase = "interagir";
}

// O que o jogador da vez pode tocar agora (só tumbas ainda em jogo).
function interacoes(partida) {
  return alcance(jogadorDaVez(partida).posicao)
    .filter((item) => item.tipo !== "tumba" || partida.tumbas.has(item.id));
}

function tumbasAoAlcance(partida) {
  return partida.fase === "interagir"
    ? interacoes(partida).filter((item) => item.tipo === "tumba")
    : [];
}

// Explora uma tumba: retira o "?" e compra uma carta. Gasta a interação do turno.
function explorar(partida, idDaTumba) {
  if (!tumbasAoAlcance(partida).some((tumba) => tumba.id === idDaTumba)) return false;
  const jogador = jogadorDaVez(partida);
  const carta = comprarCarta(partida);

  partida.tumbas.delete(idDaTumba);
  if (carta) {
    jogador.mao.push(carta);
    partida.cartaNova = carta.id;
    partida.aviso = `${jogador.nome} encontrou um tesouro.`;
  } else {
    partida.aviso = `${jogador.nome} abriu uma tumba vazia: não há cartas no baralho.`;
  }

  if (partida.tumbas.size === 0 && CONFIG.tumbasVoltam) {
    partida.tumbas = montarTumbas(partida.jogadores.length);
    partida.aviso += " Era a última tumba: todas voltaram.";
  }
  partida.fase = "fim";
  return true;
}

function altaresAoAlcance(partida) {
  return partida.fase === "interagir"
    ? interacoes(partida)
        .filter((item) => item.tipo === "altar")
        .map((item) => partida.altares.get(item.id))
    : [];
}

// Cartas do jogador da vez com ao menos um hieróglifo em comum com o deus.
function cartasAceitas(partida, deus) {
  return jogadorDaVez(partida).mao
    .filter((carta) => carta.hieroglifos.some((h) => deus.hieroglifos.includes(h)));
}

// Sacrifica uma carta. O tesouro é descartado com qualquer resultado.
function ofertar(partida, idDoAltar, idDaCarta) {
  const altar = altaresAoAlcance(partida).find((a) => a.id === idDoAltar);
  if (!altar) return false;
  const jogador = jogadorDaVez(partida);
  const carta = cartasAceitas(partida, altar.deus).find((c) => c.id === idDaCarta);
  if (!carta) return false;

  jogador.mao = jogador.mao.filter((c) => c !== carta);
  partida.descarte.push(carta);

  const dadoDeus = lancarDado(CONFIG.dadoDoDeus);
  const dadoOferenda = lancarDado(carta.dado);
  const aceita = dadoOferenda > dadoDeus;
  partida.oferenda = { deus: altar.deus, carta, dadoDeus, dadoOferenda, aceita };
  partida.aviso = `${jogador.nome} ofereceu ${carta.nome} (D${carta.dado}) a ${altar.deus.nome}: `
    + `${dadoOferenda} contra ${dadoDeus}. Oferenda ${aceita ? "aceita" : "recusada"}.`;
  partida.fase = aceita ? "pedra" : "fim";
  return true;
}

function escolherPedra(partida, hieroglifo) {
  if (partida.fase !== "pedra" || !partida.oferenda.deus.hieroglifos.includes(hieroglifo)) return false;
  const jogador = jogadorDaVez(partida);
  jogador.pedras.push(hieroglifo);
  partida.aviso += ` ${jogador.nome} recebeu a pedra ${hieroglifo}.`;
  partida.fase = "fim";
  return true;
}

function encerrarTurno(partida) {
  if (!["interagir", "fim"].includes(partida.fase)) return;
  partida.vez = (partida.vez + 1) % partida.jogadores.length;
  if (partida.vez === 0) partida.rodada += 1;
  partida.fase = "dado";
  partida.dado = null;
  partida.cartaNova = null;
  partida.oferenda = null;
}