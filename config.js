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
    { nome: "Amuleto", raridade: "Comum", dado: 4, valor: 50, cartas: 6,
      texto: "A múmia fica paralisada por 1 rodada." },
    { nome: "Vaso", raridade: "Comum", dado: 4, valor: 50, cartas: 6,
      texto: "Você está imune à múmia nessa rodada." },
    { nome: "Anel", raridade: "Comum", dado: 4, valor: 50, cartas: 6,
      texto: "Se estiver paralisado pela múmia, volte a andar. Ainda nessa rodada, você pode andar 1D4. Encerre o turno." },
    { nome: "Colar", raridade: "Incomum", dado: 6, valor: 100, cartas: 4,
      texto: "Nessa rodada, ao fazer uma oferenda, escolha dois hieróglifos (podem ser iguais). Só vale se a oferenda for aceita." },
    { nome: "Punhal", raridade: "Incomum", dado: 6, valor: 100, cartas: 4,
      texto: "Roube um item aleatório de um jogador na sua casa, ou em uma casa adjacente." },
    { nome: "Espelho", raridade: "Incomum", dado: 6, valor: 100, cartas: 4,
      texto: "Escolha um jogador para perder sua próxima vez. Caso ele já tenha jogado nesta rodada, ele perde a da rodada seguinte." },
    { nome: "Máscara", raridade: "Rara", dado: 8, valor: 150, cartas: 3,
      texto: "Se tiver hieróglifos repetidos, troque um deles por qualquer outro." },
    { nome: "Cetro", raridade: "Rara", dado: 8, valor: 150, cartas: 4,
      texto: "Nessa rodada, ao fazer uma oferenda, cada tesouro oferecido lança dois dados, e vale o melhor de todos." },
    { nome: "Coroa", raridade: "Muito rara", dado: 10, valor: 250, cartas: 2,
      texto: "Roube um hieróglifo à sua escolha de um jogador na sua casa, ou em uma casa adjacente." },
    { nome: "Kit de Explorador", raridade: "Comum", dado: 4, valor: 50, cartas: 6,
      texto: "Ao explorar a tumba, compre dois itens em vez de um." },
    { nome: "Tocha", raridade: "Comum", dado: 4, valor: 50, cartas: 6,
      texto: "Todos os tesouros já explorados da câmara em que você está reaparecem." },
    { nome: "Mochila do Viajante", raridade: "Incomum", dado: 6, valor: 100, cartas: 4,
      texto: "Todos os adversários não podem usar itens em seus próximos turnos." },
    { nome: "Néctar", raridade: "Rara", dado: 8, valor: 150, cartas: 4,
      texto: "Todos os adversários atrás de você escolhem um item para te dar." },
    { nome: "Caneta tinteiro", raridade: "Rara", dado: 8, valor: 150, cartas: 4,
      texto: "Escolha um hieróglifo seu e troque-o por qualquer outro." },
    { nome: "Mapa", raridade: "Muito rara", dado: 10, valor: 250, cartas: 3,
      texto: "Escolha qualquer porta e veja sua senha (independente da casa em que estiver)." },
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