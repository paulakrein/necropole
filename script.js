// script.js: tela do jogo (tabuleiro, peões e painel)

const CASA = 60;      // lado de cada casa
const MOLDURA = 50;   // largura da moldura
const LADO = MAPA.length * CASA;
const TOTAL = LADO + 2 * MOLDURA;
const PASSO_MS = 180; // duração de cada passo do peão

const elTabuleiro = document.getElementById("tabuleiro");
const elPainel = document.getElementById("painel");
const elJanela = document.getElementById("janela");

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
      ${cantos}${casas}
      <g id="camada-altares"></g>
      ${paredes}
      <rect class="borda" x="${a}" y="${a}" width="${LADO}" height="${LADO}"/>
      <g id="camada-tumbas"></g>
      <g id="camada-destaques"></g>
      <g id="camada-peoes"></g>
    </svg>`;
}

// ---------- Camadas que mudam durante a partida ----------

// Antes da partida os altares mostram uma espiral; depois, o deus sorteado.
function desenharAltares() {
  const altares = partida ? partida.altares : montarAltares();
  document.getElementById("camada-altares").innerHTML = [...altares.values()].map((altar) => {
    const lugar = `transform="translate(${canto(altar.coluna)} ${canto(altar.linha)})"`;
    if (!partida) return `<g class="altar" ${lugar}><path d="${ESPIRAL}"/></g>`;
    const [a, b] = altar.deus.hieroglifos;
    return `
      <g class="altar-deus" data-altar="${altar.id}" ${lugar}>
        <rect width="${CASA}" height="${CASA}"/>
        <g class="desenho" transform="translate(4 7) scale(1.05)">${DESENHOS[a]}</g>
        <g class="desenho" transform="translate(31 7) scale(1.05)">${DESENHOS[b]}</g>
        <text x="30" y="49">${altar.deus.nome}</text>
      </g>`;
  }).join("");
}

function desenharTumbas(tumbas) {
  document.getElementById("camada-tumbas").innerHTML = [...tumbas.values()].map((t) => {
    const triangulo = t.forma === "triangulo";
    const x = canto(t.coluna) + 30 + (triangulo ? t.ladoC * 13 : 0);
    const y = canto(t.linha) + 31 + (triangulo ? t.ladoL * 13 : 0);
    return `<text class="marcador ${t.forma}" x="${x}" y="${y}">?</text>`;
  }).join("");
}

// Contorno do que está ao alcance. O clique em um altar passa para a camada de baixo.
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
    </g>`).join("") + (partida && CONFIG.mumiaAtiva ? `
    <g class="peao mumia" id="mumia">
      <path d="M0 -13L13 0L0 13L-13 0Z"/><text y="1">M</text>
    </g>` : "");
}

// A múmia fica no meio da casa; os jogadores, nos cantos.
function posicionarMumia(posicao) {
  const mumia = document.getElementById("mumia");
  if (!mumia) return;
  const [l, c] = TRAJETO[posicao];
  mumia.style.transform = `translate(${canto(c) + 30}px, ${canto(l) + 30}px)`;
  mumia.classList.toggle("andando", animando);
}

