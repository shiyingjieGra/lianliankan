import { _decorator, Component, Node, Sprite, Color, tween, Vec3, UITransform, UIOpacity } from 'cc';
import { GameConfig, VisibilityState, IconType } from '../game/GameConfig';
import { Tile } from '../game/Tile';

const { ccclass, property } = _decorator;

/**
 * 图标颜色映射（临时，正式版使用图片资源）
 */
const ICON_COLORS: { [key: number]: Color } = {
    [IconType.APPLE]: new Color(255, 100, 100),      // 红色 - 苹果
    [IconType.BANANA]: new Color(255, 230, 100),     // 黄色 - 香蕉
    [IconType.ORANGE]: new Color(255, 165, 0),       // 橙色 - 橙子
    [IconType.CAT]: new Color(200, 150, 100),        // 棕色 - 猫
    [IconType.DOG]: new Color(150, 100, 50),         // 深棕 - 狗
    [IconType.RABBIT]: new Color(255, 200, 200),     // 粉色 - 兔
    [IconType.PEN]: new Color(100, 100, 200),        // 蓝色 - 笔
    [IconType.NOTEBOOK]: new Color(200, 200, 100),   // 浅黄 - 本
};

/**
 * 分层图标视图组件
 */
@ccclass('TileView')
export class TileView extends Component {
    @property(Sprite)
    public iconSprite: Sprite | null = null;

    @property(Node)
    public selectFrame: Node | null = null;

    @property(Node)
    public blurOverlay: Node | null = null;  // 毛玻璃效果覆盖层

    @property(UIOpacity)
    public uiOpacity: UIOpacity | null = null;

    private _tile: Tile | null = null;
    private _clickCallback: ((tileId: string) => void) | null = null;

    /**
     * 初始化图标视图
     */
    public init(tile: Tile): void {
        this._tile = tile;
        this.updateDisplay();
        this.updateVisibility();
        this.hideSelectFrame();
    }

    /**
     * 设置点击回调
     */
    public setClickCallback(callback: (tileId: string) => void): void {
        this._clickCallback = callback;
    }

    /**
     * 获取关联的 Tile 数据
     */
    public getTile(): Tile | null {
        return this._tile;
    }

    /**
     * 更新显示（图标类型）
     */
    private updateDisplay(): void {
        if (!this._tile || !this.iconSprite) return;

        // 设置图标颜色（临时方案）
        const color = ICON_COLORS[this._tile.iconType] || new Color(128, 128, 128);
        this.iconSprite.color = color;

        // 设置位置（根据分层偏移）
        const pos = new Vec3(
            this._tile.rect.x + this._tile.rect.width / 2,
            -this._tile.rect.y - this._tile.rect.height / 2,  // Y轴翻转
            0
        );
        this.node.setPosition(pos);

        // 设置层级（用于渲染顺序）
        // 层级越高的图标 zIndex 越大，显示在上面
        const uiTransform = this.node.getComponent(UITransform);
        if (uiTransform) {
            // 使用 siblingIndex 控制渲染顺序
        }
    }

    /**
     * 更新可见性状态
     */
    public updateVisibility(): void {
        if (!this._tile) return;

        switch (this._tile.visibility) {
            case VisibilityState.VISIBLE:
                this.showNormal();
                break;
            case VisibilityState.BLUR:
                this.showBlur();
                break;
            case VisibilityState.HIDDEN:
                this.showHidden();
                break;
            case VisibilityState.REMOVED:
                this.node.active = false;
                break;
        }
    }

    /**
     * 显示正常状态（完全可见可选中）
     */
    private showNormal(): void {
        this.node.active = true;
        
        if (this.uiOpacity) {
            this.uiOpacity.opacity = 255;
        }

        if (this.blurOverlay) {
            this.blurOverlay.active = false;
        }

        // 添加高亮描边（白色2px）
        // 这里需要在预制体中设置好描边效果
    }

    /**
     * 显示模糊状态（毛玻璃效果，不可选中）
     */
    private showBlur(): void {
        this.node.active = true;

        if (this.uiOpacity) {
            this.uiOpacity.opacity = 180;  // 半透明
        }

        if (this.blurOverlay) {
            this.blurOverlay.active = true;
        }
    }

