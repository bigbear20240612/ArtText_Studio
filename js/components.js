/**
 * ArtText Studio - 组件交互脚本
 * 包含模式切换器、工具栏、画布等组件的交互逻辑
 */

// ===== 模式切换器组件 =====
class ModeToggle {
    constructor(element) {
        this.element = element;
        this.slider = element.querySelector('.mode-toggle-slider');
        this.buttons = element.querySelectorAll('.mode-toggle-btn');
        this.currentMode = 'traditional';
        
        this.init();
    }

    init() {
        // 绑定按钮点击事件
        this.buttons.forEach(button => {
            button.addEventListener('click', (e) => {
                const mode = button.dataset.mode;
                if (mode && mode !== this.currentMode) {
                    this.switchMode(mode);
                }
            });
        });

        // 监听主题变化事件
        document.addEventListener('themechange', (e) => {
            this.updateMode(e.detail.theme);
        });

        // 初始化当前模式
        if (window.themeManager) {
            this.updateMode(window.themeManager.getCurrentTheme());
        }
    }

    switchMode(mode) {
        if (window.themeManager) {
            window.themeManager.applyTheme(mode, true);
        }
    }

    updateMode(mode) {
        this.currentMode = mode;
        
        // 更新按钮激活状态
        this.buttons.forEach(button => {
            button.classList.toggle('active', button.dataset.mode === mode);
        });

        // 更新滑块位置
        if (this.slider) {
            this.slider.classList.toggle('ascii', mode === 'ascii');
        }

        // 触发模式切换事件
        this.element.dispatchEvent(new CustomEvent('modechange', {
            detail: { mode }
        }));
    }
}

// ===== 工具栏组件 =====
class Toolbar {
    constructor(element) {
        this.element = element;
        this.tools = new Map();
        this.activeTool = null;
        
        this.init();
    }

    init() {
        // 查找所有工具按钮
        const toolButtons = this.element.querySelectorAll('[data-tool]');
        
        toolButtons.forEach(button => {
            const toolName = button.dataset.tool;
            this.tools.set(toolName, {
                element: button,
                enabled: !button.disabled,
                active: button.classList.contains('active')
            });

            // 绑定点击事件
            button.addEventListener('click', (e) => {
                e.preventDefault();
                this.selectTool(toolName);
            });
        });

        // 监听键盘快捷键
        this.registerShortcuts();
    }

    selectTool(toolName) {
        const tool = this.tools.get(toolName);
        if (!tool || !tool.enabled) return;

        // 取消之前激活的工具
        if (this.activeTool && this.activeTool !== toolName) {
            const prevTool = this.tools.get(this.activeTool);
            if (prevTool) {
                prevTool.element.classList.remove('active');
                prevTool.active = false;
            }
        }

        // 激活新工具
        tool.element.classList.add('active');
        tool.active = true;
        this.activeTool = toolName;

        // 触发工具切换事件
        this.element.dispatchEvent(new CustomEvent('toolchange', {
            detail: { tool: toolName, element: tool.element }
        }));
    }

    enableTool(toolName) {
        const tool = this.tools.get(toolName);
        if (tool) {
            tool.enabled = true;
            tool.element.disabled = false;
            tool.element.classList.remove('disabled');
        }
    }

    disableTool(toolName) {
        const tool = this.tools.get(toolName);
        if (tool) {
            tool.enabled = false;
            tool.element.disabled = true;
            tool.element.classList.add('disabled');
            
            if (this.activeTool === toolName) {
                tool.element.classList.remove('active');
                tool.active = false;
                this.activeTool = null;
            }
        }
    }

    registerShortcuts() {
        if (window.keyboardManager) {
            // 1-9 数字键快速选择工具
            for (let i = 1; i <= 9; i++) {
                window.keyboardManager.register(i.toString(), () => {
                    const toolNames = Array.from(this.tools.keys());
                    if (toolNames[i - 1]) {
                        this.selectTool(toolNames[i - 1]);
                    }
                }, {
                    description: `选择工具 ${i}`
                });
            }
        }
    }
}

// ===== 画布组件 =====
class Canvas {
    constructor(element) {
        this.element = element;
        this.canvas = element.querySelector('canvas') || this.createCanvas();
        this.ctx = this.canvas.getContext('2d');
        this.overlay = element.querySelector('.canvas-overlay');
        
        this.isDragging = false;
        this.lastX = 0;
        this.lastY = 0;
        this.scale = 1;
        this.panX = 0;
        this.panY = 0;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupDropZone();
        this.resize();
        
        // 监听窗口大小变化
        window.addEventListener('resize', utils.debounce(() => {
            this.resize();
        }, 100));
    }

    createCanvas() {
        const canvas = document.createElement('canvas');
        canvas.className = 'canvas';
        this.element.appendChild(canvas);
        return canvas;
    }

