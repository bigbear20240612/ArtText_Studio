/**
 * ArtText Studio - 状态管理系统
 * 
 * 统一管理应用状态，支持状态持久化、变更监听、历史记录等功能
 * 采用不可变数据模式，确保状态变更的可预测性和可追踪性
 * 
 * 主要功能：
 * - 状态存储和更新
 * - 状态变更监听
 * - 状态持久化（localStorage）
 * - 状态历史记录和撤销/重做
 * - 双模式状态管理
 * - 状态验证和错误处理
 * 
 * @author ArtText Studio Team
 * @version 2.0.0
 */

class StateManager {
    constructor() {
        // 当前状态
        this.state = {
            // 全局应用状态
            app: {
                currentMode: 'traditional',  // 当前模式：traditional | ascii
                initialized: false,          // 应用是否已初始化
                loading: false,              // 全局加载状态
                theme: 'traditional',        // 当前主题
                language: 'zh-CN',           // 语言设置
                version: '2.0.0'             // 应用版本
            },
            
            // 传统艺术字模式状态
            traditional: {
                text: '',                    // 输入文字
                style: 'calligraphy',        // 艺术风格
                colors: {
                    text: '#6366f1',         // 文字颜色
                    background: '#ffffff',   // 背景颜色
                    shadow: '#000000'        // 阴影颜色
                },
                params: {
                    fontSize: 48,            // 字体大小
                    shadowBlur: 5,           // 阴影模糊
                    borderWidth: 2           // 边框宽度
                },
                export: {
                    format: 'png',           // 导出格式
                    size: '1200x600',        // 导出尺寸
                    quality: 0.9             // 导出质量
                }
            },
            
            // ASCII艺术字模式状态
            ascii: {
                text: '',                    // 输入文字
                font: 'block',               // ASCII字体
                charset: 'standard',         // 字符集
                customChars: '',             // 自定义字符
                pattern: null,               // 选中的图案
                category: 'animals',         // 图案分类
                image: {
                    file: null,              // 上传的图片
                    width: 50,               // 输出宽度
                    contrast: 1.0            // 对比度
                },
                codeView: false,             // 代码视图模式
                codeLanguage: 'html',        // 代码语言
                export: {
                    format: 'txt'            // 导出格式
                }
            },
            
            // 用户界面状态
            ui: {
                sidebarCollapsed: false,     // 侧边栏折叠状态
                previewZoom: 1.0,            // 预览缩放
                showGrid: false,             // 显示网格
                autoPreview: true,           // 自动预览
                renderQuality: 'medium',     // 渲染质量
                notifications: []            // 通知列表
            },
            
            // 历史记录
            history: {
                traditional: [],             // 传统模式历史
                ascii: []                    // ASCII模式历史
            }
        };
        
        // 状态监听器
        this.listeners = new Map();
        
        // 状态历史（用于撤销/重做）
        this.stateHistory = [];
        this.historyIndex = -1;
        this.maxHistorySize = 50;
        
        // 持久化配置
        this.persistKeys = ['app.theme', 'app.language', 'ui', 'history'];
        this.storagePrefix = 'arttext_studio_';
        
        // 状态验证规则
        this.validators = new Map();
        
        this.init();
    }

    /**
     * 初始化状态管理器
     */
    init() {
        // 从本地存储加载状态
        this.loadFromStorage();
        
        // 设置状态验证器
        this.setupValidators();
        
        // 监听页面卸载，保存状态
        window.addEventListener('beforeunload', () => {
            this.saveToStorage();
        });
        
        // 定期保存状态
        setInterval(() => {
            this.saveToStorage();
        }, 30000); // 每30秒自动保存
        
        this.debug('StateManager initialized');
        
        // 发送初始化完成事件
        setTimeout(() => {
            window.EventBus?.emit('state:initialized', this.getState());
        }, 0);
    }

    /**
     * 获取完整状态
     * @returns {Object} - 当前状态的副本
     */
    getState() {
        return JSON.parse(JSON.stringify(this.state));
    }

