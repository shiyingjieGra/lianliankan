import { IconType, VisibilityState, GameConfig } from './GameConfig';

/**
 * 图标位置信息
 */
export interface TilePosition {
    row: number;        // 行索引
    col: number;        // 列索引
    layer: number;      // 层级（0为最底层）
}

/**
 * 图标矩形区域
 */
export interface TileRect {
    x: number;          // 左上角X坐标
    y: number;          // 左上角Y坐标
    width: number;      // 宽度
    height: number;     // 高度
}

/**
 * 分层图标类
 * 表示游戏中的单个图标，包含位置、类型、可见性等信息
 */
export class Tile {
    // 唯一标识
    public readonly id: string;
    
    // 图标类型
    public iconType: IconType;
    
    // 位置信息
    public position: TilePosition;
    
    // 实际显示区域（考虑偏移后的像素坐标）
    public rect: TileRect;
    
    // 可见性状态
    public visibility: VisibilityState;
    
    // 露出比例（0-1）
    public exposureRatio: number;
    
    // 是否被选中
    public isSelected: boolean;
    
    // 偏移量（用于分层重叠效果）
    public offsetX: number;
    public offsetY: number;

    constructor(
        iconType: IconType,
        row: number,
        col: number,
        layer: number
    ) {
        this.id = `tile_${layer}_${row}_${col}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        this.iconType = iconType;
        this.position = { row, col, layer };
        this.offsetX = 0;
        this.offsetY = 0;
        this.rect = this.calculateRect();
        this.visibility = VisibilityState.VISIBLE;
        this.exposureRatio = 1.0;
        this.isSelected = false;
    }

    /**
     * 计算图标的矩形区域
     */
    public calculateRect(): TileRect {
        const baseX = this.position.col * GameConfig.CELL_SIZE;
        const baseY = this.position.row * GameConfig.CELL_SIZE;
        
        return {
            x: baseX + this.offsetX,
            y: baseY + this.offsetY,
            width: GameConfig.ICON_SIZE,
            height: GameConfig.ICON_SIZE,
        };
    }

    /**
     * 更新矩形区域
     */
    public updateRect(): void {
        this.rect = this.calculateRect();
    }

    /**
     * 设置偏移量
     */
    public setOffset(offsetX: number, offsetY: number): void {
        this.offsetX = offsetX;
        this.offsetY = offsetY;
        this.updateRect();
    }

    /**
     * 更新可见性状态（根据露出比例）
     */
    public updateVisibility(): void {
        if (this.visibility === VisibilityState.REMOVED) {
            return;
        }

        if (this.exposureRatio >= GameConfig.VISIBILITY_SELECTABLE) {
            this.visibility = VisibilityState.VISIBLE;
        } else if (this.exposureRatio >= GameConfig.VISIBILITY_BLUR_MIN) {
            this.visibility = VisibilityState.BLUR;
        } else {
            this.visibility = VisibilityState.HIDDEN;
        }
    }

    /**
     * 判断是否可以被选中
     */
    public isSelectable(): boolean {
        return this.visibility === VisibilityState.VISIBLE;
    }

    /**
     * 判断是否可见（包括模糊可见）
     */
    public isVisible(): boolean {
        return this.visibility === VisibilityState.VISIBLE || 
               this.visibility === VisibilityState.BLUR;
    }

    /**
     * 标记为已消除
     */
    public remove(): void {
        this.visibility = VisibilityState.REMOVED;
        this.exposureRatio = 0;
    }

    /**
     * 判断点是否在图标区域内
     */
    public containsPoint(x: number, y: number): boolean {
        return x >= this.rect.x && 
               x <= this.rect.x + this.rect.width &&
               y >= this.rect.y && 
               y <= this.rect.y + this.rect.height;
    }

    /**
     * 获取图标中心点坐标
     */
    public getCenter(): { x: number; y: number } {
        return {
            x: this.rect.x + this.rect.width / 2,
            y: this.rect.y + this.rect.height / 2,
        };
    }

    /**
     * 计算与另一个图标的重叠区域
     */
    public getOverlapArea(other: Tile): number {
        const left = Math.max(this.rect.x, other.rect.x);
        const right = Math.min(this.rect.x + this.rect.width, other.rect.x + other.rect.width);
        const top = Math.max(this.rect.y, other.rect.y);
        const bottom = Math.min(this.rect.y + this.rect.height, other.rect.y + other.rect.height);

        if (left < right && top < bottom) {
            return (right - left) * (bottom - top);
        }
        return 0;
    }

    /**
     * 计算被另一个图标遮挡的比例
     */
    public getOverlapRatio(other: Tile): number {
        const overlapArea = this.getOverlapArea(other);
        const totalArea = this.rect.width * this.rect.height;
        return overlapArea / totalArea;
    }

    /**
     * 克隆图标
     */
    public clone(): Tile {
        const cloned = new Tile(
            this.iconType,
            this.position.row,
            this.position.col,
            this.position.layer
        );
        cloned.offsetX = this.offsetX;
        cloned.offsetY = this.offsetY;
        cloned.visibility = this.visibility;
        cloned.exposureRatio = this.exposureRatio;
        cloned.isSelected = this.isSelected;
        cloned.updateRect();
        return cloned;
    }

    /**
     * 转换为字符串
     */
    public toString(): string {
        return `Tile[${this.iconType}] at (${this.position.row},${this.position.col}) layer=${this.position.layer} visibility=${this.visibility}`;
    }
}
