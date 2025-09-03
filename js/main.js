/**
 * ArtText Studio - 主应用脚本
 * 负责集成所有模块并管理应用生命周期
 */

class ArtTextApp {
    constructor() {
        this.version = '1.0.0';
        this.initialized = false;
        this.modules = {};
        this.managers = {};
        
        // 应用状态
        this.state = {
            isReady: false,
            currentText: '艺术字',
            currentStyle: 'calligraphy',
            hasUnsavedChanges: false,
            lastSaveTime: null
        };
        
        // 性能监控
        this.performance = {
            startTime: performance.now(),
            initTime: null,
            renderCount: 0,
            errorCount: 0
        };
        
        this.init();
    }

    async init() {
        console.log('🎨 ArtText Studio 启动中...');
        
        try {
            await this.preCheck();
            await this.loadModules();
            await this.setupIntegration();
            this.setupGlobalHandlers();
            this.startApplication();
            
            this.initialized = true;
            this.state.isReady = true;
            this.performance.initTime = performance.now() - this.performance.startTime;
            
            console.log(`✅ ArtText Studio 启动完成 (${this.performance.initTime.toFixed(2)}ms)`);
            this.showWelcomeMessage();
            
        } catch (error) {
            console.error('❌ 应用启动失败:', error);
            this.handleStartupError(error);
        }
    }

    async preCheck() {
        console.log('🔍 执行启动前检查...');
        
        // 检查浏览器兼容性
        const compatibility = this.checkCompatibility();
        if (!compatibility.compatible) {
            throw new Error(`浏览器不兼容: ${compatibility.issues.join(', ')}`);
        }
        
        // 检查必要的DOM元素
        const requiredElements = [
            '#textInput',
            '#previewCanvas',
            '.style-panel',
            '.param-panel'
        ];
        
        const missingElements = requiredElements.filter(selector => 
            !document.querySelector(selector)
        );
        
        if (missingElements.length > 0) {
            throw new Error(`缺少必要的DOM元素: ${missingElements.join(', ')}`);
        }
        
        console.log('✅ 启动前检查通过');
    }

    checkCompatibility() {
        const issues = [];
        
        // 检查Canvas支持
        if (!Utils.support.canvas()) {
            issues.push('不支持Canvas');
        }
        
        // 检查本地存储
        if (!Utils.support.localStorage()) {
            issues.push('不支持本地存储');
        }
        
        // 检查ES6支持
        try {
            new Map();
            new Set();
            new Promise(resolve => resolve);
        } catch (e) {
            issues.push('不支持ES6语法');
        }
        
        // 检查必要的Web API
        const requiredAPIs = ['fetch', 'URL', 'Blob', 'FileReader'];
        requiredAPIs.forEach(api => {
            if (!window[api]) {
                issues.push(`不支持${api} API`);
            }
        });
        
        return {
            compatible: issues.length === 0,
            issues
        };
    }

    async loadModules() {
        console.log('📦 加载应用模块...');
        
        try {
            // 初始化存储管理器
            this.managers.storage = new StorageManager();
            
            // 初始化导出管理器（需要预览模块后设置）
            this.managers.export = null;
            
            // 初始化文字输入模块
            this.modules.textInput = new TextInput('#textInput', '#charCounter');
            
            // 初始化风格选择模块
            this.modules.styleSelector = new StyleSelector('.style-panel');
            
            // 初始化参数控制模块
            this.modules.paramControls = new ParamControls('.param-panel');
            
            // 初始化预览模块
            this.modules.preview = new Preview('#previewCanvas', '#canvasContainer');
            
            // 初始化导出管理器（现在有了渲染器）
            this.managers.export = new ExportManager(this.modules.preview.textRenderer);
            
            // 初始化历史记录模块
            this.modules.history = new History(
                '.history-panel',
                '.favorites-panel',
                this.managers.storage
            );
            
            console.log('✅ 所有模块加载完成');
            
        } catch (error) {
            console.error('模块加载失败:', error);
            throw error;
        }
    }

