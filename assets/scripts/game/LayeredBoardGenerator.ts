import { GameConfig, IconType, VisibilityState } from './GameConfig';
import { Tile } from './Tile';

/**
 * 分层棋盘生成器
 * 负责生成分层图标阵列，计算重叠和可见性
 */
export class LayeredBoardGenerator {
    private rows: number;
    private cols: number;
    private layers: number;
    private tiles: Tile[];

    constructor(rows: number = GameConfig.GRID_ROWS, cols: number = GameConfig.GRID_COLS) {
        this.rows = rows;
        this.cols = cols;
        this.layers = GameConfig.MIN_LAYERS;
        this.tiles = [];
    }

    /**
     * 生成分层棋盘
     * @param layers 层数
     * @param pairs 配对数量
     */
    public generate(layers: number, pairs: number): Tile[] {
        this.layers = layers;
        this.tiles = [];

        // 1. 生成配对的图标类型
        const iconTypes = this.generatePairedIconTypes(pairs);

        // 2. 为每层分配图标
        const iconsPerLayer = Math.ceil(iconTypes.length / layers);
        let iconIndex = 0;

        for (let layer = 0; layer < layers; layer++) {
            const layerIcons: IconType[] = [];
            const iconsForThisLayer = Math.min(iconsPerLayer, iconTypes.length - iconIndex);

            for (let i = 0; i < iconsForThisLayer; i++) {
                layerIcons.push(iconTypes[iconIndex++]);
            }

            // 3. 在该层随机放置图标
            const layerTiles = this.generateLayerTiles(layer, layerIcons);
            this.tiles.push(...layerTiles);
        }

        // 4. 计算所有图标的可见性
        this.calculateAllVisibility();

        return this.tiles;
    }

    /**
     * 生成配对的图标类型
     */
    private generatePairedIconTypes(pairs: number): IconType[] {
        const types: IconType[] = [];

        for (let i = 0; i < pairs; i++) {
            // 使用模运算循环使用图标类型
            const type = (i % GameConfig.ICON_TYPES) + 1;
            types.push(type as IconType);
            types.push(type as IconType); // 配对
        }

        // 洗牌
        this.shuffle(types);
        return types;
    }

    /**
     * 在指定层生成图标
     */
    private generateLayerTiles(layer: number, icons: IconType[]): Tile[] {
        const tiles: Tile[] = [];
        const usedPositions: Set<string> = new Set();

        // 计算该层的偏移范围（上层图标有更大的随机偏移）
        const maxOffset = (layer + 1) * (GameConfig.CELL_SIZE * GameConfig.OVERLAP_MAX / this.layers);

        for (const iconType of icons) {
            // 随机选择一个未使用的位置
            let row: number, col: number;
            let attempts = 0;
            const maxAttempts = this.rows * this.cols * 2;

            do {
                row = Math.floor(Math.random() * this.rows);
                col = Math.floor(Math.random() * this.cols);
                attempts++;
            } while (usedPositions.has(`${row}_${col}`) && attempts < maxAttempts);

            if (attempts >= maxAttempts) {
                // 找不到空位，尝试任意位置
                for (let r = 0; r < this.rows; r++) {
                    for (let c = 0; c < this.cols; c++) {
                        if (!usedPositions.has(`${r}_${c}`)) {
                            row = r;
                            col = c;
                            break;
                        }
                    }
                }
            }

            usedPositions.add(`${row}_${col}`);

            // 创建图标
            const tile = new Tile(iconType, row, col, layer);

            // 设置随机偏移（用于创建分层重叠效果）
            const offsetX = (Math.random() - 0.5) * maxOffset;
            const offsetY = (Math.random() - 0.5) * maxOffset;
            tile.setOffset(offsetX, offsetY);

            tiles.push(tile);
        }

        return tiles;
    }

    /**
     * 计算所有图标的可见性
     */
    public calculateAllVisibility(): void {
        // 按层级从高到低排序（上层优先）
        const sortedTiles = [...this.tiles].sort((a, b) => b.position.layer - a.position.layer);

        for (const tile of this.tiles) {
            if (tile.visibility === VisibilityState.REMOVED) {
                continue;
            }

            // 计算被上层图标遮挡的比例
            let totalOverlapRatio = 0;

            for (const otherTile of sortedTiles) {
                // 只考虑上层图标
                if (otherTile.position.layer <= tile.position.layer) {
                    continue;
                }
                if (otherTile.visibility === VisibilityState.REMOVED) {
                    continue;
                }

                const overlapRatio = tile.getOverlapRatio(otherTile);
                totalOverlapRatio += overlapRatio;
            }

            // 露出比例 = 1 - 遮挡比例
            tile.exposureRatio = Math.max(0, 1 - totalOverlapRatio);
            tile.updateVisibility();
        }
    }

