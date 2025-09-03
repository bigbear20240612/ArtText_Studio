/**
 * ArtText Studio - 模式管理系统
 * 
 * 管理传统艺术字模式和ASCII艺术字模式之间的切换
 * 处理模式间的状态同步、UI更新、主题切换等功能
 * 
 * 主要功能：
 * - 模式切换管理
 * - 双主题切换（传统vs ASCII）
 * - 状态数据迁移和同步
 * - 界面元素的显示/隐藏控制
 * - 快捷键处理
 * - 模式切换动画效果
 * 
 * @author ArtText Studio Team
 * @version 2.0.0
 */

class ModeManager {
    constructor() {
        // 模式配置
        this.modes = {
            traditional: {
                name: '传统艺术字',
                theme: 'traditional',
                engine: 'TraditionalEngine',
                icon: '🎨',
                description: '专业的艺术字风格，支持书法、卡通、3D、霓虹效果',
                features: ['书法风格', '卡通效果', '3D立体', '霓虹灯光'],
                targetUsers: ['创意设计师', '广告制作者', '内容创作者']
            },
            ascii: {
                name: 'ASCII艺术字',
                theme: 'ascii',
                engine: 'ASCIIEngine',
                icon: '🖥️',
                description: '程序员专属的ASCII艺术创作工具，支持多种字体和图案',
                features: ['ASCII字体', '图案库', '图片转换', '代码生成'],
                targetUsers: ['程序员', '技术博客作者', '终端用户']
            }
        };

        // 当前模式
        this.currentMode = 'traditional';
        
        // 切换状态
        this.switching = false;
        this.switchDuration = 300; // 切换动画持续时间（毫秒）
        
        // 模式历史记录
        this.modeHistory = ['traditional'];
        this.historyIndex = 0;
        
        // 切换回调
        this.switchCallbacks = new Map();
        
        // 状态管理器和事件总线引用
        this.stateManager = null;
        this.eventBus = null;
        
        this.init();
    }

    /**
     * 初始化模式管理器
     */
    init() {
        // 等待依赖加载完成
        this.waitForDependencies().then(() => {
            this.setupReferences();
            this.setupEventListeners();
            this.setupKeyboardShortcuts();
            this.restoreLastMode();
            this.bindUIElements();
            
            this.debug('ModeManager initialized');
            this.eventBus.emit('mode:initialized', { currentMode: this.currentMode });
        });
    }

    /**
     * 等待依赖加载
     * @returns {Promise}
     */
    waitForDependencies() {
        return new Promise((resolve) => {
            const checkDependencies = () => {
                if (window.StateManager && window.EventBus) {
                    resolve();
                } else {
                    setTimeout(checkDependencies, 50);
                }
            };
            checkDependencies();
        });
    }

