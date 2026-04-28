import { Item, ItemType } from './Item.js';

export class ItemSystem {
    constructor() {
        this.energyCellUsed = new Set();
    }

    getRandomItem(player) {
        const availableTypes = [];

        if (player.canReceiveItem(ItemType.BOMB)) {
            availableTypes.push(ItemType.BOMB);
        }
        if (player.canReceiveItem(ItemType.INVISIBLE)) {
            availableTypes.push(ItemType.INVISIBLE);
        }
        if (player.canReceiveItem(ItemType.DOUBLE_DROP)) {
            availableTypes.push(ItemType.DOUBLE_DROP);
        }
        if (player.canReceiveItem(ItemType.SWAP)) {
            availableTypes.push(ItemType.SWAP);
        }

        if (availableTypes.length === 0) {
            return null;
        }

        const weights = this.getItemWeights(player);
        const totalWeight = weights.reduce((sum, w) => sum + w, 0);
        let random = Math.random() * totalWeight;

        for (let i = 0; i < availableTypes.length; i++) {
            random -= weights[i];
            if (random <= 0) {
                return new Item(availableTypes[i]);
            }
        }

        return new Item(availableTypes[0]);
    }

    getItemWeights(player) {
        const weights = [];
        
        if (player.canReceiveItem(ItemType.BOMB)) {
            weights.push(40);
        }
        if (player.canReceiveItem(ItemType.INVISIBLE)) {
            weights.push(30);
        }
        if (player.canReceiveItem(ItemType.DOUBLE_DROP)) {
            weights.push(15);
        }
        if (player.canReceiveItem(ItemType.SWAP)) {
            weights.push(15);
        }

        return weights;
    }

    tryGiveItem(player, row, col) {
        const key = `${row},${col}`;
        
        if (this.energyCellUsed.has(key)) {
            return { success: false, reason: '能量格已被使用过' };
        }

        if (player.items.length >= player.maxItems) {
            return { success: false, reason: '道具栏已满' };
        }

        const item = this.getRandomItem(player);
        if (!item) {
            return { success: false, reason: '无法获得更多此类道具' };
        }

        const added = player.addItem(item);
        if (added) {
            this.energyCellUsed.add(key);
            return { success: true, item };
        }

        return { success: false, reason: '添加道具失败' };
    }

    onPieceRemoved(row, col) {
        const key = `${row},${col}`;
        if (this.energyCellUsed.has(key)) {
            this.energyCellUsed.delete(key);
        }
    }

    isEnergyCellUsed(row, col) {
        const key = `${row},${col}`;
        return this.energyCellUsed.has(key);
    }

    reset() {
        this.energyCellUsed.clear();
    }
}
