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

// ================= AI - STOCKFISH =================
class ChessAI {
    constructor() {
        this.apiUrl = 'https://stockfish.online/api/s/v2.php';
    }

    async getBestMove(board, turn = 'black', depth = 15) {
        try {
            let fen = this.boardToFEN(board, turn);

            const url = `${this.apiUrl}?fen=${encodeURIComponent(fen)}&depth=${depth}`;

            console.log('URL:', url);

            const response = await fetch(url);
            const data = await response.json();

            console.log('Respuesta API:', data);

            if (data.success && data.bestmove) {
                return this.parseMove(data.bestmove);
            } else {
                console.log('Error API:', data.error);
                return this.getRandomMove(board, turn);
            }
        } catch (error) {
            console.error('Error obteniendo movimiento IA:', error);
            return this.getRandomMove(board, turn);
        }
    }

    boardToFEN(board, turn = 'black') {
        let fen = '';
        let emptyCount = 0;

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                let piece = board[row][col];

                if (!piece) {
                    emptyCount++;
                } else {
                    if (emptyCount > 0) {
                        fen += emptyCount;
                        emptyCount = 0;
                    }
                    fen += this.pieceToFEN(piece);
                }
            }

            if (emptyCount > 0) {
                fen += emptyCount;
                emptyCount = 0;
            }

            if (row < 7) fen += '/';
        }

        // Usar el turno correcto: 'b' para negras, 'w' para blancas
        let turnChar = turn === 'black' ? 'b' : 'w';
        return fen + ` ${turnChar} - - 0 1`;
    }

    pieceToFEN(piece) {
        const map = {
            'Pawn': 'p',
            'Rook': 'r',
            'Knight': 'n',
            'Bishop': 'b',
            'Queen': 'q',
            'King': 'k'
        };

        let symbol = map[piece.constructor.name];
        return piece.color === 'white' ? symbol.toUpperCase() : symbol;
    }

    parseMove(moveStr) {
        // moveStr format: "bestmove d7d5 ponder e2e4"
        // Extraer solo el movimiento "d7d5"
        const move = moveStr.split(' ')[1];

        if (!move || move.length !== 4) {
            console.error('Formato de movimiento inválido:', moveStr);
            return null;
        }

        const fromCol = move.charCodeAt(0) - 97;  // a-h = 0-7
        const fromRow = 8 - parseInt(move[1]);     // 8-1 = 0-7
        const toCol = move.charCodeAt(2) - 97;     // a-h = 0-7
        const toRow = 8 - parseInt(move[3]);       // 8-1 = 0-7

        console.log(`Movimiento parseado: ${move} -> desde (${fromRow},${fromCol}) a (${toRow},${toCol})`);

        return {
            from: { x: fromRow, y: fromCol },
            to: { x: toRow, y: toCol }
        };
    }

    getRandomMove(board, turn = 'black') {
        let possibleMoves = [];

        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                let piece = board[i][j];
                if (piece && piece.color === turn) {
                    let moves = piece.getMoves(i, j, board);
                    moves.forEach(m => {
                        possibleMoves.push({ from: { x: i, y: j }, to: m });
                    });
                }
            }
        }

        return possibleMoves.length > 0 ? possibleMoves[Math.floor(Math.random() * possibleMoves.length)] : null;
    }
}

