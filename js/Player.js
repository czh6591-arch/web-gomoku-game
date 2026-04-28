import { Item } from './Item.js';
import { ItemType } from './Item.js';

export class Player {
    constructor(color, name) {
        this.color = color;
        this.name = name;
        this.items = [];
        this.maxItems = 3;
        this.hasDoubleDrop = false;
        this.hasSwap = false;
        this.isInvisibleMode = false;
        this.doubleDropUsed = false;
        this.swapUsed = false;
    }

    addItem(item) {
        if (this.items.length >= this.maxItems) {
            return false;
        }

        if (item.type === ItemType.DOUBLE_DROP) {
            if (this.hasDoubleDrop || this.doubleDropUsed) {
                return false;
            }
            this.hasDoubleDrop = true;
        }

        if (item.type === ItemType.SWAP) {
            if (this.hasSwap || this.swapUsed) {
                return false;
            }
            this.hasSwap = true;
        }

        this.items.push(item);
        return true;
    }

    removeItem(index) {
        if (index < 0 || index >= this.items.length) {
            return null;
        }

        const item = this.items.splice(index, 1)[0];
        
        if (item.type === ItemType.DOUBLE_DROP) {
            this.hasDoubleDrop = false;
            this.doubleDropUsed = true;
        }
        
        if (item.type === ItemType.SWAP) {
            this.hasSwap = false;
            this.swapUsed = true;
        }

        return item;
    }

    getItem(index) {
        return this.items[index] || null;
    }

    hasItemType(type) {
        return this.items.some(item => item.type === type);
    }

    getItemCount(type) {
        return this.items.filter(item => item.type === type).length;
    }

    canReceiveItem(type) {
        if (this.items.length >= this.maxItems) {
            return false;
        }

        if (type === ItemType.DOUBLE_DROP) {
            if (this.hasDoubleDrop || this.doubleDropUsed) {
                return false;
            }
        }

        if (type === ItemType.SWAP) {
            if (this.hasSwap || this.swapUsed) {
                return false;
            }
        }

        return true;
    }

    getAvailableItems() {
        return [...this.items];
    }

    clearItems() {
        this.items = [];
        this.hasDoubleDrop = false;
        this.hasSwap = false;
    }
}
