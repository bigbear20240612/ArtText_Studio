/**
 * ArtText Studio 3.0 - 状态管理器
 * 负责五个引擎的状态管理和持久化
 */

class StateManager {
    constructor() {
        this.state = {
            activeEngine: 'traditional',
            engineStates: {
                traditional: {},
                ascii: {},
                chinese: {},
                imageascii: {},
                videoascii: {}
            },
            userPreferences: {
                theme: 'auto',
                autoSave: true,
                debugMode: false
            },
            history: [],
            cache: new Map()
        };
        
        this.listeners = new Map();
        this.throttledSave = this.throttle(this.saveToStorage.bind(this), 1000);
        this.storageKey = 'arttext-studio-state';
        
        // 加载保存的状态
        this.loadFromStorage();
        
        // 监听页面卸载事件，确保状态保存
        window.addEventListener('beforeunload', () => {
            this.saveToStorage();
        });
        
        console.log('StateManager: 状态管理器初始化完成');
    }
    
    /**
     * 获取当前状态
     * @param {string} path - 状态路径，如 'activeEngine' 或 'engineStates.traditional'
     */
    getState(path = null) {
        if (!path) {
            return { ...this.state };
        }
        
        const keys = path.split('.');
        let value = this.state;
        
        for (const key of keys) {
            value = value?.[key];
        }
        
        return value;
    }
    
    /**
     * 设置状态
     * @param {string|object} pathOrState - 状态路径或完整状态对象
     * @param {*} value - 要设置的值
     */
    setState(pathOrState, value = null) {
        let updates = {};
        
        if (typeof pathOrState === 'string') {
            // 处理路径形式的更新
            const keys = pathOrState.split('.');
            let target = updates;
            
            for (let i = 0; i < keys.length - 1; i++) {
                target[keys[i]] = target[keys[i]] || {};
                target = target[keys[i]];
            }
            
            target[keys[keys.length - 1]] = value;
        } else {
            // 处理对象形式的更新
            updates = pathOrState;
        }
        
        // 深度合并状态
        this.state = this.deepMerge(this.state, updates);
        
        // 触发监听器
        this.notifyListeners(updates);
        
        // 节流保存到本地存储
        if (this.state.userPreferences.autoSave) {
            this.throttledSave();
        }
        
        return this.state;
    }
    
    /**
     * 切换活跃引擎
     * @param {string} engineName - 引擎名称
     */
    switchEngine(engineName) {
        if (!this.state.engineStates.hasOwnProperty(engineName)) {
            throw new Error(`StateManager: 未知的引擎名称 "${engineName}"`);
        }
        
        this.setState('activeEngine', engineName);
        
        // 触发引擎切换事件
        if (window.eventBus) {
            window.eventBus.emit('engine:switched', {
                from: this.getState('activeEngine'),
                to: engineName
            });
        }
        
        console.log(`StateManager: 切换到引擎 "${engineName}"`);
        return engineName;
    }
    
    /**
     * 获取当前活跃引擎
     */
    getActiveEngine() {
        return this.getState('activeEngine');
    }
    
    /**
     * 保存引擎状态
     * @param {string} engineName - 引擎名称
     * @param {object} engineState - 引擎状态
     */
    saveEngineState(engineName, engineState) {
        this.setState(`engineStates.${engineName}`, engineState);
        
        // 添加到历史记录
        this.addToHistory({
            type: 'engine-state',
            engine: engineName,
            timestamp: Date.now(),
            data: engineState
        });
        
        console.log(`StateManager: 保存引擎 "${engineName}" 状态`);
    }
    
    /**
     * 获取引擎状态
     * @param {string} engineName - 引擎名称
     */
    getEngineState(engineName) {
        return this.getState(`engineStates.${engineName}`) || {};
    }
    
    /**
     * 设置用户偏好
     * @param {object} preferences - 偏好设置
     */
    setUserPreferences(preferences) {
        this.setState('userPreferences', {
            ...this.state.userPreferences,
            ...preferences
        });
        
        console.log('StateManager: 更新用户偏好', preferences);
    }
    
    /**
     * 获取用户偏好
     * @param {string} key - 偏好键
     */
    getUserPreference(key = null) {
        const prefs = this.getState('userPreferences');
        return key ? prefs[key] : prefs;
    }
    
    /**
     * 添加历史记录
     * @param {object} entry - 历史条目
     */
    addToHistory(entry) {
        const history = [...this.state.history];
        history.unshift(entry);
        
        // 限制历史记录数量
        if (history.length > 50) {
            history.splice(50);
        }
        
        this.setState('history', history);
    }
    
    /**
     * 获取历史记录
     * @param {number} limit - 限制数量
     */
    getHistory(limit = 10) {
        return this.state.history.slice(0, limit);
    }
    
    /**
     * 清空历史记录
     */
    clearHistory() {
        this.setState('history', []);
        console.log('StateManager: 历史记录已清空');
    }
    
