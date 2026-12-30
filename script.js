// script.js: tela do jogo (tabuleiro, peões e painel)

const CASA = 60;      // lado de cada casa
const MOLDURA = 50;   // largura da moldura
const LADO = MAPA.length * CASA;
const TOTAL = LADO + 2 * MOLDURA;
const PASSO_MS = 180; // duração de cada passo do peão

const elTabuleiro = document.getElementById("tabuleiro");
const elPainel = document.getElementById("painel");
const elMao = document.getElementById("mao");

let partida = null;                              // null = tela inicial
let numeroEscolhido = CONFIG.jogadoresMinimo;
let animando = false;

const canto = (indice) => MOLDURA + indice * CASA;

// ---------- Desenho fixo do tabuleiro ----------

const ESPIRAL = "M14 46 V14 H46 V46 H23 V23 H37 V37 H30";

// Escada desenhada para o canto superior esquerdo e girada para os demais.
const ESCADA = `
  <path class="degrau-4" d="M0 0H60V60H0Z"/>
  <path class="degrau-3" d="M0 0H60V30L30 60H0Z"/>
  <path class="degrau-2" d="M0 0H60L0 60Z"/>
  <path class="degrau-1" d="M0 0H30L0 30Z"/>`;

function giroDaEscada(linha, coluna) {
  if (linha === 0) return coluna === 0 ? 0 : 90;
  return coluna === 0 ? 270 : 180;
}

// Parede que fecha a câmara no lado externo da casa do tesouro.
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
  let paredes = "";

  MAPA.forEach((fileira, linha) => {
    [...fileira].forEach((letra, coluna) => {
      const tipo = TIPOS[letra];
      const lugar = `transform="translate(${canto(coluna)} ${canto(linha)})"`;
      const casa = `<g class="casa ${tipo}" ${lugar}><rect width="${CASA}" height="${CASA}"/>${conteudo(letra, linha, coluna)}</g>`;
      if (tipo === "parede") paredes += casa;
      else casas += casa;
      if (tipo === "tesouro") paredes += `<g class="fecho" ${lugar}>${fechoDoTesouro(linha, coluna)}</g>`;
    });
  });

  const a = MOLDURA;
  const b = MOLDURA + LADO;
  const cantos = [[0, 0, a, a], [TOTAL, 0, b, a], [0, TOTAL, a, b], [TOTAL, TOTAL, b, b]]
    .map(([x1, y1, x2, y2]) => `<line class="moldura-canto" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`)
    .join("");

  elTabuleiro.innerHTML = `
    <svg viewBox="-2 -2 ${TOTAL + 4} ${TOTAL + 4}" role="img" aria-label="Tabuleiro do jogo Necrópole">
      <rect class="moldura" width="${TOTAL}" height="${TOTAL}"/>
      ${cantos}${casas}${paredes}
      <rect class="borda" x="${a}" y="${a}" width="${LADO}" height="${LADO}"/>
      <g id="camada-tumbas"></g>
      <g id="camada-destaques"></g>
      <g id="camada-peoes"></g>
    </svg>`;
}

// ---------- Camadas que mudam durante a partida ----------

function desenharTumbas(tumbas) {
  document.getElementById("camada-tumbas").innerHTML = [...tumbas.values()].map((t) => {
    const triangulo = t.forma === "triangulo";
    const x = canto(t.coluna) + 30 + (triangulo ? t.ladoC * 13 : 0);
    const y = canto(t.linha) + 31 + (triangulo ? t.ladoL * 13 : 0);
    return `<text class="marcador ${t.forma}" x="${x}" y="${y}">?</text>`;
  }).join("");
}

// Contorno do que está ao alcance. Tumbas são clicáveis; altares e escadas, ainda não.
function contornoDoItem(item) {
  const marca = item.tipo === "tumba"
    ? `class="ao-alcance clicavel" data-tumba="${item.id}"`
    : `class="ao-alcance"`;
  const x = canto(item.coluna);
  const y = canto(item.linha);
  if (item.forma !== "triangulo") {
    return `<rect ${marca} x="${x + 3}" y="${y + 3}" width="54" height="54"/>`;
  }
  // Ângulo reto do triângulo: o canto da casa voltado para o centro da câmara.
  const rx = item.ladoC > 0 ? x + 57 : x + 3;
  const ry = item.ladoL > 0 ? y + 57 : y + 3;
  return `<path ${marca} d="M${rx} ${ry}h${-item.ladoC * 46}L${rx} ${ry - item.ladoL * 46}Z"/>`;
}