    /**
     * 显示隐藏状态（完全被遮挡）
     */
    private showHidden(): void {
        // 完全隐藏或极低透明度
        if (this.uiOpacity) {
            this.uiOpacity.opacity = 50;
        }

        if (this.blurOverlay) {
            this.blurOverlay.active = true;
        }
    }

    /**
     * 显示选中框
     */
    public showSelectFrame(): void {
        if (this.selectFrame) {
            this.selectFrame.active = true;
        }

        // 放大效果
        tween(this.node)
            .to(0.1, { scale: new Vec3(GameConfig.SELECT_SCALE, GameConfig.SELECT_SCALE, 1) })
            .start();
    }

    /**
     * 隐藏选中框
     */
    public hideSelectFrame(): void {
        if (this.selectFrame) {
            this.selectFrame.active = false;
        }

        // 恢复原始大小
        tween(this.node)
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .start();
    }

    /**
     * 播放消除动画
     */
    public playMatchAnimation(callback?: () => void): void {
        tween(this.node)
            .to(0.15, { scale: new Vec3(1.3, 1.3, 1) })
            .to(0.15, { scale: new Vec3(0, 0, 1) })
            .call(() => {
                this.node.active = false;
                callback?.();
            })
            .start();

        // 渐隐效果
        if (this.uiOpacity) {
            tween(this.uiOpacity)
                .to(0.3, { opacity: 0 })
                .start();
        }
    }

    /**
     * 播放匹配失败动画（抖动+红色闪烁）
     */
    public playFailAnimation(): void {
        const originalPos = this.node.position.clone();
        const originalColor = this.iconSprite?.color.clone();

        // 红色闪烁
        if (this.iconSprite) {
            this.iconSprite.color = new Color(255, 0, 0);
        }

        // 抖动
        tween(this.node)
            .to(0.05, { position: new Vec3(originalPos.x - 5, originalPos.y, originalPos.z) })
            .to(0.05, { position: new Vec3(originalPos.x + 5, originalPos.y, originalPos.z) })
            .to(0.05, { position: new Vec3(originalPos.x - 5, originalPos.y, originalPos.z) })
            .to(0.05, { position: new Vec3(originalPos.x + 5, originalPos.y, originalPos.z) })
            .to(0.05, { position: originalPos })
            .call(() => {
                // 恢复原色
                if (this.iconSprite && originalColor) {
                    this.iconSprite.color = originalColor;
                }
            })
            .start();
    }

    /**
     * 播放提示动画（闪烁）
     */
    public playHintAnimation(): void {
        const originalScale = this.node.scale.clone();

        tween(this.node)
            .to(0.2, { scale: new Vec3(1.2, 1.2, 1) })
            .to(0.2, { scale: originalScale })
            .to(0.2, { scale: new Vec3(1.2, 1.2, 1) })
            .to(0.2, { scale: originalScale })
            .start();

        // 选中框闪烁
        if (this.selectFrame) {
            this.selectFrame.active = true;
            this.scheduleOnce(() => {
                if (this.selectFrame) {
                    this.selectFrame.active = false;
                }
            }, 1);
        }
    }

    /**
     * 播放可见性变化动画（从模糊变清晰）
     */
    public playRevealAnimation(): void {
        if (this.uiOpacity) {
            tween(this.uiOpacity)
                .to(0.3, { opacity: 255 })
                .start();
        }

        if (this.blurOverlay) {
            tween(this.blurOverlay)
                .to(0.3, { scale: new Vec3(0, 0, 1) })
                .call(() => {
                    if (this.blurOverlay) {
                        this.blurOverlay.active = false;
                        this.blurOverlay.setScale(1, 1, 1);
                    }
                })
                .start();
        }
    }

    /**
     * 点击事件处理
     */
    protected onTileClick(): void {
        if (!this._tile) return;

        // 只有可选中的图标才能点击
        if (!this._tile.isSelectable()) {
            return;
        }

        this._clickCallback?.(this._tile.id);
    }

    /**
     * 同步 Tile 数据变化
     */
    public syncTile(tile: Tile): void {
        this._tile = tile;
        this.updateVisibility();
    }
}