    /**
     * 添加状态监听器
     * @param {string} path - 监听的状态路径
     * @param {function} callback - 回调函数
     */
    subscribe(path, callback) {
        if (!this.listeners.has(path)) {
            this.listeners.set(path, new Set());
        }
        
        this.listeners.get(path).add(callback);
        
        // 返回取消订阅函数
        return () => {
            const pathListeners = this.listeners.get(path);
            if (pathListeners) {
                pathListeners.delete(callback);
                if (pathListeners.size === 0) {
                    this.listeners.delete(path);
                }
            }
        };
    }
    
    /**
     * 通知监听器
     * @param {object} updates - 更新的状态
     */
    notifyListeners(updates) {
        for (const [path, callbacks] of this.listeners) {
            if (this.isPathAffected(path, updates)) {
                const value = this.getState(path);
                callbacks.forEach(callback => {
                    try {
                        callback(value, path);
                    } catch (error) {
                        console.error('StateManager: 监听器执行错误', error);
                    }
                });
            }
        }
    }
    
    /**
     * 检查路径是否受到更新影响
     * @param {string} path - 状态路径
     * @param {object} updates - 更新对象
     */
    isPathAffected(path, updates) {
        const pathKeys = path.split('.');
        let current = updates;
        
        for (const key of pathKeys) {
            if (current.hasOwnProperty(key)) {
                current = current[key];
            } else {
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * 保存到本地存储
     */
    saveToStorage() {
        try {
            const serializedState = JSON.stringify({
                ...this.state,
                cache: undefined // 不保存缓存
            });
            
            localStorage.setItem(this.storageKey, serializedState);
            
            if (this.state.userPreferences.debugMode) {
                console.log('StateManager: 状态已保存到本地存储');
            }
        } catch (error) {
            console.error('StateManager: 保存状态失败', error);
        }
    }
    
    /**
     * 从本地存储加载
     */
    loadFromStorage() {
        try {
            const serializedState = localStorage.getItem(this.storageKey);
            
            if (serializedState) {
                const savedState = JSON.parse(serializedState);
                this.state = this.deepMerge(this.state, savedState);
                
                console.log('StateManager: 从本地存储加载状态');
            }
        } catch (error) {
            console.error('StateManager: 加载状态失败', error);
        }
    }
    
    /**
     * 清空本地存储
     */
    clearStorage() {
        localStorage.removeItem(this.storageKey);
        console.log('StateManager: 本地存储已清空');
    }
    
    /**
     * 导出状态
     */
    exportState() {
        const exportData = {
            ...this.state,
            cache: undefined,
            exportTime: new Date().toISOString(),
            version: '3.0'
        };
        
        return JSON.stringify(exportData, null, 2);
    }
    
    /**
     * 导入状态
     * @param {string} stateJson - 状态JSON字符串
     */
    importState(stateJson) {
        try {
            const importedState = JSON.parse(stateJson);
            
            // 验证版本兼容性
            if (importedState.version !== '3.0') {
                console.warn('StateManager: 导入状态版本不匹配，可能存在兼容性问题');
            }
            
            // 清理不需要的字段
            delete importedState.exportTime;
            delete importedState.version;
            
            // 合并状态
            this.state = this.deepMerge(this.state, importedState);
            this.saveToStorage();
            
            console.log('StateManager: 状态导入成功');
            return true;
        } catch (error) {
            console.error('StateManager: 状态导入失败', error);
            return false;
        }
    }
    
    /**
     * 深度合并对象
     * @param {object} target - 目标对象
     * @param {object} source - 源对象
     */
    deepMerge(target, source) {
        const result = { ...target };
        
        for (const key in source) {
            if (source.hasOwnProperty(key)) {
                if (this.isObject(source[key]) && this.isObject(target[key])) {
                    result[key] = this.deepMerge(target[key], source[key]);
                } else {
                    result[key] = source[key];
                }
            }
        }
        
        return result;
    }
    
    /**
     * 判断是否为对象
     * @param {*} item - 要判断的项
     */
    isObject(item) {
        return item && typeof item === 'object' && !Array.isArray(item);
    }
    
    /**
     * 节流函数
     * @param {function} func - 要节流的函数
     * @param {number} wait - 等待时间
     */
    throttle(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    /**
     * 重置状态
     */
    reset() {
        this.state = {
            activeEngine: 'traditional',
            engineStates: {
                traditional: {},
                ascii: {},
                chinese: {},
                imageascii: {},
                videoascii: {}
            },
            userPreferences: {
                theme: 'auto',
                autoSave: true,
                debugMode: false
            },
            history: [],
            cache: new Map()
        };
        
        this.saveToStorage();
        console.log('StateManager: 状态已重置');
    }
    
    /**
     * 销毁状态管理器
     */
    destroy() {
        // 最后一次保存
        this.saveToStorage();
        
        // 清理监听器
        this.listeners.clear();
        
        // 移除事件监听器
        window.removeEventListener('beforeunload', this.saveToStorage);
        
        console.log('StateManager: 状态管理器已销毁');
    }
}

// 创建全局状态管理器实例
const stateManager = new StateManager();

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { StateManager, stateManager };
} else {
    window.StateManager = StateManager;
    window.stateManager = stateManager;
}