function desenharDestaques() {
  const camada = document.getElementById("camada-destaques");
  if (!partida || animando) {
    camada.innerHTML = "";
  } else if (partida.fase === "mover") {
    camada.innerHTML = destinos(partida).map((p) => {
      const [l, c] = TRAJETO[p];
      return `<rect class="destino" data-destino="${p}" x="${canto(c) + 3}" y="${canto(l) + 3}" width="54" height="54"/>`;
    }).join("");
  } else if (partida.fase === "interagir") {
    camada.innerHTML = interacoes(partida).map(contornoDoItem).join("");
  } else {
    camada.innerHTML = "";
  }
}

function criarPeoes() {
  document.getElementById("camada-peoes").innerHTML = (partida?.jogadores ?? []).map((_, i) => `
    <g class="peao peao-${i + 1}" id="peao-${i}">
      <circle r="12"/><text y="1">${i + 1}</text>
    </g>`).join("");
}

// Cada peão tem um canto próprio dentro da casa, para nunca ficarem sobrepostos.
function posicionarPeoes(posicoes) {
  posicoes.forEach((posicao, i) => {
    const [l, c] = TRAJETO[posicao];
    const x = canto(c) + (i % 2 === 0 ? 16 : 44);
    const y = canto(l) + (i < 2 ? 16 : 44);
    const peao = document.getElementById(`peao-${i}`);
    peao.style.transform = `translate(${x}px, ${y}px)`;
    peao.classList.toggle("da-vez", i === partida.vez);
    peao.classList.toggle("andando", animando && i === partida.vez);
  });
}

// ---------- Painel ----------

function resumoDoAlcance() {
  const itens = interacoes(partida);
  const contar = (tipo) => itens.filter((item) => item.tipo === tipo).length;
  const partes = [];
  const tumbas = contar("tumba");
  const altares = contar("altar");
  if (tumbas) partes.push(`${tumbas} ${tumbas > 1 ? "tumbas" : "tumba"}`);
  if (altares) partes.push(`${altares} ${altares > 1 ? "altares" : "altar"}`);
  if (contar("escada")) partes.push("escada");
  return partes.length ? partes.join(", ") : "nada";
}

function painelInicial() {
  const opcoes = [];
  for (let n = CONFIG.jogadoresMinimo; n <= CONFIG.jogadoresMaximo; n++) {
    opcoes.push(`<button data-acao="escolher" data-valor="${n}" aria-pressed="${n === numeroEscolhido}">${n}</button>`);
  }
  return `
    <h2>Nova partida</h2>
    <p>Número de jogadores</p>
    <div class="botoes">${opcoes.join("")}</div>
    <p>Tumbas em jogo: ${montarTumbas(numeroEscolhido).size}</p>
    <button class="principal" data-acao="comecar">Começar</button>`;
}

function acoesDaFase() {
  if (animando) return "";
  const { posicao } = jogadorDaVez(partida);
  const parar = CONFIG.podeFicarParado
    ? `<button data-acao="parar">Ficar parado</button>` : "";

  if (partida.fase === "dado") {
    return `<button class="principal" data-acao="lancar">Lançar D${CONFIG.dadoMovimento}</button>${parar}`;
  }
  if (partida.fase === "mover") {
    const botoes = destinos(partida).map((p) => {
      const passos = Math.abs(p - posicao);
      return `<button data-acao="mover" data-valor="${p}">${p > posicao ? "Avançar" : "Recuar"} ${passos}</button>`;
    });
    // Sem casas suficientes para um dos lados, o botão aparece desativado.
    if (CONFIG.movimentoExato) {
      const dado = partida.dado;
      if (posicao - dado < 0) botoes.unshift(`<button disabled>Recuar ${dado}</button>`);
      if (posicao + dado > ULTIMA_CASA) botoes.push(`<button disabled>Avançar ${dado}</button>`);
    }
    return botoes.join("") + parar;
  }
  if (tumbasAoAlcance(partida).length) {
    return `
      <button class="principal" data-acao="explorar">Explorar tumba</button>
      <button data-acao="encerrar">Encerrar turno</button>`;
  }
  return `<button class="principal" data-acao="encerrar">Encerrar turno</button>`;
}

function painelDaPartida() {
  const lista = partida.jogadores.map((j, i) => `
    <li class="${i === partida.vez ? "ativo" : ""}">
      <span>${j.nome}</span>
      <span>${j.mao.length} ${j.mao.length === 1 ? "carta" : "cartas"} · casa ${j.posicao}</span>
    </li>`).join("");
  return `
    <h2>${jogadorDaVez(partida).nome}</h2>
    <p>Rodada: ${partida.rodada}</p>
    <p aria-live="polite">Dado: <strong>${partida.dado ?? "–"}</strong></p>
    ${partida.fase === "interagir" && !animando ? `<p>Ao alcance: ${resumoDoAlcance()}</p>` : ""}
    <div class="botoes">${acoesDaFase()}</div>
    <button class="largo" data-acao="verMao" ${animando ? "disabled" : ""}>Ver minha mão${partida.cartaNova ? " (carta nova)" : ""}</button>
    <p class="aviso" aria-live="polite">${partida.aviso}</p>
    <ul class="jogadores">${lista}</ul>
    <button class="discreto" data-acao="reiniciar">Nova partida</button>`;
}

