/**
 * ArtText Studio 3.0 - 事件总线系统
 * 负责五个引擎之间的通信和事件管理
 */

class EventBus {
    constructor() {
        this.events = new Map();
        this.middlewares = [];
        this.debugMode = false;
        
        console.log('EventBus: 事件总线系统初始化完成');
    }
    
    /**
     * 订阅事件
     * @param {string} event - 事件名称
     * @param {function} callback - 回调函数
     * @param {object} options - 订阅选项
     */
    on(event, callback, options = {}) {
        if (typeof event !== 'string' || typeof callback !== 'function') {
            throw new Error('EventBus: 事件名称必须是字符串，回调必须是函数');
        }
        
        if (!this.events.has(event)) {
            this.events.set(event, new Set());
        }
        
        const listener = {
            callback,
            once: options.once || false,
            priority: options.priority || 0,
            context: options.context || null
        };
        
        this.events.get(event).add(listener);
        
        if (this.debugMode) {
            console.log(`EventBus: 订阅事件 "${event}"`);
        }
        
        // 返回取消订阅函数
        return () => this.off(event, callback);
    }
    
    /**
     * 订阅一次性事件
     * @param {string} event - 事件名称
     * @param {function} callback - 回调函数
     */
    once(event, callback, options = {}) {
        return this.on(event, callback, { ...options, once: true });
    }
    
    /**
     * 取消订阅事件
     * @param {string} event - 事件名称
     * @param {function} callback - 回调函数
     */
    off(event, callback) {
        if (!this.events.has(event)) {
            return;
        }
        
        const listeners = this.events.get(event);
        for (const listener of listeners) {
            if (listener.callback === callback) {
                listeners.delete(listener);
                break;
            }
        }
        
        // 如果没有监听器了，删除事件
        if (listeners.size === 0) {
            this.events.delete(event);
        }
        
        if (this.debugMode) {
            console.log(`EventBus: 取消订阅事件 "${event}"`);
        }
    }
    
    /**
     * 触发事件
     * @param {string} event - 事件名称
     * @param {*} data - 事件数据
     */
    emit(event, data = null) {
        if (!this.events.has(event)) {
            if (this.debugMode) {
                console.log(`EventBus: 事件 "${event}" 没有监听器`);
            }
            return;
        }
        
        const eventData = {
            type: event,
            data,
            timestamp: Date.now(),
            preventDefault: false,
            stopPropagation: false
        };
        
        // 执行中间件
        for (const middleware of this.middlewares) {
            try {
                middleware(eventData);
                if (eventData.preventDefault) {
                    if (this.debugMode) {
                        console.log(`EventBus: 事件 "${event}" 被中间件阻止`);
                    }
                    return;
                }
            } catch (error) {
                console.error('EventBus: 中间件执行错误', error);
            }
        }
        
        const listeners = Array.from(this.events.get(event))
            .sort((a, b) => b.priority - a.priority);
        
        for (const listener of listeners) {
            try {
                if (listener.context) {
                    listener.callback.call(listener.context, eventData.data);
                } else {
                    listener.callback(eventData.data);
                }
                
                // 如果是一次性监听器，移除它
                if (listener.once) {
                    this.events.get(event).delete(listener);
                }
                
                // 如果事件被阻止传播，停止执行
                if (eventData.stopPropagation) {
                    break;
                }
            } catch (error) {
                console.error(`EventBus: 事件 "${event}" 回调执行错误`, error);
            }
        }
        
        if (this.debugMode) {
            console.log(`EventBus: 触发事件 "${event}"`, data);
        }
    }
    
    /**
     * 等待事件触发
     * @param {string} event - 事件名称
     * @param {number} timeout - 超时时间（毫秒）
     */
    waitFor(event, timeout = 5000) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                this.off(event, callback);
                reject(new Error(`EventBus: 等待事件 "${event}" 超时`));
            }, timeout);
            
            const callback = (data) => {
                clearTimeout(timer);
                resolve(data);
            };
            
            this.once(event, callback);
        });
    }
    
    /**
     * 清除所有事件监听器
     * @param {string} event - 可选，指定事件名称
     */
    clear(event = null) {
        if (event) {
            this.events.delete(event);
        } else {
            this.events.clear();
        }
    }
    
    /**
     * 销毁事件总线
     */
    destroy() {
        this.clear();
        this.middlewares = [];
        console.log('EventBus: 事件总线已销毁');
    }
}

// 创建全局事件总线实例
const eventBus = new EventBus();

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { EventBus, eventBus };
} else {
    window.EventBus = EventBus;
    window.eventBus = eventBus;
}