// Game State
let players = [];
let currentPlayerIndex = 0;
let isAnimating = false;
let playerCount = 2; // Default

// Configuration
const BOARD_SIZE = 10;
const TOTAL_CELLS = 100;
const COLORS = ['#FF00CC', '#33CCFF', '#00FF99', '#FFFF00'];
const PLAYER_NAMES = ['Player 1', 'Player 2', 'Player 3', 'Player 4'];

// Snakes and Ladders Mapping (Start -> End)
// Ladders: Go UP (Start < End)
// Snakes: Go DOWN (Start > End)
const JUMPS = {
    // Ladders
    4: 14,
    9: 31,
    20: 38,
    28: 84,
    40: 59,
    51: 67,
    63: 81,
    71: 91,
    // Snakes
    17: 7,
    54: 34,
    62: 19,
    64: 60,
    87: 24,
    93: 73,
    95: 75,
    99: 78
};

// DOM Elements
const boardGrid = document.getElementById('boardGrid');
const boardSvg = document.getElementById('boardSvg');
const startModal = document.getElementById('startModal');
const winnerModal = document.getElementById('winnerModal');
const winnerText = document.getElementById('winnerText');
const startGameBtn = document.getElementById('startGameBtn');
const diceElement = document.getElementById('dice');
const diceResultElement = document.getElementById('diceResult');
const playersList = document.getElementById('playersList');
const turnIndicator = document.getElementById('turnIndicator');
const tokensContainer = document.getElementById('tokensContainer');
const gameLog = document.getElementById('gameLog');

// Init
function init() {
    generateBoard();
    drawJumps();
}

// Player Selection
function selectPlayerCount(count) {
    playerCount = count;
    document.querySelectorAll('.p-btn').forEach(btn => btn.classList.remove('selected'));
    event.target.classList.add('selected');
    startGameBtn.disabled = false;
    startGameBtn.style.opacity = '1';
}

function startGame() {
    players = [];
    tokensContainer.innerHTML = '';

    for (let i = 0; i < playerCount; i++) {
        players.push({
            id: i,
            name: PLAYER_NAMES[i],
            position: 1,
            color: COLORS[i]
        });
        createPlayerToken(i);
    }

    currentPlayerIndex = 0;
    updateUI();
    log("Game started! " + players[0].name + "'s turn.");

    startModal.classList.add('hidden');
    winnerModal.classList.add('hidden');
}

function createPlayerToken(index) {
    const token = document.createElement('div');
    token.className = 'token';
    token.style.backgroundColor = COLORS[index];
    token.id = `token-${index}`;
    tokensContainer.appendChild(token);
    updateTokenPosition(index);
}

// Board Generation
function generateBoard() {
    boardGrid.innerHTML = '';
    let cellCounter = 100;

    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';

            // Calculate number based on zigzag pattern
            let number;
            if (row % 2 === 0) { // Even row (0, 2, 4...) -> Left to Right (descending numbers in grid logic)
                // Actually grid row 0 is top. Top row is 100-91.
                // Row 0: 100, 99, 98...
                number = cellCounter - col;
            } else {
                // Row 1: 81, 82... 90
                // Start of this row is (cellCounter - 10) + 1 = cellCounter - 9
                // But wait, easier ref:
                // Global counter strategy
                // Let's rely on coordinate logic for numbers
                // Just numbering them visually for now
                // Actually, let's just calc it properly
                number = getCellNumber(row, col);
            }

            cell.innerText = number;
            cell.dataset.number = number;
            boardGrid.appendChild(cell);
        }
        cellCounter -= 10;
    }
}

// Helper to map Grid Row/Col to Board Number (1-100)
// Row 0 is top.
function getCellNumber(row, col) {
    // Rows 0-9. 
    // Row 9 is bottom (1-10).
    const isEvenRowFromBottom = (9 - row) % 2 === 0; // Row 9 is "row 0" from bottom (even), Row 8 is odd...
    // Actually, simpler:
    // Row 9 (bottom): 1 to 10. Left to right.
    // Row 8: 20 to 11. Right to left.
    // Row 7: 21 to 30. Left to right.

    let startNum;
    if (row % 2 !== 0) { // Odd row indices (1, 3, 5... from top) are 81-90, 61-70... -> Increasing L->R
        // Wait, my manual trace:
        // R0: 100-91 (L-R) NO. 
        // Snake board usually:
        // 100 99 98 ... 91  (Left to Right? Or Right to Left?)
        // Usually starts 1 at bottom left.
        // So R9 C0 is 1. R9 C1 is 2.
        // R8 C9 is 11. R8 C8 is 12 (ZigZag).
        // Correct.

        const rowFromBottom = 9 - row; // 0 to 9
        const rangeStart = rowFromBottom * 10 + 1; // 1, 11, 21...

        if (rowFromBottom % 2 === 0) {
            // L -> R
            return rangeStart + col;
        } else {
            // R -> L
            // rangeStart is e.g. 11. End is 20.
            // col 0 should be 20. col 9 should be 11.
            return (rangeStart + 9) - col;
        }
    } else {
        // Even indices from top (0, 2...)
        // Corresponds to Odd From Bottom (9, 7...) if 9 is even... wait.
        // 9 is rowFromBottom=0 (Even).
        // 8 is rowFromBottom=1 (Odd).
        // So Row 0 (Top) is rowFromBottom=9 (Odd).
        // Odd from bottom means R -> L.
        // Wait, 100 is usually top left.
        // If 1 is bottom left.
        // 1..10 (L-R)
        // 11..20 (R-L)
        // ...
        // 91..100 (R-L) ? 
        // Let's trace: 0=Even(L-R), 1=Odd(R-L), 2=L-R ... 9=R-L?
        // 10 rows. 0 to 9.
        // Row 0 (bottom): L-R.
        // Row 9 (top): R-L. -> 100 99 ... 91.
        // Yes.

        const rowFromBottom = 9 - row;
        const rangeStart = rowFromBottom * 10 + 1;

        if (rowFromBottom % 2 === 0) {
            return rangeStart + col;
        } else {
            return (rangeStart + 9) - col;
        }
    }
}