    setupIntegration() {
        console.log('🔗 设置模块间集成...');
        
        // 设置导出功能集成
        this.setupExportIntegration();
        
        // 设置设置面板集成
        this.setupSettingsIntegration();
        
        // 设置键盘快捷键
        this.setupGlobalShortcuts();
        
        // 设置状态同步
        this.setupStateSync();
        
        console.log('✅ 模块集成完成');
    }

    setupExportIntegration() {
        const exportBtn = document.querySelector('#exportBtn');
        const copyBtn = document.querySelector('#copyBtn');
        const exportQuality = document.querySelector('#exportQuality');
        const exportSize = document.querySelector('#exportSize');
        const formatOptions = document.querySelectorAll('.format-option');
        
        // 格式选择
        let currentFormat = 'png';
        formatOptions.forEach(option => {
            Utils.events.on(option, 'click', () => {
                // 移除所有激活状态
                formatOptions.forEach(opt => Utils.dom.removeClass(opt, 'active'));
                // 激活当前选项
                Utils.dom.addClass(option, 'active');
                currentFormat = option.dataset.format;
                
                this.updateExportSettings();
            });
        });
        
        // 导出质量控制
        if (exportQuality) {
            Utils.events.on(exportQuality, 'input', () => {
                const qualityValue = document.querySelector('#exportQualityValue');
                if (qualityValue) {
                    qualityValue.textContent = Math.round(exportQuality.value * 100) + '%';
                }
                this.updateExportSettings();
            });
        }
        
        // 导出尺寸控制
        if (exportSize) {
            Utils.events.on(exportSize, 'change', () => {
                this.updateExportSettings();
            });
        }
        
        // 导出按钮
        if (exportBtn) {
            Utils.events.on(exportBtn, 'click', async () => {
                await this.handleExport(currentFormat);
            });
        }
        
        // 复制按钮
        if (copyBtn) {
            Utils.events.on(copyBtn, 'click', async () => {
                await this.handleCopy();
            });
        }
    }

    updateExportSettings() {
        const quality = document.querySelector('#exportQuality')?.value || 0.9;
        const scale = document.querySelector('#exportSize')?.value || 1;
        
        this.managers.export.updateSettings({
            quality: parseFloat(quality),
            scale: parseFloat(scale)
        });
    }

    async handleExport(format) {
        if (!this.modules.preview.textRenderer.params.text.trim()) {
            ComponentManager.toast.warning('请先输入要导出的文字');
            return;
        }
        
        try {
            ComponentManager.loading.show('正在导出...');
            
            const result = await this.managers.export.download(format);
            
            ComponentManager.toast.success('导出成功');
            
            // 记录导出统计
            this.trackEvent('export', {
                format,
                fileSize: result.size,
                text: this.state.currentText
            });
            
        } catch (error) {
            console.error('导出失败:', error);
            ComponentManager.toast.error('导出失败: ' + error.message);
        } finally {
            ComponentManager.loading.hide();
        }
    }

    async handleCopy() {
        if (!this.modules.preview.textRenderer.params.text.trim()) {
            ComponentManager.toast.warning('请先输入要复制的文字');
            return;
        }
        
        try {
            const success = await this.managers.export.copyToClipboard();
            
            if (success) {
                ComponentManager.toast.success('已复制到剪贴板');
                this.trackEvent('copy');
            } else {
                ComponentManager.toast.error('复制失败，请尝试直接下载');
            }
            
        } catch (error) {
            console.error('复制失败:', error);
            ComponentManager.toast.error('复制失败: ' + error.message);
        }
    }

    setupSettingsIntegration() {
        const settingsBtn = document.querySelector('#settingsBtn');
        const settingsModal = ComponentManager.createModal('settingsModal');
        
        if (settingsBtn) {
            Utils.events.on(settingsBtn, 'click', () => {
                this.openSettings();
            });
        }
        
        // 设置保存
        const settingsSave = document.querySelector('#settingsSave');
        if (settingsSave) {
            Utils.events.on(settingsSave, 'click', () => {
                this.saveSettings();
            });
        }
        
        // 设置取消
        const settingsCancel = document.querySelector('#settingsCancel');
        if (settingsCancel) {
            Utils.events.on(settingsCancel, 'click', () => {
                settingsModal.close();
            });
        }
    }

