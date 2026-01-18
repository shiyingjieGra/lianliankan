import { _decorator, Component, Label, Node, Button, ProgressBar } from 'cc';
import { GameConfig, GameState } from '../game/GameConfig';
import { GameManager, GameEventCallbacks } from '../game/GameManager';
import { Tile } from '../game/Tile';
import { Point } from '../game/Point';
import { LayeredBoardView } from './LayeredBoardView';
import { LevelManager } from '../utils/LevelManager';

const { ccclass, property } = _decorator;

/**
 * 叠影连连看 - 游戏主场景
 */
@ccclass('GameScene')
export class GameScene extends Component {
    // ========== 棋盘 ==========
    @property(LayeredBoardView)
    public boardView: LayeredBoardView | null = null;

    // ========== 顶部UI ==========
    @property(Label)
    public levelLabel: Label | null = null;

    @property(Label)
    public scoreLabel: Label | null = null;

    @property(Label)
    public timeLabel: Label | null = null;

    @property(ProgressBar)
    public timeProgress: ProgressBar | null = null;

    @property(Label)
    public coinsLabel: Label | null = null;

    // ========== 底部按钮 ==========
    @property(Button)
    public hintButton: Button | null = null;

    @property(Button)
    public shuffleButton: Button | null = null;

    @property(Button)
    public pauseButton: Button | null = null;

    // ========== 弹窗面板 ==========
    @property(Node)
    public pausePanel: Node | null = null;

    @property(Node)
    public winPanel: Node | null = null;

    @property(Node)
    public losePanel: Node | null = null;

    @property(Node)
    public noMovesPanel: Node | null = null;

    // ========== 结果显示 ==========
    @property(Label)
    public finalScoreLabel: Label | null = null;

    @property(Node)
    public star1: Node | null = null;

    @property(Node)
    public star2: Node | null = null;

    @property(Node)
    public star3: Node | null = null;

    private _gameManager: GameManager | null = null;
    private _levelManager: LevelManager | null = null;
    private _currentLevel: number = 1;
    private _maxTime: number = GameConfig.DEFAULT_TIME;

    protected onLoad(): void {
        this._gameManager = GameManager.getInstance();
        this._levelManager = LevelManager.getInstance();
        this.setupCallbacks();
        this.hideAllPanels();
    }

    protected start(): void {
        // 默认从第一关开始，或者从存储读取
        const savedLevel = this._levelManager?.getCurrentProgress() || 1;
        this.startLevel(savedLevel);
    }

    /**
     * 设置游戏回调
     */
    private setupCallbacks(): void {
        if (!this._gameManager) return;

        const callbacks: GameEventCallbacks = {
            onTileSelected: this.onTileSelected.bind(this),
            onTileDeselected: this.onTileDeselected.bind(this),
            onMatchSuccess: this.onMatchSuccess.bind(this),
            onMatchFailed: this.onMatchFailed.bind(this),
            onTileVisibilityChanged: this.onTileVisibilityChanged.bind(this),
            onScoreChanged: this.onScoreChanged.bind(this),
            onTimeChanged: this.onTimeChanged.bind(this),
            onCoinsChanged: this.onCoinsChanged.bind(this),
            onGameStateChanged: this.onGameStateChanged.bind(this),
            onBoardGenerated: this.onBoardGenerated.bind(this),
            onBoardReshuffled: this.onBoardReshuffled.bind(this),
            onHintShown: this.onHintShown.bind(this),
            onLevelComplete: this.onLevelComplete.bind(this),
            onGameOver: this.onGameOver.bind(this),
            onNoMoreMoves: this.onNoMoreMoves.bind(this),
        };

        this._gameManager.setCallbacks(callbacks);
    }

    /**
     * 开始关卡
     */
    public startLevel(level: number): void {
        this._currentLevel = level;
        this.hideAllPanels();

        // 获取关卡配置
        const config = this._levelManager?.getLevelConfig(level);
        if (config) {
            this._maxTime = config.time;
        }

        // 更新关卡显示
        if (this.levelLabel) {
            this.levelLabel.string = `第${level}关/${GameConfig.TOTAL_LEVELS}关`;
        }

        // 启动游戏
        this._gameManager?.startLevel(level);
    }

    // ========== 按钮事件 ==========

    /**
     * 提示按钮
     */
    public onHintClick(): void {
        const success = this._gameManager?.useHint();
        if (!success) {
            // 显示提示不足或积分不足
            console.log('提示次数用尽或积分不足');
        }
    }

    /**
     * 重排按钮
     */
    public onShuffleClick(): void {
        const success = this._gameManager?.useShuffle();
        if (!success) {
            console.log('积分不足');
        }
    }

