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
  for (const { cartas: copias, ...item } of CONFIG.itens) {
    for (let i = 0; i < copias; i++) {
      cartas.push({ ...item, id: cartas.length + 1, hieroglifos: pares[cartas.length % pares.length] });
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
// "doar" interrompe o turno enquanto os adversários escolhem o item do Néctar.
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
      preso: 0,    // rodadas que ainda fica parado
      presoPor: null,     // "mumia" ou "item"
      semItens: false,    // Mochila do Viajante: não usa itens no próximo turno
      imune: false,       // Vaso: a múmia não o prende até o fim da rodada
      passouPreso: false, // não jogou nesta rodada por estar preso
    })),
    altares: montarAltares(),
    senhas: montarSenhas(), // secretas: consulte só por verSenha()
    vencedor: null,
    oferenda: null,  // resultado da oferenda deste turno
    baralho: embaralhar(montarBaralho()),
    descarte: [],
    aviso: "",       // último acontecimento, visível para todos
    cartasNovas: [], // ids das cartas recebidas neste turno
    tumbas: montarTumbas(),
    mumia: { posicao: 0, sentido: 1, dado: null, amuleto: false }, // sentido: 1 vai, -1 volta
    itensUsados: 0,      // neste turno
    pedrasDobradas: false, // Colar: a oferenda aceita neste turno rende duas pedras
    dadosDobrados: false,  // Cetro: a oferenda deste turno lança o dobro de dados
    cartasPorTumba: 1,     // Kit de Explorador: 2
    mapa: null,            // Mapa: escada cuja senha pode ser vista neste turno
    doadores: [],          // Néctar: adversários que ainda devem dar um item
    faseAposDoacao: null,
    andarEEncerrar: false, // Anel: depois de andar, o jogador não interage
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

