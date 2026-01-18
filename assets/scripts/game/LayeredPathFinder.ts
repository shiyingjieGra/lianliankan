import { Point } from './Point';
import { Tile } from './Tile';
import { GameConfig, VisibilityState } from './GameConfig';

/**
 * 分层路径查找器
 * 实现连连看核心算法，支持分层规则：
 * - 单层：不穿过其他图标
 * - 分层：可经过但不穿过其他图标
 * - 拐弯次数 ≤ 2
 */
export class LayeredPathFinder {
    private tiles: Tile[];
    private rows: number;
    private cols: number;

    constructor(tiles: Tile[], rows: number = GameConfig.GRID_ROWS, cols: number = GameConfig.GRID_COLS) {
        this.tiles = tiles;
        this.rows = rows;
        this.cols = cols;
    }

    /**
     * 更新图标数据
     */
    public updateTiles(tiles: Tile[]): void {
        this.tiles = tiles;
    }

    /**
     * 查找两个图标之间的路径
     * @returns 路径点数组，如果无法连接则返回 null
     */
    public findPath(startTile: Tile, endTile: Tile): Point[] | null {
        // 相同图标不能连接
        if (startTile.id === endTile.id) {
            return null;
        }

        // 类型不同不能连接
        if (startTile.iconType !== endTile.iconType) {
            return null;
        }

        // 两个图标都必须可选中
        if (!startTile.isSelectable() || !endTile.isSelectable()) {
            return null;
        }

        const start = new Point(startTile.position.row, startTile.position.col, startTile.position.layer);
        const end = new Point(endTile.position.row, endTile.position.col, endTile.position.layer);

        // 尝试直线连接（0个拐点）
        let path = this.tryDirectConnect(start, end, startTile, endTile);
        if (path) return path;

        // 尝试一个拐点连接
        path = this.tryOneCornerConnect(start, end, startTile, endTile);
        if (path) return path;

        // 尝试两个拐点连接
        path = this.tryTwoCornerConnect(start, end, startTile, endTile);
        if (path) return path;

        return null;
    }

    /**
     * 尝试直线连接
     */
    private tryDirectConnect(start: Point, end: Point, startTile: Tile, endTile: Tile): Point[] | null {
        if (this.canDirectConnect(start, end, startTile, endTile)) {
            return [start, end];
        }
        return null;
    }

    /**
     * 判断两点是否可以直线连接
     * 规则：路径上不能有障碍物（可选中的图标）
     */
    private canDirectConnect(start: Point, end: Point, startTile: Tile, endTile: Tile): boolean {
        // 同一行
        if (start.row === end.row) {
            const minCol = Math.min(start.col, end.col);
            const maxCol = Math.max(start.col, end.col);

            for (let col = minCol + 1; col < maxCol; col++) {
                if (this.isBlocked(start.row, col, startTile, endTile)) {
                    return false;
                }
            }
            return true;
        }

        // 同一列
        if (start.col === end.col) {
            const minRow = Math.min(start.row, end.row);
            const maxRow = Math.max(start.row, end.row);

            for (let row = minRow + 1; row < maxRow; row++) {
                if (this.isBlocked(row, start.col, startTile, endTile)) {
                    return false;
                }
            }
            return true;
        }

        return false;
    }

    /**
     * 尝试一个拐点连接
     */
    private tryOneCornerConnect(start: Point, end: Point, startTile: Tile, endTile: Tile): Point[] | null {
        // 拐点1：(start.row, end.col)
        const corner1 = new Point(start.row, end.col);
        if (!this.isBlocked(corner1.row, corner1.col, startTile, endTile)) {
            if (this.canDirectConnect(start, corner1, startTile, endTile) &&
                this.canDirectConnect(corner1, end, startTile, endTile)) {
                return [start, corner1, end];
            }
        }

        // 拐点2：(end.row, start.col)
        const corner2 = new Point(end.row, start.col);
        if (!this.isBlocked(corner2.row, corner2.col, startTile, endTile)) {
            if (this.canDirectConnect(start, corner2, startTile, endTile) &&
                this.canDirectConnect(corner2, end, startTile, endTile)) {
                return [start, corner2, end];
            }
        }

        return null;
    }