    openSettings() {
        const settings = this.managers.storage.getSettings();
        
        // 填充当前设置值
        const autoSaveHistory = document.querySelector('#autoSaveHistory');
        const maxHistoryItems = document.querySelector('#maxHistoryItems');
        const renderQuality = document.querySelector('#renderQuality');
        
        if (autoSaveHistory) autoSaveHistory.checked = settings.autoSaveHistory;
        if (maxHistoryItems) {
            maxHistoryItems.value = settings.maxHistoryItems;
            const valueDisplay = document.querySelector('#maxHistoryItemsValue');
            if (valueDisplay) valueDisplay.textContent = settings.maxHistoryItems;
        }
        if (renderQuality) renderQuality.value = settings.renderQuality;
        
        ComponentManager.modals.get('settingsModal').open();
    }

    saveSettings() {
        const autoSaveHistory = document.querySelector('#autoSaveHistory')?.checked;
        const maxHistoryItems = document.querySelector('#maxHistoryItems')?.value;
        const renderQuality = document.querySelector('#renderQuality')?.value;
        
        const newSettings = {
            autoSaveHistory,
            maxHistoryItems: parseInt(maxHistoryItems),
            renderQuality: parseInt(renderQuality)
        };
        
        // 保存设置
        this.managers.storage.saveSettings(newSettings);
        
        // 应用设置
        this.applySettings(newSettings);
        
        ComponentManager.modals.get('settingsModal').close();
        ComponentManager.toast.success('设置已保存');
    }

    applySettings(settings) {
        // 更新历史记录自动保存
        if (this.modules.history) {
            this.modules.history.autoSaveEnabled = settings.autoSaveHistory;
        }
        
        // 更新渲染质量
        if (this.modules.preview && settings.renderQuality) {
            this.modules.preview.updateRenderSettings({
                quality: settings.renderQuality
            });
        }
        
        // 更新存储管理器设置
        this.managers.storage.maxItems.history = settings.maxHistoryItems;
    }

    setupGlobalShortcuts() {
        // 注册全局快捷键
        if (ComponentManager.keyboard) {
            // Ctrl+Enter: 强制重新渲染
            ComponentManager.keyboard.register('ctrl+enter', () => {
                if (this.modules.preview) {
                    this.modules.preview.forceRender();
                    ComponentManager.toast.info('强制重新渲染');
                }
            });
            
            // F11: 全屏切换
            ComponentManager.keyboard.register('f11', (e) => {
                e.preventDefault();
                this.toggleFullscreen();
            });
            
            // Ctrl+/: 显示快捷键帮助
            ComponentManager.keyboard.register('ctrl+/', () => {
                this.showShortcutsHelp();
            });
        }
        
        // 监听应用级事件
        Utils.events.on(document, 'app-undo', () => {
            // 实现撤销功能
            this.handleUndo();
        });
        
        Utils.events.on(document, 'app-export', () => {
            const formatOptions = document.querySelectorAll('.format-option');
            const activeFormat = Array.from(formatOptions)
                .find(opt => opt.classList.contains('active'));
            const format = activeFormat?.dataset.format || 'png';
            this.handleExport(format);
        });
    }

    setupStateSync() {
        // 监听所有模块的变更，同步应用状态
        Utils.events.on(document, 'textinput-textchange', (e) => {
            this.state.currentText = e.detail.text;
            this.state.hasUnsavedChanges = true;
            this.updateAppTitle();
        });
        
        Utils.events.on(document, 'styleselector-stylechange', (e) => {
            this.state.currentStyle = e.detail.style;
            this.state.hasUnsavedChanges = true;
        });
        
        Utils.events.on(document, 'paramcontrols-paramchange', () => {
            this.state.hasUnsavedChanges = true;
        });
        
        Utils.events.on(document, 'preview-renderComplete', () => {
            this.performance.renderCount++;
            this.state.hasUnsavedChanges = false;
        });
        
        // 定期保存应用状态
        setInterval(() => {
            this.saveAppState();
        }, 30000); // 30秒保存一次
    }