// ---------- Mão secreta ----------

const DESENHOS = {
  "Sol": `<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>`,
  "Água": `<path d="M2 14L5 9L8 14L11 9L14 14L17 9L20 14L22 11"/>`,
  "Olho": `<path d="M2 12C6 6 18 6 22 12C18 18 6 18 2 12Z"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>`,
  "Ankh": `<path d="M12 12C6 8 8 2 12 2C16 2 18 8 12 12V22M6 13H18"/>`,
  "Pena": `<path d="M9 22V6C9 1 17 1 17 7C17 12 14 14 9 15"/>`,
  "Pilar": `<path d="M9 21L10 10H14L15 21ZM6 4H18M6 7H18M7 10H17"/>`,
  "Pão": `<path d="M4 17A8 9 0 0 1 20 17Z"/>`,
  "Casa": `<path d="M10 18H3V6H21V18H14"/>`,
};

function hieroglifo(nome) {
  return `<span class="hieroglifo"><svg viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[nome] ?? ""}</svg>${nome}</span>`;
}

function carta(c) {
  return `
    <li class="carta ${c.id === partida.cartaNova ? "nova" : ""}">
      <strong>${c.nome}</strong>
      <span>${c.raridade} · D${c.dado}</span>
      <span class="simbolos">${c.hieroglifos.map(hieroglifo).join("")}</span>
      <span class="valor">${c.valor} moedas</span>
      ${c.id === partida.cartaNova ? `<span class="selo">nova</span>` : ""}
    </li>`;
}

function abrirMao() {
  const jogador = jogadorDaVez(partida);
  const cartas = [...jogador.mao].sort((a, b) => b.valor - a.valor || a.nome.localeCompare(b.nome));
  elMao.innerHTML = `
    <h2 id="mao-titulo">Mão: ${jogador.nome}</h2>
    <p>${cartas.length ? `Total: <strong>${totalDeOuro(jogador)} moedas</strong>` : "Você ainda não tem tesouros."}</p>
    <ul class="cartas">${cartas.map(carta).join("")}</ul>
    <form method="dialog"><button class="principal">Esconder mão</button></form>`;
  elMao.showModal();
}

// Ao fechar, apaga o conteúdo para as cartas não ficarem na página.
elMao.addEventListener("close", () => { elMao.innerHTML = ""; });

function atualizar() {
  elPainel.innerHTML = partida ? painelDaPartida() : painelInicial();
  desenharDestaques();
  if (partida && !animando) posicionarPeoes(partida.jogadores.map((j) => j.posicao));
}

// ---------- Ações ----------

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function moverPeao(destino) {
  const indice = partida.vez;
  const posicoes = partida.jogadores.map((j) => j.posicao);
  if (!mover(partida, destino)) return;

  animando = true;
  atualizar();
  const sentido = Math.sign(destino - posicoes[indice]);
  while (posicoes[indice] !== destino) {
    posicoes[indice] += sentido;
    posicionarPeoes(posicoes);
    await esperar(PASSO_MS);
  }
  animando = false;
  atualizar();
}

function explorarTumba(id) {
  if (explorar(partida, id)) desenharTumbas(partida.tumbas);
}

const ACOES = {
  escolher(valor) {
    numeroEscolhido = valor;
    desenharTumbas(montarTumbas(valor));
  },
  comecar() {
    partida = novaPartida(numeroEscolhido);
    desenharTumbas(partida.tumbas);
    criarPeoes();
  },
  lancar() { lancarMovimento(partida); },
  parar() { ficarParado(partida); },
  explorar() { explorarTumba(tumbasAoAlcance(partida)[0].id); },
  verMao() { abrirMao(); },
  encerrar() { encerrarTurno(partida); },
  reiniciar() {
    if (!confirm("Encerrar esta partida e começar outra?")) return;
    partida = null;
    desenharTumbas(montarTumbas(numeroEscolhido));
    criarPeoes();
  },
};

elPainel.addEventListener("click", (evento) => {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao || animando) return;
  const { acao, valor } = botao.dataset;
  if (acao === "mover") {
    moverPeao(Number(valor));
    return;
  }
  ACOES[acao](Number(valor));
  atualizar();
});

elTabuleiro.addEventListener("click", (evento) => {
  const casa = evento.target.closest("[data-destino]");
  if (casa && !animando) moverPeao(Number(casa.dataset.destino));

  const tumba = evento.target.closest("[data-tumba]");
  if (tumba && !animando) {
    explorarTumba(tumba.dataset.tumba);
    atualizar();
  }
});

// ---------- Início ----------

desenharTabuleiro();
desenharTumbas(montarTumbas(numeroEscolhido));
atualizar();