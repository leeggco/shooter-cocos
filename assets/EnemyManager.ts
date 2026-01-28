import { _decorator, Component, Node, Prefab, instantiate, UITransform, view, math, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('EnemyManager')
export class EnemyManager extends Component {

    @property(Prefab)
    enemyPrefab: Prefab = null!;

    @property({ tooltip: "最大同屏敌人数量 (对象池大小)" })
    poolSize: number = 300;

    @property({ tooltip: "生成间隔 (秒)" })
    spawnInterval: number = 0.1;

    @property({ tooltip: "敌人移动速度" })
    enemySpeed: number = 200;

    // 对象池：存放所有实例化的敌人节点
    private _enemyPool: Node[] = [];
    // 激活列表：只存储当前存活的敌人，减少遍历开销
    // 这里我们直接用节点池管理，为了演示简单，我们遍历池子里的 active 状态
    
    private _timer: number = 0;
    private _screenBottom: number = 0;
    private _screenTop: number = 0;

    start() {
        this.initPool();
        
        // 计算屏幕边界
        const visibleSize = view.getVisibleSize();
        // 假设 Canvas 锚点在中心，高度的一半就是边界
        this._screenTop = visibleSize.height / 2 + 100; // 增加100像素缓冲，从屏幕外进入
        this._screenBottom = -visibleSize.height / 2 - 100; // 多给100像素缓冲
    }

    // 1. 初始化对象池 (一次性生成所有敌人，避免游戏过程中卡顿)
    initPool() {
        for (let i = 0; i < this.poolSize; i++) {
            const enemy = instantiate(this.enemyPrefab);
            enemy.setParent(this.node); // 挂载到 Manager 节点下
            enemy.active = false;       // 默认隐藏
            this._enemyPool.push(enemy);
        }
    }

    update(dt: number) {
        // 2. 生成逻辑
        this._timer += dt;
        if (this._timer >= this.spawnInterval) {
            this.spawnEnemy();
            this._timer = 0;
        }

        // 3. 批量移动逻辑 (核心性能点)
        // 我们只在这就一个循环里处理几百个敌人的移动，而不是几百个组件各自 update
        const speed = this.enemySpeed * dt;
        
        for (let i = 0; i < this._enemyPool.length; i++) {
            const enemy = this._enemyPool[i];
            
            // 只处理激活的敌人
            if (!enemy.active) continue;

            // 获取当前位置
            const pos = enemy.position;
            // 向下移动
            enemy.setPosition(pos.x, pos.y - speed);

            // 4. 回收逻辑 (超出屏幕底部)
            if (pos.y < this._screenBottom) {
                enemy.active = false;
            }
        }
    }

    spawnEnemy() {
        // 从池中找一个闲置的
        const enemy = this._enemyPool.find(n => !n.active);
        if (!enemy) return; // 池子满了就不生成了

        // 随机 X 坐标
        // 假设屏幕宽度 720，安全区域 -300 到 300
        const randomX = math.randomRange(-300, 300);

        enemy.active = true;
        enemy.setPosition(randomX, this._screenTop);
    }

    // === 新增部分开始 ===

    // 1. 暴露敌人数组
    public get enemies() {
        return this._enemyPool;
    }

    // 2. 击杀敌人接口
    public killEnemy(enemy: Node) {
        enemy.active = false;
        // TODO: 这里以后可以生成金币或爆炸特效
    }

    // === 新增部分结束 ===
}