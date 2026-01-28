import { _decorator, Component, Node, EventTouch, Input, input, Vec3, UITransform, math } from 'cc';
import { BulletManager } from './BulletManager'; // 引入类型
const { ccclass, property } = _decorator;

@ccclass('PlayerController')
export class PlayerController extends Component {

    // ... (之前的属性 smoothSpeed, xLimit 保持不变) ...
    @property({ tooltip: "移动平滑系数 (0.1-1.0)" })
    smoothSpeed: number = 0.2;

    @property({ tooltip: "左右最大移动范围" })
    xLimit: number = 300;

    // --- 新增：射击配置 ---
    @property(BulletManager)
    bulletManager: BulletManager = null!; // 拖拽绑定

    @property({ tooltip: "射击间隔 (秒)" })
    fireRate: number = 0.1; // 1秒10发

    private _fireTimer: number = 0;
    // -------------------

    private _targetX: number = 0;
    private _currentX: number = 0;

    start() {
        this._currentX = this.node.position.x;
        this._targetX = this._currentX;

        // 自动寻找 BulletManager (防止编辑器中忘记拖拽绑定)
        if (!this.bulletManager) {
            this.bulletManager = this.node.parent.getComponentInChildren(BulletManager)!;
        }

        input.on(Input.EventType.TOUCH_START, this.onTouchMove, this); // Start也调用Move逻辑
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    }

    onDestroy() {
        input.off(Input.EventType.TOUCH_START, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    }

    onTouchMove(event: EventTouch) {
        const touchUILocation = event.getUILocation();
        const parentTransform = this.node.parent.getComponent(UITransform);
        const localPos = parentTransform.convertToNodeSpaceAR(new Vec3(touchUILocation.x, touchUILocation.y, 0));
        this._targetX = math.clamp(localPos.x, -this.xLimit, this.xLimit);
    }

    update(dt: number) {
        // 1. 移动逻辑 (保持不变)
        if (Math.abs(this._targetX - this._currentX) > 0.1) {
            this._currentX = math.lerp(this._currentX, this._targetX, this.smoothSpeed);
            this.node.setPosition(this._currentX, this.node.position.y);
        }

        // 2. 新增：自动射击逻辑
        this._fireTimer += dt;
        if (this._fireTimer >= this.fireRate) {
            this._fireTimer = 0;
            // 调用 Manager 发射
            if (this.bulletManager) {
                // 传入世界坐标，这样无论节点层级如何，位置都能对准
                this.bulletManager.spawnBullet(this.node.worldPosition);
            }
        }
    }
}