    setupGlobalHandlers() {
        // 页面卸载前保存状态
        Utils.events.on(window, 'beforeunload', (e) => {
            this.saveAppState();
            
            if (this.state.hasUnsavedChanges) {
                e.preventDefault();
                e.returnValue = '您有未保存的更改，确定要离开吗？';
            }
        });
        
        // 处理未捕获的错误
        Utils.events.on(window, 'error', (e) => {
            this.handleError(e.error);
        });
        
        Utils.events.on(window, 'unhandledrejection', (e) => {
            this.handleError(e.reason);
        });
        
        // 可见性变化处理
        Utils.events.on(document, 'visibilitychange', () => {
            if (document.hidden) {
                this.handlePageHidden();
            } else {
                this.handlePageVisible();
            }
        });
    }

    startApplication() {
        // 加载保存的应用状态
        this.loadAppState();
        
        // 执行初始渲染
        if (this.modules.preview) {
            this.modules.preview.scheduleRender();
        }
        
        // 清理启动时的loading状态
        const appLoading = document.querySelector('.app-loading');
        if (appLoading) {
            appLoading.style.display = 'none';
        }
        
        // 显示主应用
        const appElement = document.querySelector('.app');
        if (appElement) {
            appElement.style.visibility = 'visible';
        }
    }

    loadAppState() {
        try {
            const savedState = this.managers.storage.getTempData('appState');
            if (savedState) {
                // 恢复文字内容
                if (savedState.currentText && this.modules.textInput) {
                    this.modules.textInput.setText(savedState.currentText);
                }
                
                // 恢复风格选择
                if (savedState.currentStyle && this.modules.styleSelector) {
                    this.modules.styleSelector.selectStyle(savedState.currentStyle);
                }
                
                // 恢复参数设置
                if (savedState.params && this.modules.paramControls) {
                    this.modules.paramControls.setAllParams(savedState.params);
                }
                
                console.log('应用状态已恢复');
            }
        } catch (error) {
            console.warn('应用状态恢复失败:', error);
        }
    }

    saveAppState() {
        try {
            const currentState = {
                currentText: this.state.currentText,
                currentStyle: this.state.currentStyle,
                params: this.modules.paramControls?.getAllParams(),
                timestamp: Date.now()
            };
            
            this.managers.storage.saveTempData('appState', currentState, 7 * 24 * 60 * 60 * 1000); // 7天
        } catch (error) {
            console.warn('应用状态保存失败:', error);
        }
    }

    updateAppTitle() {
        const title = this.state.hasUnsavedChanges
            ? `ArtText Studio - ${this.state.currentText} *`
            : `ArtText Studio - ${this.state.currentText}`;
        document.title = title;
    }

    handleError(error) {
        console.error('应用错误:', error);
        this.performance.errorCount++;
        
        // 显示用户友好的错误信息
        if (ComponentManager.toast) {
            ComponentManager.toast.error('发生了一个错误，请刷新页面重试');
        }
        
        // 记录错误统计
        this.trackEvent('error', {
            message: error.message,
            stack: error.stack,
            userAgent: navigator.userAgent
        });
    }

    handleStartupError(error) {
        document.body.innerHTML = `
            <div style="
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                height: 100vh;
                font-family: Arial, sans-serif;
                text-align: center;
                padding: 20px;
            ">
                <h1 style="color: #dc3545;">应用启动失败</h1>
                <p style="color: #6c757d; margin: 20px 0;">${error.message}</p>
                <button onclick="location.reload()" style="
                    padding: 10px 20px;
                    background: #007bff;
                    color: white;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                ">刷新页面</button>
            </div>
        `;
    }

    handlePageHidden() {
        // 页面隐藏时保存状态
        this.saveAppState();
    }

    handlePageVisible() {
        // 页面可见时检查是否需要重新渲染
        if (this.modules.preview) {
            this.modules.preview.scheduleRender();
        }
    }

    handleUndo() {
        if (this.modules.textInput && this.modules.textInput.undo) {
            const success = this.modules.textInput.undo();
            if (success) {
                ComponentManager.toast.info('已撤销');
            } else {
                ComponentManager.toast.info('没有可撤销的操作');
            }
        }
    }

