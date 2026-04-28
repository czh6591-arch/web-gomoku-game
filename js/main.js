import { Game } from './Game.js';
import { UIController } from './UIController.js';

class GomokuGame {
    constructor() {
        this.game = new Game();
        this.ui = new UIController(this.game, 'board-canvas');
        this.init();
    }

    init() {
        this.game.emit('onTurnChange', {
            currentPlayer: this.game.getCurrentPlayer(),
            turnCount: this.game.turnCount
        });
        this.game.emit('onMessage', {
            message: '游戏开始！请黑方先落子。',
            type: 'info'
        });
        this.ui.updateItemsDisplay();
        this.ui.render();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new GomokuGame();
});

export { GomokuGame };
