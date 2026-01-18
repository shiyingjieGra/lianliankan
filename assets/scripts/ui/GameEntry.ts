import { _decorator, Component, Node, Label, Sprite, Color, UITransform, 
         Vec3, tween, Graphics, Button, Widget, Canvas, Camera, 
         UIOpacity, Size, instantiate, EventTouch, director } from 'cc';
import { GameConfig, VisibilityState, IconType } from '../game/GameConfig';

const { ccclass, property } = _decorator;

// 简化的 Tile 类
class SimpleTile {
    id: string;
    type: number;
    row: number;
    col: number;
    layer: number;
    offsetX: number;
    offsetY: number;
    exposure: number = 1;
    removed: boolean = false;
    selected: boolean = false;
    node: Node | null = null;

    static readonly GRID_SIZE = 8;   // 8x8 网格
    static readonly CELL_SIZE = 75;  // 格子间距（增大）

    constructor(type: number, row: number, col: number, layer: number) {
        this.id = `${layer}_${row}_${col}_${Math.random()}`;
        this.type = type;
        this.row = row;
        this.col = col;
        this.layer = layer;
        this.offsetX = (Math.random() - 0.5) * 10 * (layer + 1);
        this.offsetY = (Math.random() - 0.5) * 10 * (layer + 1);
    }

    get x() { return this.col * SimpleTile.CELL_SIZE + this.offsetX; }
    get y() { return this.row * SimpleTile.CELL_SIZE + this.offsetY; }
    get isSelectable() { return !this.removed && this.exposure >= 0.5; }
    get isVisible() { return !this.removed && this.exposure >= 0.25; }
}

/**
 * 叠影连连看 - 游戏入口（自动初始化版本）
 */
@ccclass('GameEntry')
export class GameEntry extends Component {
    private tiles: SimpleTile[] = [];
    private selectedTile: SimpleTile | null = null;
    private score: number = 0;
    private coins: number = 100;
    private level: number = 1;
    
    private boardNode: Node | null = null;
    private scoreLabel: Label | null = null;
    private coinsLabel: Label | null = null;
    private levelLabel: Label | null = null;
    private graphics: Graphics | null = null;

    private readonly COLORS = [
        new Color(255, 107, 107),  // 红
        new Color(255, 230, 109),  // 黄
        new Color(255, 169, 77),   // 橙
        new Color(132, 94, 194),   // 紫
        new Color(214, 93, 177),   // 粉
        new Color(255, 150, 113),  // 珊瑚
        new Color(77, 128, 118),   // 青
        new Color(75, 68, 83),     // 深灰
        new Color(100, 181, 246),  // 天蓝
        new Color(174, 213, 129),  // 浅绿
        new Color(255, 183, 77),   // 金橙
        new Color(186, 104, 200),  // 淡紫
    ];

    private readonly ICONS = [
        '🍎', '🍌', '🍊', '🍇', '🍓', '🍑',  // 水果
        '🐱', '🐶', '🐰', '🐼', '🦊', '🐸',  // 动物
        '⭐', '❤️', '🌙', '🌸', '🍀', '🌈',  // 符号
    ];

    start() {
        this.createUI();
        this.startGame();
    }

