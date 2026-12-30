// config.js: regras ajustáveis. Mude os valores aqui para testar variações.

const CONFIG = {
  jogadoresMinimo: 2,
  jogadoresMaximo: 4,

  // Movimento
  dadoMovimento: 4,        // 4 = D4
  movimentoExato: true,    // true: anda o valor exato; false: anda até o valor
  podeFicarParado: true,   // o jogador pode abrir mão do movimento

  // Tumbas nos cantos triangulares só a partir deste número de jogadores
  triangulosAPartirDe: 3,
};