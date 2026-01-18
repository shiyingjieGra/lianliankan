import { GameConfig, GameState, VisibilityState, getLevelConfig } from './GameConfig';
import { Tile } from './Tile';
import { Point } from './Point';
import { LayeredBoardGenerator } from './LayeredBoardGenerator';
import { LayeredPathFinder } from './LayeredPathFinder';

/**
 * 游戏事件回调接口
 */
export interface GameEventCallbacks {
    // 图标交互
    onTileSelected?: (tile: Tile) => void;
    onTileDeselected?: (tile: Tile) => void;
    onMatchSuccess?: (tile1: Tile, tile2: Tile, path: Point[]) => void;
    onMatchFailed?: (tile1: Tile, tile2: Tile) => void;
    
    // 可见性变化
    onTileVisibilityChanged?: (tiles: Tile[]) => void;
    
    // 游戏状态
    onScoreChanged?: (score: number) => void;
    onTimeChanged?: (time: number) => void;
    onCoinsChanged?: (coins: number) => void;
    onGameStateChanged?: (state: GameState) => void;
    
    // 棋盘操作
    onBoardGenerated?: (tiles: Tile[]) => void;
    onBoardReshuffled?: (tiles: Tile[]) => void;
    onHintShown?: (tile1: Tile, tile2: Tile) => void;
    
    // 游戏结果
    onLevelComplete?: (level: number, score: number, stars: number) => void;
    onGameOver?: (level: number, score: number) => void;
    onNoMoreMoves?: () => void;
}

/**
 * 叠影连连看 - 游戏管理器
 */
export class GameManager {
    private static _instance: GameManager | null = null;

    // 核心组件
    private boardGenerator: LayeredBoardGenerator;
    private pathFinder: LayeredPathFinder;
    private tiles: Tile[];

    // 游戏状态
    private gameState: GameState;
    private currentLevel: number;
    private score: number;
    private coins: number;           // 积分（用于道具）
    private remainingTime: number;
    private hintsUsed: number;

    // 选中状态
    private selectedTile: Tile | null;

    // 回调和计时器
    private callbacks: GameEventCallbacks;
    private timerHandle: number | null;

    private constructor() {
        this.boardGenerator = new LayeredBoardGenerator();
        this.tiles = [];
        this.pathFinder = new LayeredPathFinder(this.tiles);
        
        this.gameState = GameState.IDLE;
        this.currentLevel = 1;
        this.score = 0;
        this.coins = 100;  // 初始积分
        this.remainingTime = GameConfig.DEFAULT_TIME;
        this.hintsUsed = 0;
        
        this.selectedTile = null;
        this.callbacks = {};
        this.timerHandle = null;
    }

    /**
     * 获取单例实例
     */
    public static getInstance(): GameManager {
        if (!GameManager._instance) {
            GameManager._instance = new GameManager();
        }
        return GameManager._instance;
    }

    /**
     * 设置事件回调
     */
    public setCallbacks(callbacks: GameEventCallbacks): void {
        this.callbacks = { ...this.callbacks, ...callbacks };
    }

    /**
     * 开始指定关卡
     */
    public startLevel(level: number): void {
        this.currentLevel = level;
        const config = getLevelConfig(level);

        // 重置状态
        this.score = 0;
        this.remainingTime = config.time;
        this.hintsUsed = 0;
        this.selectedTile = null;

        // 生成棋盘
        this.setGameState(GameState.LOADING);
        this.tiles = this.boardGenerator.generate(config.layers, config.pairs);
        this.pathFinder.updateTiles(this.tiles);

        // 通知UI
        this.callbacks.onBoardGenerated?.(this.tiles);
        this.callbacks.onScoreChanged?.(this.score);
        this.callbacks.onTimeChanged?.(this.remainingTime);
        this.callbacks.onCoinsChanged?.(this.coins);

        // 开始游戏
        this.setGameState(GameState.PLAYING);
        this.startTimer();
    }

    /**
     * 重新开始当前关卡
     */
    public restartLevel(): void {
        this.stopTimer();
        this.startLevel(this.currentLevel);
    }