    createUI() {
        const canvas = this.node;
        
        // 绘制风景背景
        this.drawSceneryBackground(canvas);
        
        // 棋盘背景
        const boardBg = this.createNode('BoardBg', canvas, 0, 20);
        this.setSize(boardBg, 660, 660);
        const boardGraphics = boardBg.addComponent(Graphics);
        boardGraphics.fillColor = new Color(255, 255, 255, 230);
        boardGraphics.roundRect(-330, -330, 660, 660, 15);
        boardGraphics.fill();
        
        // 顶部信息栏背景
        const headerBg = this.createNode('HeaderBg', canvas, 0, 540);
        this.setSize(headerBg, 700, 80);
        const headerGraphics = headerBg.addComponent(Graphics);
        headerGraphics.fillColor = new Color(0, 0, 0, 100);
        headerGraphics.roundRect(-350, -40, 700, 80, 10);
        headerGraphics.fill();

        // 顶部信息栏
        const header = this.createNode('Header', canvas, 0, 540);
        this.setSize(header, 700, 80);
        
        this.levelLabel = this.createLabel(header, '第1关', -220, 0, 26);
        this.scoreLabel = this.createLabel(header, '得分: 0', 0, 0, 26);
        this.coinsLabel = this.createLabel(header, '积分: 100', 220, 0, 26);

        // 游戏棋盘
        this.boardNode = this.createNode('Board', canvas, 0, 20);
        this.setSize(this.boardNode, 660, 660);
        
        // 添加 Graphics 组件用于画线
        this.graphics = this.boardNode.addComponent(Graphics);
        this.graphics.lineWidth = 4;
        this.graphics.strokeColor = new Color(255, 215, 0);

        // 底部按钮（不同颜色）
        const footer = this.createNode('Footer', canvas, 0, -480);
        this.createButton(footer, '💡提示', -120, 0, () => this.useHint(), 0);    // 橙色
        this.createButton(footer, '🔄重排', 0, 0, () => this.useShuffle(), 1);    // 绿色
        this.createButton(footer, '🔁重开', 120, 0, () => this.restartGame(), 2); // 蓝色
    }

    drawSceneryBackground(canvas: Node) {
        const bg = this.createNode('Background', canvas, 0, 0);
        this.setSize(bg, 750, 1334);
        const g = bg.addComponent(Graphics);
        
        // 天空渐变（用多个矩形模拟）
        const skyColors = [
            new Color(135, 206, 235),  // 浅蓝
            new Color(100, 180, 220),
            new Color(70, 150, 200),
            new Color(50, 120, 180),   // 深蓝
        ];
        const skyHeight = 900;
        const stripHeight = skyHeight / skyColors.length;
        for (let i = 0; i < skyColors.length; i++) {
            g.fillColor = skyColors[i];
            g.rect(-375, 667 - (i + 1) * stripHeight, 750, stripHeight);
            g.fill();
        }
        
        // 太阳
        g.fillColor = new Color(255, 236, 139);
        g.circle(250, 450, 50);
        g.fill();
        g.fillColor = new Color(255, 250, 200, 100);
        g.circle(250, 450, 70);
        g.fill();
        
        // 云朵
        this.drawCloud(g, -200, 380, 1.0);
        this.drawCloud(g, 100, 320, 0.7);
        this.drawCloud(g, -100, 280, 0.5);
        
        // 远山（深绿）
        g.fillColor = new Color(60, 100, 60);
        g.moveTo(-375, -200);
        g.bezierCurveTo(-300, 100, -150, 150, 0, 50);
        g.bezierCurveTo(100, 0, 200, 100, 375, -50);
        g.lineTo(375, -200);
        g.close();
        g.fill();
        
        // 中山（中绿）
        g.fillColor = new Color(80, 140, 80);
        g.moveTo(-375, -250);
        g.bezierCurveTo(-250, 0, -100, 50, 50, -50);
        g.bezierCurveTo(150, -100, 280, 50, 375, -100);
        g.lineTo(375, -250);
        g.close();
        g.fill();
        
        // 近山/草地（浅绿）
        g.fillColor = new Color(120, 180, 100);
        g.moveTo(-375, -300);
        g.bezierCurveTo(-200, -100, 0, -150, 150, -200);
        g.bezierCurveTo(250, -230, 320, -180, 375, -250);
        g.lineTo(375, -667);
        g.lineTo(-375, -667);
        g.close();
        g.fill();
        
        // 草地底部（更深绿）
        g.fillColor = new Color(90, 150, 70);
        g.rect(-375, -667, 750, 300);
        g.fill();
        
        // 装饰小花
        this.drawFlowers(g);
    }
    
