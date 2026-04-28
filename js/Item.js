export class Item {
    constructor(type) {
        this.type = type;
        this.name = this.getName();
        this.description = this.getDescription();
    }

    getName() {
        const names = {
            bomb: '炸弹',
            doubleDrop: '双落',
            invisible: '隐形棋',
            swap: '交换'
        };
        return names[this.type] || '未知道具';
    }

    getDescription() {
        const descriptions = {
            bomb: '可以移除棋盘上任意一个棋子（包括自己的）',
            doubleDrop: '该回合可以连续下两个棋子',
            invisible: '落子后该棋子对其他玩家不可见',
            swap: '立刻交换双方的阵营'
        };
        return descriptions[this.type] || '';
    }

    getIcon() {
        const icons = {
            bomb: '💣',
            doubleDrop: '⚡',
            invisible: '👻',
            swap: '🔄'
        };
        return icons[this.type] || '?';
    }

    isLimited() {
        return this.type === 'doubleDrop' || this.type === 'swap';
    }
}

export class ItemType {
    static BOMB = 'bomb';
    static DOUBLE_DROP = 'doubleDrop';
    static INVISIBLE = 'invisible';
    static SWAP = 'swap';

    static ALL = [this.BOMB, this.INVISIBLE];
    static LIMITED = [this.DOUBLE_DROP, this.SWAP];
}
