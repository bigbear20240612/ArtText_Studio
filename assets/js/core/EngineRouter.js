/**
 * ArtText Studio 3.0 - 引擎路由器
 * 负责五个引擎之间的协调、切换和统一管理
 */

class EngineRouter {
    constructor() {
        this.engines = new Map();
        this.currentEngine = null;
        this.isTransitioning = false;
        
        // 引擎配置
        this.engineConfigs = {
            traditional: {
                name: '传统艺术字',
                className: 'TraditionalEngine',
                description: '生成经典风格的艺术字效果',
                features: ['字体选择', '颜色渐变', '阴影效果', '描边样式'],
                icon: '🎨'
            },
            ascii: {
                name: 'ASCII艺术字',
                className: 'ASCIIEngine',
                description: '将文本转换为ASCII艺术字',
                features: ['多种ASCII字体', '字符密度调节', '自定义字符集'],
                icon: '💻'
            },
            chinese: {
                name: '中文艺术字',
                className: 'ChineseEngine',
                description: '生成中国传统书法风格的艺术字',
                features: ['书法字体', '笔触效果', '文化元素', '印章样式'],
                icon: '🖌️'
            },
            imageascii: {
                name: '图片转ASCII',
                className: 'ImageASCIIEngine',
                description: '将图片转换为ASCII字符艺术',
                features: ['图片上传', '字符映射', '对比度调节', '尺寸调整'],
                icon: '🖼️'
            },
            videoascii: {
                name: '视频转ASCII',
                className: 'VideoASCIIEngine',
                description: '将视频转换为动态ASCII艺术',
                features: ['视频处理', '实时预览', '帧率控制', '导出选项'],
                icon: '🎬'
            }
        };
        
        // 初始化路由器
        this.init();
        
        console.log('EngineRouter: 引擎路由器初始化完成');
    }
    
    /**
     * 初始化路由器
     */
    init() {
        // 监听状态管理器的引擎切换事件
        if (window.stateManager) {
            window.stateManager.subscribe('activeEngine', (engineName) => {
                if (engineName !== this.currentEngine?.name) {
                    this.switchEngine(engineName);
                }
            });
        }
        
        // 监听UI导航点击事件
        this.setupNavigationListeners();
        
        // 监听引擎内部事件
        this.setupEngineEventListeners();
    }
    