    toggleFullscreen() {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            document.documentElement.requestFullscreen();
        }
    }

    showShortcutsHelp() {
        const shortcuts = [
            { key: 'Ctrl+L', desc: '聚焦到文字输入框' },
            { key: 'Ctrl+S', desc: '保存到收藏' },
            { key: 'Ctrl+E', desc: '导出文件' },
            { key: 'Ctrl+Z', desc: '撤销' },
            { key: 'Ctrl+R', desc: '重置参数' },
            { key: 'Ctrl+Enter', desc: '强制重新渲染' },
            { key: '1-4', desc: '快速选择风格' },
            { key: 'F11', desc: '全屏切换' },
            { key: 'Esc', desc: '清空输入/关闭对话框' }
        ];
        
        const helpContent = shortcuts
            .map(shortcut => `<div><kbd>${shortcut.key}</kbd> ${shortcut.desc}</div>`)
            .join('');
        
        // 简化的帮助显示
        alert('快捷键帮助:\n' + shortcuts.map(s => `${s.key}: ${s.desc}`).join('\n'));
    }

    showWelcomeMessage() {
        const settings = this.managers.storage.getSettings();
        
        if (settings.showWelcome) {
            setTimeout(() => {
                ComponentManager.toast.info(
                    '欢迎使用 ArtText Studio！输入文字开始创作吧 🎨',
                    4000
                );
            }, 1000);
            
            // 设置为不再显示
            this.managers.storage.updateSetting('showWelcome', false);
        }
    }

    trackEvent(eventName, data = {}) {
        // 简单的事件追踪
        const event = {
            name: eventName,
            data,
            timestamp: Date.now(),
            userAgent: navigator.userAgent,
            version: this.version
        };
        
        console.log('事件追踪:', event);
        
        // 这里可以发送到分析服务
        // analytics.track(event);
    }

    // 获取应用统计信息
    getAppStats() {
        return {
            version: this.version,
            initTime: this.performance.initTime,
            uptime: performance.now() - this.performance.startTime,
            renderCount: this.performance.renderCount,
            errorCount: this.performance.errorCount,
            state: Utils.deepClone(this.state),
            storage: this.managers.storage.getStorageInfo(),
            compatibility: this.checkCompatibility(),
            modules: Object.keys(this.modules),
            memory: Utils.performance.getMemoryUsage()
        };
    }

    // 重启应用
    restart() {
        if (confirm('确定要重启应用吗？未保存的更改将丢失。')) {
            location.reload();
        }
    }

    // 导出应用配置
    exportConfig() {
        const config = {
            version: this.version,
            timestamp: Date.now(),
            text: this.state.currentText,
            style: this.state.currentStyle,
            params: this.modules.paramControls?.getAllParams(),
            settings: this.managers.storage.getSettings()
        };
        
        const blob = new Blob([JSON.stringify(config, null, 2)], {
            type: 'application/json'
        });
        
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `arttext-config-${Date.now()}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
    }

    // 导入应用配置
    async importConfig(configFile) {
        try {
            const text = await configFile.text();
            const config = JSON.parse(text);
            
            // 应用配置
            if (config.text) {
                this.modules.textInput?.setText(config.text);
            }
            
            if (config.style) {
                this.modules.styleSelector?.selectStyle(config.style);
            }
            
            if (config.params) {
                this.modules.paramControls?.setAllParams(config.params);
            }
            
            ComponentManager.toast.success('配置导入成功');
            
        } catch (error) {
            console.error('配置导入失败:', error);
            ComponentManager.toast.error('配置导入失败: ' + error.message);
        }
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    // 全局应用实例
    window.app = new ArtTextApp();
    
    // 调试模式下暴露到控制台
    if (window.location.hostname === 'localhost' || window.location.search.includes('debug')) {
        window.ArtTextDebug = {
            app: window.app,
            modules: window.app.modules,
            managers: window.app.managers,
            utils: Utils,
            components: ComponentManager
        };
        
        console.log('🔧 调试模式已启用，使用 ArtTextDebug 访问应用实例');
    }
});

// 导出应用类
window.ArtTextApp = ArtTextApp;