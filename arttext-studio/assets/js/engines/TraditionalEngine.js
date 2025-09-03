/**
 * ArtText Studio - 传统艺术字渲染引擎
 * 
 * 专业的传统艺术字渲染引擎，支持多种艺术风格和效果
 * 提供高质量的Canvas渲染，支持实时预览和多格式导出
 * 
 * 支持的艺术风格：
 * - 书法风格：模拟传统毛笔书法效果
 * - 卡通风格：圆润可爱的字体效果
 * - 3D立体：立体感强烈的效果
 * - 霓虹效果：发光的霓虹灯效果
 * 
 * @author ArtText Studio Team
 * @version 2.0.0
 */

class TraditionalEngine {
    constructor() {
        // 引擎配置
        this.config = {
            maxTextLength: 50,        // 最大文字长度
            maxFontSize: 200,         // 最大字体大小
            minFontSize: 12,          // 最小字体大小
            maxCanvasSize: 4000,      // 最大画布尺寸
            defaultQuality: 2,        // 默认渲染质量倍数
            cacheEnabled: true        // 是否启用缓存
        };

        // 艺术风格定义
        this.styles = {
            calligraphy: {
                name: '书法风格',
                fontFamily: '"STKaiti", "楷体", "KaiTi", "Microsoft YaHei", serif',
                fontWeight: 'bold',
                effects: ['shadow', 'brush'],
                defaultSettings: {
                    shadowBlur: 8,
                    shadowOffsetX: 3,
                    shadowOffsetY: 3,
                    strokeWidth: 2,
                    brushTexture: true
                }
            },
            cartoon: {
                name: '卡通风格',
                fontFamily: '"Comic Sans MS", "Microsoft YaHei", cursive',
                fontWeight: '900',
                effects: ['shadow', 'outline', 'gradient'],
                defaultSettings: {
                    shadowBlur: 6,
                    shadowOffsetX: 2,
                    shadowOffsetY: 2,
                    strokeWidth: 4,
                    gradientColors: ['#ff6b6b', '#feca57']
                }
            },
            '3d': {
                name: '3D立体',
                fontFamily: '"Impact", "Arial Black", "Microsoft YaHei", sans-serif',
                fontWeight: '900',
                effects: ['shadow', 'extrude', 'highlight'],
                defaultSettings: {
                    shadowBlur: 0,
                    shadowOffsetX: 0,
                    shadowOffsetY: 0,
                    extrudeDepth: 10,
                    extrudeAngle: 45,
                    highlightIntensity: 0.3
                }
            },
            neon: {
                name: '霓虹效果',
                fontFamily: '"Arial", "Microsoft YaHei", sans-serif',
                fontWeight: 'bold',
                effects: ['glow', 'innerGlow', 'reflection'],
                defaultSettings: {
                    shadowBlur: 20,
                    shadowOffsetX: 0,
                    shadowOffsetY: 0,
                    glowSize: 15,
                    glowIntensity: 0.8,
                    innerGlowSize: 5
                }
            }
        };

        // 画布和上下文
        this.canvas = null;
        this.ctx = null;
        this.offscreenCanvas = null;
        this.offscreenCtx = null;

        // 渲染缓存
        this.renderCache = new Map();
        this.cacheKeys = [];
        this.maxCacheSize = 20;

        // 当前渲染配置
        this.currentConfig = null;
        this.isRendering = false;

        // 性能监控
        this.performanceMetrics = {
            renderTime: 0,
            cacheHits: 0,
            cacheMisses: 0,
            totalRenders: 0
        };

        // 事件绑定
        this.eventBus = null;
        this.stateManager = null;

        this.init();
    }

