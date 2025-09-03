/**
 * ArtText Studio 3.0 - 通知管理器
 * 负责用户通知、消息提醒和状态反馈
 */

class NotificationManager {
    constructor() {
        this.notifications = new Map();
        this.notificationId = 0;
        this.defaultOptions = {
            duration: 5000,
            position: 'top-right',
            closable: true,
            pauseOnHover: true,
            showProgress: true,
            animation: 'slide'
        };
        
        this.container = null;
        this.isVisible = true;
        
        // 初始化通知容器
        this.initContainer();
        
        // 监听系统事件
        this.setupEventListeners();
        
        console.log('NotificationManager: 通知管理器初始化完成');
    }
    
    /**
     * 初始化通知容器
     */
    initContainer() {
        // 移除旧容器
        const oldContainer = document.getElementById('notification-container');
        if (oldContainer) {
            oldContainer.remove();
        }
        
        // 创建新容器
        this.container = document.createElement('div');
        this.container.id = 'notification-container';
        this.container.className = 'notification-container';
        this.container.style.cssText = `
            position: fixed;
            top: var(--space-6);
            right: var(--space-6);
            z-index: var(--z-toast);
            display: flex;
            flex-direction: column;
            gap: var(--space-3);
            max-width: 400px;
            pointer-events: none;
        `;
        
        document.body.appendChild(this.container);
    }
    
    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 监听引擎相关事件
        if (window.eventBus) {
            window.eventBus.on('engine:switched', (data) => {
                this.show(`已切换到 ${data.to} 模式`, 'info', { duration: 3000 });
            });
            
            window.eventBus.on('theme:switched', (data) => {
                const theme = window.themeManager?.themes[data.to];
                if (theme) {
                    this.show(`主题已切换到 ${theme.name}`, 'success', { duration: 2000 });
                }
            });
            
            window.eventBus.on('error:occurred', (data) => {
                this.error(data.message || '发生未知错误', { duration: 8000 });
            });
            
            window.eventBus.on('processing:started', (data) => {
                this.info(`开始处理: ${data.type}`, { duration: 3000 });
            });
            
            window.eventBus.on('processing:completed', (data) => {
                this.success(`处理完成: ${data.type}`, { duration: 4000 });
            });
        }
        
