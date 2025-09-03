/**
 * ArtText Studio - 公共JavaScript工具库
 * 包含工具函数、主题管理、键盘快捷键等公共逻辑
 */

// ===== 工具函数 =====
const utils = {
    /**
     * 防抖函数
     * @param {Function} func - 要防抖的函数
     * @param {number} wait - 防抖延迟时间(ms)
     * @param {boolean} immediate - 是否立即执行
     */
    debounce(func, wait, immediate) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                timeout = null;
                if (!immediate) func(...args);
            };
            const callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func(...args);
        };
    },

    /**
     * 节流函数
     * @param {Function} func - 要节流的函数
     * @param {number} limit - 节流间隔时间(ms)
     */
    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    /**
     * 深拷贝对象
     * @param {any} obj - 要拷贝的对象
     */
    deepClone(obj) {
        if (obj === null || typeof obj !== "object") return obj;
        if (obj instanceof Date) return new Date(obj.getTime());
        if (obj instanceof Array) return obj.map(item => this.deepClone(item));
        if (typeof obj === "object") {
            const clonedObj = {};
            for (let key in obj) {
                if (obj.hasOwnProperty(key)) {
                    clonedObj[key] = this.deepClone(obj[key]);
                }
            }
            return clonedObj;
        }
    },

    /**
     * 生成唯一ID
     * @param {number} length - ID长度
     */
    generateId(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    },

    /**
     * 格式化文件大小
     * @param {number} bytes - 字节数
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },

    /**
     * 下载文件
     * @param {string} content - 文件内容
     * @param {string} filename - 文件名
     * @param {string} mimeType - MIME类型
     */
    downloadFile(content, filename, mimeType = 'text/plain') {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    /**
     * 复制文本到剪贴板
     * @param {string} text - 要复制的文本
     */
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            // 降级方案
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            const success = document.execCommand('copy');
            document.body.removeChild(textArea);
            return success;
        }
    },

    /**
     * 等待指定时间
     * @param {number} ms - 等待时间(ms)
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
};

// ===== 主题管理器 =====
class ThemeManager {
    constructor() {
        this.currentTheme = 'traditional'; // 默认传统模式
        this.transitionDuration = 300; // 主题切换动画时长
        this.init();
    }

    init() {
        // 从localStorage加载保存的主题
        const savedTheme = localStorage.getItem('arttext-theme');
        if (savedTheme && ['traditional', 'ascii'].includes(savedTheme)) {
            this.currentTheme = savedTheme;
        }
        
        // 应用主题
        this.applyTheme(this.currentTheme);
        
        // 监听系统主题变化
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            mediaQuery.addListener(this.handleSystemThemeChange.bind(this));
        }
    }

    /**
     * 应用主题
     * @param {string} theme - 主题名称 ('traditional' | 'ascii')
     * @param {boolean} animate - 是否使用动画
     */
    applyTheme(theme, animate = false) {
        const root = document.documentElement;
        const body = document.body;

        if (animate) {
            // 添加过渡动画类
            body.classList.add('theme-transition');
            
            // 动画结束后移除过渡类
            setTimeout(() => {
                body.classList.remove('theme-transition');
            }, this.transitionDuration);
        }

        // 设置主题属性
        if (theme === 'ascii') {
            root.setAttribute('data-theme', 'ascii');
        } else {
            root.removeAttribute('data-theme');
        }

        this.currentTheme = theme;
        
        // 保存主题到localStorage
        localStorage.setItem('arttext-theme', theme);

        // 触发主题变化事件
        this.dispatchThemeChangeEvent(theme);
    }

    /**
     * 切换主题
     */
    toggleTheme() {
        const newTheme = this.currentTheme === 'traditional' ? 'ascii' : 'traditional';
        this.applyTheme(newTheme, true);
    }

    /**
     * 获取当前主题
     */
    getCurrentTheme() {
        return this.currentTheme;
    }

    /**
     * 处理系统主题变化
     */
    handleSystemThemeChange(e) {
        // 可以根据需要实现自动跟随系统主题
        console.log('System theme changed:', e.matches ? 'dark' : 'light');
    }

    /**
     * 触发主题变化事件
     */
    dispatchThemeChangeEvent(theme) {
        const event = new CustomEvent('themechange', {
            detail: { theme, previous: this.currentTheme }
        });
        document.dispatchEvent(event);
    }
}

