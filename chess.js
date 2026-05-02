// ================= SONIDOS =================
class SoundManager {
    constructor() {
        this.sounds = {
            move: new Audio('sounds/move.mp3'),
            check: new Audio('sounds/check.mp3'),
            checkmate: new Audio('sounds/checkmate.mp3'),
            start: new Audio('sounds/start.mp3')
        };

        // Configurar volumen
        Object.values(this.sounds).forEach(sound => {
            sound.volume = 0.3;
        });
    }

    play(soundName) {
        if (this.sounds[soundName]) {
            this.sounds[soundName].currentTime = 0;
            this.sounds[soundName].play().catch(err => console.log('Error reproduciendo sonido:', err));
        }
    }
}

const soundManager = new SoundManager();



// ================= PIEZAS =================
class Piece {
    constructor(color, symbol) {
        this.color = color;
        this.symbol = symbol;
    }

    isEnemy(p) {
        return p && p.color !== this.color;
    }

    clone() {
        return new this.constructor(this.color, this.symbol);
    }

    getMoves() { return []; }
}

// ---------- PEÓN ----------
class Pawn extends Piece {
    getMoves(x, y, board) {
        let moves = [];
        let dir = this.color === 'white' ? -1 : 1;
        let startRow = this.color === 'white' ? 6 : 1;

        // 1 paso adelante
        if (inBounds(x + dir, y) && !board[x + dir][y]) {
            moves.push({ x: x + dir, y });

            // 2 pasos SOLO si está en posición inicial
            if (x === startRow && !board[x + 2 * dir][y]) {
                moves.push({ x: x + 2 * dir, y });
            }
        }

        // capturas diagonales
        if (this.isEnemy(board[x + dir]?.[y + 1])) {
            moves.push({ x: x + dir, y: y + 1 });
        }

        if (this.isEnemy(board[x + dir]?.[y - 1])) {
            moves.push({ x: x + dir, y: y - 1 });
        }

        return moves;
    }
}

// ---------- TORRE ----------
class Rook extends Piece {
    getMoves(x, y, board) {
        return linearMoves(this, x, y, board, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    }
}

// ---------- ALFIL ----------
class Bishop extends Piece {
    getMoves(x, y, board) {
        return linearMoves(this, x, y, board, [[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    }
}

// ---------- REINA ----------
class Queen extends Piece {
    getMoves(x, y, board) {
        return linearMoves(this, x, y, board, [
            [1, 0], [-1, 0], [0, 1], [0, -1],
            [1, 1], [1, -1], [-1, 1], [-1, -1]
        ]);
    }
}

// ---------- CABALLO ----------
class Knight extends Piece {
    getMoves(x, y, board) {
        const deltas = [
            [2, 1], [2, -1], [-2, 1], [-2, -1],
            [1, 2], [1, -2], [-1, 2], [-1, -2]
        ];

        return deltas
            .map(d => ({ x: x + d[0], y: y + d[1] }))
            .filter(p =>
                inBounds(p.x, p.y) &&
                (!board[p.x][p.y] || this.isEnemy(board[p.x][p.y]))
            );
    }
}

// ---------- REY ----------
class King extends Piece {
    getMoves(x, y, board) {
        let moves = [];

        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (dx || dy) {
                    let nx = x + dx, ny = y + dy;
                    if (inBounds(nx, ny) &&
                        (!board[nx][ny] || this.isEnemy(board[nx][ny]))) {
                        moves.push({ x: nx, y: ny });
                    }
                }
            }
        }

        return moves;
    }
}

// ================= HELPERS =================
function inBounds(x, y) {
    return x >= 0 && x < 8 && y >= 0 && y < 8;
}

function linearMoves(piece, x, y, board, dirs) {
    let moves = [];

    for (let d of dirs) {
        let nx = x + d[0];
        let ny = y + d[1];

        while (inBounds(nx, ny)) {
            if (!board[nx][ny]) {
                moves.push({ x: nx, y: ny });
            } else {
                if (piece.isEnemy(board[nx][ny]))
                    moves.push({ x: nx, y: ny });
                break;
            }
            nx += d[0];
            ny += d[1];
        }
    }

    return moves;
}

// ================= GAME =================
class ChessGame {

    constructor() {
        this.board = Array(8).fill(null).map(() => Array(8).fill(null));
        this.turn = 'white';
        this.selected = null;
        this.playerColor = null;
        this.gameStarted = false;

        showStartPopup((color) => {
            this.playerColor = color;
            this.gameStarted = true;
            soundManager.play('start');
            this.init();
            this.render();
            showTurnPopup(this.turn);
        });
    }

    // ---------- CLON CORRECTO ----------
    cloneBoard(board) {
        return board.map(row =>
            row.map(p => p ? p.clone() : null)
        );
    }