    /**
     * 获取指定路径的状态
     * @param {string} path - 状态路径，如 'app.currentMode' 或 'traditional.text'
     * @returns {*} - 状态值
     */
    get(path) {
        if (!path) return this.getState();
        
        const keys = path.split('.');
        let value = this.state;
        
        for (const key of keys) {
            if (value === null || value === undefined) {
                return undefined;
            }
            value = value[key];
        }
        
        return value;
    }

    /**
     * 设置状态
     * @param {string|Object} pathOrObject - 状态路径或状态对象
     * @param {*} value - 状态值（当第一个参数是路径时使用）
     * @param {Object} options - 配置选项
     * @returns {boolean} - 是否成功更新
     */
    set(pathOrObject, value, options = {}) {
        const {
            silent = false,      // 静默更新，不触发监听器
            skipHistory = false, // 跳过历史记录
            validate = true      // 是否验证
        } = options;

        let changes = [];

        try {
            if (typeof pathOrObject === 'string') {
                // 单个路径更新
                changes = this.setSinglePath(pathOrObject, value, validate);
            } else if (typeof pathOrObject === 'object') {
                // 批量更新
                changes = this.setBatchUpdate(pathOrObject, validate);
            } else {
                throw new Error('Invalid update parameters');
            }

            if (changes.length === 0) {
                return false; // 没有变更
            }

            // 添加到历史记录
            if (!skipHistory) {
                this.addToHistory();
            }

            // 触发监听器
            if (!silent) {
                this.notifyListeners(changes);
            }

            // 发送全局状态变更事件
            window.EventBus?.emit('state:changed', {
                changes,
                state: this.getState()
            });

            return true;

        } catch (error) {
            this.error('State update failed:', error);
            return false;
        }
    }

    /**
     * 单个路径更新
     * @param {string} path - 状态路径
     * @param {*} value - 新值
     * @param {boolean} validate - 是否验证
     * @returns {Array} - 变更记录
     */
    setSinglePath(path, value, validate) {
        const oldValue = this.get(path);
        
        // 检查值是否实际变化
        if (this.deepEqual(oldValue, value)) {
            return [];
        }

        // 状态验证
        if (validate && !this.validateUpdate(path, value, oldValue)) {
            throw new Error(`Validation failed for path: ${path}`);
        }

        // 更新状态
        this.setNestedValue(this.state, path, value);

        return [{
            path,
            oldValue,
            newValue: value,
            timestamp: Date.now()
        }];
    }

    /**
     * 批量更新
     * @param {Object} updates - 更新对象
     * @param {boolean} validate - 是否验证
     * @returns {Array} - 变更记录
     */
    setBatchUpdate(updates, validate) {
        const changes = [];

        for (const [path, value] of Object.entries(updates)) {
            const oldValue = this.get(path);
            
            if (!this.deepEqual(oldValue, value)) {
                if (validate && !this.validateUpdate(path, value, oldValue)) {
                    throw new Error(`Validation failed for path: ${path}`);
                }
                
                this.setNestedValue(this.state, path, value);
                
                changes.push({
                    path,
                    oldValue,
                    newValue: value,
                    timestamp: Date.now()
                });
            }
        }

        return changes;
    }

    /**
     * 设置嵌套值
     * @param {Object} obj - 目标对象
     * @param {string} path - 路径
     * @param {*} value - 值
     */
    setNestedValue(obj, path, value) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        
        let current = obj;
        for (const key of keys) {
            if (!(key in current) || typeof current[key] !== 'object') {
                current[key] = {};
            }
            current = current[key];
        }
        
