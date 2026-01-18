/**
 * 叠影连连看 - 游戏配置
 */
export const GameConfig = {
    // ========== 网格配置 ==========
    GRID_ROWS: 6,               // 网格行数
    GRID_COLS: 6,               // 网格列数
    CELL_SIZE: 50,              // 格子尺寸(px)
    
    // ========== 分层配置 ==========
    MIN_LAYERS: 3,              // 最小层数
    MAX_LAYERS: 5,              // 最大层数
    OVERLAP_MIN: 0.3,           // 最小重叠比例
    OVERLAP_MAX: 0.7,           // 最大重叠比例
    
    // ========== 可见性配置 ==========
    VISIBILITY_BLUR_MIN: 0.25,  // 模糊可见最小露出比例
    VISIBILITY_BLUR_MAX: 0.50,  // 模糊可见最大露出比例
    VISIBILITY_SELECTABLE: 0.50, // 可选中最小露出比例
    
    // ========== 图标配置 ==========
    ICON_SIZE: 40,              // 图标尺寸(px)
    ICON_TYPES: 8,              // 图标类型数量（水果3+动物3+文具2）
    
    // ========== 游戏规则 ==========
    DEFAULT_TIME: 90,           // 默认关卡时间(秒)
    MAX_TURNS: 2,               // 最大拐点数
    HINT_COST: 10,              // 提示消耗积分
    SHUFFLE_COST: 20,           // 重排消耗积分
    MAX_HINTS_PER_LEVEL: 3,     // 每关最大提示次数
    
    // ========== 计分配置 ==========
    SCORE_PER_MATCH: 10,        // 每对消除得分
    SCORE_TIME_BONUS: 2,        // 剩余时间奖励倍数
    
    // ========== 动画配置 ==========
    SELECT_SCALE: 1.1,          // 选中放大比例
    LINE_COLOR: '#FFFF00',      // 连线颜色（黄色）
    LINE_WIDTH: 3,              // 连线宽度
    LINE_DURATION: 0.3,         // 连线显示时间
    
    // ========== 关卡配置 ==========
    TOTAL_LEVELS: 50,           // 总关卡数
    FREE_LEVELS: 5,             // 免费关卡数
};

/**
 * 图标类型枚举
 */
export enum IconType {
    NONE = 0,
    // 水果
    APPLE = 1,
    BANANA = 2,
    ORANGE = 3,
    // 动物
    CAT = 4,
    DOG = 5,
    RABBIT = 6,
    // 文具
    PEN = 7,
    NOTEBOOK = 8,
}

/**
 * 图标可见性状态
 */
export enum VisibilityState {
    HIDDEN = 'hidden',          // 完全被遮挡，不可见
    BLUR = 'blur',              // 模糊可见（25%-50%），不可选中
    VISIBLE = 'visible',        // 完全可见（≥50%），可选中可消除
    REMOVED = 'removed',        // 已被消除
}

/**
 * 游戏状态枚举
 */
export enum GameState {
    IDLE = 'idle',
    LOADING = 'loading',
    PLAYING = 'playing',
    PAUSED = 'paused',
    WIN = 'win',
    LOSE = 'lose',
}

/**
 * 关卡难度配置
 */
export const LevelConfig: { [level: number]: { layers: number; time: number; pairs: number } } = {
    1: { layers: 3, time: 120, pairs: 12 },
    2: { layers: 3, time: 110, pairs: 14 },
    3: { layers: 3, time: 100, pairs: 16 },
    4: { layers: 3, time: 95, pairs: 18 },
    5: { layers: 3, time: 90, pairs: 20 },
    // 6-10关：4层
    6: { layers: 4, time: 100, pairs: 18 },
    7: { layers: 4, time: 95, pairs: 20 },
    8: { layers: 4, time: 90, pairs: 22 },
    9: { layers: 4, time: 85, pairs: 24 },
    10: { layers: 4, time: 80, pairs: 26 },
    // 11+关：5层（后续可扩展）
};

/**
 * 获取关卡配置
 */
export function getLevelConfig(level: number): { layers: number; time: number; pairs: number } {
    if (LevelConfig[level]) {
        return LevelConfig[level];
    }
    // 默认配置（11关及以后）
    return {
        layers: 5,
        time: Math.max(60, 90 - (level - 10) * 2),
        pairs: Math.min(30, 20 + (level - 10)),
    };
}