    drawCloud(g: Graphics, x: number, y: number, scale: number) {
        g.fillColor = new Color(255, 255, 255, 220);
        const s = scale * 40;
        g.circle(x, y, s);
        g.fill();
        g.circle(x - s * 0.8, y - s * 0.2, s * 0.7);
        g.fill();
        g.circle(x + s * 0.8, y - s * 0.1, s * 0.8);
        g.fill();
        g.circle(x + s * 0.3, y + s * 0.3, s * 0.6);
        g.fill();
        g.circle(x - s * 0.4, y + s * 0.4, s * 0.5);
        g.fill();
    }
    
    drawFlowers(g: Graphics) {
        const flowerPositions = [
            { x: -300, y: -500 }, { x: -200, y: -550 }, { x: -100, y: -480 },
            { x: 0, y: -520 }, { x: 150, y: -490 }, { x: 280, y: -540 },
            { x: -250, y: -600 }, { x: 100, y: -580 }, { x: 200, y: -620 },
        ];
        const flowerColors = [
            new Color(255, 182, 193),  // 粉
            new Color(255, 255, 150),  // 黄
            new Color(255, 200, 200),  // 浅红
            new Color(200, 150, 255),  // 紫
        ];
        
        for (const pos of flowerPositions) {
            const color = flowerColors[Math.floor(Math.random() * flowerColors.length)];
            g.fillColor = color;
            // 花瓣
            for (let i = 0; i < 5; i++) {
                const angle = (i / 5) * Math.PI * 2;
                const px = pos.x + Math.cos(angle) * 6;
                const py = pos.y + Math.sin(angle) * 6;
                g.circle(px, py, 5);
                g.fill();
            }
            // 花心
            g.fillColor = new Color(255, 220, 100);
            g.circle(pos.x, pos.y, 4);
            g.fill();
        }
    }

    createNode(name: string, parent: Node, x: number, y: number): Node {
        const node = new Node(name);
        node.parent = parent;
        node.addComponent(UITransform);
        node.setPosition(x, y, 0);
        node.layer = parent.layer;
        return node;
    }

    setSize(node: Node, width: number, height: number) {
        const transform = node.getComponent(UITransform);
        if (transform) {
            transform.contentSize = new Size(width, height);
        }
    }