        current[lastKey] = value;
    }

    /**
     * 监听状态变更
     * @param {string} path - 监听路径，支持通配符
     * @param {Function} callback - 回调函数
     * @param {Object} options - 配置选项
     * @returns {Function} - 取消监听函数
     */
    subscribe(path, callback, options = {}) {
        const {
            immediate = false,  // 立即执行
            once = false       // 只执行一次
        } = options;

        if (typeof callback !== 'function') {
            throw new Error('Callback must be a function');
        }

        const listenerId = this.generateListenerId();
        const listener = {
            id: listenerId,
            path,
            callback,
            once,
            createdAt: Date.now()
        };

        if (!this.listeners.has(path)) {
            this.listeners.set(path, []);
        }
        
        this.listeners.get(path).push(listener);

        // 立即执行
        if (immediate) {
            try {
                callback(this.get(path), undefined, path);
            } catch (error) {
                this.error('Listener execution error:', error);
            }
        }

        this.debug(`State listener added: ${path}`);

        // 返回取消监听函数
        return () => this.unsubscribe(path, listenerId);
    }

    /**
     * 取消监听
     * @param {string} path - 路径
     * @param {string} listenerId - 监听器ID
     */
    unsubscribe(path, listenerId) {
        if (this.listeners.has(path)) {
            const listeners = this.listeners.get(path);
            const index = listeners.findIndex(l => l.id === listenerId);
            
            if (index !== -1) {
                listeners.splice(index, 1);
                this.debug(`State listener removed: ${path}`);
                
                if (listeners.length === 0) {
                    this.listeners.delete(path);
                }
            }
        }
    }

    /**
     * 通知监听器
     * @param {Array} changes - 变更记录
     */
    notifyListeners(changes) {
        const processedListeners = new Set();

        for (const change of changes) {
            const { path, oldValue, newValue } = change;
            
            // 查找匹配的监听器
            for (const [listenerPath, listeners] of this.listeners) {
                if (this.pathMatches(path, listenerPath)) {
                    
                    // 复制监听器列表，避免在执行过程中被修改
                    const listenersCopy = [...listeners];
                    
                    for (const listener of listenersCopy) {
                        if (processedListeners.has(listener.id)) {
                            continue;
                        }
                        
                        try {
                            listener.callback(newValue, oldValue, path);
                            processedListeners.add(listener.id);
                            
                            // 如果是一次性监听器，移除它
                            if (listener.once) {
                                this.unsubscribe(listenerPath, listener.id);
                            }
                        } catch (error) {
                            this.error('Listener execution error:', error);
                        }
                    }
                }
            }
        }
    }

    /**
     * 路径匹配检查
     * @param {string} changePath - 变更路径
     * @param {string} listenerPath - 监听路径
     * @returns {boolean} - 是否匹配
     */
    pathMatches(changePath, listenerPath) {
        // 完全匹配
        if (changePath === listenerPath) {
            return true;
        }

        // 通配符匹配
        if (listenerPath.includes('*')) {
            const pattern = listenerPath.replace(/\*/g, '[^.]*');
            const regex = new RegExp(`^${pattern}$`);
            return regex.test(changePath);
        }

        // 父路径匹配
        if (changePath.startsWith(listenerPath + '.')) {
            return true;
        }

        return false;
    }

    /**
     * 重置状态到初始值
     * @param {string} path - 要重置的路径（可选）
     */
    reset(path = null) {
        const initialState = this.getInitialState();
        
        if (path) {
            const initialValue = this.getNestedValue(initialState, path);
            this.set(path, initialValue);
        } else {
            this.state = initialState;
            this.notifyAllListeners();
        }
        
        this.debug('State reset:', path || 'all');
    }

    /**
     * 撤销操作
     * @returns {boolean} - 是否成功撤销
     */
    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.state = JSON.parse(JSON.stringify(this.stateHistory[this.historyIndex]));
            
            this.notifyAllListeners();
            
            window.EventBus?.emit('state:undo', {
                index: this.historyIndex,
                state: this.getState()
            });
            
            this.debug('State undo:', this.historyIndex);
            return true;
        }
        return false;
    }

    /**
     * 重做操作
     * @returns {boolean} - 是否成功重做
     */
    redo() {
        if (this.historyIndex < this.stateHistory.length - 1) {
            this.historyIndex++;
            this.state = JSON.parse(JSON.stringify(this.stateHistory[this.historyIndex]));
            
            this.notifyAllListeners();
            
            window.EventBus?.emit('state:redo', {
                index: this.historyIndex,
                state: this.getState()
            });
            
            this.debug('State redo:', this.historyIndex);
            return true;
        }
        return false;
    }

    /**
     * 获取历史记录信息
     * @returns {Object} - 历史记录信息
     */
    getHistoryInfo() {
        return {
            currentIndex: this.historyIndex,
            totalStates: this.stateHistory.length,
            canUndo: this.historyIndex > 0,
            canRedo: this.historyIndex < this.stateHistory.length - 1
        };
    }

    /**
     * 添加到历史记录
     */
    addToHistory() {
        const currentState = JSON.parse(JSON.stringify(this.state));
        
        // 如果当前不在历史记录的末尾，移除后续记录
        if (this.historyIndex < this.stateHistory.length - 1) {
            this.stateHistory.splice(this.historyIndex + 1);
        }
        
        this.stateHistory.push(currentState);
        this.historyIndex++;
        
        // 限制历史记录大小
        if (this.stateHistory.length > this.maxHistorySize) {
            this.stateHistory.shift();
            this.historyIndex--;
        }
    }

    /**
     * 设置验证器
     */
    setupValidators() {
        // 文字长度验证
        this.validators.set('traditional.text', (value) => {
            return typeof value === 'string' && value.length <= 50;
        });
        
        this.validators.set('ascii.text', (value) => {
            return typeof value === 'string' && value.length <= 200;
        });

        // 颜色值验证
        this.validators.set(/\.colors\..+/, (value) => {
            return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value);
        });

        // 数值范围验证
        this.validators.set('traditional.params.fontSize', (value) => {
            return typeof value === 'number' && value >= 12 && value <= 200;
        });

        this.validators.set('ui.previewZoom', (value) => {
            return typeof value === 'number' && value >= 0.1 && value <= 5;
        });
    }

    /**
     * 验证状态更新
     * @param {string} path - 路径
     * @param {*} value - 新值
     * @param {*} oldValue - 旧值
     * @returns {boolean} - 是否通过验证
     */
    validateUpdate(path, value, oldValue) {
        for (const [pattern, validator] of this.validators) {
            let matches = false;
            
            if (typeof pattern === 'string') {
                matches = path === pattern;
            } else if (pattern instanceof RegExp) {
                matches = pattern.test(path);
            }
            
            if (matches) {
                try {
                    if (!validator(value, oldValue, path)) {
                        this.error('Validation failed:', { path, value, oldValue });
                        return false;
                    }
                } catch (error) {
                    this.error('Validator error:', error);
                    return false;
                }
            }
        }
        
        return true;
    }

    /**
     * 保存到本地存储
     */
    saveToStorage() {
        try {
            const dataToSave = {};
            
            for (const key of this.persistKeys) {
                const value = this.get(key);
                if (value !== undefined) {
                    dataToSave[key] = value;
                }
            }
            
            localStorage.setItem(
                this.storagePrefix + 'state', 
                JSON.stringify(dataToSave)
            );
            
            this.debug('State saved to storage');
        } catch (error) {
            this.error('Save to storage failed:', error);
        }
    }

    /**
     * 从本地存储加载
     */
    loadFromStorage() {
        try {
            const stored = localStorage.getItem(this.storagePrefix + 'state');
            
            if (stored) {
                const data = JSON.parse(stored);
                
                for (const [path, value] of Object.entries(data)) {
                    this.setNestedValue(this.state, path, value);
                }
                
                this.debug('State loaded from storage');
            }
        } catch (error) {
            this.error('Load from storage failed:', error);
        }
    }

    /**
     * 获取初始状态
     * @returns {Object} - 初始状态
     */
    getInitialState() {
        return {
            app: {
                currentMode: 'traditional',
                initialized: false,
                loading: false,
                theme: 'traditional',
                language: 'zh-CN',
                version: '2.0.0'
            },
            traditional: {
                text: '',
                style: 'calligraphy',
                colors: {
                    text: '#6366f1',
                    background: '#ffffff',
                    shadow: '#000000'
                },
                params: {
                    fontSize: 48,
                    shadowBlur: 5,
                    borderWidth: 2
                },
                export: {
                    format: 'png',
                    size: '1200x600',
                    quality: 0.9
                }
            },
            ascii: {
                text: '',
                font: 'block',
                charset: 'standard',
                customChars: '',
                pattern: null,
                category: 'animals',
                image: {
                    file: null,
                    width: 50,
                    contrast: 1.0
                },
                codeView: false,
                codeLanguage: 'html',
                export: {
                    format: 'txt'
                }
            },
            ui: {
                sidebarCollapsed: false,
                previewZoom: 1.0,
                showGrid: false,
                autoPreview: true,
                renderQuality: 'medium',
                notifications: []
            },
            history: {
                traditional: [],
                ascii: []
            }
        };
    }

    /**
     * 通知所有监听器
     */
    notifyAllListeners() {
        const allPaths = [];
        this.collectAllPaths(this.state, '', allPaths);
        
        const changes = allPaths.map(path => ({
            path,
            oldValue: undefined,
            newValue: this.get(path),
            timestamp: Date.now()
        }));
        
        this.notifyListeners(changes);
    }

    /**
     * 收集所有路径
     * @param {Object} obj - 对象
     * @param {string} prefix - 前缀
     * @param {Array} paths - 路径数组
     */
    collectAllPaths(obj, prefix, paths) {
        for (const [key, value] of Object.entries(obj)) {
            const fullPath = prefix ? `${prefix}.${key}` : key;
            paths.push(fullPath);
            
            if (value && typeof value === 'object' && !Array.isArray(value)) {
                this.collectAllPaths(value, fullPath, paths);
            }
        }
    }

    /**
     * 获取嵌套值
     * @param {Object} obj - 对象
     * @param {string} path - 路径
     * @returns {*} - 值
     */
    getNestedValue(obj, path) {
        const keys = path.split('.');
        let value = obj;
        
        for (const key of keys) {
            if (value === null || value === undefined) {
                return undefined;
            }
            value = value[key];
        }
        
        return value;
    }

    /**
     * 深度比较
     * @param {*} a - 值A
     * @param {*} b - 值B
     * @returns {boolean} - 是否相等
     */
    deepEqual(a, b) {
        if (a === b) return true;
        
        if (a instanceof Date && b instanceof Date) {
            return a.getTime() === b.getTime();
        }
        
        if (!a || !b || (typeof a !== 'object' && typeof b !== 'object')) {
            return a === b;
        }
        
        if (a.prototype !== b.prototype) return false;
        
        const keys = Object.keys(a);
        if (keys.length !== Object.keys(b).length) {
            return false;
        }
        
        return keys.every(k => this.deepEqual(a[k], b[k]));
    }

    /**
     * 生成监听器ID
     * @returns {string} - 唯一ID
     */
    generateListenerId() {
        return 'listener_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 调试日志
     * @param {string} message - 消息
     * @param {*} data - 数据
     */
    debug(message, data = null) {
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            if (data !== null) {
                console.log(`[StateManager] ${message}`, data);
            } else {
                console.log(`[StateManager] ${message}`);
            }
        }
    }

    /**
     * 错误日志
     * @param {string} message - 消息
     * @param {*} error - 错误
     */
    error(message, error = null) {
        if (error) {
            console.error(`[StateManager] ${message}`, error);
        } else {
            console.error(`[StateManager] ${message}`);
        }
    }
}

// 创建全局状态管理器实例
const stateManager = new StateManager();

// 导出状态管理器实例
window.StateManager = stateManager;

// 兼容性导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StateManager;
}