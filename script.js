
function renderGame() {
    document.getElementById("game-panel").innerHTML = `
        <h2>Partida</h2>
        <p>Rodada: ${gameState.round}</p>
    `;
}

renderGame();