    /**
     * 设置导航监听器
     */
    setupNavigationListeners() {
        const navItems = document.querySelectorAll('.nav-item[data-engine]');
        
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const engineName = item.getAttribute('data-engine');
                this.switchEngine(engineName);
            });
        });
    }
    
    /**
     * 设置引擎事件监听器
     */
    setupEngineEventListeners() {
        if (window.eventBus) {
            // 监听引擎加载完成事件
            window.eventBus.on('engine:loaded', (data) => {
                console.log(`EngineRouter: 引擎 ${data.name} 加载完成`);
                if (window.notificationManager) {
                    window.notificationManager.success(`${data.name} 引擎已就绪`);
                }
            });
            
            // 监听引擎错误事件
            window.eventBus.on('engine:error', (data) => {
                console.error(`EngineRouter: 引擎 ${data.engine} 发生错误`, data.error);
                if (window.notificationManager) {
                    window.notificationManager.error(`引擎错误: ${data.error.message}`);
                }
            });
            
            // 监听处理完成事件
            window.eventBus.on('processing:completed', (data) => {
                console.log(`EngineRouter: 处理完成 - ${data.type}`);
            });
        }
    }
    
    /**
     * 注册引擎
     * @param {string} name - 引擎名称
     * @param {Object} engineInstance - 引擎实例
     */
    registerEngine(name, engineInstance) {
        if (!this.engineConfigs[name]) {
            console.warn(`EngineRouter: 未知的引擎名称 "${name}"`);
            return false;
        }
        
        try {
            // 验证引擎接口
            this.validateEngineInterface(engineInstance);
            
            // 注册引擎
            this.engines.set(name, {
                instance: engineInstance,
                config: this.engineConfigs[name],
                isLoaded: true,
                lastUsed: Date.now()
            });
            
            // 设置引擎的路由器引用
            if (engineInstance.setRouter) {
                engineInstance.setRouter(this);
            }
            
            console.log(`EngineRouter: 引擎 "${name}" 注册成功`);
            
            // 触发引擎注册事件
            if (window.eventBus) {
                window.eventBus.emit('engine:registered', { name, config: this.engineConfigs[name] });
            }
            
            return true;
        } catch (error) {
            console.error(`EngineRouter: 引擎 "${name}" 注册失败`, error);
            return false;
        }
    }
    
    /**
     * 验证引擎接口
     * @param {Object} engine - 引擎实例
     */
    validateEngineInterface(engine) {
        const requiredMethods = ['init', 'activate', 'deactivate', 'process'];
        const missingMethods = requiredMethods.filter(method => typeof engine[method] !== 'function');
        
        if (missingMethods.length > 0) {
            throw new Error(`引擎缺少必需的方法: ${missingMethods.join(', ')}`);
        }
    }
    
    /**
     * 切换引擎
     * @param {string} engineName - 目标引擎名称
     */
    async switchEngine(engineName) {
        if (this.isTransitioning) {
            console.log('EngineRouter: 正在切换引擎，请等待...');
            return false;
        }
        
        if (!this.engineConfigs[engineName]) {
            console.error(`EngineRouter: 未知的引擎 "${engineName}"`);
            return false;
        }
        
        if (this.currentEngine && this.currentEngine.name === engineName) {
            console.log(`EngineRouter: 已经在 "${engineName}" 引擎中`);
            return true;
        }
        
        this.isTransitioning = true;
        
        try {
            // 触发切换开始事件
            if (window.eventBus) {
                window.eventBus.emit('engine:switching', {
                    from: this.currentEngine?.name,
                    to: engineName
                });
            }
            
            // 停用当前引擎
            if (this.currentEngine) {
                await this.deactivateEngine(this.currentEngine.name);
            }
            
            // 激活目标引擎
            const success = await this.activateEngine(engineName);
            
            if (success) {
                // 更新当前引擎
                this.currentEngine = this.engines.get(engineName);
                this.currentEngine.lastUsed = Date.now();
                
                // 更新UI状态
                this.updateNavigationUI(engineName);
                this.updateWorkspaceUI(engineName);
                
                // 保存状态
                if (window.stateManager) {
                    window.stateManager.switchEngine(engineName);
                }
                
                // 触发切换完成事件
                if (window.eventBus) {
                    window.eventBus.emit('engine:switched', {
                        from: this.currentEngine?.name,
                        to: engineName,
                        engine: this.currentEngine
                    });
                }
                
                console.log(`EngineRouter: 成功切换到 "${engineName}" 引擎`);
                return true;
            } else {
                throw new Error(`无法激活引擎 "${engineName}"`);\n            }
        } catch (error) {
            console.error('EngineRouter: 引擎切换失败', error);
            
            // 触发切换失败事件
            if (window.eventBus) {
                window.eventBus.emit('engine:switch-failed', {
                    targetEngine: engineName,
                    error: error.message
                });
            }
            
            return false;
        } finally {
            this.isTransitioning = false;
        }
    }
    
    /**
     * 激活引擎
     * @param {string} engineName - 引擎名称
     */
    async activateEngine(engineName) {
        const engineData = this.engines.get(engineName);
        
        if (!engineData) {
            // 尝试加载引擎
            const loaded = await this.loadEngine(engineName);
            if (!loaded) {
                return false;
            }
        }
        
        const engine = this.engines.get(engineName);
        
        try {
            // 调用引擎的激活方法
            await engine.instance.activate();
            
            console.log(`EngineRouter: 引擎 "${engineName}" 已激活`);
            return true;
        } catch (error) {
            console.error(`EngineRouter: 激活引擎 "${engineName}" 失败`, error);
            
            // 触发引擎错误事件
            if (window.eventBus) {
                window.eventBus.emit('engine:error', {
                    engine: engineName,
                    error: error,
                    phase: 'activation'
                });
            }
            
            return false;
        }
    }
    
    /**
     * 停用引擎
     * @param {string} engineName - 引擎名称
     */
    async deactivateEngine(engineName) {
        const engineData = this.engines.get(engineName);
        
        if (!engineData) {
            return true;
        }
        
        try {
            // 保存引擎状态
            const engineState = await engineData.instance.getState?.();
            if (engineState && window.stateManager) {
                window.stateManager.saveEngineState(engineName, engineState);
            }
            
            // 调用引擎的停用方法
            await engineData.instance.deactivate();
            
            console.log(`EngineRouter: 引擎 "${engineName}" 已停用`);
            return true;
        } catch (error) {
            console.error(`EngineRouter: 停用引擎 "${engineName}" 失败`, error);
            return false;
        }
    }
    
    /**
     * 动态加载引擎
     * @param {string} engineName - 引擎名称
     */
    async loadEngine(engineName) {
        const config = this.engineConfigs[engineName];
        
        if (!config) {
            console.error(`EngineRouter: 未找到引擎配置 "${engineName}"`);
            return false;
        }
        
        try {
            // 动态导入引擎脚本
            const scriptPath = `./assets/js/engines/${config.className}.js`;
            
            // 检查脚本是否已加载
            if (!document.querySelector(`script[src="${scriptPath}"]`)) {
                await this.loadScript(scriptPath);
            }
            
            // 获取引擎类
            const EngineClass = window[config.className];
            
            if (!EngineClass) {
                throw new Error(`引擎类 ${config.className} 未找到`);
            }
            
            // 创建引擎实例
            const engineInstance = new EngineClass();
            
            // 初始化引擎
            await engineInstance.init();
            
            // 注册引擎
            return this.registerEngine(engineName, engineInstance);
            
        } catch (error) {
            console.error(`EngineRouter: 加载引擎 "${engineName}" 失败`, error);
            
            // 显示错误通知
            if (window.notificationManager) {
                window.notificationManager.error(`无法加载 ${config.name} 引擎`);
            }
            
            return false;
        }
    }
    
    /**
     * 加载脚本文件
     * @param {string} src - 脚本路径
     */
    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.type = 'text/javascript';
            
            script.onload = () => {
                console.log(`EngineRouter: 脚本 "${src}" 加载完成`);
                resolve();
            };
            
            script.onerror = () => {
                console.error(`EngineRouter: 脚本 "${src}" 加载失败`);
                reject(new Error(`无法加载脚本 ${src}`));
            };
            
            document.head.appendChild(script);
        });
    }
    
    /**
     * 更新导航UI
     * @param {string} activeEngine - 活跃引擎名称
     */
    updateNavigationUI(activeEngine) {
        // 更新导航按钮状态
        const navItems = document.querySelectorAll('.nav-item[data-engine]');
        
        navItems.forEach(item => {
            const engineName = item.getAttribute('data-engine');
            
            if (engineName === activeEngine) {
                item.classList.add('active');
                item.setAttribute('aria-selected', 'true');
            } else {
                item.classList.remove('active');
                item.setAttribute('aria-selected', 'false');
            }
        });
    }
    
    /**
     * 更新工作区UI
     * @param {string} activeEngine - 活跃引擎名称
     */
    updateWorkspaceUI(activeEngine) {
        // 隐藏所有引擎控制面板
        const controlPanels = document.querySelectorAll('.engine-controls');
        controlPanels.forEach(panel => {
            panel.classList.add('hidden');
        });
        
        // 显示当前引擎的控制面板
        const activePanel = document.getElementById(`${activeEngine}-controls`);
        if (activePanel) {
            activePanel.classList.remove('hidden');
        }
        
        // 隐藏所有引擎预览区域
        const previewAreas = document.querySelectorAll('.engine-preview');
        previewAreas.forEach(area => {
            area.classList.remove('active');
        });
        
        // 显示当前引擎的预览区域
        const activePreview = document.getElementById(`${activeEngine}-preview`);
        if (activePreview) {
            activePreview.classList.add('active');
        }
        
        // 更新工作区标题
        this.updateWorkspaceTitle(activeEngine);
    }
    
    /**
     * 更新工作区标题
     * @param {string} engineName - 引擎名称
     */
    updateWorkspaceTitle(engineName) {
        const config = this.engineConfigs[engineName];
        const titleElement = document.querySelector('.workspace-title h2');
        const descElement = document.querySelector('.workspace-title p');
        
        if (titleElement && config) {
            titleElement.textContent = `${config.icon} ${config.name}`;
        }
        
        if (descElement && config) {
            descElement.textContent = config.description;
        }
    }
    
    /**
     * 获取当前引擎
     */
    getCurrentEngine() {
        return this.currentEngine;
    }
    
    /**
     * 获取所有已注册的引擎
     */
    getRegisteredEngines() {
        return Array.from(this.engines.keys());
    }
    
    /**
     * 获取引擎配置
     * @param {string} engineName - 引擎名称
     */
    getEngineConfig(engineName) {
        return this.engineConfigs[engineName];
    }
    
    /**
     * 获取所有引擎配置
     */
    getAllEngineConfigs() {
        return this.engineConfigs;
    }
    
    /**
     * 检查引擎是否已加载
     * @param {string} engineName - 引擎名称
     */
    isEngineLoaded(engineName) {
        return this.engines.has(engineName);
    }
    
    /**
     * 预加载所有引擎
     */
    async preloadAllEngines() {
        console.log('EngineRouter: 开始预加载所有引擎...');
        
        const promises = Object.keys(this.engineConfigs).map(engineName => {
            return this.loadEngine(engineName).catch(error => {
                console.error(`预加载引擎 ${engineName} 失败:`, error);
                return false;
            });
        });
        
        const results = await Promise.allSettled(promises);
        const successCount = results.filter(result => result.value === true).length;
        
        console.log(`EngineRouter: 预加载完成，成功加载 ${successCount}/${results.length} 个引擎`);
        
        // 触发预加载完成事件
        if (window.eventBus) {
            window.eventBus.emit('engines:preloaded', {
                total: results.length,
                success: successCount,
                failed: results.length - successCount
            });
        }
        
        return results;
    }
    
    /**
     * 初始化默认引擎
     */
    async initializeDefault() {
        // 从状态管理器获取上次使用的引擎
        let defaultEngine = 'traditional';
        
        if (window.stateManager) {
            defaultEngine = window.stateManager.getActiveEngine() || defaultEngine;
        }
        
        console.log(`EngineRouter: 初始化默认引擎 "${defaultEngine}"`);
        
        // 切换到默认引擎
        const success = await this.switchEngine(defaultEngine);
        
        if (!success) {
            // 如果默认引擎加载失败，尝试加载传统引擎
            console.warn(`EngineRouter: 默认引擎 "${defaultEngine}" 加载失败，回退到传统引擎`);
            await this.switchEngine('traditional');
        }
    }
    
    /**
     * 销毁路由器
     */
    destroy() {
        // 停用当前引擎
        if (this.currentEngine) {
            this.deactivateEngine(this.currentEngine.name);
        }
        
        // 销毁所有引擎
        this.engines.forEach((engineData, engineName) => {
            if (engineData.instance.destroy) {
                engineData.instance.destroy();
            }
        });
        
        // 清理引擎Map
        this.engines.clear();
        
        console.log('EngineRouter: 引擎路由器已销毁');
    }
}

// 创建全局引擎路由器实例
const engineRouter = new EngineRouter();

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { EngineRouter, engineRouter };
} else {
    window.EngineRouter = EngineRouter;
    window.engineRouter = engineRouter;
}