    createLabel(parent: Node, text: string, x: number, y: number, fontSize: number = 20): Label {
        const node = this.createNode('Label', parent, x, y);
        this.setSize(node, 150, 40);
        const label = node.addComponent(Label);
        label.string = text;
        label.fontSize = fontSize;
        label.color = new Color(255, 255, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        return label;
    }

    createButton(parent: Node, text: string, x: number, y: number, callback: () => void, colorIndex: number = 0) {
        const node = this.createNode('Button', parent, x, y);
        this.setSize(node, 100, 55);
        
        // 卡通风格按钮颜色
        const buttonColors = [
            { bg: new Color(255, 183, 77), border: new Color(230, 150, 50), shadow: new Color(200, 120, 30) },   // 橙色
            { bg: new Color(129, 199, 132), border: new Color(80, 160, 90), shadow: new Color(60, 130, 70) },    // 绿色
            { bg: new Color(144, 202, 249), border: new Color(100, 160, 210), shadow: new Color(70, 130, 180) }, // 蓝色
        ];
        const colors = buttonColors[colorIndex % buttonColors.length];
        
        // 使用Graphics绘制卡通按钮
        const g = node.addComponent(Graphics);
        
        // 阴影
        g.fillColor = colors.shadow;
        g.roundRect(-48, -30, 96, 52, 12);
        g.fill();
        
        // 主体
        g.fillColor = colors.bg;
        g.roundRect(-48, -26, 96, 52, 12);
        g.fill();
        
        // 边框
        g.strokeColor = colors.border;
        g.lineWidth = 3;
        g.roundRect(-48, -26, 96, 52, 12);
        g.stroke();
        
        // 高光
        g.fillColor = new Color(255, 255, 255, 80);
        g.roundRect(-44, -22, 88, 20, 8);
        g.fill();
        
        // 文字
        const labelNode = this.createNode('Label', node, 0, 2);
        this.setSize(labelNode, 100, 50);
        const label = labelNode.addComponent(Label);
        label.string = text;
        label.fontSize = 20;
        label.color = new Color(80, 60, 40);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        label.enableBold = true;
        
        // 按钮组件
        const button = node.addComponent(Button);
        button.transition = Button.Transition.SCALE;
        node.on(Button.EventType.CLICK, callback, this);
    }

    startGame() {
        this.tiles = [];
        this.selectedTile = null;
        this.score = 0;
        this.generateTiles();
        this.calculateVisibility();
        this.renderTiles();
        this.updateUI();
    }

    restartGame() {
        // 清除旧的方块
        if (this.boardNode) {
            this.boardNode.children.forEach(child => {
                if (child.name.startsWith('Tile_')) {
                    child.destroy();
                }
            });
        }
        this.startGame();
    }

    generateTiles() {
        const pairs = 24;  // 增加配对数量
        const types: number[] = [];
        
        for (let i = 0; i < pairs; i++) {
            const t = i % 18;  // 使用18种图标
            types.push(t, t);
        }
        this.shuffle(types);

        let idx = 0;
        const layers = 3;
        const tilesPerLayer = Math.ceil(types.length / layers);

        for (let layer = 0; layer < layers; layer++) {
            for (let i = 0; i < tilesPerLayer && idx < types.length; i++, idx++) {
                const row = Math.floor(Math.random() * 8);  // 8x8网格
                const col = Math.floor(Math.random() * 8);
                this.tiles.push(new SimpleTile(types[idx], row, col, layer));
            }
        }
    }

    shuffle(arr: number[]) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }

    calculateVisibility() {
        for (const tile of this.tiles) {
            if (tile.removed) continue;
            let blocked = 0;
            for (const other of this.tiles) {
                if (other.removed || other.layer <= tile.layer) continue;
                blocked += this.getOverlap(tile, other);
            }
            tile.exposure = Math.max(0, 1 - blocked);
        }
    }

    getOverlap(t1: SimpleTile, t2: SimpleTile): number {
        const size = 45;
        const l1 = t1.x, r1 = t1.x + size;
        const l2 = t2.x, r2 = t2.x + size;
        const top1 = t1.y, bot1 = t1.y + size;
        const top2 = t2.y, bot2 = t2.y + size;
        
        const xOverlap = Math.max(0, Math.min(r1, r2) - Math.max(l1, l2));
        const yOverlap = Math.max(0, Math.min(bot1, bot2) - Math.max(top1, top2));
        return (xOverlap * yOverlap) / (size * size);
    }