    /**
     * 暂停游戏
     */
    public pauseGame(): void {
        if (this.gameState === GameState.PLAYING) {
            this.stopTimer();
            this.setGameState(GameState.PAUSED);
        }
    }

    /**
     * 恢复游戏
     */
    public resumeGame(): void {
        if (this.gameState === GameState.PAUSED) {
            this.setGameState(GameState.PLAYING);
            this.startTimer();
        }
    }

    /**
     * 处理图标点击
     */
    public onTileClick(tileId: string): void {
        if (this.gameState !== GameState.PLAYING) {
            return;
        }

        const clickedTile = this.tiles.find(t => t.id === tileId);
        if (!clickedTile) {
            return;
        }

        // 只能点击可选中的图标
        if (!clickedTile.isSelectable()) {
            return;
        }

        if (this.selectedTile === null) {
            // 选中第一个图标
            this.selectedTile = clickedTile;
            clickedTile.isSelected = true;
            this.callbacks.onTileSelected?.(clickedTile);
        } else if (this.selectedTile.id === clickedTile.id) {
            // 点击已选中的图标，取消选中
            this.selectedTile.isSelected = false;
            this.callbacks.onTileDeselected?.(this.selectedTile);
            this.selectedTile = null;
        } else {
            // 尝试匹配
            const path = this.pathFinder.findPath(this.selectedTile, clickedTile);

            if (path) {
                // 匹配成功
                this.handleMatchSuccess(this.selectedTile, clickedTile, path);
            } else {
                // 匹配失败
                this.callbacks.onMatchFailed?.(this.selectedTile, clickedTile);
            }

            // 取消选中
            this.selectedTile.isSelected = false;
            this.callbacks.onTileDeselected?.(this.selectedTile);
            this.selectedTile = null;
        }
    }

    /**
     * 处理匹配成功
     */
    private handleMatchSuccess(tile1: Tile, tile2: Tile, path: Point[]): void {
        // 更新分数
        this.score += GameConfig.SCORE_PER_MATCH;
        this.callbacks.onScoreChanged?.(this.score);

        // 通知UI播放动画
        this.callbacks.onMatchSuccess?.(tile1, tile2, path);

        // 消除图标
        tile1.remove();
        tile2.remove();

        // 更新下层图标的可见性（动态显露）
        const affectedTiles1 = this.boardGenerator.onTileRemoved(tile1);
        const affectedTiles2 = this.boardGenerator.onTileRemoved(tile2);
        const allAffectedTiles = [...affectedTiles1, ...affectedTiles2];

        if (allAffectedTiles.length > 0) {
            this.callbacks.onTileVisibilityChanged?.(allAffectedTiles);
        }

        // 更新路径查找器
        this.pathFinder.updateTiles(this.tiles);

        // 检查游戏状态
        this.checkGameStatus();
    }

    /**
     * 检查游戏状态
     */
    private checkGameStatus(): void {
        // 检查是否通关
        const remainingCount = this.boardGenerator.getRemainingCount();
        if (remainingCount === 0) {
            this.onLevelComplete();
            return;
        }

        // 检查是否还有可消除的配对
        if (!this.pathFinder.hasAvailableMatch()) {
            this.callbacks.onNoMoreMoves?.();
            // 自动重排或提示玩家
        }
    }

    /**
     * 关卡完成
     */
    private onLevelComplete(): void {
        this.stopTimer();

        // 计算时间奖励
        const timeBonus = this.remainingTime * GameConfig.SCORE_TIME_BONUS;
        this.score += timeBonus;

        // 计算星级评价
        const stars = this.calculateStars();

        this.setGameState(GameState.WIN);
        this.callbacks.onLevelComplete?.(this.currentLevel, this.score, stars);
    }

    /**
     * 计算星级评价
     */
    private calculateStars(): number {
        const config = getLevelConfig(this.currentLevel);
        const maxScore = config.pairs * GameConfig.SCORE_PER_MATCH + config.time * GameConfig.SCORE_TIME_BONUS;
        const ratio = this.score / maxScore;

        if (ratio >= 0.8) return 3;
        if (ratio >= 0.5) return 2;
        return 1;
    }

