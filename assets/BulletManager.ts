import { _decorator, Component, Node, Prefab, instantiate, view, Vec3, UITransform } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('BulletManager')
export class BulletManager extends Component {

    @property(Prefab)
    bulletPrefab: Prefab = null!;

    @property({ tooltip: "对象池大小" })
    poolSize: number = 200;

    @property({ tooltip: "子弹飞行速度" })
    bulletSpeed: number = 800; // 子弹要比敌人快得多

    private _bulletPool: Node[] = [];
    private _screenTopWorld: number = 0;

    start() {
        this.initPool();
        // 计算上边界 (超过屏幕上方一点点就回收)
        const visibleSize = view.getVisibleSize();
        const top = visibleSize.height / 2 + 50;
        const parentTransform = this.node.parent?.getComponent(UITransform);
        this._screenTopWorld = parentTransform
            ? parentTransform.convertToWorldSpaceAR(new Vec3(0, top, 0)).y
            : top;
    }

    initPool() {
        for (let i = 0; i < this.poolSize; i++) {
            const bullet = instantiate(this.bulletPrefab);
            bullet.setParent(this.node);
            bullet.active = false;
            this._bulletPool.push(bullet);
        }
    }

    // --- 核心方法：发射子弹 ---
    // 由 PlayerController 调用，传入发射世界位置 (worldPos)
    spawnBullet(worldPos: Vec3) {
        const bullet = this._bulletPool.find(n => !n.active);
        if (!bullet) return;

        bullet.active = true;

        bullet.setWorldPosition(worldPos.x, worldPos.y + 40, worldPos.z);
    }

    update(dt: number) {
        const speed = this.bulletSpeed * dt;

        for (let i = 0; i < this._bulletPool.length; i++) {
            const bullet = this._bulletPool[i];
            if (!bullet.active) continue;

            // 1. 移动
            const pos = bullet.worldPosition;
            const nextY = pos.y + speed;
            bullet.setWorldPosition(pos.x, nextY, pos.z);

            // 2. 回收 (超出上边界)
            if (nextY > this._screenTopWorld) {
                bullet.active = false;
            }
        }
    }

    // === 新增部分开始 ===
    
    // 1. 暴露子弹数组供 GameManager 访问
    public get bullets() {
        return this._bulletPool;
    }

    // 2. 提供回收子弹的接口
    public recycleBullet(bullet: Node) {
        bullet.active = false;
    }
    
    // === 新增部分结束 ===
}
