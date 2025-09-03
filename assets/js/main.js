/**
 * ArtText Studio 3.0 - 主入口文件
 * 应用程序的启动和初始化管理
 */

class Application {
    constructor() {
        this.isInitialized = false;
        this.isReady = false;
        this.initStartTime = Date.now();
        
        // 应用配置
        this.config = {
            version: '3.0.0',
            name: 'ArtText Studio',
            debug: true,
            preloadEngines: false, // 是否预加载所有引擎
            autoSave: true,
            theme: 'traditional'
        };
        
        // 初始化状态
        this.initializationSteps = [
            { name: '加载核心系统', completed: false, error: null },
            { name: '初始化事件总线', completed: false, error: null },
            { name: '启动状态管理器', completed: false, error: null },
            { name: '配置主题管理器', completed: false, error: null },
            { name: '启动通知系统', completed: false, error: null },
            { name: '初始化引擎路由器', completed: false, error: null },
            { name: '加载默认引擎', completed: false, error: null },
            { name: '设置用户界面', completed: false, error: null }
        ];
        
        console.log('Application: ArtText Studio 3.0 正在启动...');
    }
    
    /**
     * 应用程序启动入口
     */
    async start() {
        try {
            // 检查浏览器兼容性
            this.checkBrowserCompatibility();
            
            // 显示启动画面
            this.showSplashScreen();
            
            // 执行初始化步骤
            await this.initialize();
            
            // 隐藏启动画面
            this.hideSplashScreen();
            
            // 标记为就绪
            this.isReady = true;
            const initTime = Date.now() - this.initStartTime;
            
            console.log(`Application: ArtText Studio 3.0 启动完成 (${initTime}ms)`);
            
            // 显示欢迎通知
            if (window.notificationManager) {
                window.notificationManager.success(
                    `🎨 ArtText Studio 3.0 已启动完成！`,
                    { duration: 3000 }
                );
            }
            
            // 触发应用就绪事件
            if (window.eventBus) {
                window.eventBus.emit('app:ready', {
                    version: this.config.version,
                    initTime: initTime
                });
            }
            
            return true;
            
        } catch (error) {
            console.error('Application: 启动失败', error);
            this.handleStartupError(error);
            return false;
        }
    }
    
    /**
     * 检查浏览器兼容性
     */
    checkBrowserCompatibility() {
        const requiredFeatures = [
            { name: 'ES6 Classes', check: () => typeof class {} === 'function' },
            { name: 'Promises', check: () => typeof Promise !== 'undefined' },
            { name: 'Async/Await', check: () => {
                try {
                    eval('(async () => {})');\n                    return true;\n                } catch (e) {\n                    return false;\n                }
            }},
            { name: 'Fetch API', check: () => typeof fetch !== 'undefined' },
            { name: 'LocalStorage', check: () => typeof localStorage !== 'undefined' },
            { name: 'Canvas 2D', check: () => {
                try {
                    const canvas = document.createElement('canvas');
                    return !!canvas.getContext('2d');
                } catch (e) {
                    return false;
                }
            }}
        ];
        
        const unsupported = requiredFeatures.filter(feature => !feature.check());
        
        if (unsupported.length > 0) {
            const errorMessage = `浏览器不支持以下功能：${unsupported.map(f => f.name).join(', ')}`;
            throw new Error(errorMessage);
        }
        
        console.log('Application: 浏览器兼容性检查通过');
    }
    