    renderTiles() {
        if (!this.boardNode) return;
        
        const sorted = [...this.tiles].sort((a, b) => a.layer - b.layer);
        const cellSize = SimpleTile.CELL_SIZE;
        const gridSize = SimpleTile.GRID_SIZE;
        const offsetX = -(gridSize * cellSize) / 2 + cellSize / 2;
        const offsetY = (gridSize * cellSize) / 2 - cellSize / 2;

        for (const tile of sorted) {
            if (tile.removed) continue;
            
            const node = this.createNode(`Tile_${tile.id}`, this.boardNode, 
                offsetX + tile.x, offsetY - tile.y);
            const tileSize = 62;
            this.setSize(node, tileSize, tileSize);
            tile.node = node;

            // 使用Graphics绘制带边框的圆角方块
            const g = node.addComponent(Graphics);
            const half = tileSize / 2;
            const radius = 8;
            const colorIndex = tile.type % this.COLORS.length;
            
            if (tile.isSelectable) {
                // 阴影
                g.fillColor = new Color(0, 0, 0, 40);
                g.roundRect(-half + 2, -half - 2, tileSize, tileSize, radius);
                g.fill();
                
                // 主体背景（浅色）
                g.fillColor = new Color(250, 248, 240);
                g.roundRect(-half, -half, tileSize, tileSize, radius);
                g.fill();
                
                // 内部填充色
                g.fillColor = new Color(
                    this.COLORS[colorIndex].r,
                    this.COLORS[colorIndex].g,
                    this.COLORS[colorIndex].b,
                    60
                );
                g.roundRect(-half + 3, -half + 3, tileSize - 6, tileSize - 6, radius - 2);
                g.fill();
                
                // 边框
                g.strokeColor = new Color(
                    Math.max(0, this.COLORS[colorIndex].r - 40),
                    Math.max(0, this.COLORS[colorIndex].g - 40),
                    Math.max(0, this.COLORS[colorIndex].b - 40)
                );
                g.lineWidth = 2;
                g.roundRect(-half, -half, tileSize, tileSize, radius);
                g.stroke();
            } else if (tile.isVisible) {
                // 半透明方块
                g.fillColor = new Color(220, 220, 220, 180);
                g.roundRect(-half, -half, tileSize, tileSize, radius);
                g.fill();
                g.strokeColor = new Color(180, 180, 180);
                g.lineWidth = 1;
                g.roundRect(-half, -half, tileSize, tileSize, radius);
                g.stroke();
            } else {
                // 不可见方块
                g.fillColor = new Color(200, 200, 200, 100);
                g.roundRect(-half, -half, tileSize, tileSize, radius);
                g.fill();
            }

            // 透明度
            const opacity = node.addComponent(UIOpacity);
            opacity.opacity = tile.isSelectable ? 255 : (tile.isVisible ? 180 : 100);

            // 图标文字
            const iconNode = this.createNode('Icon', node, 0, 0);
            this.setSize(iconNode, tileSize, tileSize);
            const iconLabel = iconNode.addComponent(Label);
            iconLabel.string = this.ICONS[tile.type % this.ICONS.length];
            iconLabel.fontSize = 32;
            iconLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
            iconLabel.verticalAlign = Label.VerticalAlign.CENTER;

            // 点击事件
            node.on(Node.EventType.TOUCH_END, () => this.onTileClick(tile), this);
        }
    }

    onTileClick(tile: SimpleTile) {
        if (!tile.isSelectable) return;

        if (!this.selectedTile) {
            this.selectedTile = tile;
            this.highlightTile(tile, true);
        } else if (this.selectedTile.id === tile.id) {
            this.highlightTile(tile, false);
            this.selectedTile = null;
        } else {
            if (this.selectedTile.type === tile.type) {
                const path = this.findPath(this.selectedTile, tile);
                if (path) {
                    this.drawPath(path, this.selectedTile, tile);
                    this.scheduleOnce(() => {
                        this.clearPath();
                        this.removeTile(this.selectedTile!);
                        this.removeTile(tile);
                        this.selectedTile = null;
                        this.score += 10;
                        this.calculateVisibility();
                        this.updateTilesVisual();
                        this.updateUI();
                        this.checkWin();
                    }, 0.3);
                    return;
                }
            }
            this.highlightTile(this.selectedTile, false);
            this.selectedTile = null;
        }
    }

    highlightTile(tile: SimpleTile, highlight: boolean) {
        if (tile.node) {
            const scale = highlight ? 1.15 : 1;
            tween(tile.node).to(0.1, { scale: new Vec3(scale, scale, 1) }).start();
        }
    }

    removeTile(tile: SimpleTile) {
        tile.removed = true;
        if (tile.node) {
            tween(tile.node)
                .to(0.2, { scale: new Vec3(0, 0, 1) })
                .call(() => tile.node?.destroy())
                .start();
        }
    }

    updateTilesVisual() {
        for (const tile of this.tiles) {
            if (tile.removed || !tile.node) continue;
            
            const opacity = tile.node.getComponent(UIOpacity);
            if (opacity) {
                opacity.opacity = tile.isSelectable ? 255 : (tile.isVisible ? 180 : 100);
            }
        }
    }