        // 监听键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.clearAll();
            }
        });
        
        // 监听页面可见性变化
        document.addEventListener('visibilitychange', () => {
            this.isVisible = !document.hidden;
            if (this.isVisible) {
                this.resumeAll();
            } else {
                this.pauseAll();
            }
        });
    }
    
    /**
     * 显示通知
     * @param {string} message - 消息内容
     * @param {string} type - 通知类型 (success, error, warning, info)
     * @param {object} options - 配置选项
     */
    show(message, type = 'info', options = {}) {
        const config = { ...this.defaultOptions, ...options };
        const id = this.generateId();
        
        // 创建通知元素
        const notification = this.createNotificationElement(id, message, type, config);
        
        // 存储通知信息
        this.notifications.set(id, {
            element: notification,
            type,
            message,
            config,
            timer: null,
            startTime: Date.now(),
            remainingTime: config.duration,
            isPaused: false
        });
        
        // 添加到容器
        this.container.appendChild(notification);
        
        // 应用进入动画
        this.applyEnterAnimation(notification, config.animation);
        
        // 设置自动关闭
        if (config.duration > 0) {
            this.setAutoClose(id, config.duration);
        }
        
        // 触发显示事件
        if (window.eventBus) {
            window.eventBus.emit('notification:shown', { id, type, message });
        }
        
        return id;
    }
    
    /**
     * 显示成功通知
     * @param {string} message - 消息内容
     * @param {object} options - 配置选项
     */
    success(message, options = {}) {
        return this.show(message, 'success', options);
    }
    
    /**
     * 显示错误通知
     * @param {string} message - 消息内容
     * @param {object} options - 配置选项
     */
    error(message, options = {}) {
        return this.show(message, 'error', { duration: 8000, ...options });
    }
    
    /**
     * 显示警告通知
     * @param {string} message - 消息内容
     * @param {object} options - 配置选项
     */
    warning(message, options = {}) {
        return this.show(message, 'warning', options);
    }
    
    /**
     * 显示信息通知
     * @param {string} message - 消息内容
     * @param {object} options - 配置选项
     */
    info(message, options = {}) {
        return this.show(message, 'info', options);
    }
    
    /**
     * 创建通知元素
     * @param {number} id - 通知ID
     * @param {string} message - 消息内容
     * @param {string} type - 通知类型
     * @param {object} config - 配置选项
     */
    createNotificationElement(id, message, type, config) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.setAttribute('data-id', id);
        notification.style.cssText = `
            background: var(--current-background);
            color: var(--current-text-primary);
            padding: var(--space-4) var(--space-6);
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-lg);
            border-left: 4px solid ${this.getTypeColor(type)};
            transform: translateX(100%);
            transition: all var(--transition-normal);
            max-width: 400px;
            position: relative;
            overflow: hidden;
            pointer-events: auto;
            cursor: default;
        `;
        
        // 创建内容结构
        const content = document.createElement('div');
        content.className = 'notification-content';
        content.style.cssText = `
            display: flex;
            align-items: flex-start;
            gap: var(--space-3);
        `;
        
        // 添加图标
        const icon = document.createElement('div');
        icon.className = 'notification-icon';
        icon.innerHTML = this.getTypeIcon(type);
        icon.style.cssText = `
            color: ${this.getTypeColor(type)};
            font-size: var(--text-lg);
            line-height: 1;
            margin-top: 2px;
        `;
        
        // 添加消息文本
        const messageEl = document.createElement('div');
        messageEl.className = 'notification-message';
        messageEl.textContent = message;
        messageEl.style.cssText = `
            flex: 1;
            font-size: var(--text-sm);
            line-height: 1.4;
            word-wrap: break-word;
        `;
        
        content.appendChild(icon);
        content.appendChild(messageEl);
        
        // 添加关闭按钮
        if (config.closable) {
            const closeBtn = document.createElement('button');
            closeBtn.className = 'notification-close';
            closeBtn.innerHTML = '×';
            closeBtn.style.cssText = `
                position: absolute;
                top: var(--space-2);
                right: var(--space-2);
                width: 20px;
                height: 20px;
                border: none;
                background: transparent;
                color: var(--current-text-secondary);
                font-size: var(--text-lg);
                line-height: 1;
                cursor: pointer;
                border-radius: var(--radius-sm);
                display: flex;
                align-items: center;
                justify-content: center;
                transition: all var(--transition-fast);
            `;
            
            closeBtn.addEventListener('click', () => {
                this.close(id);
            });
            
            closeBtn.addEventListener('mouseenter', () => {
                closeBtn.style.backgroundColor = 'var(--current-surface)';
                closeBtn.style.color = 'var(--current-text-primary)';
            });
            
            closeBtn.addEventListener('mouseleave', () => {
                closeBtn.style.backgroundColor = 'transparent';
                closeBtn.style.color = 'var(--current-text-secondary)';
            });
            
            notification.appendChild(closeBtn);
        }
        
        // 添加进度条
        if (config.showProgress && config.duration > 0) {
            const progressBar = document.createElement('div');
            progressBar.className = 'notification-progress';
            progressBar.style.cssText = `
                position: absolute;
                bottom: 0;
                left: 0;
                height: 2px;
                background: ${this.getTypeColor(type)};
                width: 100%;
                transform-origin: left;
                transition: transform ${config.duration}ms linear;
            `;
            
            notification.appendChild(progressBar);
            
            // 启动进度动画
            requestAnimationFrame(() => {
                progressBar.style.transform = 'scaleX(0)';
            });
        }
        
        notification.appendChild(content);
        
        // 添加悬停事件
        if (config.pauseOnHover) {
            notification.addEventListener('mouseenter', () => {
                this.pause(id);
            });
            
            notification.addEventListener('mouseleave', () => {
                this.resume(id);
            });
        }
        
        return notification;
    }
    
    /**
     * 应用进入动画
     * @param {HTMLElement} element - 通知元素
     * @param {string} animation - 动画类型
     */
    applyEnterAnimation(element, animation) {
        requestAnimationFrame(() => {
            switch (animation) {
                case 'slide':
                    element.style.transform = 'translateX(0)';
                    break;
                case 'fade':
                    element.style.opacity = '0';
                    element.style.transform = 'translateX(0)';
                    requestAnimationFrame(() => {
                        element.style.opacity = '1';
                    });
                    break;
                case 'scale':
                    element.style.transform = 'translateX(0) scale(0.9)';
                    requestAnimationFrame(() => {
                        element.style.transform = 'translateX(0) scale(1)';
                    });
                    break;
                default:
                    element.style.transform = 'translateX(0)';
            }
        });
    }
    
    /**
     * 应用退出动画
     * @param {HTMLElement} element - 通知元素
     * @param {string} animation - 动画类型
     */
    applyExitAnimation(element, animation) {
        return new Promise(resolve => {
            const cleanup = () => {
                element.remove();
                resolve();
            };
            
            switch (animation) {
                case 'slide':
                    element.style.transform = 'translateX(100%)';
                    element.style.opacity = '0';
                    break;
                case 'fade':
                    element.style.opacity = '0';
                    break;
                case 'scale':
                    element.style.transform = 'translateX(100%) scale(0.9)';
                    element.style.opacity = '0';
                    break;
                default:
                    element.style.transform = 'translateX(100%)';
                    element.style.opacity = '0';
            }
            
            setTimeout(cleanup, 300);
        });
    }
    
    /**
     * 设置自动关闭
     * @param {number} id - 通知ID
     * @param {number} duration - 持续时间
     */
    setAutoClose(id, duration) {
        const notification = this.notifications.get(id);
        if (!notification) return;
        
        notification.timer = setTimeout(() => {
            this.close(id);
        }, duration);
    }
    
    /**
     * 关闭通知
     * @param {number} id - 通知ID
     */
    async close(id) {
        const notification = this.notifications.get(id);
        if (!notification) return;
        
        // 清除定时器
        if (notification.timer) {
            clearTimeout(notification.timer);
        }
        
        // 应用退出动画
        await this.applyExitAnimation(notification.element, notification.config.animation);
        
        // 从Map中移除
        this.notifications.delete(id);
        
        // 触发关闭事件
        if (window.eventBus) {
            window.eventBus.emit('notification:closed', { id, type: notification.type });
        }
    }
    
    /**
     * 暂停通知
     * @param {number} id - 通知ID
     */
    pause(id) {
        const notification = this.notifications.get(id);
        if (!notification || notification.isPaused) return;
        
        notification.isPaused = true;
        
        if (notification.timer) {
            clearTimeout(notification.timer);
            notification.remainingTime = notification.remainingTime - (Date.now() - notification.startTime);
        }
        
        // 暂停进度条动画
        const progressBar = notification.element.querySelector('.notification-progress');
        if (progressBar) {
            progressBar.style.animationPlayState = 'paused';
        }
    }
    
    /**
     * 恢复通知
     * @param {number} id - 通知ID
     */
    resume(id) {
        const notification = this.notifications.get(id);
        if (!notification || !notification.isPaused) return;
        
        notification.isPaused = false;
        notification.startTime = Date.now();
        
        if (notification.remainingTime > 0) {
            this.setAutoClose(id, notification.remainingTime);
        }
        
        // 恢复进度条动画
        const progressBar = notification.element.querySelector('.notification-progress');
        if (progressBar) {
            progressBar.style.animationPlayState = 'running';
        }
    }
    
    /**
     * 暂停所有通知
     */
    pauseAll() {
        this.notifications.forEach((notification, id) => {
            this.pause(id);
        });
    }
    
    /**
     * 恢复所有通知
     */
    resumeAll() {
        this.notifications.forEach((notification, id) => {
            this.resume(id);
        });
    }
    
    /**
     * 清空所有通知
     */
    clearAll() {
        const promises = Array.from(this.notifications.keys()).map(id => this.close(id));
        return Promise.all(promises);
    }
    
    /**
     * 获取通知类型颜色
     * @param {string} type - 通知类型
     */
    getTypeColor(type) {
        const colors = {
            success: '#10B981',
            error: '#EF4444',
            warning: '#F59E0B',
            info: 'var(--current-primary)'
        };
        
        return colors[type] || colors.info;
    }
    
    /**
     * 获取通知类型图标
     * @param {string} type - 通知类型
     */
    getTypeIcon(type) {
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };
        
        return icons[type] || icons.info;
    }
    
    /**
     * 生成唯一ID
     */
    generateId() {
        return ++this.notificationId;
    }
    
    /**
     * 更新通知位置
     * @param {string} position - 位置 (top-right, top-left, bottom-right, bottom-left)
     */
    setPosition(position) {
        this.defaultOptions.position = position;
        
        const positions = {
            'top-right': {
                top: 'var(--space-6)',
                right: 'var(--space-6)',
                left: 'auto',
                bottom: 'auto'
            },
            'top-left': {
                top: 'var(--space-6)',
                left: 'var(--space-6)',
                right: 'auto',
                bottom: 'auto'
            },
            'bottom-right': {
                bottom: 'var(--space-6)',
                right: 'var(--space-6)',
                top: 'auto',
                left: 'auto'
            },
            'bottom-left': {
                bottom: 'var(--space-6)',
                left: 'var(--space-6)',
                top: 'auto',
                right: 'auto'
            }
        };
        
        const posConfig = positions[position];
        if (posConfig) {
            Object.assign(this.container.style, posConfig);
        }
    }
    
    /**
     * 获取通知统计
     */
    getStats() {
        const stats = {
            total: this.notifications.size,
            byType: {}
        };
        
        this.notifications.forEach(notification => {
            const type = notification.type;
            stats.byType[type] = (stats.byType[type] || 0) + 1;
        });
        
        return stats;
    }
    
    /**
     * 设置默认配置
     * @param {object} options - 默认配置选项
     */
    setDefaults(options) {
        this.defaultOptions = { ...this.defaultOptions, ...options };
    }
    
    /**
     * 销毁通知管理器
     */
    destroy() {
        // 清空所有通知
        this.clearAll();
        
        // 移除容器
        if (this.container) {
            this.container.remove();
        }
        
        // 清理Map
        this.notifications.clear();
        
        console.log('NotificationManager: 通知管理器已销毁');
    }
}

// 创建全局通知管理器实例
const notificationManager = new NotificationManager();

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { NotificationManager, notificationManager };
} else {
    window.NotificationManager = NotificationManager;
    window.notificationManager = notificationManager;
}