    /**
     * 显示启动画面
     */
    showSplashScreen() {
        const splash = document.createElement('div');
        splash.id = 'app-splash';
        splash.className = 'app-splash';
        splash.innerHTML = `
            <div class="splash-content">
                <div class="splash-logo">
                    <h1>🎨 ArtText Studio</h1>
                    <p class="version">v${this.config.version}</p>
                </div>
                <div class="splash-loading">
                    <div class="loading-bar">
                        <div class="loading-progress"></div>
                    </div>
                    <p class="loading-text">正在初始化...</p>
                </div>
            </div>
        `;
        
        // 添加启动画面样式
        splash.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            font-family: var(--font-sans);
        `;
        
        // 添加内容样式
        const style = document.createElement('style');
        style.textContent = `
            .splash-content {
                text-align: center;
                max-width: 400px;
                padding: 2rem;
            }
            .splash-logo h1 {
                font-size: 3rem;
                margin: 0 0 0.5rem 0;
                font-weight: 700;
            }
            .splash-logo .version {
                font-size: 1.2rem;
                opacity: 0.8;
                margin: 0 0 2rem 0;
            }
            .loading-bar {
                width: 100%;
                height: 4px;
                background: rgba(255, 255, 255, 0.2);
                border-radius: 2px;
                overflow: hidden;
                margin: 0 0 1rem 0;
            }
            .loading-progress {
                width: 0%;
                height: 100%;
                background: white;
                border-radius: 2px;
                transition: width 0.3s ease;
            }
            .loading-text {
                font-size: 1rem;
                opacity: 0.8;
                margin: 0;
            }
        `;
        
        document.head.appendChild(style);
        document.body.appendChild(splash);
        
        this.splashElement = splash;
    }
    
    /**
     * 更新启动进度
     * @param {number} progress - 进度百分比 (0-100)
     * @param {string} text - 状态文本
     */
    updateSplashProgress(progress, text) {
        if (!this.splashElement) return;
        
        const progressBar = this.splashElement.querySelector('.loading-progress');
        const loadingText = this.splashElement.querySelector('.loading-text');
        
        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }
        
        if (loadingText) {
            loadingText.textContent = text;
        }
    }
    
    /**
     * 隐藏启动画面
     */
    hideSplashScreen() {
        if (!this.splashElement) return;
        
        this.splashElement.style.transition = 'opacity 0.5s ease';
        this.splashElement.style.opacity = '0';
        
        setTimeout(() => {
            if (this.splashElement) {
                this.splashElement.remove();
                this.splashElement = null;
            }
        }, 500);
    }
    
    /**
     * 执行初始化
     */
    async initialize() {
        const totalSteps = this.initializationSteps.length;
        
        for (let i = 0; i < totalSteps; i++) {
            const step = this.initializationSteps[i];
            const progress = (i / totalSteps) * 100;
            
            this.updateSplashProgress(progress, step.name);
            
            try {
                await this.executeInitStep(i);
                step.completed = true;
                console.log(`✓ ${step.name} - 完成`);
            } catch (error) {
                step.error = error;
                console.error(`✗ ${step.name} - 失败:`, error);
                throw error;
            }
            
            // 添加小延迟，让用户看到进度
            await this.delay(100);
        }
        
        this.updateSplashProgress(100, '启动完成');
        this.isInitialized = true;
    }
    
    /**
     * 执行初始化步骤
     * @param {number} stepIndex - 步骤索引
     */
    async executeInitStep(stepIndex) {
        switch (stepIndex) {
            case 0: // 加载核心系统
                await this.loadCoreSystem();
                break;
            case 1: // 初始化事件总线
                await this.initEventBus();
                break;
            case 2: // 启动状态管理器
                await this.initStateManager();
                break;
            case 3: // 配置主题管理器
                await this.initThemeManager();
                break;
            case 4: // 启动通知系统
                await this.initNotificationManager();
                break;
            case 5: // 初始化引擎路由器
                await this.initEngineRouter();
                break;
            case 6: // 加载默认引擎
                await this.loadDefaultEngine();
                break;
            case 7: // 设置用户界面
                await this.setupUserInterface();
                break;
            default:
                throw new Error(`未知的初始化步骤: ${stepIndex}`);
        }
    }
    
    /**
     * 加载核心系统
     */
    async loadCoreSystem() {
        // 验证核心依赖是否已加载
        const coreModules = ['eventBus', 'stateManager', 'themeManager', 'notificationManager', 'engineRouter'];
        const missing = coreModules.filter(module => !window[module]);
        
        if (missing.length > 0) {
            throw new Error(`缺少核心模块: ${missing.join(', ')}`);
        }
        
        // 设置全局配置
        window.ArtTextStudio = {
            version: this.config.version,
            config: this.config,
            app: this
        };
    }
    
    /**
     * 初始化事件总线
     */
    async initEventBus() {
        if (!window.eventBus) {
            throw new Error('EventBus 未加载');
        }
        
        // 启用调试模式
        if (this.config.debug) {
            window.eventBus.debugMode = true;
        }
        
        // 设置全局错误处理
        window.addEventListener('error', (event) => {
            window.eventBus.emit('error:occurred', {
                message: event.error?.message || '未知错误',
                filename: event.filename,
                lineno: event.lineno,
                error: event.error
            });
        });
        
        window.addEventListener('unhandledrejection', (event) => {
            window.eventBus.emit('error:occurred', {
                message: event.reason?.message || '未处理的Promise拒绝',
                error: event.reason
            });
        });
    }
    
    /**
     * 初始化状态管理器
     */
    async initStateManager() {
        if (!window.stateManager) {
            throw new Error('StateManager 未加载');
        }
        
        // 设置用户偏好
        window.stateManager.setUserPreferences({
            autoSave: this.config.autoSave,
            debugMode: this.config.debug
        });
        
        // 监听状态变化
        window.stateManager.subscribe('userPreferences', (preferences) => {
            console.log('Application: 用户偏好已更新', preferences);
        });
    }
    
    /**
     * 初始化主题管理器
     */
    async initThemeManager() {
        if (!window.themeManager) {
            throw new Error('ThemeManager 未加载');
        }
        
        // 根据配置或保存的偏好设置初始主题
        const savedTheme = window.stateManager?.getUserPreference('currentTheme');
        const initialTheme = savedTheme || this.config.theme;
        
        await window.themeManager.switchTheme(initialTheme);
    }
    
    /**
     * 初始化通知管理器
     */
    async initNotificationManager() {
        if (!window.notificationManager) {
            throw new Error('NotificationManager 未加载');
        }
        
        // 配置通知系统
        window.notificationManager.setDefaults({
            duration: 4000,
            position: 'top-right',
            pauseOnHover: true
        });
    }
    
    /**
     * 初始化引擎路由器
     */
    async initEngineRouter() {
        if (!window.engineRouter) {
            throw new Error('EngineRouter 未加载');
        }
        
        // 监听引擎事件
        window.eventBus.on('engine:registered', (data) => {
            console.log(`Application: 引擎 ${data.name} 已注册`);
        });
        
        window.eventBus.on('engine:switched', (data) => {
            console.log(`Application: 引擎已切换 ${data.from} -> ${data.to}`);
        });
        
        // 预加载引擎（可选）
        if (this.config.preloadEngines) {
            await window.engineRouter.preloadAllEngines();
        }
    }
    
    /**
     * 加载默认引擎
     */
    async loadDefaultEngine() {
        if (!window.engineRouter) {
            throw new Error('EngineRouter 未就绪');
        }
        
        // 初始化默认引擎
        await window.engineRouter.initializeDefault();
    }
    
    /**
     * 设置用户界面
     */
    async setupUserInterface() {
        // 设置键盘快捷键
        this.setupKeyboardShortcuts();
        
        // 设置拖拽支持
        this.setupDragAndDrop();
        
        // 设置导航行为
        this.setupNavigation();
        
        // 设置工作区行为
        this.setupWorkspace();
        
        // 设置响应式行为
        this.setupResponsive();
    }
    
    /**
     * 设置键盘快捷键
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Number: 快速切换引擎
            if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '5') {
                e.preventDefault();
                const engineMap = ['traditional', 'ascii', 'chinese', 'imageascii', 'videoascii'];
                const engineIndex = parseInt(e.key) - 1;
                const engineName = engineMap[engineIndex];
                
                if (engineName && window.engineRouter) {
                    window.engineRouter.switchEngine(engineName);
                }
            }
            
            // Ctrl/Cmd + S: 保存状态
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                if (window.stateManager) {
                    window.stateManager.saveToStorage();
                    if (window.notificationManager) {
                        window.notificationManager.success('状态已保存');
                    }
                }
            }
            
            // F11: 全屏切换
            if (e.key === 'F11') {
                e.preventDefault();
                this.toggleFullscreen();
            }
        });
    }
    
    /**
     * 设置拖拽支持
     */
    setupDragAndDrop() {
        // 防止页面的默认拖拽行为
        document.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        document.addEventListener('drop', (e) => {
            e.preventDefault();
            
            const files = Array.from(e.dataTransfer.files);
            if (files.length > 0) {
                // 触发文件拖拽事件
                window.eventBus.emit('files:dropped', { files, event: e });
            }
        });
    }
    
    /**
     * 设置导航行为
     */
    setupNavigation() {
        // 平滑滚动
        document.documentElement.style.scrollBehavior = 'smooth';
        
        // 导航按钮点击效果
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                // 添加点击波纹效果
                this.createRippleEffect(item, e);
            });
        });
    }
    
    /**
     * 设置工作区行为
     */
    setupWorkspace() {
        // 自动保存定时器
        if (this.config.autoSave) {
            setInterval(() => {
                if (window.stateManager) {
                    window.stateManager.saveToStorage();
                }
            }, 30000); // 30秒自动保存
        }
        
        // 窗口大小变化时触发重绘
        window.addEventListener('resize', () => {
            window.eventBus.emit('window:resized', {
                width: window.innerWidth,
                height: window.innerHeight
            });
        });
    }
    
    /**
     * 设置响应式行为
     */
    setupResponsive() {
        const checkViewport = () => {
            const isMobile = window.innerWidth <= 768;
            const isTablet = window.innerWidth > 768 && window.innerWidth <= 1024;
            const isDesktop = window.innerWidth > 1024;
            
            document.body.classList.toggle('mobile', isMobile);
            document.body.classList.toggle('tablet', isTablet);
            document.body.classList.toggle('desktop', isDesktop);
            
            window.eventBus.emit('viewport:changed', {
                isMobile, isTablet, isDesktop,
                width: window.innerWidth,
                height: window.innerHeight
            });
        };
        
        // 初始检查
        checkViewport();
        
        // 监听尺寸变化
        window.addEventListener('resize', checkViewport);
    }
    
    /**
     * 创建波纹效果
     * @param {Element} element - 目标元素
     * @param {Event} event - 点击事件
     */
    createRippleEffect(element, event) {
        const ripple = document.createElement('span');
        const rect = element.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        ripple.style.cssText = `
            position: absolute;
            left: ${x}px;
            top: ${y}px;
            width: ${size}px;
            height: ${size}px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.3);
            transform: scale(0);
            animation: ripple 0.6s linear;
            pointer-events: none;
        `;
        
        // 添加动画样式
        if (!document.getElementById('ripple-styles')) {
            const style = document.createElement('style');
            style.id = 'ripple-styles';
            style.textContent = `
                @keyframes ripple {
                    to {
                        transform: scale(2);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        element.style.position = 'relative';
        element.style.overflow = 'hidden';
        element.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    }
    
    /**
     * 切换全屏模式
     */
    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log(`进入全屏模式失败: ${err.message}`);
            });
        } else {
            document.exitFullscreen();
        }
    }
    
    /**
     * 处理启动错误
     * @param {Error} error - 错误对象
     */
    handleStartupError(error) {
        // 隐藏启动画面
        this.hideSplashScreen();
        
        // 创建错误界面
        const errorScreen = document.createElement('div');
        errorScreen.id = 'error-screen';
        errorScreen.innerHTML = `
            <div class="error-content">
                <h1>🚨 启动失败</h1>
                <p class="error-message">${error.message}</p>
                <div class="error-details">
                    <h3>初始化状态：</h3>
                    <ul class="init-steps">
                        ${this.initializationSteps.map(step => `
                            <li class="${step.completed ? 'completed' : step.error ? 'failed' : 'pending'}">
                                ${step.completed ? '✓' : step.error ? '✗' : '○'} ${step.name}
                                ${step.error ? `<br><small>${step.error.message}</small>` : ''}
                            </li>
                        `).join('')}
                    </ul>
                </div>
                <div class="error-actions">
                    <button onclick="location.reload()" class="btn btn-primary">重新启动</button>
                    <button onclick="this.reportError()" class="btn btn-secondary">报告错误</button>
                </div>
            </div>
        `;
        
        errorScreen.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: #1a1a1a;
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            font-family: var(--font-sans);
        `;
        
        // 添加错误样式
        const errorStyle = document.createElement('style');
        errorStyle.textContent = `
            .error-content {
                text-align: center;
                max-width: 600px;
                padding: 2rem;
            }
            .error-content h1 {
                color: #EF4444;
                margin-bottom: 1rem;
            }
            .error-message {
                font-size: 1.2rem;
                margin-bottom: 2rem;
                color: #F87171;
            }
            .error-details {
                text-align: left;
                background: #2a2a2a;
                padding: 1rem;
                border-radius: 8px;
                margin-bottom: 2rem;
            }
            .init-steps {
                list-style: none;
                padding: 0;
            }
            .init-steps li {
                padding: 0.25rem 0;
                font-family: monospace;
            }
            .init-steps li.completed { color: #10B981; }
            .init-steps li.failed { color: #EF4444; }
            .init-steps li.pending { color: #6B7280; }
            .error-actions {
                display: flex;
                gap: 1rem;
                justify-content: center;
            }
            .btn {
                padding: 0.75rem 1.5rem;
                border: none;
                border-radius: 6px;
                cursor: pointer;
                font-size: 1rem;
            }
            .btn-primary {
                background: #6366F1;
                color: white;
            }
            .btn-secondary {
                background: #4B5563;
                color: white;
            }
        `;
        
        document.head.appendChild(errorStyle);
        document.body.appendChild(errorScreen);
    }
    
    /**
     * 延迟工具函数
     * @param {number} ms - 毫秒数
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * 获取应用状态
     */
    getStatus() {
        return {
            isInitialized: this.isInitialized,
            isReady: this.isReady,
            version: this.config.version,
            initSteps: this.initializationSteps,
            config: this.config
        };
    }
    
    /**
     * 重启应用
     */
    restart() {
        if (window.confirm('确定要重启应用吗？未保存的更改可能会丢失。')) {
            location.reload();
        }
    }
    
    /**
     * 销毁应用
     */
    destroy() {
        // 销毁所有管理器
        if (window.engineRouter) window.engineRouter.destroy();
        if (window.themeManager) window.themeManager.destroy();
        if (window.notificationManager) window.notificationManager.destroy();
        if (window.stateManager) window.stateManager.destroy();
        if (window.eventBus) window.eventBus.destroy();
        
        console.log('Application: ArtText Studio 已销毁');
    }
}

// DOM加载完成后启动应用
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // 创建应用实例
        window.app = new Application();
        
        // 启动应用
        const success = await window.app.start();
        
        if (!success) {
            console.error('Application: 应用启动失败');
        }
        
    } catch (error) {
        console.error('Application: 应用初始化异常', error);
        
        // 显示基础错误信息
        document.body.innerHTML = `
            <div style="
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: #1a1a1a;
                color: white;
                padding: 2rem;
                border-radius: 8px;
                text-align: center;
                font-family: system-ui, sans-serif;
            ">
                <h2 style="color: #EF4444; margin-bottom: 1rem;">启动失败</h2>
                <p style="margin-bottom: 1rem;">${error.message}</p>
                <button onclick="location.reload()" style="
                    background: #6366F1;
                    color: white;
                    border: none;
                    padding: 0.75rem 1.5rem;
                    border-radius: 6px;
                    cursor: pointer;
                ">重新加载</button>
            </div>
        `;
    }
});

// 导出应用类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Application };
} else {
    window.Application = Application;
}