    /**
     * 暂停按钮
     */
    public onPauseClick(): void {
        this._gameManager?.pauseGame();
        if (this.pausePanel) {
            this.pausePanel.active = true;
        }
    }

    /**
     * 继续游戏
     */
    public onResumeClick(): void {
        if (this.pausePanel) {
            this.pausePanel.active = false;
        }
        this._gameManager?.resumeGame();
    }

    /**
     * 重新开始
     */
    public onRestartClick(): void {
        this.hideAllPanels();
        this._gameManager?.restartLevel();
    }

    /**
     * 下一关
     */
    public onNextLevelClick(): void {
        this.hideAllPanels();
        this.startLevel(this._currentLevel + 1);
    }

    /**
     * 返回关卡选择
     */
    public onBackToLevelSelect(): void {
        // TODO: 切换到关卡选择场景
        console.log('返回关卡选择');
    }

    /**
     * 看广告复活
     */
    public onWatchAdRevive(): void {
        // TODO: 调用广告SDK
        console.log('观看广告复活');
        // 模拟广告完成
        this.hideAllPanels();
        this._gameManager?.revive(30);
    }

    /**
     * 看广告获取积分
     */
    public onWatchAdForCoins(): void {
        // TODO: 调用广告SDK
        console.log('观看广告获取积分');
        // 模拟广告完成
        this._gameManager?.addCoins(50);
    }

    // ========== 回调处理 ==========

    private onTileSelected(tile: Tile): void {
        this.boardView?.selectTile(tile);
    }

    private onTileDeselected(tile: Tile): void {
        this.boardView?.deselectTile(tile);
    }

    private onMatchSuccess(tile1: Tile, tile2: Tile, path: Point[]): void {
        this.boardView?.playMatchAnimation(tile1, tile2, path);
    }

    private onMatchFailed(tile1: Tile, tile2: Tile): void {
        this.boardView?.playFailAnimation(tile1, tile2);
    }

    private onTileVisibilityChanged(tiles: Tile[]): void {
        this.boardView?.updateTileVisibility(tiles);
    }

    private onScoreChanged(score: number): void {
        if (this.scoreLabel) {
            this.scoreLabel.string = `得分: ${score}`;
        }
    }

    private onTimeChanged(time: number): void {
        if (this.timeLabel) {
            const minutes = Math.floor(time / 60);
            const seconds = time % 60;
            this.timeLabel.string = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }

        if (this.timeProgress) {
            this.timeProgress.progress = time / this._maxTime;
        }
    }

    private onCoinsChanged(coins: number): void {
        if (this.coinsLabel) {
            this.coinsLabel.string = `积分: ${coins}`;
        }
    }

    private onGameStateChanged(state: GameState): void {
        console.log('游戏状态变化:', state);
    }

    private onBoardGenerated(tiles: Tile[]): void {
        this.boardView?.initBoard(tiles);
    }

    private onBoardReshuffled(tiles: Tile[]): void {
        this.boardView?.refreshBoard(tiles);
    }

    private onHintShown(tile1: Tile, tile2: Tile): void {
        this.boardView?.showHint(tile1, tile2);
    }

    private onLevelComplete(level: number, score: number, stars: number): void {
        // 保存进度
        this._levelManager?.completeLevel(level, score, this._gameManager?.getRemainingTime() || 0);

        // 显示胜利面板
        if (this.winPanel) {
            this.winPanel.active = true;
        }

        // 显示得分
        if (this.finalScoreLabel) {
            this.finalScoreLabel.string = `得分: ${score}`;
        }

        // 显示星级
        this.showStars(stars);
    }

    private onGameOver(level: number, score: number): void {
        if (this.losePanel) {
            this.losePanel.active = true;
        }

        if (this.finalScoreLabel) {
            this.finalScoreLabel.string = `得分: ${score}`;
        }
    }

    private onNoMoreMoves(): void {
        if (this.noMovesPanel) {
            this.noMovesPanel.active = true;
        }
    }

    /**
     * 显示星级
     */
    private showStars(stars: number): void {
        if (this.star1) this.star1.active = stars >= 1;
        if (this.star2) this.star2.active = stars >= 2;
        if (this.star3) this.star3.active = stars >= 3;
    }

    /**
     * 隐藏所有弹窗
     */
    private hideAllPanels(): void {
        if (this.pausePanel) this.pausePanel.active = false;
        if (this.winPanel) this.winPanel.active = false;
        if (this.losePanel) this.losePanel.active = false;
        if (this.noMovesPanel) this.noMovesPanel.active = false;
    }
}