    // ---------- INIT ----------
    init() {
        for (let i = 0; i < 8; i++) {
            this.board[1][i] = new Pawn('black', '♟');
            this.board[6][i] = new Pawn('white', '♙');
        }

        this.board[0][0] = new Rook('black', '♜');
        this.board[0][7] = new Rook('black', '♜');
        this.board[7][0] = new Rook('white', '♖');
        this.board[7][7] = new Rook('white', '♖');

        this.board[0][1] = new Knight('black', '♞');
        this.board[0][6] = new Knight('black', '♞');
        this.board[7][1] = new Knight('white', '♘');
        this.board[7][6] = new Knight('white', '♘');

        this.board[0][2] = new Bishop('black', '♝');
        this.board[0][5] = new Bishop('black', '♝');
        this.board[7][2] = new Bishop('white', '♗');
        this.board[7][5] = new Bishop('white', '♗');

        this.board[0][3] = new Queen('black', '♛');
        this.board[7][3] = new Queen('white', '♕');

        this.board[0][4] = new King('black', '♚');
        this.board[7][4] = new King('white', '♔');
    }

    // ---------- JAQUE ----------
    isCheck(color, board) {
        let king;

        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                let p = board[i][j];
                if (p instanceof King && p.color === color) {
                    king = { x: i, y: j };
                }
            }
        }

        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                let p = board[i][j];
                if (p && p.color !== color) {
                    let moves = p.getMoves(i, j, board);
                    if (moves.some(m => m.x === king.x && m.y === king.y))
                        return true;
                }
            }
        }

        return false;
    }

    // ---------- MOVIMIENTOS LEGALES ----------
    getLegalMoves(x, y) {
        let piece = this.board[x][y];
        let moves = piece.getMoves(x, y, this.board);

        return moves.filter(m => {
            let clone = this.cloneBoard(this.board);

            clone[m.x][m.y] = clone[x][y];
            clone[x][y] = null;

            return !this.isCheck(piece.color, clone);
        });
    }

    // ---------- JAQUE MATE ----------
    isCheckmate(color) {
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                let p = this.board[i][j];
                if (p && p.color === color) {
                    if (this.getLegalMoves(i, j).length > 0)
                        return false;
                }
            }
        }
        return this.isCheck(color, this.board);
    }

    // ---------- CLICK ----------
    click(x, y) {
        if (!this.gameStarted) return;

        let piece = this.board[x][y];

        if (this.selected) {
            let moves = this.getLegalMoves(this.selected.x, this.selected.y);

            if (moves.some(m => m.x === x && m.y === y)) {
                this.board[x][y] = this.board[this.selected.x][this.selected.y];
                this.board[this.selected.x][this.selected.y] = null;

                this.turn = this.turn === 'white' ? 'black' : 'white';

                // Reproducir sonido de movimiento
                soundManager.play('move');

                // Verificar jaque mate primero
                if (this.isCheckmate(this.turn)) {
                    soundManager.play('checkmate');
                    showCheckmatePop(this.turn);
                } else if (this.isCheck(this.turn, this.board)) {
                    soundManager.play('check');
                    showTurnPopup(this.turn, true);
                } else {
                    showTurnPopup(this.turn, false);
                }
            }

            this.selected = null;

        } else if (piece && piece.color === this.turn) {
            this.selected = { x, y };
        }

        this.render();
    }

    // ---------- ENCONTRAR ATACANTES AL REY ----------
    findCheckAttackers(color, board) {
        let king;
        let attackers = [];

        // Encontrar el rey
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                let p = board[i][j];
                if (p instanceof King && p.color === color) {
                    king = { x: i, y: j };
                }
            }
        }

        // Encontrar qué piezas atacan al rey
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                let p = board[i][j];
                if (p && p.color !== color) {
                    let moves = p.getMoves(i, j, board);
                    if (moves.some(m => m.x === king.x && m.y === king.y)) {
                        attackers.push({ x: i, y: j, path: this.getPathToKing(i, j, king.x, king.y, board) });
                    }
                }
            }
        }

        return attackers;
    }

    // ---------- OBTENER CAMINO DEL ATACANTE AL REY ----------
    getPathToKing(fromX, fromY, kingX, kingY, board) {
        let path = [];
        let piece = board[fromX][fromY];

        // Para caballos, solo devuelve el atacante
        if (piece instanceof Knight) {
            return [{ x: fromX, y: fromY }];
        }

        // Para piezas lineales, devuelve todas las casillas del camino
        let dx = Math.sign(kingX - fromX);
        let dy = Math.sign(kingY - fromY);

        let x = fromX, y = fromY;
        while (x !== kingX || y !== kingY) {
            path.push({ x, y });
            x += dx;
            y += dy;
        }
        path.push({ x: kingX, y: kingY });

        return path;
    }

    // ---------- RENDER ----------
    render() {
        const boardDiv = document.getElementById('board');
        const status = document.getElementById('status');

        boardDiv.innerHTML = '';

        let check = this.isCheck(this.turn, this.board);
        let mate = this.isCheckmate(this.turn);
        let attackers = check ? this.findCheckAttackers(this.turn, this.board) : [];

        status.innerText =
            mate ? `JAQUE MATE - ${this.turn}` :
                check ? `JAQUE - ${this.turn}` :
                    `Turno: ${this.turn}`;

        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {

                let sq = document.createElement('div');
                sq.className = `square ${(i + j) % 2 ? 'black' : 'white'}`;

                let p = this.board[i][j];

                // ================= PIEZA =================
                if (p) {
                    sq.innerHTML = `<span>${p.symbol}</span>`;
                    sq.classList.add(p.color === 'white' ? 'white-piece' : 'black-piece');
                }

                // ================= JAQUE - RESALTAR CAMINO =================
                if (check) {
                    for (let attacker of attackers) {
                        if (attacker.path.some(pos => pos.x === i && pos.y === j)) {
                            sq.classList.add('check-path');
                        }
                    }
                }

                // ================= SELECCIÓN =================
                if (this.selected?.x === i && this.selected?.y === j) {
                    sq.classList.add('selected');
                }

                // ================= MOVIMIENTOS =================
                if (this.selected) {
                    let moves = this.getLegalMoves(this.selected.x, this.selected.y);

                    let move = moves.find(m => m.x === i && m.y === j);

                    if (move) {
                        let target = this.board[i][j];
                        let selectedPiece = this.board[this.selected.x][this.selected.y];

                        if (target && target.color !== selectedPiece.color) {
                            sq.classList.add('capture');
                        } else {
                            sq.classList.add('highlight');
                        }

                    }

                }

                // ================= EVENTO =================
                sq.onclick = () => this.click(i, j);

                boardDiv.appendChild(sq);
            }
        }

    }

}