    findPath(t1: SimpleTile, t2: SimpleTile): {row: number, col: number}[] | null {
        const p1 = { row: t1.row, col: t1.col };
        const p2 = { row: t2.row, col: t2.col };
        const gridSize = SimpleTile.GRID_SIZE;

        // 直线
        if (this.canConnect(p1, p2, t1, t2)) return [p1, p2];

        // 一个拐点
        const c1 = { row: p1.row, col: p2.col };
        if (!this.isBlocked(c1, t1, t2) && this.canConnect(p1, c1, t1, t2) && this.canConnect(c1, p2, t1, t2))
            return [p1, c1, p2];
        
        const c2 = { row: p2.row, col: p1.col };
        if (!this.isBlocked(c2, t1, t2) && this.canConnect(p1, c2, t1, t2) && this.canConnect(c2, p2, t1, t2))
            return [p1, c2, p2];

        // 两个拐点
        for (let col = -1; col <= gridSize; col++) {
            const corner1 = { row: p1.row, col };
            const corner2 = { row: p2.row, col };
            if ((col < 0 || col >= gridSize || !this.isBlocked(corner1, t1, t2)) &&
                (col < 0 || col >= gridSize || !this.isBlocked(corner2, t1, t2)) &&
                this.canConnect(p1, corner1, t1, t2) && 
                this.canConnectVertical(corner1, corner2, t1, t2) && 
                this.canConnect(corner2, p2, t1, t2))
                return [p1, corner1, corner2, p2];
        }
        
        for (let row = -1; row <= gridSize; row++) {
            const corner1 = { row, col: p1.col };
            const corner2 = { row, col: p2.col };
            if ((row < 0 || row >= gridSize || !this.isBlocked(corner1, t1, t2)) &&
                (row < 0 || row >= gridSize || !this.isBlocked(corner2, t1, t2)) &&
                this.canConnectVertical(p1, corner1, t1, t2) && 
                this.canConnect(corner1, corner2, t1, t2) && 
                this.canConnectVertical(corner2, p2, t1, t2))
                return [p1, corner1, corner2, p2];
        }
        
        return null;
    }

    canConnect(p1: {row: number, col: number}, p2: {row: number, col: number}, 
               ex1: SimpleTile, ex2: SimpleTile): boolean {
        if (p1.row !== p2.row) return false;
        const min = Math.min(p1.col, p2.col), max = Math.max(p1.col, p2.col);
        for (let c = min + 1; c < max; c++) {
            if (this.isBlocked({ row: p1.row, col: c }, ex1, ex2)) return false;
        }
        return true;
    }

    canConnectVertical(p1: {row: number, col: number}, p2: {row: number, col: number},
                       ex1: SimpleTile, ex2: SimpleTile): boolean {
        if (p1.col !== p2.col) return false;
        const min = Math.min(p1.row, p2.row), max = Math.max(p1.row, p2.row);
        for (let r = min + 1; r < max; r++) {
            if (this.isBlocked({ row: r, col: p1.col }, ex1, ex2)) return false;
        }
        return true;
    }

    isBlocked(p: {row: number, col: number}, ex1: SimpleTile, ex2: SimpleTile): boolean {
        const gridSize = SimpleTile.GRID_SIZE;
        if (p.row < 0 || p.row >= gridSize || p.col < 0 || p.col >= gridSize) return false;
        for (const t of this.tiles) {
            if (t.removed || t.id === ex1.id || t.id === ex2.id) continue;
            // 所有未移除的方块都是障碍物（不论是否被遮挡）
            if (t.row === p.row && t.col === p.col) return true;
        }
        return false;
    }

