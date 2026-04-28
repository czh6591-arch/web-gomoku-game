import { Board } from './Board.js';
import { Player } from './Player.js';
import { ItemSystem } from './ItemSystem.js';
import { ItemType } from './Item.js';

export class Game {
    constructor() {
        this.board = new Board(15);
        this.itemSystem = new ItemSystem();
        this.player1 = new Player('black', '黑方');
        this.player2 = new Player('white', '白方');
        this.currentPlayer = this.player1;
        this.otherPlayer = this.player2;
        this.turnCount = 1;
        this.gameOver = false;
        this.winner = null;
        this.winningCells = [];
        
        this.selectedItemIndex = -1;
        this.isDoubleDropMode = false;
        this.doubleDropFirstPiece = null;
        this.isBombMode = false;
        this.isInvisibleMode = false;
        
        this.usedItemThisTurn = false;
        this.pendingEffects = {
            black: [],
            white: []
        };
        
        this.listeners = {
            onMove: [],
            onItemUsed: [],
            onGameOver: [],
            onTurnChange: [],
            onMessage: [],
            onBoardUpdate: []
        };
    }

    on(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event].push(callback);
        }
        return () => {
            const index = this.listeners[event].indexOf(callback);
            if (index > -1) {
                this.listeners[event].splice(index, 1);
            }
        };
    }

    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => callback(data));
        }
    }

    getCurrentPlayer() {
        return this.currentPlayer;
    }

    getOtherPlayer() {
        return this.otherPlayer;
    }

    selectItem(index) {
        if (this.gameOver) return false;
        if (index < 0 || index >= this.currentPlayer.items.length) return false;
        
        this.selectedItemIndex = index;
        this.emit('onMessage', { 
            message: `已选择道具：${this.currentPlayer.items[index].name}`,
            type: 'info'
        });
        
        return true;
    }

    useSelectedItem() {
        if (this.gameOver) return false;
        if (this.selectedItemIndex < 0) return false;
        if (this.usedItemThisTurn) {
            this.emit('onMessage', { 
                message: '本回合已使用道具，无法再使用', 
                type: 'warning' 
            });
            return false;
        }

        const item = this.currentPlayer.getItem(this.selectedItemIndex);
        if (!item) return false;

        switch (item.type) {
            case ItemType.BOMB:
                this.isBombMode = true;
                this.selectedItemIndex = -1;
                this.emit('onMessage', { 
                    message: '炸弹模式：请点击要移除的棋子（移除后本回合结束）', 
                    type: 'info' 
                });
                this.emit('onItemUsed', { item, player: this.currentPlayer });
                return true;

            case ItemType.DOUBLE_DROP:
                this.pendingEffects[this.currentPlayer.color].push({
                    type: 'doubleDrop',
                    item: item
                });
                this.currentPlayer.removeItem(this.selectedItemIndex);
                this.selectedItemIndex = -1;
                this.usedItemThisTurn = true;
                this.emit('onMessage', { 
                    message: '双落已准备，将在你的下一回合生效。本回合无法落子。', 
                    type: 'info' 
                });
                this.emit('onItemUsed', { item, player: this.currentPlayer });
                this.emit('onBoardUpdate', {});
                setTimeout(() => this.nextTurn(), 500);
                return true;

            case ItemType.INVISIBLE:
                this.pendingEffects[this.currentPlayer.color].push({
                    type: 'invisible',
                    item: item
                });
                this.currentPlayer.removeItem(this.selectedItemIndex);
                this.selectedItemIndex = -1;
                this.usedItemThisTurn = true;
                this.emit('onMessage', { 
                    message: '隐形棋已准备，将在你的下一回合生效。本回合无法落子。', 
                    type: 'info' 
                });
                this.emit('onItemUsed', { item, player: this.currentPlayer });
                this.emit('onBoardUpdate', {});
                setTimeout(() => this.nextTurn(), 500);
                return true;

            case ItemType.SWAP:
                this.pendingEffects[this.currentPlayer.color].push({
                    type: 'swap',
                    item: item
                });
                this.currentPlayer.removeItem(this.selectedItemIndex);
                this.selectedItemIndex = -1;
                this.usedItemThisTurn = true;
                this.emit('onMessage', { 
                    message: '交换已准备，将在你的下一回合生效。本回合无法落子。', 
                    type: 'info' 
                });
                this.emit('onItemUsed', { item, player: this.currentPlayer });
                this.emit('onBoardUpdate', {});
                setTimeout(() => this.nextTurn(), 500);
                return true;
        }

        return false;
    }

    swapPlayers() {
        const tempColor = this.player1.color;
        this.player1.color = this.player2.color;
        this.player2.color = tempColor;

        const tempName = this.player1.name;
        this.player1.name = this.player2.name;
        this.player2.name = tempName;

        if (this.currentPlayer === this.player1) {
            this.currentPlayer = this.player2;
            this.otherPlayer = this.player1;
        } else {
            this.currentPlayer = this.player1;
            this.otherPlayer = this.player2;
        }
    }

    makeMove(row, col) {
        if (this.gameOver) {
            return { success: false, reason: '游戏已结束' };
        }

        if (this.usedItemThisTurn) {
            return { success: false, reason: '本回合已使用道具，无法落子' };
        }

        if (this.isBombMode) {
            return this.useBomb(row, col);
        }

        const cell = this.board.getCell(row, col);
        if (!cell) {
            return { success: false, reason: '无效位置' };
        }

        if (cell.piece !== null) {
            return { success: false, reason: '该位置已有棋子' };
        }

        if (this.board.isBlocked(row, col, this.turnCount)) {
            return { success: false, reason: '该位置被封锁' };
        }

        const isInvisible = this.isInvisibleMode;
        const placed = this.board.placePiece(row, col, this.currentPlayer, isInvisible);
        
        if (!placed) {
            return { success: false, reason: '放置失败' };
        }

        this.emit('onMessage', { 
            message: `${this.currentPlayer.name}在(${row + 1}, ${col + 1})落子`, 
            type: 'info' 
        });

        if (isInvisible) {
            this.isInvisibleMode = false;
            this.emit('onMessage', { 
                message: '隐形棋已放置，对对方不可见', 
                type: 'info' 
            });
        }

        const specialCellResult = this.handleSpecialCell(row, col);

        const winResult = this.board.checkWin(row, col, this.currentPlayer.color);
        if (winResult.win) {
            this.gameOver = true;
            this.winner = this.currentPlayer;
            this.winningCells = winResult.cells;
            this.board.revealAllInvisible();
            this.emit('onGameOver', { 
                winner: this.currentPlayer, 
                winningCells: winResult.cells 
            });
            this.emit('onBoardUpdate', {});
            return { 
                success: true, 
                win: true, 
                winningCells: winResult.cells,
                specialEffect: specialCellResult
            };
        }

        if (this.isDoubleDropMode) {
            if (this.doubleDropFirstPiece === null) {
                this.doubleDropFirstPiece = { row, col };
                this.emit('onMessage', { 
                    message: '双落模式：请下第二个棋子', 
                    type: 'info' 
                });
                this.emit('onMove', { 
                    player: this.currentPlayer, 
                    row, 
                    col, 
                    isDoubleDrop: true 
                });
                this.emit('onBoardUpdate', {});
                return { 
                    success: true, 
                    isDoubleDropContinue: true,
                    specialEffect: specialCellResult
                };
            } else {
                this.isDoubleDropMode = false;
                this.doubleDropFirstPiece = null;
            }
        }

        this.nextTurn();
        this.emit('onMove', { player: this.currentPlayer, row, col });
        this.emit('onBoardUpdate', {});

        return { 
            success: true, 
            specialEffect: specialCellResult 
        };
    }

    handleSpecialCell(row, col) {
        const effects = [];

        if (this.board.isSpecialCell(row, col, 'energy')) {
            const result = this.itemSystem.tryGiveItem(this.currentPlayer, row, col);
            if (result.success) {
                effects.push({ 
                    type: 'energy', 
                    item: result.item 
                });
                this.emit('onMessage', { 
                    message: `获得道具：${result.item.name}`, 
                    type: 'info' 
                });
                this.emit('onBoardUpdate', {});
            } else {
                this.emit('onMessage', { 
                    message: `能量格效果：${result.reason}`, 
                    type: 'warning' 
                });
            }
        }

        if (this.board.isSpecialCell(row, col, 'block')) {
            this.board.applyBlockEffect(row, col, this.turnCount);
            effects.push({ type: 'block' });
            this.emit('onMessage', { 
                message: '封锁效果：周围8格将被封锁2回合', 
                type: 'warning' 
            });
            this.emit('onBoardUpdate', {});
        }

        if (this.board.isSpecialCell(row, col, 'teleport')) {
            const pairedCell = this.board.getTeleportPair(row, col);
            if (pairedCell) {
                const pairedCellData = this.board.getCell(pairedCell.row, pairedCell.col);
                if (pairedCellData && pairedCellData.piece === null) {
                    this.board.placePiece(pairedCell.row, pairedCell.col, this.currentPlayer);
                    effects.push({ 
                        type: 'teleport', 
                        pairedRow: pairedCell.row, 
                        pairedCol: pairedCell.col 
                    });
                    this.emit('onMessage', { 
                        message: `传送效果：同时在(${pairedCell.row + 1}, ${pairedCell.col + 1})落子`, 
                        type: 'info' 
                    });

                    const winResult = this.board.checkWin(
                        pairedCell.row, 
                        pairedCell.col, 
                        this.currentPlayer.color
                    );
                    if (winResult.win) {
                        this.gameOver = true;
                        this.winner = this.currentPlayer;
                        this.winningCells = winResult.cells;
                        this.board.revealAllInvisible();
                        this.emit('onGameOver', { 
                            winner: this.currentPlayer, 
                            winningCells: winResult.cells 
                        });
                    }
                    this.emit('onBoardUpdate', {});
                }
            }
        }

        return effects;
    }

    useBomb(row, col) {
        const cell = this.board.getCell(row, col);
        if (!cell || cell.piece === null) {
            return { success: false, reason: '该位置没有棋子' };
        }

        const removedPiece = cell.piece;
        
        let messages = [];
        messages.push(`移除了${removedPiece === 'black' ? '黑方' : '白方'}在(${row + 1}, ${col + 1})的棋子`);
        
        if (this.board.isSpecialCell(row, col, 'teleport')) {
            const pairedCell = this.board.getTeleportPair(row, col);
            if (pairedCell) {
                const pairedCellData = this.board.getCell(pairedCell.row, pairedCell.col);
                if (pairedCellData && pairedCellData.piece === removedPiece) {
                    this.board.removePiece(pairedCell.row, pairedCell.col);
                    this.itemSystem.onPieceRemoved(pairedCell.row, pairedCell.col);
                    messages.push(`和配对位置(${pairedCell.row + 1}, ${pairedCell.col + 1})的传送棋子`);
                }
            }
        }
        
        this.board.removePiece(row, col);
        this.itemSystem.onPieceRemoved(row, col);
        
        this.currentPlayer.removeItem(this.currentPlayer.items.findIndex(
            item => item.type === ItemType.BOMB
        ));
        
        this.isBombMode = false;
        this.selectedItemIndex = -1;
        this.usedItemThisTurn = true;

        this.emit('onMessage', { 
            message: `炸弹效果：${messages.join('')}。本回合结束。`, 
            type: 'info' 
        });
        this.emit('onMove', { 
            player: this.currentPlayer, 
            row, 
            col, 
            isBomb: true,
            removedPiece 
        });
        
        this.nextTurn();
        this.emit('onBoardUpdate', {});

        return { success: true, isBomb: true, removedPiece };
    }

    nextTurn() {
        if (this.currentPlayer === this.player1) {
            this.currentPlayer = this.player2;
            this.otherPlayer = this.player1;
        } else {
            this.currentPlayer = this.player1;
            this.otherPlayer = this.player2;
        }
        
        this.turnCount++;
        this.board.updateBlockedCells(this.turnCount);
        this.selectedItemIndex = -1;
        this.usedItemThisTurn = false;
        
        this.applyPendingEffects();
        
        this.emit('onTurnChange', { 
            currentPlayer: this.currentPlayer, 
            turnCount: this.turnCount 
        });
        this.emit('onMessage', { 
            message: `轮到${this.currentPlayer.name}`, 
            type: 'info' 
        });
    }

    applyPendingEffects() {
        const effects = this.pendingEffects[this.currentPlayer.color];
        if (effects.length === 0) return;

        for (const effect of effects) {
            switch (effect.type) {
                case 'doubleDrop':
                    this.isDoubleDropMode = true;
                    this.doubleDropFirstPiece = null;
                    setTimeout(() => {
                        this.emit('onMessage', { 
                            message: '双落效果生效！本回合可以连续下两个棋子。', 
                            type: 'info' 
                        });
                    }, 100);
                    break;
                case 'invisible':
                    this.isInvisibleMode = true;
                    setTimeout(() => {
                        this.emit('onMessage', { 
                            message: '隐形棋效果生效！本回合落子将对对方不可见。', 
                            type: 'info' 
                        });
                    }, 100);
                    break;
                case 'swap':
                    this.swapPlayers();
                    setTimeout(() => {
                        this.emit('onMessage', { 
                            message: `交换效果生效！现在你是${this.currentPlayer.name}。`, 
                            type: 'info' 
                        });
                    }, 100);
                    break;
            }
        }

        this.pendingEffects[this.currentPlayer.color] = [];
        this.emit('onBoardUpdate', {});
    }

    skipTurn() {
        if (this.gameOver) return false;
        this.nextTurn();
        return true;
    }

    reset() {
        this.board.reset();
        this.itemSystem.reset();
        this.player1 = new Player('black', '黑方');
        this.player2 = new Player('white', '白方');
        this.currentPlayer = this.player1;
        this.otherPlayer = this.player2;
        this.turnCount = 1;
        this.gameOver = false;
        this.winner = null;
        this.winningCells = [];
        this.selectedItemIndex = -1;
        this.isDoubleDropMode = false;
        this.doubleDropFirstPiece = null;
        this.isBombMode = false;
        this.isInvisibleMode = false;
        this.usedItemThisTurn = false;
        this.pendingEffects = {
            black: [],
            white: []
        };

        this.emit('onTurnChange', { 
            currentPlayer: this.currentPlayer, 
            turnCount: this.turnCount 
        });
        this.emit('onMessage', { 
            message: '游戏开始！请黑方先落子。', 
            type: 'info' 
        });
        this.emit('onBoardUpdate', {});
    }

    getGameState() {
        return {
            board: this.board,
            currentPlayer: this.currentPlayer,
            otherPlayer: this.otherPlayer,
            turnCount: this.turnCount,
            gameOver: this.gameOver,
            winner: this.winner,
            winningCells: this.winningCells,
            selectedItemIndex: this.selectedItemIndex,
            isDoubleDropMode: this.isDoubleDropMode,
            isBombMode: this.isBombMode,
            isInvisibleMode: this.isInvisibleMode,
            usedItemThisTurn: this.usedItemThisTurn,
            pendingEffects: this.pendingEffects
        };
    }
}
