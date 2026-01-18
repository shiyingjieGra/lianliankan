/**
 * 坐标点类（用于路径计算）
 */
export class Point {
    public row: number;
    public col: number;
    public layer: number;  // 新增：层级信息

    constructor(row: number = 0, col: number = 0, layer: number = 0) {
        this.row = row;
        this.col = col;
        this.layer = layer;
    }

    /**
     * 判断两个点是否相等（只比较行列，不比较层级）
     */
    public equals(other: Point): boolean {
        return this.row === other.row && this.col === other.col;
    }

    /**
     * 判断两个点是否完全相等（包括层级）
     */
    public equalsWithLayer(other: Point): boolean {
        return this.row === other.row && 
               this.col === other.col && 
               this.layer === other.layer;
    }

    /**
     * 克隆点
     */
    public clone(): Point {
        return new Point(this.row, this.col, this.layer);
    }

    /**
     * 转换为字符串
     */
    public toString(): string {
        return `(${this.row}, ${this.col}, L${this.layer})`;
    }

    /**
     * 获取唯一键值（用于Map/Set）
     */
    public getKey(): string {
        return `${this.row}_${this.col}`;
    }

    /**
     * 获取包含层级的唯一键值
     */
    public getKeyWithLayer(): string {
        return `${this.layer}_${this.row}_${this.col}`;
    }

    /**
     * 计算到另一个点的曼哈顿距离
     */
    public manhattanDistance(other: Point): number {
        return Math.abs(this.row - other.row) + Math.abs(this.col - other.col);
    }
}