function prender(jogador, rodadas, causa) {
  jogador.preso = rodadas;
  jogador.presoPor = causa;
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

  // Parar na casa da múmia prende o jogador, que também não interage neste turno.
  if (mumiaEm(partida, destino) && !jogador.imune) {
    prender(jogador, CONFIG.rodadasPresoPelaMumia, "mumia");
    partida.aviso = `${jogador.nome} parou na casa da múmia e fica parado por ${jogador.preso} rodadas.`;
    orientarMumia(partida);
    partida.fase = "fim";
    return true;
  }
  orientarMumia(partida);
  partida.fase = partida.andarEEncerrar ? "fim" : "interagir";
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
  partida.fase = partida.andarEEncerrar ? "fim" : "interagir";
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
  partida.tumbas.delete(idDaTumba);

  const compradas = [];
  while (compradas.length < partida.cartasPorTumba) {
    const carta = comprarCarta(partida);
    if (!carta) break;
    compradas.push(carta);
  }
  jogador.mao.push(...compradas);
  partida.cartasNovas.push(...compradas.map((c) => c.id));
  if (compradas.length === 0) partida.aviso = `${jogador.nome} abriu uma tumba vazia: não há cartas no baralho.`;
  else if (compradas.length === 1) partida.aviso = `${jogador.nome} encontrou um tesouro.`;
  else partida.aviso = `${jogador.nome} encontrou ${compradas.length} tesouros.`;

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

// Cetro: cada tesouro oferecido lança dois dados.
function dadosPorCarta(partida) {
  return partida.dadosDobrados ? 2 : 1;
}

// Colar: a bênção rende duas pedras.
function pedrasPorBencao(partida) {
  return partida.pedrasDobradas ? 2 : 1;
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
  const lances = cartas
    .flatMap((carta) => Array(dadosPorCarta(partida)).fill(carta))
    .map((carta) => ({ carta, valor: lancarDado(carta.dado) }));
  const aceita = lances.some((lance) => ofertaVence(lance.valor, dadoDeus));
  const resumo = lances.map(({ carta, valor }) => `${carta.nome} (D${carta.dado}: ${valor})`).join(" + ");

  const pedras = aceita ? pedrasPorBencao(partida) : 0;
  partida.oferenda = { deus: altar.deus, lances, dadoDeus, aceita, pedras };
  partida.aviso = `${jogador.nome} ofereceu ${resumo}. ${altar.deus.nome} tirou ${dadoDeus}. `
    + `Oferenda ${aceita ? "aceita" : "recusada"}.`;
  partida.fase = aceita ? "pedra" : "fim";
  return true;
}

function escolherPedra(partida, hieroglifo) {
  if (partida.fase !== "pedra" || !partida.oferenda.deus.hieroglifos.includes(hieroglifo)) return false;
  const jogador = jogadorDaVez(partida);
  jogador.pedras.push(hieroglifo);
  partida.aviso += ` ${jogador.nome} recebeu a pedra ${hieroglifo}.`;
  partida.oferenda.pedras -= 1;
  if (partida.oferenda.pedras === 0) partida.fase = "fim";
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

// ---------- Itens ----------

// Adversários na mesma casa ou na casa ao lado.
function adversariosAdjacentes(partida) {
  const jogador = jogadorDaVez(partida);
  return partida.jogadores.filter((j) => j !== jogador && Math.abs(j.posicao - jogador.posicao) <= 1);
}

// Alguns itens só servem antes da interação do turno.
function impedimentoDeInteracao(partida) {
  const podeInteragir = ["dado", "mover", "interagir"].includes(partida.fase) && !partida.andarEEncerrar;
  return podeInteragir ? "" : "Você não pode mais explorar nem ofertar neste turno.";
}

const semRepetir = (lista) => [...new Set(lista)];

// Adversários com itens em casas anteriores do trajeto.
function adversariosAtras(partida, jogador) {
  return partida.jogadores.filter((j) => j.posicao < jogador.posicao && j.mao.length > 0);
}

// Todas as trocas possíveis das pedras dadas por qualquer outro hieróglifo.
function trocasDePedra(pedras) {
  return pedras.flatMap((sai) => CONFIG.hieroglifos
    .filter((entra) => entra !== sai)
    .map((entra) => ({ texto: `${sai} por ${entra}`, sai, entra })));
}

function trocarPedra(jogador, { sai, entra }) {
  jogador.pedras[jogador.pedras.lastIndexOf(sai)] = entra;
  return `Trocou a pedra ${sai} por ${entra}.`;
}

// Efeito de cada item, pelo nome usado em config.js:
//   impedimento(partida, jogador): motivo para não poder usar agora, ou "" se puder
//   opcoes(partida, jogador): escolhas possíveis, [{ texto, ... }]; ausente se não há escolha
//   usar(partida, jogador, opcao): aplica o efeito e retorna o que aconteceu
const EFEITOS = {
  Amuleto: {
    impedimento: (partida) => (mumiaParalisada(partida) || partida.mumia.amuleto ? "A múmia já está paralisada nesta rodada." : ""),
    usar(partida) {
      partida.mumia.amuleto = true;
      return "A múmia não anda nesta rodada.";
    },
  },

  Vaso: {
    impedimento: (partida, jogador) => (jogador.imune ? "Você já está imune nesta rodada." : ""),
    usar(partida, jogador) {
      jogador.imune = true;
      return "Está imune à múmia nesta rodada.";
    },
  },

  Anel: {
    impedimento: (partida, jogador) => (jogador.preso > 0 && jogador.presoPor === "mumia" ? "" : "Só serve se você estiver paralisado pela múmia."),
    usar(partida, jogador) {
      jogador.preso = 0;
      jogador.presoPor = null;
      partida.dado = lancarDado(CONFIG.dadoDoAnel);
      partida.andarEEncerrar = true;
      partida.fase = "mover";
      return `Está livre da múmia e tirou ${partida.dado} para andar.`;
    },
  },

  Colar: {
    impedimento: impedimentoDeInteracao,
    usar(partida) {
      partida.pedrasDobradas = true;
      return "Nesta rodada, uma oferenda aceita rende dois hieróglifos.";
    },
  },

  Punhal: {
    impedimento: () => "Nenhum jogador com itens na sua casa ou em casa adjacente.",
    opcoes: (partida) => adversariosAdjacentes(partida)
      .filter((alvo) => alvo.mao.length > 0)
      .map((alvo) => ({ texto: `Roubar de ${alvo.nome}`, alvo })),
    usar(partida, jogador, { alvo }) {
      const [roubada] = embaralhar(alvo.mao);
      alvo.mao = alvo.mao.filter((c) => c !== roubada);
      jogador.mao.push(roubada);
      partida.cartasNovas.push(roubada.id);
      return `Roubou um item de ${alvo.nome}.`;
    },
  },

  Cetro: {
    impedimento: impedimentoDeInteracao,
    usar(partida) {
      partida.dadosDobrados = true;
      return "Nesta rodada, a oferenda lança o dobro de dados.";
    },
  },

  Coroa: {
    impedimento: () => "Nenhum jogador com hieróglifos na sua casa ou em casa adjacente.",
    opcoes: (partida) => adversariosAdjacentes(partida)
      .flatMap((alvo) => semRepetir(alvo.pedras)
        .map((pedra) => ({ texto: `${pedra}, de ${alvo.nome}`, alvo, pedra }))),
    usar(partida, jogador, { alvo, pedra }) {
      alvo.pedras.splice(alvo.pedras.indexOf(pedra), 1);
      jogador.pedras.push(pedra);
      return `Roubou a pedra ${pedra} de ${alvo.nome}.`;
    },
  },

  Espelho: {
    impedimento: () => "Todos os adversários já estão paralisados.",
    opcoes: (partida, jogador) => partida.jogadores
      .filter((alvo) => alvo !== jogador && alvo.preso === 0)
      .map((alvo) => ({ texto: `Paralisar ${alvo.nome}`, alvo })),
    usar(partida, jogador, { alvo }) {
      prender(alvo, 1, "item");
      return `${alvo.nome} perde a próxima vez.`;
    },
  },

  Máscara: {
    impedimento: () => "Você não tem hieróglifos repetidos.",
    opcoes: (partida, jogador) => trocasDePedra(
      semRepetir(jogador.pedras.filter((p, i) => jogador.pedras.indexOf(p) !== i)),
    ),
    usar: (partida, jogador, opcao) => trocarPedra(jogador, opcao),
  },

  "Kit de Explorador": {
    impedimento: impedimentoDeInteracao,
    usar(partida) {
      partida.cartasPorTumba = 2;
      return "Nesta rodada, a exploração rende dois itens.";
    },
  },

  Tocha: {
    impedimento(partida, jogador) {
      const camara = camaraDaPosicao(jogador.posicao);
      if (camara === null) return "Você está entre duas câmaras.";
      const faltaAlguma = [...montarTumbas().values()]
        .some((t) => t.camara === camara && !partida.tumbas.has(t.id));
      return faltaAlguma ? "" : "Nenhum tesouro desta câmara foi explorado.";
    },
    usar(partida, jogador) {
      const camara = camaraDaPosicao(jogador.posicao);
      reporTesouros(partida, (c) => c === camara);
      return "Os tesouros da câmara reapareceram.";
    },
  },

  "Mochila do Viajante": {
    impedimento: () => "",
    usar(partida, jogador) {
      for (const j of partida.jogadores) if (j !== jogador) j.semItens = true;
      return "Os adversários não podem usar itens no próximo turno.";
    },
  },

  Néctar: {
    impedimento: (partida, jogador) => (adversariosAtras(partida, jogador).length ? "" : "Nenhum adversário com itens atrás de você."),
    usar(partida, jogador) {
      partida.doadores = adversariosAtras(partida, jogador);
      partida.faseAposDoacao = partida.fase;
      partida.fase = "doar";
      return `Devem dar um item: ${partida.doadores.map((j) => j.nome).join(", ")}.`;
    },
  },

  "Caneta tinteiro": {
    impedimento: () => "Você não tem hieróglifos.",
    opcoes: (partida, jogador) => trocasDePedra(semRepetir(jogador.pedras)),
    usar: (partida, jogador, opcao) => trocarPedra(jogador, opcao),
  },

  Mapa: {
    impedimento: () => "",
    opcoes: () => ESCADAS.map((escada) => ({ texto: escada.nome, escada })),
    usar(partida, jogador, { escada }) {
      partida.mapa = escada;
      return "Viu a senha de uma das portas.";
    },
  },
};

// Um adversário escolhe o item que dá ao jogador da vez (Néctar).
function doarItem(partida, idDaCarta) {
  const [doador] = partida.doadores;
  const carta = partida.fase === "doar" && doador.mao.find((c) => c.id === idDaCarta);
  if (!carta) return false;
  const jogador = jogadorDaVez(partida);
  doador.mao = doador.mao.filter((c) => c !== carta);
  jogador.mao.push(carta);
  partida.cartasNovas.push(carta.id);
  partida.doadores = partida.doadores.slice(1);
  partida.aviso = `${doador.nome} deu um item a ${jogador.nome}.`;
  if (partida.doadores.length === 0) partida.fase = partida.faseAposDoacao;
  return true;
}

function opcoesDoItem(partida, carta) {
  return EFEITOS[carta.nome].opcoes?.(partida, jogadorDaVez(partida)) ?? null;
}

// Motivo para o jogador da vez não poder usar a carta agora, ou "" se puder.
// O item pode ser usado em qualquer momento do próprio turno, além da interação.
function impedimentoDoItem(partida, carta) {
  if (!["dado", "mover", "interagir", "fim", "preso"].includes(partida.fase)) return "Termine a escolha em andamento antes de usar um item.";
  if (jogadorDaVez(partida).semItens) return "A Mochila do Viajante impede você de usar itens neste turno.";
  if (partida.itensUsados >= CONFIG.itensPorTurno) return "Você já usou um item neste turno.";
  const opcoes = opcoesDoItem(partida, carta);
  if (opcoes && opcoes.length > 0) return "";
  return EFEITOS[carta.nome].impedimento(partida, jogadorDaVez(partida));
}

// Usa e descarta a carta. "indice" escolhe uma das opções, quando houver.
function usarItem(partida, idDaCarta, indice) {
  const jogador = jogadorDaVez(partida);
  const carta = jogador.mao.find((c) => c.id === idDaCarta);
  if (!carta || impedimentoDoItem(partida, carta)) return false;
  const opcoes = opcoesDoItem(partida, carta);
  if (opcoes && !opcoes[indice]) return false;

  jogador.mao = jogador.mao.filter((c) => c !== carta);
  partida.descarte.push(carta);
  partida.itensUsados += 1;
  const resultado = EFEITOS[carta.nome].usar(partida, jogador, opcoes?.[indice]);
  partida.aviso = `${jogador.nome} usou ${carta.nome}. ${resultado}`;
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

  if (mumia.amuleto) {
    mumia.amuleto = false;
    mumia.dado = null;
    partida.aviso = "O Amuleto manteve a múmia paralisada nesta rodada.";
    return [];
  }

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

  // Alcança quem está em qualquer casa percorrida. Quem já está preso por ela não recomeça a contagem.
  const noCaminho = partida.jogadores.filter((j) => caminho.includes(j.posicao));
  const alcancados = noCaminho.filter((j) => !j.imune && (j.preso === 0 || j.presoPor === "item"));
  for (const jogador of alcancados) {
    prender(jogador, CONFIG.rodadasPresoPelaMumia, "mumia");
    partida.aviso += ` Alcançou ${jogador.nome}, que fica parado por ${jogador.preso} rodadas.`;
  }
  for (const jogador of noCaminho.filter((j) => j.imune)) {
    partida.aviso += ` ${jogador.nome} estava imune.`;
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
  jogador.semItens = false;
  let caminhoDaMumia = [];
  partida.vez = (partida.vez + 1) % partida.jogadores.length;
  if (partida.vez === 0) {
    caminhoDaMumia = moverMumia(partida);
    for (const j of partida.jogadores) j.imune = false;
    partida.rodada += 1;
  }
  partida.fase = jogadorDaVez(partida).preso > 0 ? "preso" : "dado";
  partida.dado = null;
  partida.cartasNovas = [];
  partida.cartasPorTumba = 1;
  partida.mapa = null;
  partida.oferenda = null;
  partida.itensUsados = 0;
  partida.pedrasDobradas = false;
  partida.dadosDobrados = false;
  partida.andarEEncerrar = false;
  return caminhoDaMumia;
}