    /**
     * 尝试两个拐点连接
     */
    private tryTwoCornerConnect(start: Point, end: Point, startTile: Tile, endTile: Tile): Point[] | null {
        // 水平方向扫描（从网格外到网格内）
        for (let col = -1; col <= this.cols; col++) {
            const corner1 = new Point(start.row, col);
            const corner2 = new Point(end.row, col);

            // 检查两个拐点是否可用
            const corner1Blocked = col >= 0 && col < this.cols && 
                                   this.isBlocked(corner1.row, corner1.col, startTile, endTile);
            const corner2Blocked = col >= 0 && col < this.cols && 
                                   this.isBlocked(corner2.row, corner2.col, startTile, endTile);

            if (!corner1Blocked && !corner2Blocked) {
                if (this.canDirectConnect(start, corner1, startTile, endTile) &&
                    this.canDirectConnectVertical(corner1, corner2, startTile, endTile) &&
                    this.canDirectConnect(corner2, end, startTile, endTile)) {
                    return [start, corner1, corner2, end];
                }
            }
        }

        // 垂直方向扫描
        for (let row = -1; row <= this.rows; row++) {
            const corner1 = new Point(row, start.col);
            const corner2 = new Point(row, end.col);

            const corner1Blocked = row >= 0 && row < this.rows && 
                                   this.isBlocked(corner1.row, corner1.col, startTile, endTile);
            const corner2Blocked = row >= 0 && row < this.rows && 
                                   this.isBlocked(corner2.row, corner2.col, startTile, endTile);

            if (!corner1Blocked && !corner2Blocked) {
                if (this.canDirectConnectVertical(start, corner1, startTile, endTile) &&
                    this.canDirectConnect(corner1, corner2, startTile, endTile) &&
                    this.canDirectConnectVertical(corner2, end, startTile, endTile)) {
                    return [start, corner1, corner2, end];
                }
            }
        }

        return null;
    }

    /**
     * 垂直方向直线连接检查
     */
    private canDirectConnectVertical(start: Point, end: Point, startTile: Tile, endTile: Tile): boolean {
        if (start.col !== end.col) {
            return false;
        }

        const minRow = Math.min(start.row, end.row);
        const maxRow = Math.max(start.row, end.row);

        for (let row = minRow + 1; row < maxRow; row++) {
            // 允许边界外的点
            if (row < 0 || row >= this.rows) {
                continue;
            }
            if (this.isBlocked(row, start.col, startTile, endTile)) {
                return false;
            }
        }
        return true;
    }

    /**
     * 判断位置是否被阻挡
     * 规则：只有可选中的图标才会阻挡路径
     */
    private isBlocked(row: number, col: number, excludeTile1: Tile, excludeTile2: Tile): boolean {
        // 边界外不阻挡
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            return false;
        }

        // 检查该位置是否有可选中的图标
        for (const tile of this.tiles) {
            // 排除起点和终点图标
            if (tile.id === excludeTile1.id || tile.id === excludeTile2.id) {
                continue;
            }

            // 已消除的图标不阻挡
            if (tile.visibility === VisibilityState.REMOVED) {
                continue;
            }

            // 只有可选中的图标才会阻挡路径
            // 分层规则：模糊可见或隐藏的图标不阻挡路径
            if (!tile.isSelectable()) {
                continue;
            }

            // 检查图标是否占据该位置
            if (tile.position.row === row && tile.position.col === col) {
                return true;
            }
        }

        return false;
    }

    /**
     * 查找所有可消除的配对
     */
    public findAllMatches(): Array<{ tile1: Tile; tile2: Tile; path: Point[] }> {
        const matches: Array<{ tile1: Tile; tile2: Tile; path: Point[] }> = [];
        const selectableTiles = this.tiles.filter(tile => tile.isSelectable());

        for (let i = 0; i < selectableTiles.length; i++) {
            for (let j = i + 1; j < selectableTiles.length; j++) {
                const tile1 = selectableTiles[i];
                const tile2 = selectableTiles[j];

                if (tile1.iconType === tile2.iconType) {
                    const path = this.findPath(tile1, tile2);
                    if (path) {
                        matches.push({ tile1, tile2, path });
                    }
                }
            }
        }

        return matches;
    }

    /**
     * 检查是否还有可消除的配对
     */
    public hasAvailableMatch(): boolean {
        const selectableTiles = this.tiles.filter(tile => tile.isSelectable());

        for (let i = 0; i < selectableTiles.length; i++) {
            for (let j = i + 1; j < selectableTiles.length; j++) {
                const tile1 = selectableTiles[i];
                const tile2 = selectableTiles[j];

                if (tile1.iconType === tile2.iconType) {
                    const path = this.findPath(tile1, tile2);
                    if (path) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    /**
     * 获取一个提示（返回一对可消除的图标）
     */
    public getHint(): { tile1: Tile; tile2: Tile; path: Point[] } | null {
        const matches = this.findAllMatches();
        if (matches.length > 0) {
            // 随机返回一个匹配
            return matches[Math.floor(Math.random() * matches.length)];
        }
        return null;
    }
}
