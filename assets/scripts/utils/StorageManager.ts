import { GameConfig } from '../game/GameConfig';

/**
 * 关卡数据
 */
export interface LevelData {
    level: number;
    unlocked: boolean;
    completed: boolean;
    highScore: number;
    stars: number;
}

/**
 * 玩家数据
 */
export interface PlayerData {
    coins: number;
    currentLevel: number;
    levels: { [level: number]: LevelData };
    soundEnabled: boolean;
    musicEnabled: boolean;
}

/**
 * 存储管理器 - 处理本地数据存储
 * 支持微信小游戏 wx.setStorageSync / wx.getStorageSync
 */
export class StorageManager {
    private static readonly STORAGE_KEY = 'shadow_link_game_data';
    private static _playerData: PlayerData | null = null;

    /**
     * 初始化存储
     */
    public static init(): void {
        this.loadData();
    }

    /**
     * 获取玩家数据
     */
    public static getPlayerData(): PlayerData {
        if (!this._playerData) {
            this.loadData();
        }
        return this._playerData!;
    }

    /**
     * 加载数据
     */
    private static loadData(): void {
        try {
            // 尝试使用微信小游戏API
            if (typeof wx !== 'undefined' && wx.getStorageSync) {
                const data = wx.getStorageSync(this.STORAGE_KEY);
                if (data) {
                    this._playerData = JSON.parse(data);
                    return;
                }
            } else {
                // 使用 localStorage
                const data = localStorage.getItem(this.STORAGE_KEY);
                if (data) {
                    this._playerData = JSON.parse(data);
                    return;
                }
            }
        } catch (e) {
            console.error('加载数据失败:', e);
        }

        // 初始化默认数据
        this._playerData = this.createDefaultData();
        this.saveData();
    }

    /**
     * 保存数据
     */
    public static saveData(): void {
        if (!this._playerData) return;

        try {
            const data = JSON.stringify(this._playerData);
            
            if (typeof wx !== 'undefined' && wx.setStorageSync) {
                wx.setStorageSync(this.STORAGE_KEY, data);
            } else {
                localStorage.setItem(this.STORAGE_KEY, data);
            }
        } catch (e) {
            console.error('保存数据失败:', e);
        }
    }

    /**
     * 创建默认数据
     */
    private static createDefaultData(): PlayerData {
        const levels: { [level: number]: LevelData } = {};
        
        for (let i = 1; i <= GameConfig.TOTAL_LEVELS; i++) {
            levels[i] = {
                level: i,
                unlocked: i <= 1,  // 只解锁第一关
                completed: false,
                highScore: 0,
                stars: 0,
            };
        }

        return {
            coins: 100,
            currentLevel: 1,
            levels,
            soundEnabled: true,
            musicEnabled: true,
        };
    }

    /**
     * 获取关卡数据
     */
    public static getLevelData(level: number): LevelData | null {
        const data = this.getPlayerData();
        return data.levels[level] || null;
    }

    /**
     * 更新关卡完成状态
     */
    public static updateLevelComplete(level: number, score: number, stars: number): void {
        const data = this.getPlayerData();
        
        if (data.levels[level]) {
            const levelData = data.levels[level];
            levelData.completed = true;
            levelData.stars = Math.max(levelData.stars, stars);
            levelData.highScore = Math.max(levelData.highScore, score);
        }

        // 解锁下一关
        if (level < GameConfig.TOTAL_LEVELS && data.levels[level + 1]) {
            data.levels[level + 1].unlocked = true;
        }

        // 更新当前关卡进度
        if (level >= data.currentLevel) {
            data.currentLevel = Math.min(level + 1, GameConfig.TOTAL_LEVELS);
        }

        this.saveData();
    }

    /**
     * 获取积分
     */
    public static getCoins(): number {
        return this.getPlayerData().coins;
    }

    /**
     * 设置积分
     */
    public static setCoins(coins: number): void {
        this.getPlayerData().coins = coins;
        this.saveData();
    }

    /**
     * 增加积分
     */
    public static addCoins(amount: number): void {
        this.getPlayerData().coins += amount;
        this.saveData();
    }

    /**
     * 扣除积分
     */
    public static spendCoins(amount: number): boolean {
        const data = this.getPlayerData();
        if (data.coins >= amount) {
            data.coins -= amount;
            this.saveData();
            return true;
        }
        return false;
    }

    /**
     * 获取当前进度关卡
     */
    public static getCurrentLevel(): number {
        return this.getPlayerData().currentLevel;
    }

    /**
     * 获取总星数
     */
    public static getTotalStars(): number {
        const data = this.getPlayerData();
        let total = 0;
        for (const level of Object.values(data.levels)) {
            total += level.stars;
        }
        return total;
    }

    /**
     * 获取已完成关卡数
     */
    public static getCompletedLevels(): number {
        const data = this.getPlayerData();
        return Object.values(data.levels).filter(l => l.completed).length;
    }

    /**
     * 音效开关
     */
    public static isSoundEnabled(): boolean {
        return this.getPlayerData().soundEnabled;
    }

    public static setSoundEnabled(enabled: boolean): void {
        this.getPlayerData().soundEnabled = enabled;
        this.saveData();
    }

    /**
     * 音乐开关
     */
    public static isMusicEnabled(): boolean {
        return this.getPlayerData().musicEnabled;
    }

    public static setMusicEnabled(enabled: boolean): void {
        this.getPlayerData().musicEnabled = enabled;
        this.saveData();
    }

    /**
     * 清除所有数据
     */
    public static clearAll(): void {
        this._playerData = this.createDefaultData();
        this.saveData();
    }
}

// 声明微信小游戏类型
declare const wx: {
    getStorageSync: (key: string) => string;
    setStorageSync: (key: string, data: string) => void;
};