// ===== 键盘快捷键管理器 =====
class KeyboardManager {
    constructor() {
        this.shortcuts = new Map();
        this.isEnabled = true;
        this.init();
    }

    init() {
        document.addEventListener('keydown', this.handleKeydown.bind(this));
        
        // 注册默认快捷键
        this.registerDefaultShortcuts();
    }

    /**
     * 注册快捷键
     * @param {string} key - 快捷键组合 (如 'Ctrl+S', 'Tab', 'Ctrl+Shift+P')
     * @param {Function} handler - 处理函数
     * @param {Object} options - 选项
     */
    register(key, handler, options = {}) {
        const normalizedKey = this.normalizeKey(key);
        this.shortcuts.set(normalizedKey, {
            handler,
            preventDefault: options.preventDefault !== false,
            stopPropagation: options.stopPropagation !== false,
            description: options.description || '',
            enabled: options.enabled !== false
        });
    }

    /**
     * 注销快捷键
     * @param {string} key - 快捷键组合
     */
    unregister(key) {
        const normalizedKey = this.normalizeKey(key);
        this.shortcuts.delete(normalizedKey);
    }

    /**
     * 处理键盘事件
     */
    handleKeydown(event) {
        if (!this.isEnabled) return;

        // 忽略输入框中的快捷键（除了特殊键）
        if (this.isInputElement(event.target) && !this.isSpecialKey(event)) {
            return;
        }

        const keyString = this.getKeyString(event);
        const shortcut = this.shortcuts.get(keyString);

        if (shortcut && shortcut.enabled) {
            if (shortcut.preventDefault) {
                event.preventDefault();
            }
            if (shortcut.stopPropagation) {
                event.stopPropagation();
            }
            
            try {
                shortcut.handler(event);
            } catch (error) {
                console.error('Shortcut handler error:', error);
            }
        }
    }

    /**
     * 标准化快捷键字符串
     */
    normalizeKey(key) {
        return key.split('+')
            .map(part => {
                part = part.trim();
                if (part === 'Cmd' && navigator.platform.includes('Mac')) return 'Meta';
                if (part === 'Meta' && !navigator.platform.includes('Mac')) return 'Ctrl';
                return part;
            })
            .sort((a, b) => {
                const order = ['Ctrl', 'Alt', 'Shift', 'Meta'];
                const aIndex = order.indexOf(a);
                const bIndex = order.indexOf(b);
                if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
                if (aIndex !== -1) return -1;
                if (bIndex !== -1) return 1;
                return 0;
            })
            .join('+');
    }

    /**
     * 获取键盘事件的字符串表示
     */
    getKeyString(event) {
        const parts = [];
        
        if (event.ctrlKey) parts.push('Ctrl');
        if (event.altKey) parts.push('Alt');
        if (event.shiftKey) parts.push('Shift');
        if (event.metaKey) parts.push('Meta');
        
        parts.push(event.key);
        
        return parts.join('+');
    }

    /**
     * 检查是否是输入元素
     */
    isInputElement(element) {
        const inputTags = ['INPUT', 'TEXTAREA', 'SELECT'];
        return inputTags.includes(element.tagName) || 
               element.contentEditable === 'true';
    }

    /**
     * 检查是否是特殊键（在输入框中也要处理）
     */
    isSpecialKey(event) {
        return event.key === 'Tab' || 
               event.key === 'Escape' ||
               (event.ctrlKey && ['s', 'z', 'y', 'c', 'v', 'x'].includes(event.key.toLowerCase()));
    }

    /**
     * 注册默认快捷键
     */
    registerDefaultShortcuts() {
        // Tab - 切换模式
        this.register('Tab', (event) => {
            if (window.themeManager) {
                window.themeManager.toggleTheme();
            }
        }, {
            description: '切换传统/ASCII模式',
            preventDefault: true
        });

        // Escape - 关闭弹窗/重置
        this.register('Escape', (event) => {
            // 关闭所有打开的弹窗
            document.querySelectorAll('.modal').forEach(modal => {
                if (modal.style.display !== 'none') {
                    modal.style.display = 'none';
                }
            });
            
            // 清除所有选中状态
            document.querySelectorAll('.selected').forEach(el => {
                el.classList.remove('selected');
            });
        }, {
            description: '关闭弹窗/清除选择'
        });

        // Ctrl+S - 保存/导出
        this.register('Ctrl+s', (event) => {
            // 触发保存事件
            document.dispatchEvent(new CustomEvent('save-request'));
        }, {
            description: '保存/导出艺术字'
        });

        // Ctrl+Z - 撤销
        this.register('Ctrl+z', (event) => {
            document.dispatchEvent(new CustomEvent('undo-request'));
        }, {
            description: '撤销操作'
        });

        // Ctrl+Y - 重做
        this.register('Ctrl+y', (event) => {
            document.dispatchEvent(new CustomEvent('redo-request'));
        }, {
            description: '重做操作'
        });

        // Ctrl+C - 复制
        this.register('Ctrl+c', (event) => {
            document.dispatchEvent(new CustomEvent('copy-request'));
        }, {
            description: '复制艺术字'
        });
    }

