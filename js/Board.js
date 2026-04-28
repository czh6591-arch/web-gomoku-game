export class Board {
    constructor(size = 15) {
        this.size = size;
        this.cells = this.createEmptyBoard();
        this.specialCells = {
            energy: [],
            block: [],
            teleport: []
        };
        this.blockedCells = new Map();
        this.teleportPairs = [];
        this.winningCells = [];
        this.generateSpecialCells();
    }

    createEmptyBoard() {
        const board = [];
        for (let i = 0; i < this.size; i++) {
            const row = [];
            for (let j = 0; j < this.size; j++) {
                row.push({
                    piece: null,
                    isInvisible: false,
                    invisiblePlayer: null
                });
            }
            board.push(row);
        }
        return board;
    }

    generateSpecialCells() {
        const allPositions = [];
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                allPositions.push({ row: i, col: j });
            }
        }

        this.shuffleArray(allPositions);

        const usedPositions = new Set();
        let index = 0;

        for (let i = 0; i < 5 && index < allPositions.length; i++) {
            const pos = allPositions[index++];
            const key = `${pos.row},${pos.col}`;
            if (!usedPositions.has(key)) {
                this.specialCells.energy.push(pos);
                usedPositions.add(key);
            }
        }

        for (let i = 0; i < 5 && index < allPositions.length; i++) {
            const pos = allPositions[index++];
            const key = `${pos.row},${pos.col}`;
            if (!usedPositions.has(key)) {
                this.specialCells.block.push(pos);
                usedPositions.add(key);
            }
        }

        for (let i = 0; i < 2 && index < allPositions.length - 1; i++) {
            let pos1, pos2;
            let attempts = 0;
            do {
                pos1 = allPositions[index++];
                pos2 = allPositions[index++];
                attempts++;
            } while (
                (usedPositions.has(`${pos1.row},${pos1.col}`) || 
                 usedPositions.has(`${pos2.row},${pos2.col}`) ||
                 (pos1.row === pos2.row && pos1.col === pos2.col)) &&
                attempts < 10 && index < allPositions.length
            );

            if (attempts < 10) {
                const pair = {
                    first: pos1,
                    second: pos2,
                    pairId: i
                };
                this.teleportPairs.push(pair);
                this.specialCells.teleport.push(pos1);
                this.specialCells.teleport.push(pos2);
                usedPositions.add(`${pos1.row},${pos1.col}`);
                usedPositions.add(`${pos2.row},${pos2.col}`);
            }
        }
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    getCell(row, col) {
        if (row < 0 || row >= this.size || col < 0 || col >= this.size) {
            return null;
        }
        return this.cells[row][col];
    }

    placePiece(row, col, player, isInvisible = false) {
        const cell = this.getCell(row, col);
        if (!cell || cell.piece !== null) {
            return false;
        }

        cell.piece = player.color;
        if (isInvisible) {
            cell.isInvisible = true;
            cell.invisiblePlayer = player.color;
        }

        return true;
    }

    removePiece(row, col) {
        const cell = this.getCell(row, col);
        if (!cell) {
            return null;
        }

        const piece = cell.piece;
        cell.piece = null;
        cell.isInvisible = false;
        cell.invisiblePlayer = null;

        return piece;
    }

    isSpecialCell(row, col, type = null) {
        if (type === 'energy') {
            return this.specialCells.energy.some(cell => cell.row === row && cell.col === col);
        }
        if (type === 'block') {
            return this.specialCells.block.some(cell => cell.row === row && cell.col === col);
        }
        if (type === 'teleport') {
            return this.specialCells.teleport.some(cell => cell.row === row && cell.col === col);
        }
        return this.isSpecialCell(row, col, 'energy') ||
               this.isSpecialCell(row, col, 'block') ||
               this.isSpecialCell(row, col, 'teleport');
    }

    getTeleportPair(row, col) {
        for (const pair of this.teleportPairs) {
            if (pair.first.row === row && pair.first.col === col) {
                return pair.second;
            }
            if (pair.second.row === row && pair.second.col === col) {
                return pair.first;
            }
        }
        return null;
    }

    applyBlockEffect(row, col, currentTurn) {
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],          [0, 1],
            [1, -1],  [1, 0], [1, 1]
        ];

        const expireTurn = currentTurn + 2;

        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;
            if (this.isValidPosition(newRow, newCol)) {
                const key = `${newRow},${newCol}`;
                this.blockedCells.set(key, expireTurn);
            }
        }
    }

    isBlocked(row, col, currentTurn) {
        const key = `${row},${col}`;
        if (this.blockedCells.has(key)) {
            const expireTurn = this.blockedCells.get(key);
            if (currentTurn >= expireTurn) {
                this.blockedCells.delete(key);
                return false;
            }
            return true;
        }
        return false;
    }

    updateBlockedCells(currentTurn) {
        const keysToDelete = [];
        for (const [key, expireTurn] of this.blockedCells) {
            if (currentTurn >= expireTurn) {
                keysToDelete.push(key);
            }
        }
        for (const key of keysToDelete) {
            this.blockedCells.delete(key);
        }
    }

    isValidPosition(row, col) {
        return row >= 0 && row < this.size && col >= 0 && col < this.size;
    }

    checkWin(row, col, color) {
        const directions = [
            [[0, 1], [0, -1]],
            [[1, 0], [-1, 0]],
            [[1, 1], [-1, -1]],
            [[1, -1], [-1, 1]]
        ];

        for (const [dir1, dir2] of directions) {
            const cells = [{ row, col }];

            let r = row + dir1[0];
            let c = col + dir1[1];
            while (this.isValidPosition(r, c)) {
                const cell = this.cells[r][c];
                if (cell.piece === color || (cell.isInvisible && cell.invisiblePlayer === color)) {
                    cells.push({ row: r, col: c });
                    r += dir1[0];
                    c += dir1[1];
                } else {
                    break;
                }
            }

            r = row + dir2[0];
            c = col + dir2[1];
            while (this.isValidPosition(r, c)) {
                const cell = this.cells[r][c];
                if (cell.piece === color || (cell.isInvisible && cell.invisiblePlayer === color)) {
                    cells.push({ row: r, col: c });
                    r += dir2[0];
                    c += dir2[1];
                } else {
                    break;
                }
            }

            if (cells.length >= 5) {
                this.winningCells = cells;
                return { win: true, cells };
            }
        }

        return { win: false, cells: [] };
    }

    getWinningCells() {
        return this.winningCells;
    }

    clearWinningCells() {
        this.winningCells = [];
    }

    revealInvisiblePiece(row, col) {
        const cell = this.getCell(row, col);
        if (cell && cell.isInvisible) {
            cell.isInvisible = false;
        }
    }

    revealAllInvisible() {
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                this.cells[i][j].isInvisible = false;
            }
        }
    }

    reset() {
        this.cells = this.createEmptyBoard();
        this.specialCells = { energy: [], block: [], teleport: [] };
        this.blockedCells = new Map();
        this.teleportPairs = [];
        this.winningCells = [];
        this.generateSpecialCells();
    }
}
