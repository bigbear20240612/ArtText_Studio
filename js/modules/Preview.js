/**
 * ArtText Studio - 实时预览模块
 * 负责管理Canvas预览区域和渲染控制
 */

class Preview {
    constructor(canvasSelector, containerSelector) {
        this.canvas = Utils.dom.find(canvasSelector);
        this.container = Utils.dom.find(containerSelector);
        this.textRenderer = null;
        this.styleEngine = null;
        
        // 预览状态
        this.isRendering = false;
        this.renderQueue = [];
        this.zoom = 1.0;
        this.panOffset = { x: 0, y: 0 };
        this.isDragging = false;
        this.dragStart = { x: 0, y: 0 };
        this.listeners = new Map();
        
        // 渲染设置
        this.renderSettings = {
            quality: 2,
            debounceDelay: 200,
            maxRetries: 3,
            enableCache: true
        };
        
        // 缓存系统
        this.renderCache = new Map();
        this.maxCacheSize = 20;
        
        // 防抖渲染函数
        this.debouncedRender = Utils.debounce(
            this.performRender.bind(this),
            this.renderSettings.debounceDelay
        );
        
        this.init();
    }

    init() {
        if (!this.canvas || !this.container) {
            console.error('预览模块初始化失败: Canvas或容器未找到');
            return;
        }

        this.setupRenderer();
        this.setupEventListeners();
        this.setupControls();
        this.setupInteractions();
        
        // 初始渲染
        this.scheduleRender();
        
        console.log('预览模块初始化完成');
    }

    setupRenderer() {
        // 初始化文字渲染器
        this.textRenderer = new TextRenderer(this.canvas);
        
        // 初始化风格引擎
        this.styleEngine = new StyleEngine(this.textRenderer);
        
        // 设置初始参数
        this.textRenderer.updateParams({
            text: window.ArtTextStudio.state.currentText,
            quality: this.renderSettings.quality
        });
    }

    setupEventListeners() {
        // 监听文字变更
        Utils.events.on(document, 'textinput-textchange', (e) => {
            this.updateText(e.detail.text);
        });
        
        // 监听风格变更
        Utils.events.on(document, 'styleselector-stylechange', (e) => {
            this.updateStyle(e.detail.style);
        });
        
        // 监听参数变更
        Utils.events.on(document, 'paramcontrols-paramchange', (e) => {
            this.updateParams(e.detail);
        });
        
        // 监听窗口大小变化
        Utils.events.on(window, 'resize', Utils.debounce(() => {
            this.handleResize();
        }, 300));
    }

    setupControls() {
        // 缩放控制
        const zoomInBtn = Utils.dom.find('#zoomIn');
        const zoomOutBtn = Utils.dom.find('#zoomOut');
        const resetViewBtn = Utils.dom.find('#resetView');
        
        if (zoomInBtn) {
            Utils.events.on(zoomInBtn, 'click', () => this.zoomIn());
        }
        
        if (zoomOutBtn) {
            Utils.events.on(zoomOutBtn, 'click', () => this.zoomOut());
        }
        
        if (resetViewBtn) {
            Utils.events.on(resetViewBtn, 'click', () => this.resetView());
        }
        
        // 滚轮缩放
        Utils.events.on(this.container, 'wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            this.setZoom(this.zoom + delta);
        });
        