    /**
     * 初始化引擎
     */
    init() {
        this.debug('TraditionalEngine initializing...');
        
        // 等待依赖加载完成
        this.waitForDependencies().then(() => {
            this.setupReferences();
            this.setupCanvas();
            this.setupEventListeners();
            this.bindStateListeners();
            
            this.debug('TraditionalEngine initialized');
            this.eventBus.emit('engine:traditional-ready');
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
        this.eventBus = window.EventBus;
        this.stateManager = window.StateManager;
    }

    /**
     * 设置画布
     */
    setupCanvas() {
        this.canvas = document.getElementById('traditional-canvas');
        if (!this.canvas) {
            this.error('Traditional canvas not found');
            return;
        }

        this.ctx = this.canvas.getContext('2d');
        
        // 设置高DPI支持
        this.setupHighDPI();
        
        // 创建离屏画布用于复杂渲染
        this.createOffscreenCanvas();
        
        this.debug('Canvas setup completed');
    }

    /**
     * 设置高DPI支持
     */
    setupHighDPI() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        
        // 设置实际像素尺寸
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        
        // 缩放上下文以适应设备像素比
        this.ctx.scale(dpr, dpr);
        
        // 设置CSS尺寸
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
    }

    /**
     * 创建离屏画布
     */
    createOffscreenCanvas() {
        this.offscreenCanvas = document.createElement('canvas');
        this.offscreenCtx = this.offscreenCanvas.getContext('2d');
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 监听模式切换
        this.eventBus.on('mode:switched', (data) => {
            if (data.toMode === 'traditional') {
                this.onModeActivated();
            }
        });

        // 监听引擎激活
        this.eventBus.on('engine:activated-traditional', () => {
            this.onModeActivated();
        });

        // 监听窗口大小变化
        window.addEventListener('resize', () => {
            setTimeout(() => {
                this.handleResize();
            }, 100);
        });
    }

    /**
     * 绑定状态监听器
     */
    bindStateListeners() {
        // 监听传统模式状态变化
        this.stateManager.subscribe('traditional.*', (value, oldValue, path) => {
            if (this.stateManager.get('app.currentMode') === 'traditional') {
                this.handleStateChange(path, value, oldValue);
            }
        });

        // 监听UI设置变化
        this.stateManager.subscribe('ui.autoPreview', (autoPreview) => {
            if (autoPreview && this.stateManager.get('app.currentMode') === 'traditional') {
                this.requestRender();
            }
        });
    }

    /**
     * 处理状态变化
     * @param {string} path - 状态路径
     * @param {*} value - 新值
     * @param {*} oldValue - 旧值
     */
    handleStateChange(path, value, oldValue) {
        // 防抖处理，避免频繁渲染
        if (this.renderTimeout) {
            clearTimeout(this.renderTimeout);
        }

        this.renderTimeout = setTimeout(() => {
            if (this.stateManager.get('ui.autoPreview')) {
                this.requestRender();
            }
        }, 100);
    }

    /**
     * 模式激活处理
     */
    onModeActivated() {
        this.debug('Traditional mode activated');
        
        // 重新设置画布
        this.setupHighDPI();
        
        // 清空缓存
        this.clearCache();
        
        // 执行初始渲染
        setTimeout(() => {
            this.requestRender();
        }, 100);
    }

    /**
     * 请求渲染
     * @param {Object} options - 渲染选项
     */
    async requestRender(options = {}) {
        if (this.isRendering && !options.force) {
            this.debug('Render already in progress, skipping');
            return;
        }

        try {
            this.isRendering = true;
            await this.render(options);
        } catch (error) {
            this.error('Render failed:', error);
        } finally {
            this.isRendering = false;
        }
    }

    /**
     * 执行渲染
     * @param {Object} options - 渲染选项
     */
    async render(options = {}) {
        const startTime = performance.now();

        // 获取当前状态
        const config = this.getCurrentRenderConfig();
        
        // 验证配置
        if (!this.validateConfig(config)) {
            this.debug('Invalid config, skipping render');
            return;
        }

        // 检查缓存
        const cacheKey = this.generateCacheKey(config);
        if (this.config.cacheEnabled && !options.skipCache) {
            const cachedResult = this.getRenderCache(cacheKey);
            if (cachedResult) {
                this.applyCache(cachedResult);
                this.performanceMetrics.cacheHits++;
                this.debug('Render from cache:', cacheKey);
                return;
            }
        }

        // 执行渲染
        await this.performRender(config);

        // 保存到缓存
        if (this.config.cacheEnabled) {
            this.saveRenderCache(cacheKey, this.canvas.toDataURL());
            this.performanceMetrics.cacheMisses++;
        }

        // 更新性能指标
        this.performanceMetrics.renderTime = performance.now() - startTime;
        this.performanceMetrics.totalRenders++;

        this.debug(`Render completed in ${this.performanceMetrics.renderTime.toFixed(2)}ms`);

        // 发送渲染完成事件
        this.eventBus.emit('engine:traditional-rendered', {
            config,
            renderTime: this.performanceMetrics.renderTime
        });
    }

    /**
     * 执行实际渲染
     * @param {Object} config - 渲染配置
     */
    async performRender(config) {
        const { text, style, colors, params } = config;

        // 清空画布
        this.clearCanvas();

        // 如果没有文字，显示提示
        if (!text || text.trim() === '') {
            this.renderPlaceholder();
            return;
        }

        // 设置基本样式
        this.setupBaseStyle(style, params);

        // 根据风格渲染
        switch (style) {
            case 'calligraphy':
                await this.renderCalligraphy(text, colors, params);
                break;
            case 'cartoon':
                await this.renderCartoon(text, colors, params);
                break;
            case '3d':
                await this.render3D(text, colors, params);
                break;
            case 'neon':
                await this.renderNeon(text, colors, params);
                break;
            default:
                await this.renderDefault(text, colors, params);
        }

        // 应用后处理效果
        this.applyPostProcessing(config);
    }

    /**
     * 获取当前渲染配置
     * @returns {Object} - 渲染配置
     */
    getCurrentRenderConfig() {
        const state = this.stateManager.getState();
        
        return {
            text: state.traditional.text || '',
            style: state.traditional.style || 'calligraphy',
            colors: state.traditional.colors || {
                text: '#6366f1',
                background: '#ffffff',
                shadow: '#000000'
            },
            params: state.traditional.params || {
                fontSize: 48,
                shadowBlur: 5,
                borderWidth: 2
            },
            ui: {
                renderQuality: state.ui.renderQuality || 'medium'
            }
        };
    }

    /**
     * 验证渲染配置
     * @param {Object} config - 配置对象
     * @returns {boolean} - 是否有效
     */
    validateConfig(config) {
        if (!config || !config.text === undefined) {
            return false;
        }

        if (config.text.length > this.config.maxTextLength) {
            this.debug('Text too long:', config.text.length);
            return false;
        }

        if (!this.styles[config.style]) {
            this.debug('Unknown style:', config.style);
            return false;
        }

        return true;
    }

    /**
     * 清空画布
     */
    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 填充背景色
        const bgColor = this.stateManager.get('traditional.colors.background') || '#ffffff';
        this.ctx.fillStyle = bgColor;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * 渲染占位符
     */
    renderPlaceholder() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.font = '24px "Microsoft YaHei", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('输入文字开始创作...', centerX, centerY);
    }

