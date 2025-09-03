/**
 * ArtText Studio - 事件总线系统
 * 
 * 提供全局的事件发布订阅机制，实现组件间的解耦通信
 * 支持事件命名空间、一次性监听、条件监听等高级功能
 * 
 * 主要功能：
 * - 事件发布订阅机制
 * - 命名空间支持
 * - 一次性事件监听
 * - 事件监听器管理
 * - 事件历史记录
 * - 调试支持
 * 
 * @author ArtText Studio Team
 * @version 2.0.0
 */

class EventBus {
    constructor() {
        // 事件监听器存储
        this.listeners = new Map();
        
        // 一次性监听器存储
        this.onceListeners = new Map();
        
        // 事件历史记录（调试用）
        this.eventHistory = [];
        this.maxHistorySize = 100;
        
        // 调试模式
        this.debugMode = false;
        
        // 事件统计
        this.eventStats = new Map();
        
        this.init();
    }

    /**
     * 初始化事件总线
     */
    init() {
        // 如果是开发环境，启用调试模式
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            this.debugMode = true;
            this.log('EventBus initialized in debug mode');
        }
        
        // 监听页面卸载事件，清理资源
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });
        
        // 设置全局错误处理
        this.setupErrorHandling();
    }

    /**
     * 订阅事件
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     * @param {Object} options - 配置选项
     * @returns {Function} - 取消订阅函数
     */
    on(event, callback, options = {}) {
        if (typeof event !== 'string' || typeof callback !== 'function') {
            throw new Error('EventBus.on: event must be string and callback must be function');
        }

        const {
            namespace = 'default',
            priority = 0,
            condition = null
        } = options;

        const fullEventName = `${namespace}:${event}`;
        
        if (!this.listeners.has(fullEventName)) {
            this.listeners.set(fullEventName, []);
        }

        const listenerInfo = {
            callback,
            priority,
            condition,
            id: this.generateListenerId(),
            namespace,
            event,
            createdAt: Date.now()
        };

        // 按优先级排序插入
        const listeners = this.listeners.get(fullEventName);
        const insertIndex = listeners.findIndex(l => l.priority < priority);
        
        if (insertIndex === -1) {
            listeners.push(listenerInfo);
        } else {
            listeners.splice(insertIndex, 0, listenerInfo);
        }

        this.log(`Event listener added: ${fullEventName}`, listenerInfo);

        // 返回取消订阅函数
        return () => this.off(event, callback, { namespace });
    }

    /**
     * 订阅一次性事件
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     * @param {Object} options - 配置选项
     * @returns {Function} - 取消订阅函数
     */
    once(event, callback, options = {}) {
        const { namespace = 'default' } = options;
        const fullEventName = `${namespace}:${event}`;
        
        if (!this.onceListeners.has(fullEventName)) {
            this.onceListeners.set(fullEventName, []);
        }

        const listenerInfo = {
            callback,
            id: this.generateListenerId(),
            namespace,
            event,
            createdAt: Date.now()
        };

        this.onceListeners.get(fullEventName).push(listenerInfo);

        this.log(`Once listener added: ${fullEventName}`, listenerInfo);

        // 返回取消订阅函数
        return () => this.offOnce(event, callback, { namespace });
    }

    /**
     * 发布事件
     * @param {string} event - 事件名称
     * @param {*} data - 事件数据
     * @param {Object} options - 配置选项
     * @returns {Promise} - 事件处理结果
     */
    async emit(event, data = null, options = {}) {
        const {
            namespace = 'default',
            async = false,
            timeout = 5000
        } = options;

        const fullEventName = `${namespace}:${event}`;
        const eventId = this.generateEventId();
        
        // 记录事件统计
        this.updateEventStats(fullEventName);
        
        // 记录事件历史
        const eventRecord = {
            id: eventId,
            event: fullEventName,
            data,
            timestamp: Date.now(),
            namespace,
            eventName: event
        };
        
        this.addToHistory(eventRecord);
        this.log(`Event emitted: ${fullEventName}`, { data, eventId });

        const results = [];

        try {
            // 处理普通监听器
            if (this.listeners.has(fullEventName)) {
                const listeners = this.listeners.get(fullEventName);
                
                for (const listener of listeners) {
                    try {
                        // 检查条件
                        if (listener.condition && !listener.condition(data)) {
                            continue;
                        }

                        if (async) {
                            // 异步处理
                            const result = await this.executeListenerAsync(
                                listener, 
                                data, 
                                eventRecord, 
                                timeout
                            );
                            results.push(result);
                        } else {
                            // 同步处理
                            const result = listener.callback(data, eventRecord);
                            results.push(result);
                        }
                    } catch (error) {
                        this.handleListenerError(error, listener, eventRecord);
                    }
                }
            }

            // 处理一次性监听器
            if (this.onceListeners.has(fullEventName)) {
                const onceListeners = this.onceListeners.get(fullEventName);
                const remainingListeners = [];

                for (const listener of onceListeners) {
                    try {
                        if (async) {
                            const result = await this.executeListenerAsync(
                                listener, 
                                data, 
                                eventRecord, 
                                timeout
                            );
                            results.push(result);
                        } else {
                            const result = listener.callback(data, eventRecord);
                            results.push(result);
                        }
                    } catch (error) {
                        this.handleListenerError(error, listener, eventRecord);
                    }
                }

                // 清空一次性监听器
                this.onceListeners.set(fullEventName, []);
            }

        } catch (error) {
            this.error('Error during event emission:', error);
        }

        return results;
    }

    /**
     * 取消订阅事件
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     * @param {Object} options - 配置选项
     */
    off(event, callback, options = {}) {
        const { namespace = 'default' } = options;
        const fullEventName = `${namespace}:${event}`;
        
        if (this.listeners.has(fullEventName)) {
            const listeners = this.listeners.get(fullEventName);
            const index = listeners.findIndex(l => l.callback === callback);
            
            if (index !== -1) {
                listeners.splice(index, 1);
                this.log(`Event listener removed: ${fullEventName}`);
                
                if (listeners.length === 0) {
                    this.listeners.delete(fullEventName);
                }
            }
        }
    }

    /**
     * 取消一次性事件订阅
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     * @param {Object} options - 配置选项
     */
    offOnce(event, callback, options = {}) {
        const { namespace = 'default' } = options;
        const fullEventName = `${namespace}:${event}`;
        
        if (this.onceListeners.has(fullEventName)) {
            const listeners = this.onceListeners.get(fullEventName);
            const index = listeners.findIndex(l => l.callback === callback);
            
            if (index !== -1) {
                listeners.splice(index, 1);
                this.log(`Once listener removed: ${fullEventName}`);
                
                if (listeners.length === 0) {
                    this.onceListeners.delete(fullEventName);
                }
            }
        }
    }

    /**
     * 清空指定事件的所有监听器
     * @param {string} event - 事件名称
     * @param {Object} options - 配置选项
     */
    clear(event, options = {}) {
        const { namespace = 'default' } = options;
        const fullEventName = `${namespace}:${event}`;
        
        this.listeners.delete(fullEventName);
        this.onceListeners.delete(fullEventName);
        
        this.log(`All listeners cleared for event: ${fullEventName}`);
    }

    /**
     * 清空指定命名空间的所有监听器
     * @param {string} namespace - 命名空间
     */
    clearNamespace(namespace) {
        const pattern = new RegExp(`^${namespace}:`);
        
        // 清理普通监听器
        for (const [eventName] of this.listeners) {
            if (pattern.test(eventName)) {
                this.listeners.delete(eventName);
            }
        }
        
        // 清理一次性监听器
        for (const [eventName] of this.onceListeners) {
            if (pattern.test(eventName)) {
                this.onceListeners.delete(eventName);
            }
        }
        
        this.log(`All listeners cleared for namespace: ${namespace}`);
    }

    /**
     * 获取事件监听器列表
     * @param {string} event - 事件名称
     * @param {Object} options - 配置选项
     * @returns {Array} - 监听器列表
     */
    getListeners(event, options = {}) {
        const { namespace = 'default' } = options;
        const fullEventName = `${namespace}:${event}`;
        
        const regularListeners = this.listeners.get(fullEventName) || [];
        const onceListeners = this.onceListeners.get(fullEventName) || [];
        
        return {
            regular: regularListeners.length,
            once: onceListeners.length,
            total: regularListeners.length + onceListeners.length
        };
    }

    /**
     * 获取所有事件统计信息
     * @returns {Object} - 统计信息
     */
    getStats() {
        return {
            listeners: this.listeners.size,
            onceListeners: this.onceListeners.size,
            eventStats: Object.fromEntries(this.eventStats),
            historySize: this.eventHistory.length
        };
    }

    /**
     * 获取事件历史记录
     * @param {number} limit - 限制数量
     * @returns {Array} - 历史记录
     */
    getHistory(limit = 10) {
        return this.eventHistory.slice(-limit);
    }

    /**
     * 异步执行监听器
     * @param {Object} listener - 监听器信息
     * @param {*} data - 事件数据
     * @param {Object} eventRecord - 事件记录
     * @param {number} timeout - 超时时间
     * @returns {Promise} - 执行结果
     */
    async executeListenerAsync(listener, data, eventRecord, timeout) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                reject(new Error(`Listener timeout: ${listener.id}`));
            }, timeout);

            try {
                const result = listener.callback(data, eventRecord);
                
                if (result && typeof result.then === 'function') {
                    // 处理 Promise
                    result
                        .then(value => {
                            clearTimeout(timer);
                            resolve(value);
                        })
                        .catch(error => {
                            clearTimeout(timer);
                            reject(error);
                        });
                } else {
                    // 同步结果
                    clearTimeout(timer);
                    resolve(result);
                }
            } catch (error) {
                clearTimeout(timer);
                reject(error);
            }
        });
    }

    /**
     * 生成监听器ID
     * @returns {string} - 唯一ID
     */
    generateListenerId() {
        return 'listener_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 生成事件ID
     * @returns {string} - 唯一ID
     */
    generateEventId() {
        return 'event_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 更新事件统计
     * @param {string} eventName - 事件名称
     */
    updateEventStats(eventName) {
        const count = this.eventStats.get(eventName) || 0;
        this.eventStats.set(eventName, count + 1);
    }

    /**
     * 添加到历史记录
     * @param {Object} eventRecord - 事件记录
     */
    addToHistory(eventRecord) {
        this.eventHistory.push(eventRecord);
        
        // 限制历史记录大小
        if (this.eventHistory.length > this.maxHistorySize) {
            this.eventHistory.shift();
        }
    }

    /**
     * 处理监听器错误
     * @param {Error} error - 错误对象
     * @param {Object} listener - 监听器信息
     * @param {Object} eventRecord - 事件记录
     */
    handleListenerError(error, listener, eventRecord) {
        this.error('Listener error:', {
            error: error.message,
            listener: listener.id,
            event: eventRecord.event,
            stack: error.stack
        });

        // 发送错误事件
        this.emit('system:listener-error', {
            error,
            listener,
            eventRecord
        }, { namespace: 'system' }).catch(() => {
            // 避免无限循环
        });
    }

    /**
     * 设置错误处理
     */
    setupErrorHandling() {
        // 监听未捕获的Promise错误
        window.addEventListener('unhandledrejection', (event) => {
            this.error('Unhandled promise rejection:', event.reason);
            
            this.emit('system:unhandled-error', {
                type: 'unhandledrejection',
                reason: event.reason
            }, { namespace: 'system' }).catch(() => {});
        });

        // 监听全局错误
        window.addEventListener('error', (event) => {
            this.error('Global error:', {
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
                error: event.error
            });
            
            this.emit('system:global-error', {
                type: 'error',
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
                error: event.error
            }, { namespace: 'system' }).catch(() => {});
        });
    }

    /**
     * 清理资源
     */
    cleanup() {
        this.log('EventBus cleanup started');
        
        this.listeners.clear();
        this.onceListeners.clear();
        this.eventHistory = [];
        this.eventStats.clear();
        
        this.log('EventBus cleanup completed');
    }

    /**
     * 调试日志
     * @param {string} message - 消息
     * @param {*} data - 数据
     */
    log(message, data = null) {
        if (this.debugMode) {
            if (data) {
                console.log(`[EventBus] ${message}`, data);
            } else {
                console.log(`[EventBus] ${message}`);
            }
        }
    }

    /**
     * 错误日志
     * @param {string} message - 消息
     * @param {*} data - 数据
     */
    error(message, data = null) {
        if (data) {
            console.error(`[EventBus] ${message}`, data);
        } else {
            console.error(`[EventBus] ${message}`);
        }
    }
}

// 创建全局事件总线实例
const eventBus = new EventBus();

// 导出事件总线实例
window.EventBus = eventBus;

// 兼容性导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EventBus;
}