    /**
     * 设置依赖引用
     */
    setupReferences() {
        this.stateManager = window.StateManager;
        this.eventBus = window.EventBus;
        
        // 监听状态变化
        this.stateManager.subscribe('app.currentMode', (newMode, oldMode) => {
            if (newMode !== this.currentMode && !this.switching) {
                this.switchTo(newMode, { fromState: true });
            }
        });
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 监听模式切换请求
        this.eventBus.on('mode:switch', (data) => {
            const { mode, options = {} } = data;
            this.switchTo(mode, options);
        });

        // 监听主题切换完成
        this.eventBus.on('theme:changed', (data) => {
            this.onThemeChanged(data);
        });

        // 监听窗口大小变化
        window.addEventListener('resize', () => {
            this.handleResize();
        });

        // 监听页面可见性变化
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.refreshCurrentMode();
            }
        });
    }

    /**
     * 设置快捷键
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (event) => {
            // Tab键切换模式（避免与表单导航冲突）
            if (event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.shiftKey) {
                // 检查是否在表单元素中
                const activeElement = document.activeElement;
                const isFormElement = activeElement && (
                    activeElement.tagName === 'INPUT' ||
                    activeElement.tagName === 'TEXTAREA' ||
                    activeElement.tagName === 'SELECT' ||
                    activeElement.contentEditable === 'true'
                );
                
                // 如果不在表单元素中，则切换模式
                if (!isFormElement) {
                    event.preventDefault();
                    this.toggleMode();
                }
            }
            
            // Ctrl+M 切换模式（备用快捷键）
            if (event.key === 'm' && event.ctrlKey && !event.altKey && !event.shiftKey) {
                event.preventDefault();
                this.toggleMode();
            }
        });
    }

    /**
     * 绑定UI元素
     */
    bindUIElements() {
        // 模式切换按钮
        const modeTabs = document.querySelectorAll('.mode-tab');
        modeTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const mode = tab.dataset.mode;
                if (mode && mode !== this.currentMode) {
                    this.switchTo(mode);
                }
            });
        });

        // 初始化模式标签状态
        this.updateModeTabsUI();
    }

    /**
     * 切换到指定模式
     * @param {string} mode - 目标模式
     * @param {Object} options - 切换选项
     * @returns {Promise<boolean>} - 切换是否成功
     */
    async switchTo(mode, options = {}) {
        const {
            fromState = false,    // 是否来自状态更新
            force = false,        // 强制切换
            skipAnimation = false, // 跳过动画
            preserveData = true   // 保留数据
        } = options;

        // 验证模式
        if (!this.modes[mode]) {
            this.error('Invalid mode:', mode);
            return false;
        }

        // 检查是否已经是当前模式
        if (mode === this.currentMode && !force) {
            this.debug('Already in target mode:', mode);
            return false;
        }

        // 检查是否正在切换中
        if (this.switching && !force) {
            this.debug('Mode switch in progress, ignoring request');
            return false;
        }

        try {
            this.switching = true;
            const oldMode = this.currentMode;

            this.debug(`Switching mode: ${oldMode} → ${mode}`);

            // 发送切换开始事件
            this.eventBus.emit('mode:switch-start', {
                fromMode: oldMode,
                toMode: mode,
                options
            });

            // 执行切换前的准备工作
            await this.prepareModeSwitch(oldMode, mode, options);

            // 执行UI切换动画
            if (!skipAnimation) {
                await this.performSwitchAnimation(oldMode, mode);
            }

            // 更新当前模式
            this.currentMode = mode;

            // 更新状态管理器（如果不是来自状态更新）
            if (!fromState) {
                this.stateManager.set('app.currentMode', mode, { silent: true });
                this.stateManager.set('app.theme', this.modes[mode].theme);
            }

            // 切换主题
            await this.switchTheme(this.modes[mode].theme);

            // 更新UI元素
            this.updateUI(oldMode, mode);

            // 执行切换后的清理工作
            await this.completeModeSwitch(oldMode, mode, options);

            // 更新历史记录
            this.updateHistory(mode);

            // 保存到本地存储
            this.saveLastMode(mode);

            // 发送切换完成事件
            this.eventBus.emit('mode:switched', {
                fromMode: oldMode,
                toMode: mode,
                timestamp: Date.now()
            });

            this.debug(`Mode switch completed: ${oldMode} → ${mode}`);
            return true;

        } catch (error) {
            this.error('Mode switch failed:', error);
            
            // 发送切换失败事件
            this.eventBus.emit('mode:switch-error', {
                fromMode: this.currentMode,
                toMode: mode,
                error: error.message
            });
            
            return false;
        } finally {
            this.switching = false;
        }
    }

    /**
     * 切换模式（在当前可用模式之间切换）
     * @param {Object} options - 切换选项
     * @returns {Promise<boolean>} - 切换是否成功
     */
    async toggleMode(options = {}) {
        const modes = Object.keys(this.modes);
        const currentIndex = modes.indexOf(this.currentMode);
        const nextIndex = (currentIndex + 1) % modes.length;
        const nextMode = modes[nextIndex];
        
        return await this.switchTo(nextMode, options);
    }

    /**
     * 准备模式切换
     * @param {string} fromMode - 源模式
     * @param {string} toMode - 目标模式
     * @param {Object} options - 选项
     */
    async prepareModeSwitch(fromMode, toMode, options) {
        // 保存当前模式的状态
        await this.saveModeState(fromMode);

        // 执行模式特定的准备工作
        if (this.switchCallbacks.has(`prepare:${fromMode}`)) {
            await this.switchCallbacks.get(`prepare:${fromMode}`)(toMode, options);
        }

        if (this.switchCallbacks.has(`prepare:${toMode}`)) {
            await this.switchCallbacks.get(`prepare:${toMode}`)(fromMode, options);
        }

        // 通知相关引擎准备切换
        this.eventBus.emit(`engine:prepare-${toMode}`, {
            fromMode,
            toMode,
            options
        });
    }

    /**
     * 执行切换动画
     * @param {string} fromMode - 源模式
     * @param {string} toMode - 目标模式
     */
    async performSwitchAnimation(fromMode, toMode) {
        const app = document.getElementById('app');
        if (!app) return;

        // 添加切换状态类
        app.classList.add('mode-switching');
        app.classList.add(`switching-to-${toMode}`);

        // 创建切换动画
        return new Promise((resolve) => {
            // 淡出效果
            app.style.transition = `opacity ${this.switchDuration / 2}ms ease`;
            app.style.opacity = '0.7';

            setTimeout(() => {
                // 中间状态：更新主要UI
                this.updateModeTabsUI();
                
                // 淡入效果
                app.style.opacity = '1';

                setTimeout(() => {
                    // 清理动画状态
                    app.classList.remove('mode-switching');
                    app.classList.remove(`switching-to-${toMode}`);
                    app.style.transition = '';
                    app.style.opacity = '';
                    
                    resolve();
                }, this.switchDuration / 2);
            }, this.switchDuration / 2);
        });
    }

    /**
     * 切换主题
     * @param {string} theme - 主题名称
     */
    async switchTheme(theme) {
        const body = document.body;
        const app = document.getElementById('app');
        
        if (body && app) {
            // 更新body的theme属性
            body.setAttribute('data-theme', theme);
            app.setAttribute('data-theme', theme);
            
            // 发送主题切换事件
            this.eventBus.emit('theme:switch', { theme });
            
            // 等待主题切换完成
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    /**
     * 更新UI元素
     * @param {string} fromMode - 源模式
     * @param {string} toMode - 目标模式
     */
    updateUI(fromMode, toMode) {
        // 更新模式标签
        this.updateModeTabsUI();
        
        // 显示/隐藏工具面板
        this.updateToolPanels(fromMode, toMode);
        
        // 显示/隐藏预览区域
        this.updatePreviewAreas(fromMode, toMode);
        
        // 显示/隐藏导出选项
        this.updateExportOptions(fromMode, toMode);
        
        // 更新状态栏文本
        this.updateStatusBar(toMode);
        
        // 更新侧边栏标题
        this.updateSidebarTitles(toMode);
    }

    /**
     * 更新模式标签UI
     */
    updateModeTabsUI() {
        const modeTabs = document.querySelectorAll('.mode-tab');
        
        modeTabs.forEach(tab => {
            const mode = tab.dataset.mode;
            if (mode === this.currentMode) {
                tab.classList.add('active');
            } else {
                tab.classList.remove('active');
            }
        });

        // 更新模式指示器
        const indicator = document.querySelector('.mode-indicator');
        if (indicator) {
            const activeTab = document.querySelector('.mode-tab.active');
            if (activeTab) {
                const rect = activeTab.getBoundingClientRect();
                const parentRect = activeTab.parentElement.getBoundingClientRect();
                indicator.style.left = (rect.left - parentRect.left) + 'px';
                indicator.style.width = rect.width + 'px';
            }
        }
    }

    /**
     * 更新工具面板
     * @param {string} fromMode - 源模式
     * @param {string} toMode - 目标模式
     */
    updateToolPanels(fromMode, toMode) {
        // 隐藏源模式工具
        const fromTools = document.querySelector(`.${fromMode}-tools`);
        if (fromTools) {
            fromTools.style.display = 'none';
            fromTools.classList.remove('active');
        }

        // 显示目标模式工具
        const toTools = document.querySelector(`.${toMode}-tools`);
        if (toTools) {
            toTools.style.display = 'block';
            toTools.classList.add('active');
        }
    }

    /**
     * 更新预览区域
     * @param {string} fromMode - 源模式
     * @param {string} toMode - 目标模式
     */
    updatePreviewAreas(fromMode, toMode) {
        // 隐藏源模式预览
        const fromPreview = document.querySelector(`.${fromMode}-preview`);
        if (fromPreview) {
            fromPreview.style.display = 'none';
            fromPreview.classList.remove('active');
        }

        // 显示目标模式预览
        const toPreview = document.querySelector(`.${toMode}-preview`);
        if (toPreview) {
            toPreview.style.display = 'block';
            toPreview.classList.add('active');
        }
    }

    /**
     * 更新导出选项
     * @param {string} fromMode - 源模式
     * @param {string} toMode - 目标模式
     */
    updateExportOptions(fromMode, toMode) {
        // 隐藏源模式导出选项
        const fromExport = document.querySelector(`.${fromMode}-export`);
        if (fromExport) {
            fromExport.style.display = 'none';
            fromExport.classList.remove('active');
        }

        // 显示目标模式导出选项
        const toExport = document.querySelector(`.${toMode}-export`);
        if (toExport) {
            toExport.style.display = 'block';
            toExport.classList.add('active');
        }
    }

    /**
     * 更新状态栏
     * @param {string} mode - 当前模式
     */
    updateStatusBar(mode) {
        const currentModeText = document.getElementById('current-mode-text');
        if (currentModeText) {
            currentModeText.textContent = this.modes[mode].name;
        }

        const engineStatus = document.getElementById('engine-status');
        if (engineStatus) {
            engineStatus.textContent = `${this.modes[mode].engine} 已就绪`;
        }
    }

    /**
     * 更新侧边栏标题
     * @param {string} mode - 当前模式
     */
    updateSidebarTitles(mode) {
        const sidebarTitle = document.getElementById('sidebar-title');
        if (sidebarTitle) {
            if (mode === 'traditional') {
                sidebarTitle.textContent = '文字输入';
            } else if (mode === 'ascii') {
                sidebarTitle.textContent = 'ASCII创作';
            }
        }
    }

    /**
     * 完成模式切换
     * @param {string} fromMode - 源模式
     * @param {string} toMode - 目标模式
     * @param {Object} options - 选项
     */
    async completeModeSwitch(fromMode, toMode, options) {
        // 恢复目标模式的状态
        await this.restoreModeState(toMode);

        // 执行模式特定的完成工作
        if (this.switchCallbacks.has(`complete:${fromMode}`)) {
            await this.switchCallbacks.get(`complete:${fromMode}`)(toMode, options);
        }

        if (this.switchCallbacks.has(`complete:${toMode}`)) {
            await this.switchCallbacks.get(`complete:${toMode}`)(fromMode, options);
        }

        // 通知相关引擎完成切换
        this.eventBus.emit(`engine:activated-${toMode}`, {
            fromMode,
            toMode,
            options
        });

        // 刷新当前模式
        this.refreshCurrentMode();
    }

    /**
     * 注册模式切换回调
     * @param {string} event - 事件名称（prepare:mode 或 complete:mode）
     * @param {Function} callback - 回调函数
     */
    onModeSwitch(event, callback) {
        if (typeof callback === 'function') {
            this.switchCallbacks.set(event, callback);
        }
    }

    /**
     * 取消模式切换回调
     * @param {string} event - 事件名称
     */
    offModeSwitch(event) {
        this.switchCallbacks.delete(event);
    }

    /**
     * 获取当前模式信息
     * @returns {Object} - 模式信息
     */
    getCurrentMode() {
        return {
            mode: this.currentMode,
            info: this.modes[this.currentMode],
            switching: this.switching
        };
    }

    /**
     * 获取所有模式信息
     * @returns {Object} - 所有模式信息
     */
    getAllModes() {
        return { ...this.modes };
    }

    /**
     * 检查是否支持指定模式
     * @param {string} mode - 模式名称
     * @returns {boolean} - 是否支持
     */
    isModeSupported(mode) {
        return !!this.modes[mode];
    }

    /**
     * 保存模式状态
     * @param {string} mode - 模式
     */
    async saveModeState(mode) {
        // 这里可以添加模式特定的状态保存逻辑
        this.debug('Saving state for mode:', mode);
    }

    /**
     * 恢复模式状态
     * @param {string} mode - 模式
     */
    async restoreModeState(mode) {
        // 这里可以添加模式特定的状态恢复逻辑
        this.debug('Restoring state for mode:', mode);
    }

    /**
     * 刷新当前模式
     */
    refreshCurrentMode() {
        this.eventBus.emit(`mode:refresh-${this.currentMode}`, {
            mode: this.currentMode,
            timestamp: Date.now()
        });
    }

    /**
     * 处理窗口大小变化
     */
    handleResize() {
        // 重新计算模式指示器位置
        setTimeout(() => {
            this.updateModeTabsUI();
        }, 100);
    }

    /**
     * 主题变化处理
     * @param {Object} data - 主题数据
     */
    onThemeChanged(data) {
        this.debug('Theme changed:', data);
        // 可以在这里添加主题变化后的处理逻辑
    }

    /**
     * 更新历史记录
     * @param {string} mode - 模式
     */
    updateHistory(mode) {
        // 如果不是最新的历史记录，添加到历史中
        if (this.modeHistory[this.modeHistory.length - 1] !== mode) {
            this.modeHistory.push(mode);
            
            // 限制历史记录长度
            if (this.modeHistory.length > 10) {
                this.modeHistory.shift();
            }
            
            this.historyIndex = this.modeHistory.length - 1;
        }
    }

    /**
     * 保存最后使用的模式
     * @param {string} mode - 模式
     */
    saveLastMode(mode) {
        try {
            localStorage.setItem('arttext_studio_last_mode', mode);
        } catch (error) {
            this.error('Failed to save last mode:', error);
        }
    }

    /**
     * 恢复最后使用的模式
     */
    restoreLastMode() {
        try {
            const lastMode = localStorage.getItem('arttext_studio_last_mode');
            if (lastMode && this.modes[lastMode] && lastMode !== this.currentMode) {
                this.switchTo(lastMode, { skipAnimation: true });
            }
        } catch (error) {
            this.error('Failed to restore last mode:', error);
        }
    }

    /**
     * 调试日志
     * @param {string} message - 消息
     * @param {*} data - 数据
     */
    debug(message, data = null) {
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            if (data !== null) {
                console.log(`[ModeManager] ${message}`, data);
            } else {
                console.log(`[ModeManager] ${message}`);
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
            console.error(`[ModeManager] ${message}`, error);
        } else {
            console.error(`[ModeManager] ${message}`);
        }
    }
}

// 创建全局模式管理器实例
const modeManager = new ModeManager();

// 导出模式管理器实例
window.ModeManager = modeManager;

// 兼容性导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ModeManager;
}