// ================= START =================
new ChessGame();

function showStartPopup(callback) {
    const overlay = document.createElement('div');
    overlay.id = 'start-popup';
    overlay.className = 'start-popup';

    overlay.innerHTML = `
        <div class="popup-box start-box">
            <h1>AJEDREZ POO</h1>
            <p>Elige tu color</p>
            <div class="color-buttons">
                <button id="white-btn" class="color-btn white-btn">
                    <span class="icon">♔</span>
                    BLANCAS
                </button>
                <button id="black-btn" class="color-btn black-btn">
                    <span class="icon">♚</span>
                    NEGRAS
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    setTimeout(() => overlay.classList.add('show'), 10);

    document.getElementById('white-btn').addEventListener('click', () => {
        overlay.remove();
        callback('white');
    });

    document.getElementById('black-btn').addEventListener('click', () => {
        overlay.remove();
        callback('black');
    });
}

function showTurnPopup(turn, isCheck = false) {
    let old = document.getElementById('turn-popup');
    if (old) old.remove();

    const isWhite = turn === 'white';

    const overlay = document.createElement('div');
    overlay.id = 'turn-popup';
    overlay.className = isCheck ? 'check-warning' : '';

    overlay.innerHTML = `
        <div class="popup-box ${turn} ${isCheck ? 'in-check' : ''}">
            <span class="icon">${isWhite ? '♔' : '♚'}</span>
            ${isCheck ? '¡JAQUE!' : `Turno de ${isWhite ? 'BLANCAS' : 'NEGRAS'}`}
        </div>
    `;

    document.body.appendChild(overlay);

    setTimeout(() => overlay.classList.add('show'), 10);

    setTimeout(() => {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }, isCheck ? 2500 : 1500);
}

function showCheckmatePop(losingColor) {
    let old = document.getElementById('turn-popup');
    if (old) old.remove();

    const isWhite = losingColor === 'white';
    const winner = isWhite ? 'NEGRAS' : 'BLANCAS';

    const overlay = document.createElement('div');
    overlay.id = 'turn-popup';
    overlay.className = 'checkmate-warning';

    overlay.innerHTML = `
        <div class="popup-box checkmate">
            <div class="checkmate-content">
                <h1>¡JAQUE MATE!</h1>
                <p>Ganaron las <strong>${winner}</strong></p>
                <button id="restart-btn" class="restart-btn">Reiniciar Juego</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    setTimeout(() => overlay.classList.add('show'), 10);

    document.getElementById('restart-btn').addEventListener('click', () => {
        location.reload();
    });
}
