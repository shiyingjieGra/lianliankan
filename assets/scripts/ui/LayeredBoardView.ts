import { _decorator, Component, Node, Prefab, instantiate, Graphics, Color, Vec3 } from 'cc';
import { GameConfig } from '../game/GameConfig';
import { GameManager } from '../game/GameManager';
import { Tile } from '../game/Tile';
import { Point } from '../game/Point';
import { TileView } from './TileView';

const { ccclass, property } = _decorator;

/**
 * 分层棋盘视图组件
 */
@ccclass('LayeredBoardView')
export class LayeredBoardView extends Component {
    @property(Prefab)
    public tilePrefab: Prefab | null = null;

    @property(Node)
    public tilesContainer: Node | null = null;

    @property(Graphics)
    public lineGraphics: Graphics | null = null;

    private _tileViews: Map<string, TileView> = new Map();
    private _gameManager: GameManager | null = null;

    protected onLoad(): void {
        this._gameManager = GameManager.getInstance();
    }

    /**
     * 初始化棋盘视图
     */
    public initBoard(tiles: Tile[]): void {
        this.clearBoard();

        if (!this.tilePrefab || !this.tilesContainer) {
            return;
        }

        // 按层级排序（底层先创建，上层后创建以覆盖）
        const sortedTiles = [...tiles].sort((a, b) => a.position.layer - b.position.layer);

        // 计算棋盘偏移，使其居中
        const boardWidth = GameConfig.GRID_COLS * GameConfig.CELL_SIZE;
        const boardHeight = GameConfig.GRID_ROWS * GameConfig.CELL_SIZE;
        const offsetX = -boardWidth / 2;
        const offsetY = boardHeight / 2;

        for (const tile of sortedTiles) {
            const tileNode = instantiate(this.tilePrefab);
            tileNode.parent = this.tilesContainer;

            // 设置位置
            const x = offsetX + tile.rect.x + tile.rect.width / 2;
            const y = offsetY - tile.rect.y - tile.rect.height / 2;
            tileNode.setPosition(x, y, 0);

            // 初始化视图组件
            const tileView = tileNode.getComponent(TileView);
            if (tileView) {
                tileView.init(tile);
                tileView.setClickCallback(this.onTileClick.bind(this));
                this._tileViews.set(tile.id, tileView);
            }
        }
    }

    /**
     * 清空棋盘
     */
    private clearBoard(): void {
        this._tileViews.forEach((view, id) => {
            view.node.destroy();
        });
        this._tileViews.clear();

        if (this.lineGraphics) {
            this.lineGraphics.clear();
        }
    }

    /**
     * 刷新棋盘（重排后）
     */
    public refreshBoard(tiles: Tile[]): void {
        this.initBoard(tiles);
    }

    /**
     * 方块点击回调
     */
    private onTileClick(tileId: string): void {
        this._gameManager?.onTileClick(tileId);
    }

    /**
     * 选中图标
     */
    public selectTile(tile: Tile): void {
        const view = this._tileViews.get(tile.id);
        view?.showSelectFrame();
    }

    /**
     * 取消选中图标
     */
    public deselectTile(tile: Tile): void {
        const view = this._tileViews.get(tile.id);
        view?.hideSelectFrame();
    }

    /**
     * 播放匹配成功动画
     */
    public playMatchAnimation(tile1: Tile, tile2: Tile, path: Point[], callback?: () => void): void {
        // 绘制连线
        this.drawPath(path);

        // 延迟后消除
        this.scheduleOnce(() => {
            this.clearPath();

            const view1 = this._tileViews.get(tile1.id);
            const view2 = this._tileViews.get(tile2.id);

            let completed = 0;
            const checkComplete = () => {
                completed++;
                if (completed >= 2) {
                    this._tileViews.delete(tile1.id);
                    this._tileViews.delete(tile2.id);
                    callback?.();
                }
            };

            view1?.playMatchAnimation(checkComplete) || checkComplete();
            view2?.playMatchAnimation(checkComplete) || checkComplete();
        }, GameConfig.LINE_DURATION);
    }

    /**
     * 播放匹配失败动画
     */
    public playFailAnimation(tile1: Tile, tile2: Tile): void {
        const view1 = this._tileViews.get(tile1.id);
        const view2 = this._tileViews.get(tile2.id);

        view1?.playFailAnimation();
        view2?.playFailAnimation();
    }

    /**
     * 更新图标可见性
     */
    public updateTileVisibility(tiles: Tile[]): void {
        for (const tile of tiles) {
            const view = this._tileViews.get(tile.id);
            if (view) {
                view.syncTile(tile);
                view.playRevealAnimation();
            }
        }
    }

    /**
     * 显示提示
     */
    public showHint(tile1: Tile, tile2: Tile): void {
        const view1 = this._tileViews.get(tile1.id);
        const view2 = this._tileViews.get(tile2.id);

        view1?.playHintAnimation();
        view2?.playHintAnimation();
    }

    /**
     * 绘制路径
     */
    private drawPath(path: Point[]): void {
        if (!this.lineGraphics || path.length < 2) return;

        const boardWidth = GameConfig.GRID_COLS * GameConfig.CELL_SIZE;
        const boardHeight = GameConfig.GRID_ROWS * GameConfig.CELL_SIZE;
        const offsetX = -boardWidth / 2;
        const offsetY = boardHeight / 2;

        this.lineGraphics.clear();
        this.lineGraphics.strokeColor = new Color().fromHEX(GameConfig.LINE_COLOR);
        this.lineGraphics.lineWidth = GameConfig.LINE_WIDTH;

        const startPos = this.getPathPosition(path[0], offsetX, offsetY);
        this.lineGraphics.moveTo(startPos.x, startPos.y);

        for (let i = 1; i < path.length; i++) {
            const pos = this.getPathPosition(path[i], offsetX, offsetY);
            this.lineGraphics.lineTo(pos.x, pos.y);
        }

        this.lineGraphics.stroke();
    }

    /**
     * 获取路径点的屏幕坐标
     */
    private getPathPosition(point: Point, offsetX: number, offsetY: number): Vec3 {
        const x = offsetX + point.col * GameConfig.CELL_SIZE + GameConfig.CELL_SIZE / 2;
        const y = offsetY - point.row * GameConfig.CELL_SIZE - GameConfig.CELL_SIZE / 2;
        return new Vec3(x, y, 0);
    }

    /**
     * 清除路径
     */
    private clearPath(): void {
        if (this.lineGraphics) {
            this.lineGraphics.clear();
        }
    }
}