    setupEventListeners() {
        // 鼠标事件
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
        this.canvas.addEventListener('wheel', this.handleWheel.bind(this));

        // 触摸事件（移动端支持）
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this));
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this));
        this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this));

        // 阻止上下文菜单
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    setupDropZone() {
        // 拖拽文件到画布
        this.element.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.element.classList.add('drag-over');
        });

        this.element.addEventListener('dragleave', (e) => {
            if (!this.element.contains(e.relatedTarget)) {
                this.element.classList.remove('drag-over');
            }
        });

        this.element.addEventListener('drop', (e) => {
            e.preventDefault();
            this.element.classList.remove('drag-over');
            
            const files = Array.from(e.dataTransfer.files);
            const imageFiles = files.filter(file => file.type.startsWith('image/'));
            
            if (imageFiles.length > 0) {
                this.loadImage(imageFiles[0]);
            }
        });
    }

    handleMouseDown(e) {
        this.isDragging = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.canvas.style.cursor = 'grabbing';
        
        // 触发画布交互事件
        this.element.dispatchEvent(new CustomEvent('canvasinteract', {
            detail: { 
                type: 'mousedown', 
                x: e.clientX, 
                y: e.clientY,
                canvasX: this.getCanvasX(e.clientX),
                canvasY: this.getCanvasY(e.clientY)
            }
        }));
    }

    handleMouseMove(e) {
        if (this.isDragging) {
            const deltaX = e.clientX - this.lastX;
            const deltaY = e.clientY - this.lastY;
            
            this.panX += deltaX;
            this.panY += deltaY;
            
            this.lastX = e.clientX;
            this.lastY = e.clientY;
            
            this.updateTransform();
        }
    }

    handleMouseUp(e) {
        this.isDragging = false;
        this.canvas.style.cursor = 'grab';
        
        this.element.dispatchEvent(new CustomEvent('canvasinteract', {
            detail: { 
                type: 'mouseup', 
                x: e.clientX, 
                y: e.clientY,
                canvasX: this.getCanvasX(e.clientX),
                canvasY: this.getCanvasY(e.clientY)
            }
        }));
    }

    handleWheel(e) {
        e.preventDefault();
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        const newScale = Math.max(0.1, Math.min(5, this.scale * delta));
        
        if (newScale !== this.scale) {
            // 以鼠标位置为中心缩放
            this.panX = x - (x - this.panX) * (newScale / this.scale);
            this.panY = y - (y - this.panY) * (newScale / this.scale);
            this.scale = newScale;
            
            this.updateTransform();
            
            this.element.dispatchEvent(new CustomEvent('canvasinteract', {
                detail: { type: 'zoom', scale: this.scale }
            }));
        }
    }

    // 触摸事件处理
    handleTouchStart(e) {
        if (e.touches.length === 1) {
            const touch = e.touches[0];
            this.handleMouseDown({ clientX: touch.clientX, clientY: touch.clientY });
        }
    }

    handleTouchMove(e) {
        e.preventDefault();
        if (e.touches.length === 1) {
            const touch = e.touches[0];
            this.handleMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
        }
    }

    handleTouchEnd(e) {
        if (e.changedTouches.length === 1) {
            const touch = e.changedTouches[0];
            this.handleMouseUp({ clientX: touch.clientX, clientY: touch.clientY });
        }
    }

    updateTransform() {
        this.canvas.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.scale})`;
    }

    getCanvasX(screenX) {
        const rect = this.canvas.getBoundingClientRect();
        return (screenX - rect.left - this.panX) / this.scale;
    }

    getCanvasY(screenY) {
        const rect = this.canvas.getBoundingClientRect();
        return (screenY - rect.top - this.panY) / this.scale;
    }

    resize() {
        const rect = this.element.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        
        // 重新绘制内容
        this.element.dispatchEvent(new CustomEvent('canvasresize', {
            detail: { width: rect.width, height: rect.height }
        }));
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    resetView() {
        this.scale = 1;
        this.panX = 0;
        this.panY = 0;
        this.updateTransform();
    }

    fitToContent() {
        // 自适应内容大小 - 具体实现根据内容类型而定
        this.element.dispatchEvent(new CustomEvent('fitcontent'));
    }

    async loadImage(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    // 触发图片加载事件
                    this.element.dispatchEvent(new CustomEvent('imageload', {
                        detail: { image: img, file: file }
                    }));
                    resolve(img);
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    exportCanvas(format = 'png', quality = 0.9) {
        if (format === 'png') {
            return this.canvas.toDataURL('image/png');
        } else if (format === 'jpg') {
            return this.canvas.toDataURL('image/jpeg', quality);
        }
    }
}

// ===== 颜色选择器组件 =====
class ColorPicker {
    constructor(element) {
        this.element = element;
        this.input = element.querySelector('input[type="color"]');
        this.currentColor = this.input.value || '#4f46e5';
        
        this.init();
    }

    init() {
        this.input.addEventListener('change', (e) => {
            this.setColor(e.target.value);
        });

        // 支持手动输入颜色值
        this.input.addEventListener('input', (e) => {
            this.currentColor = e.target.value;
            this.element.dispatchEvent(new CustomEvent('colorchange', {
                detail: { color: this.currentColor }
            }));
        });
    }

    setColor(color) {
        this.currentColor = color;
        this.input.value = color;
        
        this.element.dispatchEvent(new CustomEvent('colorchange', {
            detail: { color: color }
        }));
    }

    getColor() {
        return this.currentColor;
    }
}

// ===== 滑块组件 =====
class Slider {
    constructor(element) {
        this.element = element;
        this.input = element.querySelector('input[type="range"]');
        this.label = element.querySelector('.slider-label');
        this.valueDisplay = element.querySelector('.slider-value');
        
        this.min = parseFloat(this.input.min) || 0;
        this.max = parseFloat(this.input.max) || 100;
        this.step = parseFloat(this.input.step) || 1;
        this.currentValue = parseFloat(this.input.value) || this.min;
        
        this.init();
    }

    init() {
        this.updateDisplay();
        
        this.input.addEventListener('input', (e) => {
            this.setValue(parseFloat(e.target.value));
        });

        this.input.addEventListener('change', (e) => {
            // change事件在拖拽结束时触发，用于最终确认值
            this.element.dispatchEvent(new CustomEvent('sliderchange', {
                detail: { 
                    value: this.currentValue,
                    percentage: (this.currentValue - this.min) / (this.max - this.min) * 100
                }
            }));
        });
    }

    setValue(value) {
        const clampedValue = Math.max(this.min, Math.min(this.max, value));
        this.currentValue = clampedValue;
        this.input.value = clampedValue;
        this.updateDisplay();
        
        this.element.dispatchEvent(new CustomEvent('sliderinput', {
            detail: { 
                value: clampedValue,
                percentage: (clampedValue - this.min) / (this.max - this.min) * 100
            }
        }));
    }

    getValue() {
        return this.currentValue;
    }

    updateDisplay() {
        if (this.valueDisplay) {
            this.valueDisplay.textContent = this.currentValue.toString();
        }
    }

    setRange(min, max) {
        this.min = min;
        this.max = max;
        this.input.min = min;
        this.input.max = max;
        
        // 确保当前值在新范围内
        if (this.currentValue < min || this.currentValue > max) {
            this.setValue(Math.max(min, Math.min(max, this.currentValue)));
        }
    }
}

// ===== 标签页组件 =====
class Tabs {
    constructor(element) {
        this.element = element;
        this.tabButtons = element.querySelectorAll('.tab-btn');
        this.tabContents = element.querySelectorAll('.tab-content');
        this.activeTab = null;
        
        this.init();
    }

    init() {
        this.tabButtons.forEach((button, index) => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                this.activateTab(index);
            });
        });

        // 激活第一个标签页
        if (this.tabButtons.length > 0) {
            this.activateTab(0);
        }
    }

    activateTab(index) {
        // 取消所有标签页的激活状态
        this.tabButtons.forEach(btn => btn.classList.remove('active'));
        this.tabContents.forEach(content => content.classList.remove('active'));

        // 激活指定标签页
        if (this.tabButtons[index] && this.tabContents[index]) {
            this.tabButtons[index].classList.add('active');
            this.tabContents[index].classList.add('active');
            this.activeTab = index;

            this.element.dispatchEvent(new CustomEvent('tabchange', {
                detail: { 
                    index, 
                    button: this.tabButtons[index], 
                    content: this.tabContents[index] 
                }
            }));
        }
    }

    getActiveTab() {
        return this.activeTab;
    }
}

// ===== 组件初始化工厂 =====
const ComponentFactory = {
    components: new Map(),

    register(selector, ComponentClass) {
        this.components.set(selector, ComponentClass);
    },

    initAll() {
        this.components.forEach((ComponentClass, selector) => {
            document.querySelectorAll(selector).forEach(element => {
                if (!element._component) {
                    element._component = new ComponentClass(element);
                }
            });
        });
    },

    init(selector, element) {
        const ComponentClass = this.components.get(selector);
        if (ComponentClass && !element._component) {
            element._component = new ComponentClass(element);
            return element._component;
        }
        return null;
    }
};

// ===== 注册所有组件 =====
ComponentFactory.register('.mode-toggle', ModeToggle);
ComponentFactory.register('.toolbar', Toolbar);
ComponentFactory.register('.canvas-container', Canvas);
ComponentFactory.register('.color-picker', ColorPicker);
ComponentFactory.register('.slider', Slider);
ComponentFactory.register('.tabs', Tabs);

// ===== 自动初始化 =====
document.addEventListener('DOMContentLoaded', () => {
    ComponentFactory.initAll();
    console.log('ArtText Studio - 组件系统初始化完成');
});

// ===== 暴露全局接口 =====
window.ComponentFactory = ComponentFactory;
window.ModeToggle = ModeToggle;
window.Toolbar = Toolbar;
window.Canvas = Canvas;
window.ColorPicker = ColorPicker;
window.Slider = Slider;
window.Tabs = Tabs;

// ===== 导出模块 =====
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        ModeToggle,
        Toolbar,
        Canvas,
        ColorPicker,
        Slider,
        Tabs,
        ComponentFactory
    };
}