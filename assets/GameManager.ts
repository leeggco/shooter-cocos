import { _decorator, Component, Node, Label, Vec3, director, UITransform } from 'cc';
import { EnemyManager } from './EnemyManager';
import { BulletManager } from './BulletManager';
import { PlayerController } from './PlayerController'; // 引入 PlayerController
const { ccclass, property } = _decorator;

@ccclass('GameManager')
export class GameManager extends Component {

    // --- 脚本引用 (用于开关游戏) ---
    @property(EnemyManager)
    enemyManager: EnemyManager = null!;

    @property(BulletManager)
    bulletManager: BulletManager = null!;

    @property(PlayerController)
    playerController: PlayerController = null!;

    // --- UI 引用 ---
    @property(Label)
    scoreLabel: Label = null!;

    @property(Node)
    startPanel: Node = null!;

    @property(Node)
    gameOverPanel: Node = null!;

    // --- 内部状态 ---
    private _score: number = 0;
    private _collisionDistanceSq: number = 40 * 40; 
    private _tempBulletPos = new Vec3();
    private _tempEnemyPos = new Vec3();
    private _tempPlayerPos = new Vec3();

    // 标记游戏是否正在进行
    public isPlaying: boolean = false;

    start() {
        // 游戏刚打开时：
        // 1. 显示开始界面
        this.startPanel.active = true;
        this.gameOverPanel.active = false;

        // 2. 暂停所有游戏逻辑 (通过禁用脚本组件实现)
        this.setGameActive(false);
    }

    // --- 按钮点击事件：开始游戏 ---
    public onStartBtnClick() {
        this.startPanel.active = false;
        this.gameOverPanel.active = false;
        this._score = 0;
        this.updateScore(0);
        
        // 开启游戏逻辑
        this.setGameActive(true);
    }

    // --- 按钮点击事件：重新开始 ---
    public onRestartBtnClick() {
        // 最简单的重启：重新加载当前场景
        // director.loadScene(director.getScene()!.name);
        director.loadScene("scene");
    }

    // 统一控制所有脚本的开关
    private setGameActive(active: boolean) {
        this.isPlaying = active;
        
        // enabled = false 会停止该脚本的 update() 执行
        if (this.enemyManager) this.enemyManager.enabled = active;
        if (this.bulletManager) this.bulletManager.enabled = active;
        if (this.playerController) this.playerController.enabled = active;
    }

    update(dt: number) {
        if (!this.isPlaying) return;

        const bullets = this.bulletManager.bullets;
        const enemies = this.enemyManager.enemies;

        // 获取玩家位置用于检测撞击
        this.playerController.node.getWorldPosition(this._tempPlayerPos);

        // --- 1. 检测 敌人 vs 玩家 (Game Over) ---
        for (let e of enemies) {
            if (!e.active) continue;
            e.getWorldPosition(this._tempEnemyPos);

            // 简单的距离检测 (假设玩家半径也差不多 40)
            const dx = Math.abs(this._tempPlayerPos.x - this._tempEnemyPos.x);
            const dy = Math.abs(this._tempPlayerPos.y - this._tempEnemyPos.y);

            // 稍微放宽一点碰撞，让玩家感觉没那么容易死 (50像素)
            if (dx < 50 && dy < 50) {
                this.triggerGameOver();
                return;
            }
        }

        // --- 2. 检测 子弹 vs 敌人 (同上一步的代码) ---
        for (let b of bullets) {
            if (!b.active) continue;
            b.getWorldPosition(this._tempBulletPos);

            for (let e of enemies) {
                if (!e.active) continue;
                e.getWorldPosition(this._tempEnemyPos);

                if (Math.abs(this._tempBulletPos.x - this._tempEnemyPos.x) > 40) continue;
                if (Math.abs(this._tempBulletPos.y - this._tempEnemyPos.y) > 40) continue;

                const distSq = Vec3.squaredDistance(this._tempBulletPos, this._tempEnemyPos);
                if (distSq < this._collisionDistanceSq) {
                    this.onHit(b, e);
                    break; 
                }
            }
        }
    }

    onHit(bullet: Node, enemy: Node) {
        this.bulletManager.recycleBullet(bullet);
        this.enemyManager.killEnemy(enemy);
        this.updateScore(10);
    }

    updateScore(add: number) {
        this._score += add;
        if (this.scoreLabel) {
            this.scoreLabel.string = "Score: " + this._score;
        }
    }

    triggerGameOver() {
        this.setGameActive(false); // 停止所有移动
        this.gameOverPanel.active = true; // 显示结束界面
    }
}