const chessAI = new ChessAI();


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
        this.gameMode = null; // 'ia' o 'local'
        this.gameStarted = false;
        this.aiThinking = false;
        this.promotionPending = null;

        showStartPopup((options) => {
            this.gameMode = options.mode;
            this.playerColor = options.playerColor;
            this.gameStarted = true;
            soundManager.play('start');
            this.init();
            this.render();
            showTurnPopup(this.turn);

            // Si modo IA y jugador eligió negras, la IA (blancas) comienza
            if (this.gameMode === 'ia' && this.playerColor === 'black') {
                setTimeout(() => this.makeAIMove(), 1000);
            }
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

    // ---------- CORONACIÓN DE PEÓN ----------
    checkPromotion(x, y) {
        let piece = this.board[x][y];

        if (piece instanceof Pawn) {
            // Blancas coronan en fila 0, negras en fila 7
            if ((piece.color === 'white' && x === 0) || (piece.color === 'black' && x === 7)) {
                return true;
            }
        }
        return false;
    }

    promotePawn(x, y, newPieceClass) {
        let pawn = this.board[x][y];
        const symbolMap = {
            'Queen': pawn.color === 'white' ? '♕' : '♛',
            'Rook': pawn.color === 'white' ? '♖' : '♜',
            'Bishop': pawn.color === 'white' ? '♗' : '♝',
            'Knight': pawn.color === 'white' ? '♘' : '♞'
        };

        this.board[x][y] = new newPieceClass(pawn.color, symbolMap[newPieceClass.name]);
    }

    // ---------- MOVIMIENTO IA ----------
    async makeAIMove() {
        // Solo en modo IA
        if (this.gameMode !== 'ia') return;

        let isAITurn = (this.turn === 'white' && this.playerColor === 'black') ||
            (this.turn === 'black' && this.playerColor === 'white');

        if (this.aiThinking || !isAITurn) return;

        this.aiThinking = true;

        // ← AQUÍ: Mostrar spinner
        const spinner = document.getElementById('ai-spinner');
        spinner.classList.remove('hidden');

        console.log('IA pensando... (turno: ' + this.turn + ')');

        try {
            let move = await chessAI.getBestMove(this.board, this.turn);
            console.log('Movimiento IA:', move);

            if (move) {
                let piece = this.board[move.from.x][move.from.y];

                if (piece && piece.color === this.turn) {
                    let legalMoves = this.getLegalMoves(move.from.x, move.from.y);
                    let isLegal = legalMoves.some(m => m.x === move.to.x && m.y === move.to.y);

                    if (isLegal) {
                        this.board[move.to.x][move.to.y] = this.board[move.from.x][move.from.y];
                        this.board[move.from.x][move.from.y] = null;

                        // Coronación automática para la IA
                        if (this.checkPromotion(move.to.x, move.to.y)) {
                            const promotionOptions = [Queen, Rook, Bishop, Knight];
                            const randomPiece = promotionOptions[Math.floor(Math.random() * promotionOptions.length)];
                            this.promotePawn(move.to.x, move.to.y, randomPiece);
                            console.log('IA promovió peón a:', randomPiece.name);
                        }

                        this.turn = this.turn === 'white' ? 'black' : 'white';
                        soundManager.play('move');

                        if (this.isCheckmate(this.turn)) {
                            soundManager.play('checkmate');
                            // ← AQUÍ: Ocultar spinner antes de mostrar checkmate
                            spinner.classList.add('hidden');
                            showCheckmatePop(this.turn);
                        } else if (this.isCheck(this.turn, this.board)) {
                            soundManager.play('check');
                            // ← AQUÍ: Ocultar spinner antes de mostrar check
                            spinner.classList.add('hidden');
                            showTurnPopup(this.turn, true);
                        } else {
                            // ← AQUÍ: Ocultar spinner antes de mostrar turno normal
                            spinner.classList.add('hidden');
                            showTurnPopup(this.turn, false);
                        }

                        this.render();
                    } else {
                        console.log('Movimiento no es legal:', move);
                        // ← AQUÍ: Ocultar spinner si hay error
                        spinner.classList.add('hidden');
                    }
                }
            }
        } catch (error) {
            console.error('Error en movimiento IA:', error);
            // ← AQUÍ: Ocultar spinner si hay excepción
            spinner.classList.add('hidden');
        }

        this.aiThinking = false;
    }

    // ---------- CLICK ----------
    click(x, y) {
        if (!this.gameStarted || this.aiThinking) return;

        // En modo local, permitir siempre
        // En modo IA, solo permitir si es turno del jugador
        if (this.gameMode === 'ia' && this.turn !== this.playerColor) return;

        let piece = this.board[x][y];

        if (this.selected) {
            let moves = this.getLegalMoves(this.selected.x, this.selected.y);

            if (moves.some(m => m.x === x && m.y === y)) {
                this.board[x][y] = this.board[this.selected.x][this.selected.y];
                this.board[this.selected.x][this.selected.y] = null;

                this.turn = this.turn === 'white' ? 'black' : 'white';

                soundManager.play('move');

                // Verificar coronación antes de verificar jaque/mate
                if (this.checkPromotion(x, y)) {
                    this.promotionPending = { x, y };
                    showPromotionPopup((pieceClass) => {
                        this.promotePawn(x, y, pieceClass);
                        this.promotionPending = null;
                        this.selected = null; // ← AQUÍ: Resetear selected
                        this.completeMove();
                    });
                    this.render();
                    return;
                }

                this.completeMove();
            }

            this.selected = null;

        } else if (piece && piece.color === this.turn) {
            this.selected = { x, y };
        }

        this.render();
    }
    // ---------- COMPLETAR MOVIMIENTO ----------
    completeMove() {
        if (this.isCheckmate(this.turn)) {
            soundManager.play('checkmate');
            showCheckmatePop(this.turn);
        } else if (this.isCheck(this.turn, this.board)) {
            soundManager.play('check');
            showTurnPopup(this.turn, true);
        } else {
            showTurnPopup(this.turn, false);
        }

        this.render();

        // Turno de la IA (solo en modo IA)
        if (this.gameMode === 'ia' && this.turn !== this.playerColor) {
            setTimeout(() => this.makeAIMove(), 1500);
        }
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
                if (this.selected && this.board[this.selected.x][this.selected.y]) {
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
            <p>Elige modo de juego</p>
            <div class="game-mode-buttons">
                <button id="ia-btn" class="mode-btn ia-btn">
                    <span class="icon">🤖</span>
                    JUGAR vs IA
                </button>
                <button id="local-btn" class="mode-btn local-btn">
                    <span class="icon">👥</span>
                    DOS JUGADORES
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('show'), 10);

    document.getElementById('ia-btn').addEventListener('click', () => {
        overlay.remove();
        showColorSelection(callback, 'ia');
    });

    document.getElementById('local-btn').addEventListener('click', () => {
        overlay.remove();
        callback({ mode: 'local', playerColor: 'white' });
    });
}

function showColorSelection(callback, mode) {
    const overlay = document.createElement('div');
    overlay.id = 'color-popup';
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
        callback({ mode: 'ia', playerColor: 'white' });
    });

    document.getElementById('black-btn').addEventListener('click', () => {
        overlay.remove();
        callback({ mode: 'ia', playerColor: 'black' });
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

function showPromotionPopup(callback) {
    const overlay = document.createElement('div');
    overlay.id = 'promotion-popup';
    overlay.className = 'start-popup';

    overlay.innerHTML = `
        <div class="popup-box start-box">
            <h1>CORONACIÓN DE PEÓN</h1>
            <p>Elige la pieza para promocionar</p>
            <div class="color-buttons">
                <button id="queen-btn" class="color-btn promotion-btn">
                    <span class="icon">♕</span>
                    REINA
                </button>
                <button id="rook-btn" class="color-btn promotion-btn">
                    <span class="icon">♖</span>
                    TORRE
                </button>
                <button id="bishop-btn" class="color-btn promotion-btn">
                    <span class="icon">♗</span>
                    ALFIL
                </button>
                <button id="knight-btn" class="color-btn promotion-btn">
                    <span class="icon">♘</span>
                    CABALLO
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    setTimeout(() => overlay.classList.add('show'), 10);

    document.getElementById('queen-btn').addEventListener('click', () => {
        overlay.remove();
        callback(Queen);
    });

    document.getElementById('rook-btn').addEventListener('click', () => {
        overlay.remove();
        callback(Rook);
    });

    document.getElementById('bishop-btn').addEventListener('click', () => {
        overlay.remove();
        callback(Bishop);
    });

    document.getElementById('knight-btn').addEventListener('click', () => {
        overlay.remove();
        callback(Knight);
    });
}