        // 双击重置视图
        Utils.events.on(this.canvas, 'dblclick', () => {
            this.resetView();
        });
    }

    setupInteractions() {
        // 拖拽功能
        let lastTouch = null;
        
        const startDrag = (e) => {
            if (e.button && e.button !== 0) return; // 只允许左键
            
            this.isDragging = true;
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            this.dragStart = { x: clientX, y: clientY };
            Utils.dom.addClass(this.canvas, 'dragging');
            
            e.preventDefault();
        };
        
        const drag = (e) => {
            if (!this.isDragging) return;
            
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            const deltaX = clientX - this.dragStart.x;
            const deltaY = clientY - this.dragStart.y;
            
            this.panOffset.x += deltaX;
            this.panOffset.y += deltaY;
            
            this.updateCanvasTransform();
            
            this.dragStart = { x: clientX, y: clientY };
            e.preventDefault();
        };
        
        const endDrag = () => {
            if (!this.isDragging) return;
            
            this.isDragging = false;
            Utils.dom.removeClass(this.canvas, 'dragging');
        };
        
        // 鼠标事件
        Utils.events.on(this.canvas, 'mousedown', startDrag);
        Utils.events.on(document, 'mousemove', drag);
        Utils.events.on(document, 'mouseup', endDrag);
        
        // 触摸事件
        Utils.events.on(this.canvas, 'touchstart', (e) => {
            if (e.touches.length === 1) {
                lastTouch = e.touches[0];
                startDrag(e);
            } else if (e.touches.length === 2) {
                // 双指缩放
                this.handlePinchStart(e);
            }
        });
        
        Utils.events.on(this.canvas, 'touchmove', (e) => {
            if (e.touches.length === 1) {
                drag(e);
            } else if (e.touches.length === 2) {
                this.handlePinchMove(e);
            }
        });
        
        Utils.events.on(this.canvas, 'touchend', (e) => {
            endDrag();
            lastTouch = null;
        });
    }

    handlePinchStart(e) {
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        this.pinchDistance = Math.sqrt(
            Math.pow(touch2.clientX - touch1.clientX, 2) +
            Math.pow(touch2.clientY - touch1.clientY, 2)
        );
        this.pinchZoom = this.zoom;
    }

    handlePinchMove(e) {
        if (e.touches.length !== 2) return;
        
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const distance = Math.sqrt(
            Math.pow(touch2.clientX - touch1.clientX, 2) +
            Math.pow(touch2.clientY - touch1.clientY, 2)
        );
        
        const scale = distance / this.pinchDistance;
        const newZoom = this.pinchZoom * scale;
        
        this.setZoom(Utils.math.clamp(newZoom, 0.1, 5.0));
        e.preventDefault();
    }

    updateText(text) {
        this.textRenderer.updateParams({ text });
        window.ArtTextStudio.state.currentText = text;
        this.scheduleRender();
    }

    updateStyle(style) {
        this.styleEngine.setStyle(style);
        this.scheduleRender();
    }

    updateParams(paramData) {
        const { param, value } = paramData;
        
        // 更新渲染器参数
        const rendererParams = {};
        const styleParams = {};
        
        switch (param) {
            case 'textColor':
                rendererParams.color = value;
                break;
            case 'fontSize':
                rendererParams.fontSize = value;
                break;
            case 'bgType':
                rendererParams.backgroundType = value;
                break;
            case 'bgColor':
                rendererParams.backgroundColor = value;
                break;
            default:
                // 风格特定参数
                styleParams[param] = value;
        }
        
        if (Object.keys(rendererParams).length > 0) {
            this.textRenderer.updateParams(rendererParams);
        }
        
        if (Object.keys(styleParams).length > 0) {
            this.styleEngine.updateStyleParams(styleParams);
        }
        
        this.scheduleRender();
    }

    scheduleRender() {
        // 添加到渲染队列并去重
        const renderData = {
            text: this.textRenderer.params.text,
            style: this.styleEngine.currentStyle,
            params: {
                ...this.textRenderer.params,
                ...this.styleEngine.styleParams
            },
            timestamp: Date.now()
        };
        
        this.renderQueue.push(renderData);
        
        // 防抖执行
        this.debouncedRender();
    }

    async performRender() {
        if (this.isRendering || this.renderQueue.length === 0) {
            return;
        }
        
        // 取最新的渲染数据
        const renderData = this.renderQueue[this.renderQueue.length - 1];
        this.renderQueue = []; // 清空队列
        
        this.isRendering = true;
        this.showLoadingState();
        
        const timer = new Utils.performance.Timer('预览渲染');
        timer.start();
        
        try {
            // 检查缓存
            const cacheKey = this.generateCacheKey(renderData);
            if (this.renderSettings.enableCache && this.renderCache.has(cacheKey)) {
                console.log('使用缓存渲染');
                this.applyFromCache(cacheKey);
            } else {
                // 执行渲染
                await this.styleEngine.render();
                
                // 保存到缓存
                if (this.renderSettings.enableCache) {
                    this.saveToCache(cacheKey, renderData);
                }
            }
            
            this.emit('renderComplete', {
                renderTime: timer.end(),
                cacheHit: this.renderCache.has(cacheKey),
                renderData
            });
            
        } catch (error) {
            console.error('渲染失败:', error);
            this.emit('renderError', { error, renderData });
            
            if (window.ComponentManager && window.ComponentManager.toast) {
                window.ComponentManager.toast.error('渲染失败: ' + error.message);
            }
        } finally {
            this.isRendering = false;
            this.hideLoadingState();
        }
    }

    generateCacheKey(renderData) {
        const keyData = {
            text: renderData.text,
            style: renderData.style,
            params: renderData.params
        };
        return btoa(JSON.stringify(keyData)).substring(0, 16);
    }

    saveToCache(key, data) {
        // 限制缓存大小
        if (this.renderCache.size >= this.maxCacheSize) {
            const firstKey = this.renderCache.keys().next().value;
            this.renderCache.delete(firstKey);
        }
        
        // 保存Canvas图像数据
        const imageData = this.textRenderer.getImageData();
        this.renderCache.set(key, {
            imageData: imageData,
            timestamp: Date.now(),
            data: data
        });
    }

    applyFromCache(key) {
        const cached = this.renderCache.get(key);
        if (cached) {
            this.textRenderer.ctx.putImageData(cached.imageData, 0, 0);
        }
    }

    showLoadingState() {
        const loading = this.container.querySelector('#renderLoading');
        if (loading) {
            loading.style.display = 'flex';
        }
    }

    hideLoadingState() {
        const loading = this.container.querySelector('#renderLoading');
        if (loading) {
            loading.style.display = 'none';
        }
    }

    // 缩放控制
    zoomIn(factor = 0.2) {
        this.setZoom(this.zoom + factor);
    }

    zoomOut(factor = 0.2) {
        this.setZoom(this.zoom - factor);
    }

    setZoom(newZoom) {
        const clampedZoom = Utils.math.clamp(newZoom, 0.1, 5.0);
        
        if (clampedZoom === this.zoom) return;
        
        this.zoom = clampedZoom;
        this.updateCanvasTransform();
        this.updateZoomDisplay();
        
        this.emit('zoomChange', { zoom: this.zoom });
    }

    resetView() {
        this.zoom = 1.0;
        this.panOffset = { x: 0, y: 0 };
        this.updateCanvasTransform();
        this.updateZoomDisplay();
        
        this.emit('viewReset');
    }

    updateCanvasTransform() {
        const transform = `translate(${this.panOffset.x}px, ${this.panOffset.y}px) scale(${this.zoom})`;
        this.canvas.style.transform = transform;
    }

    updateZoomDisplay() {
        const display = Utils.dom.find('#zoomLevel');
        if (display) {
            display.textContent = Math.round(this.zoom * 100) + '%';
        }
    }

    handleResize() {
        // 重新计算Canvas位置和大小
        this.resetView();
    }

    // 导出预览内容
    async exportPreview(format = 'png', options = {}) {
        if (!window.ExportManager) {
            console.error('导出管理器未找到');
            return null;
        }
        
        const exportManager = new ExportManager(this.textRenderer);
        return await exportManager.export(format, options);
    }

    // 获取预览统计信息
    getPreviewStats() {
        return {
            renderInfo: this.textRenderer.getRenderInfo(),
            zoom: this.zoom,
            panOffset: Utils.deepClone(this.panOffset),
            isRendering: this.isRendering,
            queueLength: this.renderQueue.length,
            cacheSize: this.renderCache.size,
            currentStyle: this.styleEngine.currentStyle,
            renderSettings: Utils.deepClone(this.renderSettings)
        };
    }

    // 清除渲染缓存
    clearCache() {
        this.renderCache.clear();
        this.emit('cacheCleared');
    }

    // 更新渲染设置
    updateRenderSettings(settings) {
        Object.assign(this.renderSettings, settings);
        
        if (settings.quality) {
            this.textRenderer.updateParams({ quality: settings.quality });
            this.scheduleRender();
        }
        
        if (settings.debounceDelay) {
            this.debouncedRender = Utils.debounce(
                this.performRender.bind(this),
                this.renderSettings.debounceDelay
            );
        }
    }

    // 强制立即渲染
    forceRender() {
        this.renderQueue = []; // 清空队列
        this.scheduleRender();
        this.performRender(); // 立即执行
    }

    // 截图功能
    async takeScreenshot() {
        try {
            return await this.textRenderer.exportAs('png', 1.0);
        } catch (error) {
            console.error('截图失败:', error);
            return null;
        }
    }

    // 获取当前渲染的所有参数
    getCurrentRenderData() {
        return {
            text: this.textRenderer.params.text,
            style: this.styleEngine.currentStyle,
            rendererParams: Utils.deepClone(this.textRenderer.params),
            styleParams: Utils.deepClone(this.styleEngine.styleParams),
            renderSettings: Utils.deepClone(this.renderSettings)
        };
    }

    // 应用完整的渲染配置
    applyRenderConfig(config) {
        if (config.text) {
            this.updateText(config.text);
        }
        
        if (config.style) {
            this.updateStyle(config.style);
        }
        
        if (config.rendererParams) {
            this.textRenderer.updateParams(config.rendererParams);
        }
        
        if (config.styleParams) {
            this.styleEngine.updateStyleParams(config.styleParams);
        }
        
        if (config.renderSettings) {
            this.updateRenderSettings(config.renderSettings);
        }
        
        this.scheduleRender();
    }

    // 事件系统
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    off(event, callback) {
        if (this.listeners.has(event)) {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    emit(event, data = {}) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`预览事件处理错误 [${event}]:`, error);
                }
            });
        }
        
        // 同时发送全局事件
        Utils.events.emit(document, `preview-${event}`, data);
    }

    // 销毁模块
    destroy() {
        // 清理渲染器
        if (this.textRenderer) {
            this.textRenderer.destroy();
        }
        
        // 清理缓存
        this.clearCache();
        
        // 清理引用
        this.canvas = null;
        this.container = null;
        this.textRenderer = null;
        this.styleEngine = null;
        this.listeners.clear();
        this.renderQueue = [];
    }
}

// 导出到全局作用域
window.Preview = Preview;