    drawPath(path: {row: number, col: number}[], startTile: SimpleTile, endTile: SimpleTile) {
        if (!this.graphics || path.length < 2) return;
        this.graphics.clear();
        
        const cellSize = SimpleTile.CELL_SIZE;
        const gridSize = SimpleTile.GRID_SIZE;
        const offsetX = -(gridSize * cellSize) / 2 + cellSize / 2;
        const offsetY = (gridSize * cellSize) / 2 - cellSize / 2;
        
        // 棋盘边界（限制线条在白色区域内）
        const minX = -320;
        const maxX = 320;
        const minY = -320;
        const maxY = 320;
        
        const clampX = (x: number) => Math.max(minX, Math.min(maxX, x));
        const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));
        
        // 起点方块实际位置
        const startX = offsetX + startTile.x;
        const startY = offsetY - startTile.y;
        
        // 终点方块实际位置
        const endX = offsetX + endTile.x;
        const endY = offsetY - endTile.y;
        
        // 收集所有路径点（网格坐标）
        const points: {x: number, y: number}[] = [];
        for (const p of path) {
            points.push({
                x: clampX(offsetX + p.col * cellSize),
                y: clampY(offsetY - p.row * cellSize)
            });
        }
        
        // 绘制：起点 -> 路径点 -> 终点（保持水平/垂直）
        this.graphics.moveTo(startX, startY);
        
        // 从起点到第一个路径点（先垂直再水平）
        if (points.length > 0) {
            this.graphics.lineTo(startX, points[0].y);
            this.graphics.lineTo(points[0].x, points[0].y);
        }
        
        // 中间路径点
        for (let i = 1; i < points.length - 1; i++) {
            this.graphics.lineTo(points[i].x, points[i].y);
        }
        
        // 从最后路径点到终点（先水平再垂直）
        if (points.length > 1) {
            const last = points[points.length - 1];
            this.graphics.lineTo(last.x, last.y);
            this.graphics.lineTo(last.x, endY);
            this.graphics.lineTo(endX, endY);
        } else {
            this.graphics.lineTo(endX, endY);
        }
        
        this.graphics.stroke();
    }

    clearPath() {
        if (this.graphics) {
            this.graphics.clear();
        }
    }

    updateUI() {
        if (this.levelLabel) this.levelLabel.string = `第${this.level}关`;
        if (this.scoreLabel) this.scoreLabel.string = `得分: ${this.score}`;
        if (this.coinsLabel) this.coinsLabel.string = `积分: ${this.coins}`;
    }

    checkWin() {
        const remaining = this.tiles.filter(t => !t.removed);
        if (remaining.length === 0) {
            this.showResult(true);
        } else if (!this.hasMatch()) {
            this.useShuffle(true);
        }
    }

    hasMatch(): boolean {
        const selectable = this.tiles.filter(t => t.isSelectable);
        for (let i = 0; i < selectable.length; i++) {
            for (let j = i + 1; j < selectable.length; j++) {
                if (selectable[i].type === selectable[j].type && 
                    this.findPath(selectable[i], selectable[j])) {
                    return true;
                }
            }
        }
        return false;
    }

    useHint() {
        if (this.coins < 10) return;
        
        const selectable = this.tiles.filter(t => t.isSelectable);
        for (let i = 0; i < selectable.length; i++) {
            for (let j = i + 1; j < selectable.length; j++) {
                if (selectable[i].type === selectable[j].type && 
                    this.findPath(selectable[i], selectable[j])) {
                    this.coins -= 10;
                    this.highlightTile(selectable[i], true);
                    this.highlightTile(selectable[j], true);
                    this.scheduleOnce(() => {
                        this.highlightTile(selectable[i], false);
                        this.highlightTile(selectable[j], false);
                    }, 1);
                    this.updateUI();
                    return;
                }
            }
        }
    }

    useShuffle(free: boolean = false) {
        if (!free && this.coins < 20) return;
        if (!free) this.coins -= 20;
        
        const remaining = this.tiles.filter(t => !t.removed);
        const gridSize = SimpleTile.GRID_SIZE;
        
        // 生成所有可用的唯一位置
        const allPositions: {row: number, col: number}[] = [];
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                allPositions.push({ row, col });
            }
        }
        
        // 打乱位置
        for (let i = allPositions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [allPositions[i], allPositions[j]] = [allPositions[j], allPositions[i]];
        }
        
        // 为每个方块分配唯一位置（避免重叠）
        remaining.forEach((t, i) => {
            t.row = allPositions[i].row;
            t.col = allPositions[i].col;
            t.offsetX = (Math.random() - 0.5) * 8;
            t.offsetY = (Math.random() - 0.5) * 8;
        });
        
        // 重新渲染
        if (this.boardNode) {
            this.boardNode.children.forEach(child => {
                if (child.name.startsWith('Tile_')) {
                    child.destroy();
                }
            });
        }
        this.calculateVisibility();
        this.renderTiles();
        this.updateUI();
    }

    showResult(win: boolean) {
        const canvas = this.node;
        
        // 半透明遮罩
        const mask = this.createNode('ResultMask', canvas, 0, 0);
        this.setSize(mask, 750, 1334);
        const maskGraphics = mask.addComponent(Graphics);
        maskGraphics.fillColor = new Color(0, 0, 0, 180);
        maskGraphics.rect(-375, -667, 750, 1334);
        maskGraphics.fill();
        
        // 弹窗背景
        const popup = this.createNode('ResultPopup', canvas, 0, 50);
        this.setSize(popup, 400, 300);
        const popupGraphics = popup.addComponent(Graphics);
        popupGraphics.fillColor = new Color(255, 255, 255, 255);
        popupGraphics.roundRect(-200, -150, 400, 300, 20);
        popupGraphics.fill();
        
        // 标题
        const titleNode = this.createNode('Title', popup, 0, 80);
        this.setSize(titleNode, 300, 60);
        const titleLabel = titleNode.addComponent(Label);
        titleLabel.string = win ? '恭喜通关！' : '时间到！';
        titleLabel.fontSize = 36;
        titleLabel.color = win ? new Color(76, 175, 80) : new Color(244, 67, 54);
        titleLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        titleLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        // 得分
        const scoreNode = this.createNode('Score', popup, 0, 20);
        this.setSize(scoreNode, 300, 40);
        const scoreLabel = scoreNode.addComponent(Label);
        scoreLabel.string = `得分: ${this.score}`;
        scoreLabel.fontSize = 28;
        scoreLabel.color = new Color(51, 51, 51);
        scoreLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        scoreLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        // 关卡信息
        const levelNode = this.createNode('Level', popup, 0, -20);
        this.setSize(levelNode, 300, 40);
        const levelLabel = levelNode.addComponent(Label);
        levelLabel.string = `第 ${this.level} 关`;
        levelLabel.fontSize = 24;
        levelLabel.color = new Color(102, 102, 102);
        levelLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        levelLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        // 按钮
        const btnNode = this.createNode('NextBtn', popup, 0, -90);
        this.setSize(btnNode, 160, 50);
        const btnGraphics = btnNode.addComponent(Graphics);
        btnGraphics.fillColor = win ? new Color(76, 175, 80) : new Color(33, 150, 243);
        btnGraphics.roundRect(-80, -25, 160, 50, 25);
        btnGraphics.fill();
        
        const btnLabelNode = this.createNode('BtnLabel', btnNode, 0, 0);
        this.setSize(btnLabelNode, 160, 50);
        const btnLabel = btnLabelNode.addComponent(Label);
        btnLabel.string = win ? '下一关' : '再试一次';
        btnLabel.fontSize = 24;
        btnLabel.color = new Color(255, 255, 255);
        btnLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        btnLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const button = btnNode.addComponent(Button);
        button.transition = Button.Transition.SCALE;
        btnNode.on(Button.EventType.CLICK, () => {
            // 销毁弹窗
            mask.destroy();
            popup.destroy();
            
            if (win) {
                this.level++;
            }
            this.restartGame();
        }, this);
    }
}