// Cada peão tem um canto próprio dentro da casa, para nunca ficarem sobrepostos.
function posicionarPeoes(posicoes) {
  posicoes.forEach((posicao, i) => {
    const [l, c] = TRAJETO[posicao];
    const x = canto(c) + (i % 2 === 0 ? 16 : 44);
    const y = canto(l) + (i < 2 ? 16 : 44);
    const peao = document.getElementById(`peao-${i}`);
    peao.style.transform = `translate(${x}px, ${y}px)`;
    peao.classList.toggle("preso", partida.jogadores[i].preso > 0);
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
    <p>Tumbas em jogo: ${montarTumbas().size}</p>
    <p>Para vencer, seja o primeiro a fugir por uma escada com as ${CONFIG.pedrasPorSenha} pedras da senha dela e ${CONFIG.ouroParaFugir} moedas em tesouros.</p>
    <button class="principal" data-acao="comecar">Começar</button>`;
}

function acoesDaFase() {
  if (animando) return "";
  if (partida.fase === "doar") {
    return `<button class="principal" data-acao="abrirDoacao">${partida.doadores[0].nome}: escolher item</button>`;
  }
  const { posicao } = jogadorDaVez(partida);
  const parar = podeFicarParado(partida)
    ? `<button data-acao="parar">Ficar parado</button>` : "";

  if (partida.fase === "dado") {
    return `<button class="principal" data-acao="lancar">Lançar D${CONFIG.dadoMovimento}</button>${parar}`;
  }
  if (partida.fase === "mover") {
    const grupo = (titulo, casas) => (casas.length === 0 ? "" : `
      <div class="passos"><span>${titulo}</span>${casas.map((p) => {
        const passos = Math.abs(p - posicao);
        return `<button data-acao="mover" data-valor="${p}" aria-label="${titulo} ${passos}">${passos}</button>`;
      }).join("")}</div>`);
    const casas = destinos(partida);
    return grupo("Avançar", casas.filter((p) => p > posicao))
      + grupo("Recuar", casas.filter((p) => p < posicao).reverse())
      + parar;
  }
  if (partida.fase === "pedra") {
    return partida.oferenda.deus.hieroglifos
      .map((h) => `<button class="pedra" data-acao="pegarPedra" data-valor="${h}">${hieroglifo(h)}</button>`)
      .join("");
  }
  const opcoes = [];
  if (tumbasAoAlcance(partida).length) {
    opcoes.push(`<button class="principal" data-acao="explorar">Explorar tumba</button>`);
  }
  for (const altar of altaresAoAlcance(partida)) {
    opcoes.push(`<button class="principal" data-acao="abrirAltar" data-valor="${altar.id}">Oferenda a ${altar.deus.nome}</button>`);
  }
  if (opcoes.length) {
    return `${opcoes.join("")}<button data-acao="encerrar">Encerrar turno</button>`;
  }
  return `<button class="principal" data-acao="encerrar">Encerrar turno</button>`;
}

function painelDaVitoria() {
  const vencedor = partida.jogadores[partida.vencedor];
  const { escada, senha } = verSenha(partida);
  return `
    <h2>${vencedor.nome} fugiu da necrópole!</h2>
    <p>${escada.nome}, rodada ${partida.rodada}.</p>
    <p>Saiu com <strong>${totalDeOuro(vencedor)} moedas</strong> em ${vencedor.mao.length} tesouros.</p>
    <p>Senha:</p>
    <p class="simbolos">${senha.map(hieroglifo).join("")}</p>
    <button class="principal" data-acao="reiniciar">Nova partida</button>`;
}

// Efeitos de itens em vigor, visíveis para todos.
function efeitosAtivos(j) {
  const daVez = j === jogadorDaVez(partida);
  const efeitos = [];
  if (j.imune) efeitos.push("imune à múmia nesta rodada");
  if (j.semItens) efeitos.push(daVez ? "sem usar itens neste turno" : "sem usar itens no próximo turno");
  if (daVez && partida.cartasPorTumba > 1) efeitos.push("Kit: dois itens nesta exploração");
  if (daVez && partida.pedrasDobradas) efeitos.push("Colar: duas pedras nesta oferenda");
  if (daVez && partida.dadosDobrados) efeitos.push("Cetro: dobro de dados nesta oferenda");
  return efeitos.map((e) => `<span class="preso-aviso">${e}</span>`).join("");
}

function rodadasPreso({ preso }) {
  return preso === 1 ? "Última rodada." : `Faltam ${preso} rodadas.`;
}

function situacaoDaMumia() {
  const { posicao, sentido, dado } = partida.mumia;
  if (mumiaParalisada(partida)) {
    const faltam = CONFIG.rodadasParalisada - partida.rodada + 1;
    return `paralisada · ${faltam} ${faltam === 1 ? "rodada" : "rodadas"}`;
  }
  if (partida.mumia.amuleto) return `paralisada pelo Amuleto · casa ${posicao}`;
  return `${dado ? `D${CONFIG.dadoDaMumia}: ${dado} · ` : ""}${sentido > 0 ? "indo" : "voltando"} · casa ${posicao}`;
}

function painelDaPartida() {
  const lista = partida.jogadores.map((j, i) => `
    <li class="${i === partida.vez ? "ativo" : ""}">
      <span>${j.nome}</span>
      <span>${j.mao.length} ${j.mao.length === 1 ? "carta" : "cartas"} · casa ${j.posicao}</span>
      <span class="pedras">${j.pedras.length ? j.pedras.map(hieroglifo).join("") : "sem pedras"}</span>
      ${j.preso > 0 ? `<span class="preso-aviso">${j.presoPor === "item" ? "perde a vez" : "parado pela múmia"} · ${j.preso}</span>` : ""}
      ${efeitosAtivos(j)}
    </li>`).join("");
  return `
    <h2>${jogadorDaVez(partida).nome}</h2>
    <p>Rodada: ${partida.rodada}</p>
    <p aria-live="polite">Dado: <strong>${partida.dado ?? "–"}</strong></p>
    ${partida.fase === "interagir" && !animando ? `<p>Ao alcance: ${resumoDoAlcance()}</p>` : ""}
    ${partida.fase === "preso" ? `<p><strong>${jogadorDaVez(partida).presoPor === "item" ? "Você perdeu a vez." : "Parado pela múmia."}</strong> ${rodadasPreso(jogadorDaVez(partida))} Você só pode usar um item.</p>` : ""}
    ${partida.fase === "doar" ? `<p><strong>Néctar.</strong> Passe a tela para ${partida.doadores[0].nome}, que vai dar um item a ${jogadorDaVez(partida).nome}.</p>` : ""}
    ${partida.fase === "pedra" ? `<p><strong>Oferenda aceita!</strong> ${partida.oferenda.pedras > 1 ? `Escolha ${partida.oferenda.pedras} pedras, uma de cada vez:` : "Escolha uma pedra:"}</p>` : ""}
    <div class="botoes">${acoesDaFase()}</div>
    ${partida.fase === "doar" ? "" : `<button class="largo" data-acao="verMao" ${animando ? "disabled" : ""}>Ver mão e usar item${partida.cartasNovas.length ? " (carta nova)" : ""}</button>`}
    ${partida.mapa && partida.fase !== "doar" ? `<button class="largo" data-acao="verMapa">Rever senha do Mapa (secreta)</button>` : ""}
    ${escadaEmFrente(partida) && partida.fase !== "doar" && !animando ? `<button class="largo" data-acao="verSenha">Ver senha da escada (secreta)</button>` : ""}
    <button class="largo" data-acao="verDeuses">Ver deuses</button>
    <p class="aviso" aria-live="polite">${partida.aviso}</p>
    <ul class="jogadores">${lista}${CONFIG.mumiaAtiva ? `<li><span>Múmia</span><span>${situacaoDaMumia()}</span></li>` : ""}</ul>
    <button class="discreto" data-acao="reiniciar">Nova partida</button>`;
}

// ---------- Janela: mão secreta, deuses e oferendas ----------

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

// "rodape" permite acrescentar um botão à carta.
function carta(c, rodape = "") {
  return `
    <li class="carta ${partida.cartasNovas.includes(c.id) ? "nova" : ""}">
      <strong>${c.nome}</strong>
      <span>${c.raridade} · D${c.dado}</span>
      <span class="simbolos">${c.hieroglifos.map(hieroglifo).join("")}</span>
      <span class="valor">${c.valor} moedas</span>
      <span class="efeito">${c.texto}</span>
      ${partida.cartasNovas.includes(c.id) ? `<span class="selo">nova</span>` : ""}
      ${rodape}
    </li>`;
}

const porValor = (a, b) => b.valor - a.valor || a.nome.localeCompare(b.nome);

function mostrarJanela(titulo, conteudoHtml, textoFechar = "Fechar") {
  elJanela.innerHTML = `
    <h2 id="janela-titulo">${titulo}</h2>
    ${conteudoHtml}
    <form method="dialog"><button>${textoFechar}</button></form>`;
  if (!elJanela.open) elJanela.showModal();
  elJanela.scrollTop = 0; // o navegador rola até o primeiro botão
}

function abrirMao() {
  const jogador = jogadorDaVez(partida);
  const cartas = [...jogador.mao].sort(porValor);
  mostrarJanela(`Mão: ${jogador.nome}`, `
    <p>${cartas.length ? `Total: <strong>${totalDeOuro(jogador)} moedas</strong>` : "Você ainda não tem tesouros."}</p>
    <ul class="cartas mao">${cartas.map((c) => carta(c, botaoUsar(c))).join("")}</ul>`, "Esconder mão");
}

function botaoUsar(c) {
  const impedimento = impedimentoDoItem(partida, c);
  return impedimento
    ? `<span class="impedimento">${impedimento}</span>`
    : `<button class="principal" data-usar="${c.id}">Usar e descartar</button>`;
}

// Itens com escolha (alvo, pedra ou troca) abrem uma segunda tela.
function abrirItem(id) {
  const item = jogadorDaVez(partida).mao.find((c) => c.id === id);
  const opcoes = opcoesDoItem(partida, item);
  if (!opcoes) {
    confirmarItem(id);
    return;
  }
  mostrarJanela(`Usar ${item.nome}`, `
    <p>${item.texto}</p>
    <div class="botoes">${opcoes.map((o, i) => `<button data-item="${id}" data-opcao="${i}">${o.texto}</button>`).join("")}</div>`,
  "Cancelar");
}

function confirmarItem(id, opcao) {
  const mapaAntes = partida.mapa;
  if (!usarItem(partida, id, opcao)) return;
  if (partida.mapa !== mapaAntes) abrirMapa();
  else elJanela.close();
  atualizar();
}

// Senha vista com o Mapa. Pode ser reaberta até o fim do turno.
function abrirMapa() {
  const { pedras } = jogadorDaVez(partida);
  mostrarJanela(partida.mapa.nome, `
    ${cartasDaSenha(partida.senhas.get(partida.mapa.id), pedras)}
    <p>Memorize: você só pode rever esta senha até o fim do turno.</p>`, "Esconder senha");
}

function cartasDaSenha(senha, pedras) {
  return `<ul class="cartas senha">${senha.map((h) => `
      <li class="carta">${hieroglifo(h)}<span>${pedras.includes(h) ? "✓ você tem" : "falta"}</span></li>`).join("")}</ul>`;
}

// Néctar: o adversário vê a própria mão e escolhe o item que vai dar.
function abrirDoacao() {
  const [doador] = partida.doadores;
  const botao = (c) => `<button class="principal" data-doar="${c.id}">Dar este item</button>`;
  mostrarJanela(`${doador.nome}: dê um item a ${jogadorDaVez(partida).nome}`, `
    <ul class="cartas mao">${[...doador.mao].sort(porValor).map((c) => carta(c, botao(c))).join("")}</ul>`, "Esconder mão");
}

function abrirDeuses() {
  const deuses = [...partida.altares.values()].map((a) => a.deus)
    .sort((a, b) => a.nome.localeCompare(b.nome));
  mostrarJanela("Deuses", `
    <ul class="cartas">${deuses.map((d) => `
      <li class="carta">
        <strong>${d.nome}</strong>
        <span class="simbolos">${d.hieroglifos.map(hieroglifo).join("")}</span>
      </li>`).join("")}</ul>`);
}

// Primeiro mostra só o deus (público). As cartas aparecem ao tocar no botão.
function abrirAltar(id) {
  const { deus } = partida.altares.get(id);
  const podeOfertar = altaresAoAlcance(partida).some((altar) => altar.id === id);
  mostrarJanela(`Altar de ${deus.nome}`, `
    <p class="simbolos">${deus.hieroglifos.map(hieroglifo).join("")}</p>
    ${podeOfertar ? `
      <p>Sacrifique um ou mais tesouros com um destes hieróglifos. Ao menos um dos dados precisa ${CONFIG.empateFavoreceJogador ? "igualar ou superar" : "superar"} o D${CONFIG.dadoDoDeus} do deus.</p>
      <p><button class="principal" data-ofertar-em="${id}">Escolher oferenda (mostra suas cartas)</button></p>` : ""}`);
}

function abrirOferenda(id) {
  const { deus } = partida.altares.get(id);
  const cartas = cartasAceitas(partida, deus).sort(porValor);
  const caixa = (c) => `
    <label class="escolha"><input type="checkbox" name="oferta" value="${c.id}"> Oferecer</label>`;
  mostrarJanela(`Oferenda a ${deus.nome}`, `
    <p class="simbolos">${deus.hieroglifos.map(hieroglifo).join("")}</p>
    <p>${cartas.length
      ? "Escolha um ou mais tesouros. Cada um lança o próprio dado, e todos são perdidos mesmo se o deus recusar."
      : "Nenhum tesouro seu tem um destes hieróglifos."}</p>
    <ul class="cartas">${cartas.map((c) => carta(c, caixa(c))).join("")}</ul>
    ${cartas.length ? `<p><button class="principal" data-altar-alvo="${id}" disabled>Escolha um tesouro</button></p>` : ""}`,
  "Cancelar");
}

function abrirSenha() {
  const consulta = verSenha(partida);
  if (!consulta) return;
  const { escada, senha, ouro, cumpre } = consulta;
  const { pedras } = jogadorDaVez(partida);
  const meta = CONFIG.ouroParaFugir;

  let final;
  if (!cumpre) final = "<p>Ainda não dá para fugir por aqui. Memorize a senha: ela só aparece em frente a esta escada.</p>";
  else if (partida.fase === "interagir") final = `<p><button class="principal" data-fugir>Fugir da necrópole</button></p>`;
  else if (partida.fase === "preso") final = "<p>Você tem tudo, mas está paralisado.</p>";
  else if (["fim", "pedra"].includes(partida.fase)) final = "<p>Você tem tudo, mas já interagiu neste turno. Fuja no próximo.</p>";
  else final = "<p>Você tem tudo. Fique parado e depois abra a senha de novo para fugir.</p>";

  mostrarJanela(escada.nome, `
    ${cartasDaSenha(senha, pedras)}
    <p>Moedas: <strong>${ouro}</strong> de ${meta} ${ouro >= meta ? "✓" : ""}</p>
    ${final}`, "Esconder senha");
}

const cartasMarcadas = () =>
  [...elJanela.querySelectorAll('input[name="oferta"]:checked')].map((caixa) => Number(caixa.value));

// Atualiza o botão com a quantidade e a chance das cartas marcadas.
elJanela.addEventListener("change", () => {
  const botao = elJanela.querySelector("[data-altar-alvo]");
  if (!botao) return;
  const ids = cartasMarcadas();
  const dados = jogadorDaVez(partida).mao.filter((c) => ids.includes(c.id)).flatMap((c) => Array(dadosPorCarta(partida)).fill(c.dado));
  botao.disabled = ids.length === 0;
  botao.textContent = ids.length === 0
    ? "Escolha um tesouro"
    : `Oferecer ${ids.length} ${ids.length === 1 ? "tesouro" : "tesouros"} (${Math.round(chanceDaOferenda(dados) * 100)}%)`;
});

elJanela.addEventListener("click", (evento) => {
  if (evento.target.closest("[data-fugir]") && fugir(partida)) {
    elJanela.close();
    atualizar();
    return;
  }

  const doar = evento.target.closest("[data-doar]");
  if (doar && doarItem(partida, Number(doar.dataset.doar))) {
    elJanela.close();
    atualizar();
    return;
  }

  const usar = evento.target.closest("[data-usar]");
  if (usar) return abrirItem(Number(usar.dataset.usar));

  const opcao = evento.target.closest("[data-opcao]");
  if (opcao) return confirmarItem(Number(opcao.dataset.item), Number(opcao.dataset.opcao));

  const abrir = evento.target.closest("[data-ofertar-em]");
  if (abrir) return abrirOferenda(abrir.dataset.ofertarEm);

  const oferecer = evento.target.closest("[data-altar-alvo]");
  if (oferecer && ofertar(partida, oferecer.dataset.altarAlvo, cartasMarcadas())) {
    elJanela.close();
    atualizar();
  }
});

// Ao fechar, apaga o conteúdo para as cartas não ficarem na página.
elJanela.addEventListener("close", () => { elJanela.innerHTML = ""; });

function atualizar() {
  if (!partida) elPainel.innerHTML = painelInicial();
  else if (partida.fase === "vitoria") elPainel.innerHTML = painelDaVitoria();
  else elPainel.innerHTML = painelDaPartida();
  desenharDestaques();
  if (partida && !animando) {
    desenharTumbas(partida.tumbas);
    posicionarPeoes(partida.jogadores.map((j) => j.posicao));
    posicionarMumia(partida.mumia.posicao);
  }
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

async function passarVez() {
  const caminho = encerrarTurno(partida);
  if (caminho.length) {
    animando = true;
    atualizar();
    for (const posicao of caminho) {
      posicionarMumia(posicao);
      await esperar(PASSO_MS * 2);
    }
    animando = false;
  }
  atualizar();
}

const ACOES = {
  escolher(valor) {
    numeroEscolhido = Number(valor);
  },
  comecar() {
    partida = novaPartida(numeroEscolhido);
    desenharAltares();
    desenharTumbas(partida.tumbas);
    criarPeoes();
  },
  lancar() { lancarMovimento(partida); },
  parar() { ficarParado(partida); },
  explorar() { explorar(partida, tumbasAoAlcance(partida)[0].id); },
  verMao() { abrirMao(); },
  verSenha() { abrirSenha(); },
  verMapa() { abrirMapa(); },
  abrirDoacao() { abrirDoacao(); },
  verDeuses() { abrirDeuses(); },
  abrirAltar(id) { abrirAltar(id); },
  pegarPedra(nome) { escolherPedra(partida, nome); },
  reiniciar() {
    if (partida.fase !== "vitoria" && !confirm("Encerrar esta partida e começar outra?")) return;
    partida = null;
    desenharAltares();
    desenharTumbas(montarTumbas());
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
  if (acao === "encerrar") {
    passarVez();
    return;
  }
  ACOES[acao](valor);
  atualizar();
});

elTabuleiro.addEventListener("click", (evento) => {
  const casa = evento.target.closest("[data-destino]");
  if (casa && !animando) moverPeao(Number(casa.dataset.destino));

  const altar = evento.target.closest("[data-altar]");
  if (altar && !animando) abrirAltar(altar.dataset.altar);

  const tumba = evento.target.closest("[data-tumba]");
  if (tumba && !animando) {
    explorar(partida, tumba.dataset.tumba);
    atualizar();
  }
});

// ---------- Início ----------

desenharTabuleiro();
desenharAltares();
desenharTumbas(montarTumbas());
atualizar();