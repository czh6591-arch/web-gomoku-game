export class UIController {
    constructor(game, canvasId) {
        this.game = game;
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        this.boardSize = 15;
        this.cellSize = 40;
        this.margin = 30;
        this.pieceRadius = 16;
        
        this.hoverCell = { row: -1, col: -1 };
        this.animationFrame = 0;
        this.winAnimationFrame = 0;
        
        this.init();
    }

    init() {
        this.resizeCanvas();
        this.setupEventListeners();
        this.setupGameListeners();
        this.startAnimationLoop();
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        const maxWidth = container.clientWidth - 40;
        const maxHeight = window.innerHeight - 100;
        
        const boardPixelSize = this.boardSize * this.cellSize + this.margin * 2;
        const scale = Math.min(maxWidth / boardPixelSize, maxHeight / boardPixelSize, 1);
        
        this.canvas.width = boardPixelSize * scale;
        this.canvas.height = boardPixelSize * scale;
        
        this.ctx.scale(scale, scale);
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.resizeCanvas());
        
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseleave', () => {
            this.hoverCell = { row: -1, col: -1 };
            this.render();
        });

        document.getElementById('btn-use-item').addEventListener('click', () => {
            this.game.useSelectedItem();
        });

        document.getElementById('btn-restart').addEventListener('click', () => {
            this.game.reset();
        });
    }

    setupGameListeners() {
        this.game.on('onBoardUpdate', () => this.render());
        this.game.on('onTurnChange', (data) => this.updateTurnDisplay(data));
        this.game.on('onMessage', (data) => this.updateMessage(data));
        this.game.on('onGameOver', (data) => this.handleGameOver(data));
        this.game.on('onItemUsed', () => this.updateItemsDisplay());
        this.game.on('onMove', () => {
            this.updateItemsDisplay();
            this.render();
        });
    }

    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        
        const scale = this.canvas.width / (this.boardSize * this.cellSize + this.margin * 2);
        const boardX = x / scale;
        const boardY = y / scale;
        
        const col = Math.round((boardX - this.margin) / this.cellSize);
        const row = Math.round((boardY - this.margin) / this.cellSize);
        
        if (row >= 0 && row < this.boardSize && col >= 0 && col < this.boardSize) {
            const result = this.game.makeMove(row, col);
            if (!result.success) {
                this.updateMessage({ message: result.reason, type: 'warning' });
            }
        }
    }

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        
        const scale = this.canvas.width / (this.boardSize * this.cellSize + this.margin * 2);
        const boardX = x / scale;
        const boardY = y / scale;
        
        const col = Math.round((boardX - this.margin) / this.cellSize);
        const row = Math.round((boardY - this.margin) / this.cellSize);
        
        if (row >= 0 && row < this.boardSize && col >= 0 && col < this.boardSize) {
            if (this.hoverCell.row !== row || this.hoverCell.col !== col) {
                this.hoverCell = { row, col };
                this.render();
            }
        } else {
            if (this.hoverCell.row !== -1) {
                this.hoverCell = { row: -1, col: -1 };
                this.render();
            }
        }
    }

    startAnimationLoop() {
        const animate = () => {
            this.animationFrame++;
            this.render();
            requestAnimationFrame(animate);
        };
        animate();
    }

    render() {
        const ctx = this.ctx;
        const state = this.game.getGameState();
        const board = state.board;
        
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.restore();
        
        this.drawBoard();
        this.drawSpecialCells(board);
        this.drawBlockedCells(board, state.turnCount);
        this.drawPieces(board, state.currentPlayer);
        this.drawHoverCell(state);
        this.drawWinningCells(state);
    }

    drawBoard() {
        const ctx = this.ctx;
        
        ctx.fillStyle = '#dcb35c';
        ctx.fillRect(this.margin - 10, this.margin - 10, 
            this.boardSize * this.cellSize + 20, 
            this.boardSize * this.cellSize + 20);
        
        ctx.strokeStyle = '#8b6914';
        ctx.lineWidth = 1;
        
        for (let i = 0; i < this.boardSize; i++) {
            ctx.beginPath();
            ctx.moveTo(this.margin, this.margin + i * this.cellSize);
            ctx.lineTo(this.margin + (this.boardSize - 1) * this.cellSize, this.margin + i * this.cellSize);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(this.margin + i * this.cellSize, this.margin);
            ctx.lineTo(this.margin + i * this.cellSize, this.margin + (this.boardSize - 1) * this.cellSize);
            ctx.stroke();
        }
        
        const starPoints = [
            [3, 3], [3, 7], [3, 11],
            [7, 3], [7, 7], [7, 11],
            [11, 3], [11, 7], [11, 11]
        ];
        
        ctx.fillStyle = '#8b6914';
        for (const [row, col] of starPoints) {
            ctx.beginPath();
            ctx.arc(
                this.margin + col * this.cellSize,
                this.margin + row * this.cellSize,
                4,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }
    }

    drawSpecialCells(board) {
        const ctx = this.ctx;
        const pulsePhase = (this.animationFrame % 60) / 60;
        
        for (const cell of board.specialCells.energy) {
            const x = this.margin + cell.col * this.cellSize;
            const y = this.margin + cell.row * this.cellSize;
            
            const intensity = 0.3 + Math.sin(pulsePhase * Math.PI * 2) * 0.2;
            const gradient = ctx.createRadialGradient(x, y, 0, x, y, 18);
            gradient.addColorStop(0, `rgba(255, 215, 0, ${intensity})`);
            gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x - 18, y - 18, 36, 36);
            
            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 2;
            ctx.strokeRect(x - 15, y - 15, 30, 30);
        }
        
        for (const cell of board.specialCells.block) {
            const x = this.margin + cell.col * this.cellSize;
            const y = this.margin + cell.row * this.cellSize;
            
            const intensity = 0.3 + Math.sin(pulsePhase * Math.PI * 2 + Math.PI) * 0.2;
            const gradient = ctx.createRadialGradient(x, y, 0, x, y, 18);
            gradient.addColorStop(0, `rgba(255, 107, 107, ${intensity})`);
            gradient.addColorStop(1, 'rgba(255, 107, 107, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x - 18, y - 18, 36, 36);
            
            ctx.strokeStyle = '#ff6b6b';
            ctx.lineWidth = 2;
            ctx.strokeRect(x - 15, y - 15, 30, 30);
        }
        
        for (const pair of board.teleportPairs) {
            const phase = this.animationFrame % 120;
            
            for (const cell of [pair.first, pair.second]) {
                const x = this.margin + cell.col * this.cellSize;
                const y = this.margin + cell.row * this.cellSize;
                
                const intensity = 0.3 + Math.sin((phase + pair.pairId * 60) * Math.PI / 60) * 0.2;
                const gradient = ctx.createRadialGradient(x, y, 0, x, y, 18);
                gradient.addColorStop(0, `rgba(78, 205, 196, ${intensity})`);
                gradient.addColorStop(1, 'rgba(78, 205, 196, 0)');
                
                ctx.fillStyle = gradient;
                ctx.fillRect(x - 18, y - 18, 36, 36);
                
                ctx.strokeStyle = '#4ecdc4';
                ctx.lineWidth = 2;
                ctx.strokeRect(x - 15, y - 15, 30, 30);
            }
        }
    }

    drawBlockedCells(board, turnCount) {
        const ctx = this.ctx;
        
        for (const [key, expireTurn] of board.blockedCells) {
            const [row, col] = key.split(',').map(Number);
            if (turnCount < expireTurn) {
                const x = this.margin + col * this.cellSize;
                const y = this.margin + row * this.cellSize;
                
                ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
                ctx.fillRect(x - 18, y - 18, 36, 36);
                
                ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 3]);
                ctx.strokeRect(x - 16, y - 16, 32, 32);
                ctx.setLineDash([]);
            }
        }
    }

    drawPieces(board, currentPlayer) {
        const ctx = this.ctx;
        
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                const cell = board.cells[row][col];
                if (cell.piece) {
                    const x = this.margin + col * this.cellSize;
                    const y = this.margin + row * this.cellSize;
                    
                    if (cell.isInvisible && cell.invisiblePlayer !== currentPlayer.color) {
                        continue;
                    }
                    
                    if (cell.isInvisible) {
                        ctx.globalAlpha = 0.5;
                    }
                    
                    this.drawPiece(x, y, cell.piece);
                    
                    ctx.globalAlpha = 1;
                    
                    if (cell.isInvisible) {
                        ctx.strokeStyle = '#999';
                        ctx.lineWidth = 1;
                        ctx.setLineDash([3, 3]);
                        ctx.beginPath();
                        ctx.arc(x, y, this.pieceRadius + 2, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                }
            }
        }
    }

    drawPiece(x, y, color) {
        const ctx = this.ctx;
        
        const shadowGradient = ctx.createRadialGradient(x + 2, y + 2, 0, x + 2, y + 2, this.pieceRadius);
        shadowGradient.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
        shadowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        ctx.fillStyle = shadowGradient;
        ctx.beginPath();
        ctx.arc(x + 2, y + 2, this.pieceRadius, 0, Math.PI * 2);
        ctx.fill();
        
        if (color === 'black') {
            const gradient = ctx.createRadialGradient(
                x - 5, y - 5, 0,
                x, y, this.pieceRadius
            );
            gradient.addColorStop(0, '#555');
            gradient.addColorStop(1, '#000');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y, this.pieceRadius, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.beginPath();
            ctx.arc(x - 5, y - 5, 5, 0, Math.PI * 2);
            ctx.fill();
        } else {
            const gradient = ctx.createRadialGradient(
                x - 5, y - 5, 0,
                x, y, this.pieceRadius
            );
            gradient.addColorStop(0, '#fff');
            gradient.addColorStop(1, '#ddd');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y, this.pieceRadius, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.strokeStyle = '#999';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, this.pieceRadius, 0, Math.PI * 2);
            ctx.stroke();
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.beginPath();
            ctx.arc(x - 5, y - 5, 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawHoverCell(state) {
        if (state.gameOver) return;
        
        const ctx = this.ctx;
        const { row, col } = this.hoverCell;
        
        if (row < 0 || col < 0) return;
        
        const x = this.margin + col * this.cellSize;
        const y = this.margin + row * this.cellSize;
        
        const cell = state.board.getCell(row, col);
        const isBlocked = state.board.isBlocked(row, col, state.turnCount);
        
        if (cell && cell.piece === null && !isBlocked) {
            ctx.globalAlpha = 0.4;
            this.drawPiece(x, y, state.currentPlayer.color);
            ctx.globalAlpha = 1;
        } else if (isBlocked) {
            ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
            ctx.beginPath();
            ctx.arc(x, y, this.pieceRadius, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawWinningCells(state) {
        if (!state.gameOver || !state.winningCells || state.winningCells.length === 0) return;
        
        const ctx = this.ctx;
        const pulsePhase = (this.animationFrame % 30) / 30;
        const intensity = 0.5 + Math.sin(pulsePhase * Math.PI * 2) * 0.5;
        
        for (const cell of state.winningCells) {
            const x = this.margin + cell.col * this.cellSize;
            const y = this.margin + cell.row * this.cellSize;
            
            const gradient = ctx.createRadialGradient(x, y, 0, x, y, 30);
            gradient.addColorStop(0, `rgba(255, 215, 0, ${intensity * 0.8})`);
            gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x - 30, y - 30, 60, 60);
            
            ctx.strokeStyle = `rgba(255, 215, 0, ${intensity})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(x, y, this.pieceRadius + 5, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    updateTurnDisplay(data) {
        const { currentPlayer, turnCount } = data;
        
        document.getElementById('current-player-name').textContent = currentPlayer.name;
        document.getElementById('turn-count').textContent = turnCount;
        
        const indicator = document.getElementById('current-player-indicator');
        indicator.className = `player-indicator ${currentPlayer.color}`;
        
        this.updateItemsDisplay();
    }

    updateItemsDisplay() {
        const state = this.game.getGameState();
        
        this.renderPlayerItems('black', state.board);
        this.renderPlayerItems('white', state.board);
        
        document.getElementById('btn-use-item').disabled = 
            state.selectedItemIndex < 0 || state.gameOver;
    }

    renderPlayerItems(color, board) {
        const player = color === 'black' ? this.game.player1 : this.game.player2;
        const gridId = color === 'black' ? 'black-items-grid' : 'white-items-grid';
        const grid = document.getElementById(gridId);
        
        while (grid.firstChild) {
            grid.removeChild(grid.firstChild);
        }
        
        for (let i = 0; i < player.maxItems; i++) {
            const slot = document.createElement('div');
            slot.className = 'item-slot';
            
            if (player.items[i]) {
                const item = player.items[i];
                slot.innerHTML = `
                    <span class="item-icon">${item.getIcon()}</span>
                    <span class="tooltip">${item.name}: ${item.description}</span>
                `;
                
                if (this.game.selectedItemIndex === i && 
                    this.game.currentPlayer === player) {
                    slot.classList.add('selected');
                }
                
                slot.addEventListener('click', () => {
                    if (this.game.currentPlayer === player && !this.game.gameOver) {
                        this.game.selectItem(i);
                        this.updateItemsDisplay();
                    }
                });
            } else {
                slot.classList.add('empty');
            }
            
            grid.appendChild(slot);
        }
        
        const prefix = color === 'black' ? 'black' : 'white';
        document.getElementById(`${prefix}-bomb-count`).textContent = player.getItemCount('bomb');
        document.getElementById(`${prefix}-double-count`).textContent = player.getItemCount('doubleDrop');
        document.getElementById(`${prefix}-invisible-count`).textContent = player.getItemCount('invisible');
        document.getElementById(`${prefix}-swap-count`).textContent = player.getItemCount('swap');
    }

    updateMessage(data) {
        const messageBox = document.getElementById('game-message');
        messageBox.textContent = data.message;
        messageBox.className = 'message-box';
        
        if (data.type === 'warning') {
            messageBox.classList.add('warning');
        }
    }

    handleGameOver(data) {
        const messageBox = document.getElementById('game-message');
        messageBox.textContent = `🎉 恭喜！${data.winner.name}获胜！`;
        messageBox.className = 'message-box win';
        
        this.render();
    }
}