    /**
     * 游戏结束（时间耗尽）
     */
    private onGameOver(): void {
        this.stopTimer();
        this.setGameState(GameState.LOSE);
        this.callbacks.onGameOver?.(this.currentLevel, this.score);
    }

    /**
     * 使用提示
     */
    public useHint(): boolean {
        if (this.gameState !== GameState.PLAYING) {
            return false;
        }

        // 检查提示次数
        if (this.hintsUsed >= GameConfig.MAX_HINTS_PER_LEVEL) {
            return false;
        }

        // 检查积分
        if (this.coins < GameConfig.HINT_COST) {
            return false;
        }

        // 获取提示
        const hint = this.pathFinder.getHint();
        if (!hint) {
            return false;
        }

        // 扣除积分
        this.coins -= GameConfig.HINT_COST;
        this.hintsUsed++;
        this.callbacks.onCoinsChanged?.(this.coins);

        // 显示提示
        this.callbacks.onHintShown?.(hint.tile1, hint.tile2);
        return true;
    }

    /**
     * 使用重排
     */
    public useShuffle(): boolean {
        if (this.gameState !== GameState.PLAYING) {
            return false;
        }

        // 检查积分
        if (this.coins < GameConfig.SHUFFLE_COST) {
            return false;
        }

        // 扣除积分
        this.coins -= GameConfig.SHUFFLE_COST;
        this.callbacks.onCoinsChanged?.(this.coins);

        // 重排棋盘
        this.boardGenerator.reshuffle();
        this.tiles = this.boardGenerator.getTiles();
        this.pathFinder.updateTiles(this.tiles);

        // 取消选中
        if (this.selectedTile) {
            this.selectedTile.isSelected = false;
            this.callbacks.onTileDeselected?.(this.selectedTile);
            this.selectedTile = null;
        }

        this.callbacks.onBoardReshuffled?.(this.tiles);
        return true;
    }

    /**
     * 增加积分（看广告等）
     */
    public addCoins(amount: number): void {
        this.coins += amount;
        this.callbacks.onCoinsChanged?.(this.coins);
    }

    /**
     * 复活（增加时间）
     */
    public revive(extraTime: number = 30): void {
        if (this.gameState !== GameState.LOSE) {
            return;
        }

        this.remainingTime = extraTime;
        this.setGameState(GameState.PLAYING);
        this.startTimer();
        this.callbacks.onTimeChanged?.(this.remainingTime);
    }

    // ========== 计时器相关 ==========

    private startTimer(): void {
        this.stopTimer();
        this.timerHandle = window.setInterval(() => {
            this.remainingTime--;
            this.callbacks.onTimeChanged?.(this.remainingTime);

            if (this.remainingTime <= 0) {
                this.onGameOver();
            }
        }, 1000);
    }

    private stopTimer(): void {
        if (this.timerHandle !== null) {
            window.clearInterval(this.timerHandle);
            this.timerHandle = null;
        }
    }

    // ========== 状态设置 ==========

    private setGameState(state: GameState): void {
        this.gameState = state;
        this.callbacks.onGameStateChanged?.(state);
    }

    // ========== Getter 方法 ==========

    public getTiles(): Tile[] {
        return this.tiles;
    }

    public getSelectableTiles(): Tile[] {
        return this.boardGenerator.getSelectableTiles();
    }

    public getCurrentLevel(): number {
        return this.currentLevel;
    }

    public getScore(): number {
        return this.score;
    }

    public getCoins(): number {
        return this.coins;
    }

    public getRemainingTime(): number {
        return this.remainingTime;
    }

    public getHintsUsed(): number {
        return this.hintsUsed;
    }

    public getGameState(): GameState {
        return this.gameState;
    }

    public getSelectedTile(): Tile | null {
        return this.selectedTile;
    }

    public getRemainingTilesCount(): number {
        return this.boardGenerator.getRemainingCount();
    }

    /**
     * 销毁实例
     */
    public destroy(): void {
        this.stopTimer();
        GameManager._instance = null;
    }
}
