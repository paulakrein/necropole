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

// Uma casa com parede diagonal tem dois triângulos, um de cada câmara.
// ladoL e ladoC apontam para o centro da câmara a que este pertence.
function tumbaTriangular(linha, coluna, ladoL, ladoC) {
  return {
    tipo: "tumba", forma: "triangulo", linha, coluna, ladoL, ladoC,
    id: `tumba-${linha}-${coluna}-${ladoL}-${ladoC}`,
  };
}

// Tudo que encosta em uma casa do trajeto:
//   centro da câmara:  tumbas quadradas de lado; na diagonal, os triângulos e a escada
//   casa vizinha dele: duas tumbas triangulares da mesma câmara, de lado
//   entre câmaras:     altares
function alcance(posicao) {
  const [l, c] = TRAJETO[posicao];
  const itens = [];

  if (ehCentroDeCamara(l, c)) {
    for (const [dl, dc] of DIAGONAIS) {
      if (tipoDaCasa(l + dl, c + dc) === "escada") {
        itens.push({ tipo: "escada", id: `escada-${l + dl}-${c + dc}`, linha: l + dl, coluna: c + dc });
      } else {
        itens.push(tumbaTriangular(l + dl, c + dc, -dl, -dc));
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
      const ladoL = Math.sign(l + direcaoCentro[0] - linha);
      const ladoC = Math.sign(c + direcaoCentro[1] - coluna);
      itens.push(tumbaTriangular(linha, coluna, ladoL, ladoC));
    }
  }
  return itens;
}

// Número da câmara (0 a 12) de uma posição do trajeto, ou null entre duas câmaras.
// Os centros ficam a cada 4 casas; a câmara inclui as casas vizinhas ao centro.
function camaraDaPosicao(posicao) {
  return posicao % 4 === 2 ? null : Math.round(posicao / 4);
}

// Todas as tumbas do tabuleiro: id -> tumba.
function montarTumbas() {
  const tumbas = new Map();
  TRAJETO.forEach((_, posicao) => {
    for (const item of alcance(posicao)) {
      const emJogo = item.forma === "quadrado" ? CONFIG.tumbasNosQuadrados : CONFIG.tumbasNosTriangulos;
      if (item.tipo === "tumba" && emJogo) {
        tumbas.set(item.id, { ...item, camara: camaraDaPosicao(posicao) });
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

function ofertaVence(dadoOferenda, dadoDeus) {
  return dadoOferenda > dadoDeus
    || (CONFIG.empateFavoreceJogador && dadoOferenda === dadoDeus);
}

// Chance (0 a 1) de ao menos um dos dados oferecidos vencer o dado do deus.
function chanceDaOferenda(dados) {
  let soma = 0;
  for (let deus = 1; deus <= CONFIG.dadoDoDeus; deus++) {
    let todosPerdem = 1;
    for (const lados of dados) {
      let derrotas = 0;
      for (let valor = 1; valor <= lados; valor++) {
        if (!ofertaVence(valor, deus)) derrotas += 1;
      }
      todosPerdem *= derrotas / lados;
    }
    soma += 1 - todosPerdem;
  }
  return soma / CONFIG.dadoDoDeus;
}

// ---------- Senhas ----------

const ESCADAS = [
  { id: "escada-0-10", nome: "Escada superior direita" },
  { id: "escada-0-0", nome: "Escada superior esquerda" },
  { id: "escada-10-0", nome: "Escada inferior esquerda" },
  { id: "escada-10-10", nome: "Escada inferior direita" },
];

// Sorteia uma senha diferente para cada escada: id da escada -> hieróglifos.
function montarSenhas() {
  const senhas = new Map();
  const usadas = new Set();
  for (const { id } of ESCADAS) {
    let senha;
    let chave;
    do {
      senha = embaralhar(CONFIG.hieroglifos).slice(0, CONFIG.pedrasPorSenha);
      chave = [...senha].sort().join();
    } while (usadas.has(chave));
    usadas.add(chave);
    senhas.set(id, senha);
  }
  return senhas;
}

// ---------- Partida ----------

// Fases do turno: "dado" -> "mover" -> "interagir" -> ("pedra") -> "fim"
// Quem foi alcançado pela múmia fica na fase "preso": só pode usar um item e encerrar.
// Uma fuga encerra a partida na fase "vitoria".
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
      preso: 0,    // rodadas que ainda fica parado por causa da múmia
      passouPreso: false, // não jogou nesta rodada por estar preso
    })),
    altares: montarAltares(),
    senhas: montarSenhas(), // secretas: consulte só por verSenha()
    vencedor: null,
    oferenda: null,  // resultado da oferenda deste turno
    baralho: embaralhar(montarBaralho()),
    descarte: [],
    aviso: "",       // último acontecimento, visível para todos
    cartaNova: null, // id da carta comprada neste turno
    tumbas: montarTumbas(),
    mumia: { posicao: 0, sentido: 1, dado: null }, // sentido: 1 vai, -1 volta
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

function mumiaEm(partida, posicao) {
  return CONFIG.mumiaAtiva && partida.mumia.posicao === posicao;
}

// O peão passou pela casa da múmia, sem contar a casa de onde saiu.
function cruzouMumia(partida, origem, destino) {
  const m = partida.mumia.posicao;
  return CONFIG.mumiaAtiva && ((origem < m && m < destino) || (destino < m && m < origem));
}

// Com todos os jogadores do mesmo lado, a múmia se volta para eles.
// Quem está na casa dela não conta. Com jogadores dos dois lados, ela mantém o sentido.
function orientarMumia(partida) {
  if (!CONFIG.mumiaAtiva) return;
  const { mumia } = partida;
  const lados = new Set(
    partida.jogadores.map((j) => Math.sign(j.posicao - mumia.posicao)).filter((lado) => lado !== 0),
  );
  if (lados.size !== 1) return;
  const [sentido] = lados;
  if (sentido === mumia.sentido) return;
  mumia.sentido = sentido;
  partida.aviso = `${partida.aviso} A múmia se voltou para os jogadores.`.trim();
}

// Casas onde o peão pode parar com o dado atual.
function destinos(partida) {
  if (partida.fase !== "mover") return [];
  const { posicao } = jogadorDaVez(partida);
  const passos = CONFIG.movimentoExato
    ? [partida.dado]
    : Array.from({ length: partida.dado }, (_, i) => i + 1);
  return passos
    .flatMap((n) => (CONFIG.podeRecuar ? [posicao - n, posicao + n] : [posicao + n]))
    .filter((p) => p >= 0 && p <= ULTIMA_CASA)
    .sort((a, b) => a - b);
}

// Devolve os tesouros já retirados das câmaras escolhidas. Retorna quantos voltaram.
function reporTesouros(partida, escolherCamara) {
  let repostos = 0;
  for (const [id, tumba] of montarTumbas()) {
    if (escolherCamara(tumba.camara) && !partida.tumbas.has(id)) {
      partida.tumbas.set(id, tumba);
      repostos += 1;
    }
  }
  return repostos;
}

function reporCamarasVazias(partida) {
  const ocupadas = new Set(partida.jogadores.map((j) => camaraDaPosicao(j.posicao)));
  if (reporTesouros(partida, (camara) => !ocupadas.has(camara)) > 0) {
    partida.aviso = "A câmara ficou vazia, e seus tesouros foram repostos.";
  }
}

// Câmaras vizinhas a um altar: as de centro mais próximo.
function camarasDoAltar(altar) {
  const distancia = (camara) => {
    const [l, c] = TRAJETO[camara * 4];
    return Math.hypot(l - altar.linha, c - altar.coluna);
  };
  return Array.from({ length: ULTIMA_CASA / 4 + 1 }, (_, camara) => camara)
    .sort((a, b) => distancia(a) - distancia(b))
    .slice(0, CONFIG.camarasRepostasPorBencao);
}

function mover(partida, destino) {
  if (!destinos(partida).includes(destino)) return false;
  const jogador = jogadorDaVez(partida);
  const origem = jogador.posicao;
  jogador.posicao = destino;
  partida.aviso = "";
  // Quem cruza a múmia a atrai: ela passa a andar na direção desse jogador.
  if (cruzouMumia(partida, origem, destino)) {
    const sentido = Math.sign(destino - partida.mumia.posicao);
    partida.aviso = sentido === partida.mumia.sentido
      ? `${jogador.nome} cruzou com a múmia, que já ia na direção dele.`
      : `${jogador.nome} cruzou com a múmia, e ela mudou de direção.`;
    partida.mumia.sentido = sentido;
  }
  if (CONFIG.reporAoEsvaziarCamara) reporCamarasVazias(partida);

  // Parar na casa da múmia prende o jogador, que também não interage neste turno.
  if (mumiaEm(partida, destino)) {
    jogador.preso = CONFIG.rodadasPresoPelaMumia;
    partida.aviso = `${jogador.nome} parou na casa da múmia e fica parado por ${jogador.preso} rodadas.`;
    orientarMumia(partida);
    partida.fase = "fim";
    return true;
  }
  orientarMumia(partida);
  partida.fase = "interagir";
  return true;
}

// Além da opção do jogador, permite seguir o turno quando não há para onde andar.
function podeFicarParado(partida) {
  if (!["dado", "mover"].includes(partida.fase)) return false;
  return CONFIG.podeFicarParado
    || (partida.fase === "mover" && destinos(partida).length === 0);
}

function ficarParado(partida) {
  if (!podeFicarParado(partida)) return;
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

// Sacrifica uma ou mais cartas. Cada uma lança o próprio dado contra um único
// dado do deus; basta um deles vencer para o jogador ganhar uma pedra.
// Todos os tesouros oferecidos são descartados, com qualquer resultado.
function ofertar(partida, idDoAltar, idsDasCartas) {
  const altar = altaresAoAlcance(partida).find((a) => a.id === idDoAltar);
  if (!altar) return false;
  const jogador = jogadorDaVez(partida);
  const cartas = cartasAceitas(partida, altar.deus).filter((c) => idsDasCartas.includes(c.id));
  if (cartas.length === 0 || cartas.length !== idsDasCartas.length) return false;

  jogador.mao = jogador.mao.filter((c) => !cartas.includes(c));
  partida.descarte.push(...cartas);

  const dadoDeus = lancarDado(CONFIG.dadoDoDeus);
  const lances = cartas.map((carta) => ({ carta, valor: lancarDado(carta.dado) }));
  const aceita = lances.some((lance) => ofertaVence(lance.valor, dadoDeus));
  const resumo = lances.map(({ carta, valor }) => `${carta.nome} (D${carta.dado}: ${valor})`).join(" + ");

  partida.oferenda = { deus: altar.deus, lances, dadoDeus, aceita };
  partida.aviso = `${jogador.nome} ofereceu ${resumo}. ${altar.deus.nome} tirou ${dadoDeus}. `
    + `Oferenda ${aceita ? "aceita" : "recusada"}.`;
  if (aceita) {
    const vizinhas = camarasDoAltar(altar);
    if (reporTesouros(partida, (camara) => vizinhas.includes(camara)) > 0) {
      partida.aviso += " Os tesouros das câmaras vizinhas voltaram.";
    }
  }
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

// Escada em frente ao jogador da vez, ou undefined.
function escadaEmFrente(partida) {
  const item = alcance(jogadorDaVez(partida).posicao).find((i) => i.tipo === "escada");
  return item && ESCADAS.find((escada) => escada.id === item.id);
}

// Senha da escada em frente e o que falta para fugir.
// Ver a senha não gasta a interação; longe da escada, devolve null.
function verSenha(partida) {
  const escada = escadaEmFrente(partida);
  if (!escada) return null;
  const jogador = jogadorDaVez(partida);
  const senha = partida.senhas.get(escada.id);
  const ouro = totalDeOuro(jogador);
  const completa = senha.every((h) => jogador.pedras.includes(h));
  return { escada, senha, ouro, cumpre: completa && ouro >= CONFIG.ouroParaFugir };
}

// Fugir é a interação do turno.
function fugir(partida) {
  if (partida.fase !== "interagir" || !verSenha(partida)?.cumpre) return false;
  partida.vencedor = partida.vez;
  partida.fase = "vitoria";
  return true;
}

// ---------- Múmia ----------

function mumiaParalisada(partida) {
  return partida.rodada <= CONFIG.rodadasParalisada;
}

// Lança o dado da múmia e a move. No fim do trajeto ela inverte o sentido e
// gasta os passos que sobraram. Retorna as casas percorridas, em ordem.
function moverMumia(partida) {
  if (!CONFIG.mumiaAtiva || mumiaParalisada(partida)) return [];
  const { mumia } = partida;

  // Conta também quem acabou de cumprir a última rodada preso.
  if (partida.jogadores.every((j) => j.preso > 0 || j.passouPreso)) {
    mumia.dado = null;
    partida.aviso = "Todos estão congelados: a múmia ficou parada.";
    return [];
  }

  mumia.dado = lancarDado(CONFIG.dadoDaMumia);
  const caminho = [];
  for (let passo = 0; passo < mumia.dado; passo++) {
    mumia.posicao += mumia.sentido;
    caminho.push(mumia.posicao);
    if (mumia.posicao === ULTIMA_CASA) mumia.sentido = -1;
    if (mumia.posicao === 0) mumia.sentido = 1;
  }
  partida.aviso = `A múmia tirou ${mumia.dado} e foi para a casa ${mumia.posicao}.`;

  // Alcança quem está em qualquer casa percorrida. Quem já está preso não recomeça a contagem.
  const alcancados = partida.jogadores.filter((j) => j.preso === 0 && caminho.includes(j.posicao));
  for (const jogador of alcancados) {
    jogador.preso = CONFIG.rodadasPresoPelaMumia;
    partida.aviso += ` Alcançou ${jogador.nome}, que fica parado por ${jogador.preso} rodadas.`;
  }
  orientarMumia(partida);
  return caminho;
}

// Passa a vez. Depois do último jogador, a múmia anda e começa outra rodada.
// Retorna o caminho da múmia (vazio se ela não andou).
function encerrarTurno(partida) {
  if (!["interagir", "fim", "preso"].includes(partida.fase)) return [];
  const jogador = jogadorDaVez(partida);
  jogador.passouPreso = partida.fase === "preso";
  if (jogador.passouPreso) jogador.preso -= 1;
  let caminhoDaMumia = [];
  partida.vez = (partida.vez + 1) % partida.jogadores.length;
  if (partida.vez === 0) {
    caminhoDaMumia = moverMumia(partida);
    partida.rodada += 1;
  }
  partida.fase = jogadorDaVez(partida).preso > 0 ? "preso" : "dado";
  partida.dado = null;
  partida.cartaNova = null;
  partida.oferenda = null;
  return caminhoDaMumia;
}