    /**
     * 重新计算单个图标的可见性
     */
    public recalculateTileVisibility(tile: Tile): void {
        if (tile.visibility === VisibilityState.REMOVED) {
            return;
        }

        let totalOverlapRatio = 0;

        for (const otherTile of this.tiles) {
            if (otherTile.position.layer <= tile.position.layer) {
                continue;
            }
            if (otherTile.visibility === VisibilityState.REMOVED) {
                continue;
            }

            const overlapRatio = tile.getOverlapRatio(otherTile);
            totalOverlapRatio += overlapRatio;
        }

        tile.exposureRatio = Math.max(0, 1 - totalOverlapRatio);
        tile.updateVisibility();
    }

    /**
     * 当图标被消除时，更新下层图标的可见性
     */
    public onTileRemoved(removedTile: Tile): Tile[] {
        const affectedTiles: Tile[] = [];

        for (const tile of this.tiles) {
            // 只更新下层图标
            if (tile.position.layer >= removedTile.position.layer) {
                continue;
            }
            if (tile.visibility === VisibilityState.REMOVED) {
                continue;
            }

            // 检查是否与被消除的图标有重叠
            if (tile.getOverlapArea(removedTile) > 0) {
                const oldVisibility = tile.visibility;
                this.recalculateTileVisibility(tile);

                if (tile.visibility !== oldVisibility) {
                    affectedTiles.push(tile);
                }
            }
        }

        return affectedTiles;
    }

    /**
     * 重排棋盘（保持图标类型不变，重新分配位置）
     */
    public reshuffle(): void {
        // 收集所有未消除的图标类型
        const remainingIcons: { iconType: IconType; layer: number }[] = [];

        for (const tile of this.tiles) {
            if (tile.visibility !== VisibilityState.REMOVED) {
                remainingIcons.push({
                    iconType: tile.iconType,
                    layer: tile.position.layer,
                });
                tile.remove();
            }
        }

        // 按层级分组
        const iconsByLayer: Map<number, IconType[]> = new Map();
        for (const icon of remainingIcons) {
            if (!iconsByLayer.has(icon.layer)) {
                iconsByLayer.set(icon.layer, []);
            }
            iconsByLayer.get(icon.layer)!.push(icon.iconType);
        }

        // 清空图标列表
        this.tiles = [];

        // 重新生成
        for (const [layer, icons] of iconsByLayer) {
            this.shuffle(icons);
            const layerTiles = this.generateLayerTiles(layer, icons);
            this.tiles.push(...layerTiles);
        }

        // 重新计算可见性
        this.calculateAllVisibility();
    }

    /**
     * Fisher-Yates 洗牌算法
     */
    private shuffle<T>(array: T[]): void {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    /**
     * 获取所有图标
     */
    public getTiles(): Tile[] {
        return this.tiles;
    }

    /**
     * 设置图标列表（用于外部更新）
     */
    public setTiles(tiles: Tile[]): void {
        this.tiles = tiles;
    }

    /**
     * 获取所有可选中的图标
     */
    public getSelectableTiles(): Tile[] {
        return this.tiles.filter(tile => tile.isSelectable());
    }

    /**
     * 获取所有可见的图标（包括模糊可见）
     */
    public getVisibleTiles(): Tile[] {
        return this.tiles.filter(tile => tile.isVisible());
    }

    /**
     * 根据ID获取图标
     */
    public getTileById(id: string): Tile | undefined {
        return this.tiles.find(tile => tile.id === id);
    }

    /**
     * 获取指定位置指定层的图标
     */
    public getTileAt(row: number, col: number, layer: number): Tile | undefined {
        return this.tiles.find(
            tile => tile.position.row === row &&
                    tile.position.col === col &&
                    tile.position.layer === layer
        );
    }

    /**
     * 获取指定位置所有层的图标（从上到下排序）
     */
    public getTilesAtPosition(row: number, col: number): Tile[] {
        return this.tiles
            .filter(tile => tile.position.row === row && tile.position.col === col)
            .sort((a, b) => b.position.layer - a.position.layer);
    }

    /**
     * 检查是否还有剩余图标
     */
    public hasRemainingTiles(): boolean {
        return this.tiles.some(tile => tile.visibility !== VisibilityState.REMOVED);
    }

    /**
     * 获取剩余图标数量
     */
    public getRemainingCount(): number {
        return this.tiles.filter(tile => tile.visibility !== VisibilityState.REMOVED).length;
    }
}