    /**
     * 启用/禁用快捷键
     */
    setEnabled(enabled) {
        this.isEnabled = enabled;
    }

    /**
     * 获取所有已注册的快捷键
     */
    getShortcuts() {
        const result = [];
        for (const [key, shortcut] of this.shortcuts.entries()) {
            result.push({
                key,
                description: shortcut.description,
                enabled: shortcut.enabled
            });
        }
        return result;
    }
}

// ===== 事件管理器 =====
class EventManager {
    constructor() {
        this.listeners = new Map();
    }

    /**
     * 添加事件监听器
     * @param {string} event - 事件名称
     * @param {Function} handler - 处理函数
     * @param {Object} options - 选项
     */
    on(event, handler, options = {}) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        
        const listener = {
            handler,
            once: options.once || false,
            priority: options.priority || 0,
            id: utils.generateId()
        };
        
        this.listeners.get(event).push(listener);
        
        // 按优先级排序
        this.listeners.get(event).sort((a, b) => b.priority - a.priority);
        
        return listener.id;
    }

    /**
     * 移除事件监听器
     * @param {string} event - 事件名称
     * @param {string|Function} handlerOrId - 处理函数或ID
     */
    off(event, handlerOrId) {
        const listeners = this.listeners.get(event);
        if (!listeners) return;

        const index = listeners.findIndex(listener => 
            listener.id === handlerOrId || listener.handler === handlerOrId
        );
        
        if (index !== -1) {
            listeners.splice(index, 1);
        }
    }

    /**
     * 触发事件
     * @param {string} event - 事件名称
     * @param {any} data - 事件数据
     */
    emit(event, data) {
        const listeners = this.listeners.get(event);
        if (!listeners) return;

        // 复制监听器数组，防止在执行过程中被修改
        const listenersToExecute = [...listeners];
        
        listenersToExecute.forEach((listener, index) => {
            try {
                listener.handler(data);
                
                // 如果是一次性监听器，执行后移除
                if (listener.once) {
                    const originalIndex = listeners.findIndex(l => l.id === listener.id);
                    if (originalIndex !== -1) {
                        listeners.splice(originalIndex, 1);
                    }
                }
            } catch (error) {
                console.error(`Event handler error for "${event}":`, error);
            }
        });
    }

    /**
     * 清空所有事件监听器
     */
    clear() {
        this.listeners.clear();
    }
}

// ===== 全局配置 =====
const config = {
    // 应用信息
    name: 'ArtText Studio',
    version: '2.0.0',
    
    // 性能配置
    performance: {
        debounceDelay: 300,
        throttleDelay: 100,
        animationDuration: 300
    },
    
    // 存储键名
    storageKeys: {
        theme: 'arttext-theme',
        settings: 'arttext-settings',
        history: 'arttext-history'
    },
    
    // 默认设置
    defaults: {
        theme: 'traditional',
        fontSize: 48,
        fontFamily: 'Arial',
        color: '#4f46e5',
        backgroundColor: 'transparent'
    }
};

// ===== 初始化公共模块 =====
document.addEventListener('DOMContentLoaded', () => {
    // 初始化主题管理器
    window.themeManager = new ThemeManager();
    
    // 初始化键盘管理器
    window.keyboardManager = new KeyboardManager();
    
    // 初始化事件管理器
    window.eventManager = new EventManager();
    
    // 暴露全局工具
    window.utils = utils;
    window.config = config;
    
    console.log(`${config.name} v${config.version} - 公共模块初始化完成`);
});

// ===== 导出模块 =====
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        utils,
        ThemeManager,
        KeyboardManager,
        EventManager,
        config
    };
}