    /**
     * 设置基本样式
     * @param {string} style - 风格名称
     * @param {Object} params - 参数
     */
    setupBaseStyle(style, params) {
        const styleConfig = this.styles[style];
        
        this.ctx.font = `${styleConfig.fontWeight} ${params.fontSize}px ${styleConfig.fontFamily}`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
    }

    /**
     * 渲染书法风格
     * @param {string} text - 文字
     * @param {Object} colors - 颜色配置
     * @param {Object} params - 参数配置
     */
    async renderCalligraphy(text, colors, params) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        // 设置阴影
        this.ctx.shadowColor = colors.shadow;
        this.ctx.shadowBlur = params.shadowBlur;
        this.ctx.shadowOffsetX = 3;
        this.ctx.shadowOffsetY = 3;

        // 绘制描边
        if (params.borderWidth > 0) {
            this.ctx.strokeStyle = colors.shadow;
            this.ctx.lineWidth = params.borderWidth;
            this.ctx.strokeText(text, centerX, centerY);
        }

        // 绘制填充
        this.ctx.fillStyle = colors.text;
        this.ctx.fillText(text, centerX, centerY);

        // 添加笔触效果
        await this.addBrushTexture(text, centerX, centerY, colors.text);
    }

    /**
     * 渲染卡通风格
     * @param {string} text - 文字
     * @param {Object} colors - 颜色配置
     * @param {Object} params - 参数配置
     */
    async renderCartoon(text, colors, params) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        // 创建渐变
        const gradient = this.ctx.createLinearGradient(0, centerY - params.fontSize / 2, 0, centerY + params.fontSize / 2);
        gradient.addColorStop(0, colors.text);
        gradient.addColorStop(1, this.adjustColor(colors.text, -30));

        // 设置阴影
        this.ctx.shadowColor = colors.shadow;
        this.ctx.shadowBlur = params.shadowBlur;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;

        // 绘制外描边（粗）
        this.ctx.strokeStyle = colors.shadow;
        this.ctx.lineWidth = params.borderWidth + 2;
        this.ctx.lineJoin = 'round';
        this.ctx.lineCap = 'round';
        this.ctx.strokeText(text, centerX, centerY);

        // 绘制内描边（细）
        this.ctx.shadowColor = 'transparent';
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = params.borderWidth;
        this.ctx.strokeText(text, centerX, centerY);

        // 绘制渐变填充
        this.ctx.fillStyle = gradient;
        this.ctx.fillText(text, centerX, centerY);

        // 添加高光
        await this.addHighlight(text, centerX, centerY - params.fontSize / 4);
    }

    /**
     * 渲染3D风格
     * @param {string} text - 文字
     * @param {Object} colors - 颜色配置
     * @param {Object} params - 参数配置
     */
    async render3D(text, colors, params) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        // 创建3D挤出效果
        const extrudeDepth = 10;
        const extrudeColor = this.adjustColor(colors.text, -40);

        // 绘制挤出层
        for (let i = extrudeDepth; i > 0; i--) {
            const alpha = 1 - (i / extrudeDepth) * 0.8;
            this.ctx.fillStyle = this.addAlpha(extrudeColor, alpha);
            this.ctx.fillText(text, centerX + i, centerY + i);
        }

        // 绘制主体
        this.ctx.fillStyle = colors.text;
        this.ctx.fillText(text, centerX, centerY);

        // 添加高光
        const highlightGradient = this.ctx.createLinearGradient(
            centerX - params.fontSize / 2, 
            centerY - params.fontSize / 2,
            centerX, 
            centerY
        );
        highlightGradient.addColorStop(0, this.addAlpha('#ffffff', 0.6));
        highlightGradient.addColorStop(1, this.addAlpha('#ffffff', 0));

        this.ctx.fillStyle = highlightGradient;
        this.ctx.fillText(text, centerX, centerY);
    }

    /**
     * 渲染霓虹风格
     * @param {string} text - 文字
     * @param {Object} colors - 颜色配置
     * @param {Object} params - 参数配置
     */
    async renderNeon(text, colors, params) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        // 创建多层发光效果
        const glowLayers = [
            { blur: 30, alpha: 0.3, offset: 0 },
            { blur: 15, alpha: 0.5, offset: 0 },
            { blur: 5, alpha: 0.8, offset: 0 }
        ];

        // 绘制外发光
        glowLayers.forEach(layer => {
            this.ctx.shadowColor = colors.text;
            this.ctx.shadowBlur = layer.blur;
            this.ctx.shadowOffsetX = layer.offset;
            this.ctx.shadowOffsetY = layer.offset;
            this.ctx.fillStyle = this.addAlpha(colors.text, layer.alpha);
            this.ctx.fillText(text, centerX, centerY);
        });

        // 清除阴影
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;

        // 绘制主体（更亮的颜色）
        this.ctx.fillStyle = this.adjustColor(colors.text, 50);
        this.ctx.fillText(text, centerX, centerY);

        // 添加内发光
        const innerGlow = this.ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, params.fontSize);
        innerGlow.addColorStop(0, this.addAlpha('#ffffff', 0.8));
        innerGlow.addColorStop(0.5, this.addAlpha(colors.text, 0.4));
        innerGlow.addColorStop(1, 'transparent');

        this.ctx.globalCompositeOperation = 'overlay';
        this.ctx.fillStyle = innerGlow;
        this.ctx.fillText(text, centerX, centerY);
        this.ctx.globalCompositeOperation = 'source-over';
    }

    /**
     * 渲染默认风格
     * @param {string} text - 文字
     * @param {Object} colors - 颜色配置
     * @param {Object} params - 参数配置
     */
    async renderDefault(text, colors, params) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        // 设置阴影
        this.ctx.shadowColor = colors.shadow;
        this.ctx.shadowBlur = params.shadowBlur;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;

        // 绘制文字
        this.ctx.fillStyle = colors.text;
        this.ctx.fillText(text, centerX, centerY);
    }

    /**
     * 添加笔触纹理
     * @param {string} text - 文字
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {string} color - 颜色
     */
    async addBrushTexture(text, x, y, color) {
        // 创建纹理叠加效果
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;

        // 添加随机噪点模拟笔触
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] > 0) { // 只处理有内容的像素
                const noise = (Math.random() - 0.5) * 20;
                data[i] = Math.max(0, Math.min(255, data[i] + noise));
                data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
                data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
            }
        }

        this.ctx.putImageData(imageData, 0, 0);
    }

    /**
     * 添加高光效果
     * @param {string} text - 文字
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    async addHighlight(text, x, y) {
        const fontSize = this.stateManager.get('traditional.params.fontSize');
        
        // 创建高光渐变
        const highlight = this.ctx.createLinearGradient(x - fontSize / 4, y, x + fontSize / 4, y);
        highlight.addColorStop(0, 'transparent');
        highlight.addColorStop(0.5, this.addAlpha('#ffffff', 0.6));
        highlight.addColorStop(1, 'transparent');

        // 应用高光
        this.ctx.globalCompositeOperation = 'overlay';
        this.ctx.fillStyle = highlight;
        this.ctx.fillText(text, x, y);
        this.ctx.globalCompositeOperation = 'source-over';
    }

    /**
     * 应用后处理效果
     * @param {Object} config - 渲染配置
     */
    applyPostProcessing(config) {
        // 可以在这里添加全局后处理效果
        // 比如色彩调整、锐化、模糊等
    }

    /**
     * 调整颜色亮度
     * @param {string} color - 颜色值
     * @param {number} amount - 调整量
     * @returns {string} - 调整后的颜色
     */
    adjustColor(color, amount) {
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);

        const newR = Math.max(0, Math.min(255, r + amount));
        const newG = Math.max(0, Math.min(255, g + amount));
        const newB = Math.max(0, Math.min(255, b + amount));

        return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
    }

    /**
     * 添加透明度
     * @param {string} color - 颜色值
     * @param {number} alpha - 透明度
     * @returns {string} - RGBA颜色值
     */
    addAlpha(color, alpha) {
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);

        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    /**
     * 处理窗口大小变化
     */
    handleResize() {
        this.setupHighDPI();
        this.clearCache();
        this.requestRender({ force: true });
    }

    /**
     * 生成缓存键
     * @param {Object} config - 配置
     * @returns {string} - 缓存键
     */
    generateCacheKey(config) {
        const keyParts = [
            config.text,
            config.style,
            JSON.stringify(config.colors),
            JSON.stringify(config.params),
            this.canvas.width,
            this.canvas.height
        ];
        
        return btoa(keyParts.join('|')).replace(/[^a-zA-Z0-9]/g, '');
    }

    /**
     * 获取渲染缓存
     * @param {string} key - 缓存键
     * @returns {string|null} - 缓存数据
     */
    getRenderCache(key) {
        return this.renderCache.get(key) || null;
    }

    /**
     * 保存渲染缓存
     * @param {string} key - 缓存键
     * @param {string} data - 缓存数据
     */
    saveRenderCache(key, data) {
        // 限制缓存大小
        if (this.renderCache.size >= this.maxCacheSize) {
            const oldestKey = this.cacheKeys.shift();
            this.renderCache.delete(oldestKey);
        }

        this.renderCache.set(key, data);
        this.cacheKeys.push(key);
    }

    /**
     * 应用缓存
     * @param {string} dataUrl - 缓存的图片数据
     */
    applyCache(dataUrl) {
        const img = new Image();
        img.onload = () => {
            this.clearCanvas();
            this.ctx.drawImage(img, 0, 0);
        };
        img.src = dataUrl;
    }

    /**
     * 清空缓存
     */
    clearCache() {
        this.renderCache.clear();
        this.cacheKeys = [];
        this.debug('Render cache cleared');
    }

    /**
     * 获取性能指标
     * @returns {Object} - 性能指标
     */
    getPerformanceMetrics() {
        return { ...this.performanceMetrics };
    }

    /**
     * 导出当前渲染结果
     * @param {Object} options - 导出选项
     * @returns {Promise<string>} - 导出的数据URL
     */
    async exportRender(options = {}) {
        const {
            format = 'png',
            quality = 0.9,
            width = null,
            height = null
        } = options;

        // 如果指定了尺寸，需要重新渲染
        if (width && height && (width !== this.canvas.width || height !== this.canvas.height)) {
            return await this.exportCustomSize(width, height, format, quality);
        }

        // 直接导出当前画布
        if (format === 'png') {
            return this.canvas.toDataURL('image/png');
        } else if (format === 'jpeg' || format === 'jpg') {
            return this.canvas.toDataURL('image/jpeg', quality);
        } else if (format === 'webp') {
            return this.canvas.toDataURL('image/webp', quality);
        }

        return this.canvas.toDataURL();
    }

    /**
     * 导出自定义尺寸
     * @param {number} width - 宽度
     * @param {number} height - 高度
     * @param {string} format - 格式
     * @param {number} quality - 质量
     * @returns {Promise<string>} - 导出的数据URL
     */
    async exportCustomSize(width, height, format, quality) {
        // 创建临时画布
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        
        tempCanvas.width = width;
        tempCanvas.height = height;

        // 保存当前画布引用
        const originalCanvas = this.canvas;
        const originalCtx = this.ctx;

        try {
            // 临时切换到导出画布
            this.canvas = tempCanvas;
            this.ctx = tempCtx;

            // 重新渲染到新尺寸
            await this.render({ skipCache: true });

            // 导出结果
            let dataUrl;
            if (format === 'png') {
                dataUrl = tempCanvas.toDataURL('image/png');
            } else if (format === 'jpeg' || format === 'jpg') {
                dataUrl = tempCanvas.toDataURL('image/jpeg', quality);
            } else if (format === 'webp') {
                dataUrl = tempCanvas.toDataURL('image/webp', quality);
            } else {
                dataUrl = tempCanvas.toDataURL();
            }

            return dataUrl;

        } finally {
            // 恢复原始画布引用
            this.canvas = originalCanvas;
            this.ctx = originalCtx;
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
                console.log(`[TraditionalEngine] ${message}`, data);
            } else {
                console.log(`[TraditionalEngine] ${message}`);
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
            console.error(`[TraditionalEngine] ${message}`, error);
        } else {
            console.error(`[TraditionalEngine] ${message}`);
        }
    }
}

// 创建传统引擎实例
const traditionalEngine = new TraditionalEngine();

// 导出引擎实例
window.TraditionalEngine = traditionalEngine;

// 兼容性导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TraditionalEngine;
}