// Drawing Snakes and Ladders
function drawJumps() {
    boardSvg.innerHTML = '';

    for (const [start, end] of Object.entries(JUMPS)) {
        const startPos = getCellCenter(parseInt(start));
        const endPos = getCellCenter(end);

        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", startPos.x);
        line.setAttribute("y1", startPos.y);
        line.setAttribute("x2", endPos.x);
        line.setAttribute("y2", endPos.y);

        if (parseInt(start) < end) {
            line.classList.add('ladder-line');
        } else {
            line.classList.add('snake-line');
        }

        boardSvg.appendChild(line);
    }
}

function getCellCenter(number) {
    // Find the cell in grid
    // We generated cells with dataset.number
    // But searching DOM is slow? It's fine for setup.
    // Or invert getCellNumber logic.
    // Easier to just find element since we need relative coords.

    // Actually, we need coords relative to board container
    // We can calculate row/col from number.
    const rowFromBottom = Math.floor((number - 1) / 10);
    const row = 9 - rowFromBottom;

    let col;
    if (rowFromBottom % 2 === 0) {
        // L -> R
        col = (number - 1) % 10;
    } else {
        // R -> L
        col = 9 - ((number - 1) % 10);
    }

    // Cell size percentage is 10%. Center is 5% + col*10%.
    const xPct = (col * 10) + 5;
    const yPct = (row * 10) + 5;

    return { x: xPct + "%", y: yPct + "%" };
}

function updateTokenPosition(playerIndex) {
    const player = players[playerIndex];
    if (!player) return;

    const token = document.getElementById(`token-${playerIndex}`);
    const coords = getCellCenter(player.position);

    token.style.left = coords.x;
    token.style.top = coords.y;
}

// Game Logic
function rollDice() {
    if (isAnimating || players.length === 0) return;
    isAnimating = true;

    const dice = document.getElementById('dice');
    dice.classList.add('rolling');
    dice.innerText = '🎲';

    setTimeout(() => {
        const roll = Math.floor(Math.random() * 6) + 1;
        dice.classList.remove('rolling');
        dice.innerText = roll;
        diceResultElement.innerText = roll;
        diceResultElement.style.display = 'block';

        log(`${players[currentPlayerIndex].name} rolled a ${roll}`);

        movePlayer(roll);
    }, 500 + Math.random() * 200);
}

function movePlayer(steps) {
    const player = players[currentPlayerIndex];
    let currentPos = player.position;
    const targetPos = currentPos + steps;

    if (targetPos > 100) {
        log("Need exact number to finish!");
        isAnimating = false;
        nextTurn();
        return;
    }

    // Animate step by step
    let stepCount = 0;
    const interval = setInterval(() => {
        if (stepCount < steps) {
            player.position++;
            updateTokenPosition(currentPlayerIndex);
            stepCount++;
        } else {
            clearInterval(interval);
            checkJumpAndWin();
        }
    }, 200); // 200ms per step
}

function checkJumpAndWin() {
    const player = players[currentPlayerIndex];
    const pos = player.position;

    if (pos === 100) {
        gameWon();
        return;
    }

    if (JUMPS[pos]) {
        const dest = JUMPS[pos];
        const isSnake = dest < pos;

        log(isSnake ? "Oh no! A snake!" : "Yay! A ladder!");

        setTimeout(() => {
            player.position = dest;
            updateTokenPosition(currentPlayerIndex);
            isAnimating = false;
            nextTurn();
        }, 500); // Pause before jump
    } else {
        isAnimating = false;
        nextTurn();
    }
}

function nextTurn() {
    currentPlayerIndex = (currentPlayerIndex + 1) % playerCount;
    updateUI();
}

function updateUI() {
    turnIndicator.innerText = players[currentPlayerIndex].name;
    turnIndicator.style.color = players[currentPlayerIndex].color;

    playersList.innerHTML = '';
    players.forEach((p, idx) => {
        const div = document.createElement('div');
        div.className = `player-card ${idx === currentPlayerIndex ? 'active' : ''}`;
        div.innerHTML = `
            <div style="font-weight: bold; color: ${p.color}">${p.name}</div>
            <div>Pos: ${p.position}</div>
        `;
        playersList.appendChild(div);
    });
}

function log(msg) {
    const div = document.createElement('div');
    div.innerText = msg;
    div.style.marginBottom = '5px';
    gameLog.prepend(div);
    if (gameLog.children.length > 20) gameLog.lastChild.remove();
}

function gameWon() {
    const player = players[currentPlayerIndex];
    winnerText.innerText = `${player.name} Wins!`;
    winnerModal.classList.remove('hidden');
    // Sound effect could go here
    log(`WINNER: ${player.name}`);
}

function resetGame() {
    startModal.classList.remove('hidden');
    winnerModal.classList.add('hidden');
    diceElement.innerText = '🎲';
    diceResultElement.style.display = 'none';
}

// Start
init();
