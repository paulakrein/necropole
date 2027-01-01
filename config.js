// config.js: regras ajustáveis. Mude os valores aqui para testar variações.

const CONFIG = {
  jogadoresMinimo: 2,
  jogadoresMaximo: 4,

  // Movimento
  dadoMovimento: 6,        // 6 = D6
  movimentoExato: false,   // true: anda o valor exato; false: anda até o valor
  podeRecuar: true,        // false: o peão só anda para frente
  podeFicarParado: true,   // o jogador pode abrir mão do movimento

  // Onde ficam os tesouros
  tumbasNosQuadrados: false,
  tumbasNosTriangulos: true,

  // Quando os tesouros voltam ao tabuleiro
  camarasRepostasPorBencao: 3,  // câmaras vizinhas ao altar; 0 desliga
  reporAoEsvaziarCamara: false, // true: também quando o último jogador sai da câmara

  // Múmia: sai do início e anda ao fim de cada rodada, indo e voltando pelo trajeto
  mumiaAtiva: true,
  dadoDaMumia: 4,
  rodadasParalisada: 3,         // espera da múmia no início da partida
  rodadasPresoPelaMumia: 3,     // quanto tempo o jogador alcançado fica parado

  // Hieróglifos do jogo (os desenhos ficam em script.js, com os mesmos nomes)
  hieroglifos: ["Sol", "Água", "Olho", "Ankh", "Pena", "Pilar", "Pão", "Casa"],

  // Baralho de tesouros: 66 cartas. "dado" é o dado da oferenda.
  // O que cada efeito faz está programado em game.js, em EFEITOS, com o mesmo nome do item.
  itens: [
    { nome: "Amuleto", raridade: "Comum",      dado: 4,  valor: 50,  cartas: 10, texto: "A múmia fica paralisada por 1 rodada." },
    { nome: "Vaso",    raridade: "Comum",      dado: 4,  valor: 50,  cartas: 9,  texto: "Você está imune à múmia nessa rodada." },
    { nome: "Anel",    raridade: "Comum",      dado: 4,  valor: 50,  cartas: 9,  texto: "Se estiver paralisado pela múmia, volte a andar. Ainda nessa rodada, você pode andar 1D4. Encerre o turno." },
    { nome: "Colar",   raridade: "Incomum",    dado: 6,  valor: 100, cartas: 7,  texto: "Nessa rodada, ao fazer uma oferenda, escolha dois hieróglifos (podem ser iguais). Só vale se a oferenda for aceita." },
    { nome: "Punhal",  raridade: "Incomum",    dado: 6,  valor: 100, cartas: 6,  texto: "Roube um item aleatório de um jogador na sua casa, ou em uma casa adjacente." },
    { nome: "Espelho", raridade: "Incomum",    dado: 6,  valor: 100, cartas: 6,  texto: "Nessa rodada, ao fazer uma oferenda, cada tesouro oferecido lança dois dados, e vale o melhor de todos." },
    { nome: "Máscara", raridade: "Rara",       dado: 8,  valor: 150, cartas: 7,  texto: "Roube um hieróglifo à sua escolha de um jogador na sua casa, ou em uma casa adjacente." },
    { nome: "Cetro",   raridade: "Rara",       dado: 8,  valor: 150, cartas: 7,  texto: "Escolha um jogador para perder sua próxima vez. Caso ele já tenha jogado nesta rodada, ele perde a da rodada seguinte." },
    { nome: "Coroa",   raridade: "Muito rara", dado: 10, valor: 250, cartas: 5,  texto: "Se tiver hieróglifos repetidos, troque um deles por qualquer outro." },
  ],
  itensPorTurno: 1,
  dadoDoAnel: 4,

  // Fuga: igual em todas as escadas
  ouroParaFugir: 500,
  pedrasPorSenha: 3,

  // Oferendas
  dadoDoDeus: 4,
  empateFavoreceJogador: true, // empate nos dados: a oferenda é aceita
  sortearDeuses: true,   // false: os deuses ficam sempre nos mesmos altares

  // Um deus por altar. Cada hieróglifo aparece em três deuses.
  deuses: [
    { nome: "Rá",      hieroglifos: ["Sol", "Olho"] },
    { nome: "Hathor",  hieroglifos: ["Sol", "Casa"] },
    { nome: "Khepri",  hieroglifos: ["Sol", "Ankh"] },
    { nome: "Thoth",   hieroglifos: ["Olho", "Pena"] },
    { nome: "Hórus",   hieroglifos: ["Olho", "Pão"] },
    { nome: "Maat",    hieroglifos: ["Pena", "Ankh"] },
    { nome: "Ísis",    hieroglifos: ["Ankh", "Casa"] },
    { nome: "Anúbis",  hieroglifos: ["Casa", "Pilar"] },
    { nome: "Osíris",  hieroglifos: ["Pilar", "Pão"] },
    { nome: "Sekhmet", hieroglifos: ["Pilar", "Água"] },
    { nome: "Sobek",   hieroglifos: ["Água", "Pão"] },
    { nome: "Bastet",  hieroglifos: ["Água", "Pena"] },
  ],
};