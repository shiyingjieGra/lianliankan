import { GameConfig, getLevelConfig } from '../game/GameConfig';
import { StorageManager, LevelData } from './StorageManager';

/**
 * 关卡管理器
 * 负责关卡进度、解锁、评分等功能
 */
export class LevelManager {
    private static _instance: LevelManager | null = null;

    private constructor() {
        StorageManager.init();
    }

    /**
     * 获取单例实例
     */
    public static getInstance(): LevelManager {
        if (!LevelManager._instance) {
            LevelManager._instance = new LevelManager();
        }
        return LevelManager._instance;
    }

    /**
     * 获取关卡信息
     */
    public getLevelInfo(level: number): LevelData | null {
        return StorageManager.getLevelData(level);
    }

    /**
     * 检查关卡是否解锁
     */
    public isLevelUnlocked(level: number): boolean {
        // 免费关卡（前5关）始终解锁
        if (level <= GameConfig.FREE_LEVELS) {
            const data = StorageManager.getLevelData(level);
            return data?.unlocked || level === 1;
        }
        
        // 其他关卡需要前一关完成
        const data = StorageManager.getLevelData(level);
        return data?.unlocked || false;
    }

    /**
     * 获取关卡配置
     */
    public getLevelConfig(level: number): { layers: number; time: number; pairs: number } {
        return getLevelConfig(level);
    }

    /**
     * 完成关卡
     */
    public completeLevel(level: number, score: number, remainingTime: number): { stars: number; isNewRecord: boolean } {
        const config = getLevelConfig(level);
        
        // 计算最终得分（包含时间奖励）
        const timeBonus = remainingTime * GameConfig.SCORE_TIME_BONUS;
        const finalScore = score + timeBonus;
        
        // 计算星级
        const stars = this.calculateStars(level, finalScore);
        
        // 获取旧记录
        const oldData = StorageManager.getLevelData(level);
        const isNewRecord = !oldData || finalScore > oldData.highScore;
        
        // 保存进度
        StorageManager.updateLevelComplete(level, finalScore, stars);
        
        return { stars, isNewRecord };
    }

    /**
     * 计算星级
     */
    private calculateStars(level: number, score: number): number {
        const config = getLevelConfig(level);
        const maxScore = config.pairs * GameConfig.SCORE_PER_MATCH + config.time * GameConfig.SCORE_TIME_BONUS;
        const ratio = score / maxScore;

        if (ratio >= 0.8) return 3;
        if (ratio >= 0.5) return 2;
        return 1;
    }

    /**
     * 获取当前进度
     */
    public getCurrentProgress(): number {
        return StorageManager.getCurrentLevel();
    }

    /**
     * 获取所有关卡数据（用于关卡选择界面）
     */
    public getAllLevelsData(): LevelData[] {
        const levels: LevelData[] = [];
        for (let i = 1; i <= GameConfig.TOTAL_LEVELS; i++) {
            const data = StorageManager.getLevelData(i);
            if (data) {
                levels.push(data);
            }
        }
        return levels;
    }

    /**
     * 获取统计数据
     */
    public getStatistics(): { totalStars: number; completedLevels: number; totalLevels: number } {
        return {
            totalStars: StorageManager.getTotalStars(),
            completedLevels: StorageManager.getCompletedLevels(),
            totalLevels: GameConfig.TOTAL_LEVELS,
        };
    }
}
