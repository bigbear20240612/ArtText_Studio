/**
 * ArtText Studio - 双引擎核心逻辑
 * 包含 TraditionalEngine 和 ASCIIEngine 双引擎系统
 */

// ===== 传统艺术字引擎 =====
class TraditionalEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.currentStyle = this.getDefaultStyle();
    }

    getDefaultStyle() {
        return {
            text: 'ArtText Studio',
            fontFamily: 'Arial',
            fontSize: 72,
            color: '#4f46e5',
            strokeWidth: 0,
            strokeColor: '#000000',
            shadowBlur: 0,
            shadowColor: '#000000',
            shadowOffsetX: 2,
            shadowOffsetY: 2
        };
    }

    updateStyle(newStyle) {
        this.currentStyle = { ...this.currentStyle, ...newStyle };
        this.render();
    }

    render() {
        const { ctx, canvas } = this;
        const style = this.currentStyle;

        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (!style.text.trim()) return;

        // 设置字体样式
        ctx.font = `${style.fontSize}px ${style.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 计算文本位置
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        // 设置阴影
        if (style.shadowBlur > 0) {
            ctx.shadowColor = style.shadowColor;
            ctx.shadowBlur = style.shadowBlur;
            ctx.shadowOffsetX = style.shadowOffsetX;
            ctx.shadowOffsetY = style.shadowOffsetY;
        } else {
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
        }

        // 绘制描边
        if (style.strokeWidth > 0) {
            ctx.strokeStyle = style.strokeColor;
            ctx.lineWidth = style.strokeWidth;
            ctx.strokeText(style.text, centerX, centerY);
        }

        // 绘制填充文字
        ctx.fillStyle = style.color;
        ctx.fillText(style.text, centerX, centerY);

        // 触发渲染完成事件
        this.canvas.dispatchEvent(new CustomEvent('traditional-render-complete', {
            detail: { style: this.currentStyle }
        }));
    }

    exportAsImage(format = 'png', quality = 0.9, background = 'transparent') {
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;

        // 设置背景
        if (background !== 'transparent') {
            tempCtx.fillStyle = background;
            tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        }

        // 复制原画布内容
        tempCtx.drawImage(this.canvas, 0, 0);

        // 导出
        if (format === 'jpg') {
            return tempCanvas.toDataURL('image/jpeg', quality);
        } else {
            return tempCanvas.toDataURL('image/png');
        }
    }

    exportAsSVG() {
        const style = this.currentStyle;
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        let svg = `<svg width="${this.canvas.width}" height="${this.canvas.height}" xmlns="http://www.w3.org/2000/svg">`;
        
        // 添加定义（如渐变、滤镜等）
        svg += '<defs>';
        if (style.shadowBlur > 0) {
            svg += `<filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="${style.shadowOffsetX}" dy="${style.shadowOffsetY}" 
                             stdDeviation="${style.shadowBlur / 2}" 
                             flood-color="${style.shadowColor}" flood-opacity="1"/>
            </filter>`;
        }
        svg += '</defs>';

        // 添加文字
        svg += `<text x="${centerX}" y="${centerY}" 
                     font-family="${style.fontFamily}" 
                     font-size="${style.fontSize}" 
                     fill="${style.color}" 
                     text-anchor="middle" 
                     dominant-baseline="central"`;
        
        if (style.strokeWidth > 0) {
            svg += ` stroke="${style.strokeColor}" stroke-width="${style.strokeWidth}"`;
        }
        
        if (style.shadowBlur > 0) {
            svg += ' filter="url(#shadow)"';
        }
        
        svg += `>${style.text}</text>`;
        svg += '</svg>';

        return svg;
    }
}

// ===== ASCII艺术字引擎 =====
class ASCIIEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.currentStyle = this.getDefaultStyle();
        this.fonts = this.initializeFonts();
    }

    getDefaultStyle() {
        return {
            text: 'ArtText Studio',
            font: 'block',
            density: 'medium',
            charset: ' .:-=+*#%@',
            customCharset: ''
        };
    }

    initializeFonts() {
        return {
            block: {
                height: 6,
                spacing: 1,
                chars: {
                    'A': [
                        " ██ ",
                        "████",
                        "█  █",
                        "████",
                        "█  █",
                        "█  █"
                    ],
                    'B': [
                        "███ ",
                        "█  █",
                        "███ ",
                        "███ ",
                        "█  █",
                        "███ "
                    ],
                    'C': [
                        " ███",
                        "█   ",
                        "█   ",
                        "█   ",
                        "█   ",
                        " ███"
                    ],
                    'D': [
                        "███ ",
                        "█  █",
                        "█  █",
                        "█  █",
                        "█  █",
                        "███ "
                    ],
                    'E': [
                        "████",
                        "█   ",
                        "███ ",
                        "███ ",
                        "█   ",
                        "████"
                    ],
                    'F': [
                        "████",
                        "█   ",
                        "███ ",
                        "███ ",
                        "█   ",
                        "█   "
                    ],
                    'G': [
                        " ███",
                        "█   ",
                        "█ ██",
                        "█  █",
                        "█  █",
                        " ███"
                    ],
                    'H': [
                        "█  █",
                        "█  █",
                        "████",
                        "████",
                        "█  █",
                        "█  █"
                    ],
                    'I': [
                        "███",
                        " █ ",
                        " █ ",
                        " █ ",
                        " █ ",
                        "███"
                    ],
                    'J': [
                        "████",
                        "   █",
                        "   █",
                        "   █",
                        "█  █",
                        " ███"
                    ],
                    'K': [
                        "█  █",
                        "█ █ ",
                        "██  ",
                        "██  ",
                        "█ █ ",
                        "█  █"
                    ],
                    'L': [
                        "█   ",
                        "█   ",
                        "█   ",
                        "█   ",
                        "█   ",
                        "████"
                    ],
                    'M': [
                        "█  █",
                        "████",
                        "████",
                        "█  █",
                        "█  █",
                        "█  █"
                    ],
                    'N': [
                        "█  █",
                        "██ █",
                        "████",
                        "█ ██",
                        "█  █",
                        "█  █"
                    ],
                    'O': [
                        " ██ ",
                        "█  █",
                        "█  █",
                        "█  █",
                        "█  █",
                        " ██ "
                    ],
                    'P': [
                        "███ ",
                        "█  █",
                        "█  █",
                        "███ ",
                        "█   ",
                        "█   "
                    ],
                    'Q': [
                        " ██ ",
                        "█  █",
                        "█  █",
                        "█ ██",
                        "█  █",
                        " ███"
                    ],
                    'R': [
                        "███ ",
                        "█  █",
                        "█  █",
                        "███ ",
                        "█ █ ",
                        "█  █"
                    ],
                    'S': [
                        " ███",
                        "█   ",
                        " ██ ",
                        "   █",
                        "█  █",
                        " ██ "
                    ],
                    'T': [
                        "███",
                        " █ ",
                        " █ ",
                        " █ ",
                        " █ ",
                        " █ "
                    ],
                    'U': [
                        "█  █",
                        "█  █",
                        "█  █",
                        "█  █",
                        "█  █",
                        " ██ "
                    ],
                    'V': [
                        "█  █",
                        "█  █",
                        "█  █",
                        "█  █",
                        " ██ ",
                        " ██ "
                    ],
                    'W': [
                        "█  █",
                        "█  █",
                        "█  █",
                        "████",
                        "████",
                        "█  █"
                    ],
                    'X': [
                        "█  █",
                        " ██ ",
                        " ██ ",
                        " ██ ",
                        " ██ ",
                        "█  █"
                    ],
                    'Y': [
                        "█  █",
                        " ██ ",
                        " ██ ",
                        " █ ",
                        " █ ",
                        " █ "
                    ],
                    'Z': [
                        "████",
                        "   █",
                        "  █ ",
                        " █  ",
                        "█   ",
                        "████"
                    ],
                    ' ': [
                        "    ",
                        "    ",
                        "    ",
                        "    ",
                        "    ",
                        "    "
                    ]
                }
            },
            shadow: {
                height: 6,
                spacing: 1,
                chars: {
                    'A': [
                        " ██▄ ",
                        "█▄▄█▄",
                        "█▄▄█▄",
                        "████▄",
                        "█▄▄█▄",
                        "▀▄▄▀▄"
                    ]
                    // 更多字符定义...
                }
            }
            // 可以添加更多字体样式: 3d, double, slant
        };
    }

    updateStyle(newStyle) {
        this.currentStyle = { ...this.currentStyle, ...newStyle };
        this.render();
    }

    render() {
        const { ctx, canvas } = this;
        const style = this.currentStyle;

        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (!style.text.trim()) return;

        const asciiArt = this.generateASCII(style.text.toUpperCase(), style.font);
        
        // 设置ASCII字体和样式
        ctx.font = '14px monospace';
        ctx.fillStyle = 'var(--ascii-primary)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const lines = asciiArt.split('\n');
        const lineHeight = 16;
        const totalHeight = lines.length * lineHeight;
        
        // 计算起始位置（居中）
        const startY = (canvas.height - totalHeight) / 2;
        const maxWidth = Math.max(...lines.map(line => line.length));
        const charWidth = 8.5; // 等宽字体的字符宽度
        const totalWidth = maxWidth * charWidth;
        const startX = (canvas.width - totalWidth) / 2;

        // 绘制ASCII艺术
        lines.forEach((line, index) => {
            ctx.fillText(line, startX, startY + index * lineHeight);
        });

        // 触发渲染完成事件
        this.canvas.dispatchEvent(new CustomEvent('ascii-render-complete', {
            detail: { 
                style: this.currentStyle,
                ascii: asciiArt
            }
        }));
    }

    generateASCII(text, fontName = 'block') {
        const font = this.fonts[fontName] || this.fonts.block;
        const lines = [];
        
        // 初始化行数组
        for (let i = 0; i < font.height; i++) {
            lines.push('');
        }

        // 为每个字符生成ASCII
        for (const char of text) {
            const charPattern = font.chars[char] || font.chars[' '];
            
            for (let i = 0; i < font.height; i++) {
                lines[i] += charPattern[i] || ' '.repeat(4);
                if (font.spacing > 0) {
                    lines[i] += ' '.repeat(font.spacing);
                }
            }
        }

        return lines.join('\n');
    }

    async imageToASCII(imageFile) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const tempCanvas = document.createElement('canvas');
                const tempCtx = tempCanvas.getContext('2d');
                
                // 设置画布大小（缩小以适应ASCII转换）
                const maxWidth = 80;
                const maxHeight = 40;
                const scale = Math.min(maxWidth / img.width, maxHeight / img.height);
                
                tempCanvas.width = Math.floor(img.width * scale);
                tempCanvas.height = Math.floor(img.height * scale);
                
                // 绘制图片
                tempCtx.drawImage(img, 0, 0, tempCanvas.width, tempCanvas.height);
                
                // 获取像素数据
                const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
                const pixels = imageData.data;
                
                // 字符集（从亮到暗）
                const charset = this.currentStyle.customCharset || this.currentStyle.charset;
                const asciiChars = charset.split('').reverse(); // 反转使其从暗到亮
                
                let ascii = '';
                for (let y = 0; y < tempCanvas.height; y++) {
                    for (let x = 0; x < tempCanvas.width; x++) {
                        const index = (y * tempCanvas.width + x) * 4;
                        const r = pixels[index];
                        const g = pixels[index + 1];
                        const b = pixels[index + 2];
                        
                        // 计算灰度值
                        const gray = (r + g + b) / 3;
                        const charIndex = Math.floor((gray / 255) * (asciiChars.length - 1));
                        ascii += asciiChars[charIndex] || ' ';
                    }
                    ascii += '\n';
                }
                
                resolve(ascii);
            };
            
            img.onerror = reject;
            
            // 读取文件
            const reader = new FileReader();
            reader.onload = (e) => {
                img.src = e.target.result;
            };
            reader.readAsDataURL(imageFile);
        });
    }

    exportAsText() {
        const asciiArt = this.generateASCII(this.currentStyle.text.toUpperCase(), this.currentStyle.font);
        return asciiArt;
    }

    exportAsImage(format = 'png', quality = 0.9, background = 'black') {
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;

        // 设置背景
        if (background !== 'transparent') {
            tempCtx.fillStyle = background;
            tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        }

        // 设置ASCII样式
        tempCtx.font = '14px monospace';
        tempCtx.fillStyle = background === 'black' ? '#00ff41' : '#000000';
        tempCtx.textAlign = 'left';
        tempCtx.textBaseline = 'top';

        // 绘制ASCII艺术
        const asciiArt = this.generateASCII(this.currentStyle.text.toUpperCase(), this.currentStyle.font);
        const lines = asciiArt.split('\n');
        const lineHeight = 16;
        const totalHeight = lines.length * lineHeight;
        const startY = (tempCanvas.height - totalHeight) / 2;
        const maxWidth = Math.max(...lines.map(line => line.length));
        const charWidth = 8.5;
        const totalWidth = maxWidth * charWidth;
        const startX = (tempCanvas.width - totalWidth) / 2;

        lines.forEach((line, index) => {
            tempCtx.fillText(line, startX, startY + index * lineHeight);
        });

        // 导出
        if (format === 'jpg') {
            return tempCanvas.toDataURL('image/jpeg', quality);
        } else {
            return tempCanvas.toDataURL('image/png');
        }
    }
}

// ===== 应用状态管理 =====
class AppStateManager {
    constructor() {
        this.currentMode = 'traditional';
        this.history = [];
        this.historyIndex = -1;
        this.maxHistorySize = 50;
        this.listeners = new Map();
    }

    switchMode(mode) {
        if (this.currentMode !== mode) {
            this.currentMode = mode;
            this.emit('modechange', { mode });
            
            // 应用主题
            if (window.themeManager) {
                window.themeManager.applyTheme(mode, true);
            }
        }
    }

    saveState(state) {
        // 移除当前位置之后的历史记录
        this.history = this.history.slice(0, this.historyIndex + 1);
        
        // 添加新状态
        this.history.push({
            ...state,
            timestamp: Date.now(),
            mode: this.currentMode
        });
        
        // 限制历史记录大小
        if (this.history.length > this.maxHistorySize) {
            this.history.shift();
        } else {
            this.historyIndex++;
        }
        
        this.emit('statechange', { state, canUndo: this.canUndo(), canRedo: this.canRedo() });
    }

    undo() {
        if (this.canUndo()) {
            this.historyIndex--;
            const state = this.history[this.historyIndex];
            this.emit('stateRestore', state);
            this.emit('statechange', { state, canUndo: this.canUndo(), canRedo: this.canRedo() });
            return state;
        }
        return null;
    }

    redo() {
        if (this.canRedo()) {
            this.historyIndex++;
            const state = this.history[this.historyIndex];
            this.emit('stateRestore', state);
            this.emit('statechange', { state, canUndo: this.canUndo(), canRedo: this.canRedo() });
            return state;
        }
        return null;
    }

    canUndo() {
        return this.historyIndex > 0;
    }

    canRedo() {
        return this.historyIndex < this.history.length - 1;
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    emit(event, data) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            callbacks.forEach(callback => callback(data));
        }
    }
}

// ===== 预设样式管理 =====
class PresetManager {
    constructor() {
        this.traditionalPresets = [
            {
                name: '经典蓝',
                style: {
                    fontFamily: 'Arial',
                    fontSize: 72,
                    color: '#4f46e5',
                    strokeWidth: 0,
                    shadowBlur: 0
                }
            },
            {
                name: '火焰红',
                style: {
                    fontFamily: 'Impact',
                    fontSize: 78,
                    color: '#ef4444',
                    strokeWidth: 2,
                    strokeColor: '#7f1d1d',
                    shadowBlur: 8,
                    shadowColor: '#fca5a5'
                }
            },
            {
                name: '科技绿',
                style: {
                    fontFamily: 'Verdana',
                    fontSize: 65,
                    color: '#10b981',
                    strokeWidth: 1,
                    strokeColor: '#064e3b',
                    shadowBlur: 6,
                    shadowColor: '#34d399'
                }
            },
            {
                name: '优雅紫',
                style: {
                    fontFamily: 'Georgia',
                    fontSize: 70,
                    color: '#8b5cf6',
                    strokeWidth: 0,
                    shadowBlur: 12,
                    shadowColor: '#c4b5fd'
                }
            },
            {
                name: '商务金',
                style: {
                    fontFamily: 'Times New Roman',
                    fontSize: 68,
                    color: '#f59e0b',
                    strokeWidth: 2,
                    strokeColor: '#92400e',
                    shadowBlur: 4,
                    shadowColor: '#fbbf24'
                }
            }
        ];

        this.asciiPresets = [
            {
                name: 'Block',
                style: {
                    font: 'block',
                    density: 'medium'
                }
            },
            {
                name: 'Shadow',
                style: {
                    font: 'shadow',
                    density: 'dense'
                }
            }
        ];
    }

    getPresets(mode) {
        return mode === 'traditional' ? this.traditionalPresets : this.asciiPresets;
    }

    generatePresetHTML(presets, mode) {
        return presets.map((preset, index) => {
            return `
                <div class="preset-item" data-preset="${index}" data-mode="${mode}">
                    <span>${preset.name}</span>
                </div>
            `;
        }).join('');
    }
}

// ===== 主应用类 =====
class ArtTextStudioApp {
    constructor() {
        this.canvas = null;
        this.traditionalEngine = null;
        this.asciiEngine = null;
        this.stateManager = new AppStateManager();
        this.presetManager = new PresetManager();
        this.currentMode = 'traditional';
        
        this.init();
    }

    async init() {
        try {
            // 等待DOM加载完成
            if (document.readyState === 'loading') {
                await new Promise(resolve => {
                    document.addEventListener('DOMContentLoaded', resolve);
                });
            }

            // 初始化画布
            this.initCanvas();
            
            // 初始化引擎
            this.initEngines();
            
            // 初始化UI
            this.initUI();
            
            // 初始化事件监听
            this.initEventListeners();
            
            // 初始化预设样式
            this.initPresets();
            
            // 初始渲染
            this.render();
            
            console.log('ArtText Studio - 双引擎应用初始化完成');
            
        } catch (error) {
            console.error('ArtText Studio 初始化失败:', error);
        }
    }

    initCanvas() {
        this.canvas = document.getElementById('mainCanvas');
        if (!this.canvas) {
            throw new Error('Canvas element not found');
        }
        
        // 设置画布大小
        this.canvas.width = 800;
        this.canvas.height = 600;
        
        // 更新画布信息显示
        this.updateCanvasInfo();
    }

    initEngines() {
        this.traditionalEngine = new TraditionalEngine(this.canvas);
        this.asciiEngine = new ASCIIEngine(this.canvas);
        
        // 监听引擎渲染完成事件
        this.canvas.addEventListener('traditional-render-complete', (e) => {
            this.updatePreview('traditional', e.detail);
        });
        
        this.canvas.addEventListener('ascii-render-complete', (e) => {
            this.updatePreview('ascii', e.detail);
        });
    }

    initUI() {
        // 初始化模式切换器
        const modeToggle = document.getElementById('modeToggle');
        if (modeToggle && modeToggle._component) {
            modeToggle.addEventListener('modechange', (e) => {
                this.switchMode(e.detail.mode);
            });
        }
        
        // 初始化控制面板
        this.initControlPanel();
        
        // 初始化工具栏
        this.initToolbar();
        
        // 初始化模态框
        this.initModals();
    }

    initControlPanel() {
        // 文本输入
        const textInput = document.getElementById('textInput');
        if (textInput) {
            textInput.addEventListener('input', utils.debounce(() => {
                this.updateText(textInput.value);
                this.updateCharCounter();
            }, 300));
        }

        // 传统模式控件
        this.initTraditionalControls();
        
        // ASCII模式控件
        this.initASCIIControls();
    }

    initTraditionalControls() {
        // 字体设置
        const fontFamily = document.getElementById('fontFamily');
        if (fontFamily) {
            fontFamily.addEventListener('change', () => {
                this.traditionalEngine.updateStyle({ fontFamily: fontFamily.value });
                this.saveCurrentState();
            });
        }

        // 字号滑块
        const fontSize = document.getElementById('fontSize');
        const fontSizeValue = document.getElementById('fontSizeValue');
        if (fontSize && fontSizeValue) {
            fontSize.addEventListener('input', () => {
                const value = parseInt(fontSize.value);
                fontSizeValue.textContent = value + 'px';
                this.traditionalEngine.updateStyle({ fontSize: value });
            });
            
            fontSize.addEventListener('change', () => {
                this.saveCurrentState();
            });
        }

        // 颜色选择器
        const textColor = document.getElementById('textColor');
        if (textColor) {
            textColor.addEventListener('change', () => {
                this.traditionalEngine.updateStyle({ color: textColor.value });
                this.saveCurrentState();
            });
        }

        // 描边控件
        const strokeWidth = document.getElementById('strokeWidth');
        const strokeWidthValue = document.getElementById('strokeWidthValue');
        const strokeColor = document.getElementById('strokeColor');
        
        if (strokeWidth && strokeWidthValue) {
            strokeWidth.addEventListener('input', () => {
                const value = parseInt(strokeWidth.value);
                strokeWidthValue.textContent = value + 'px';
                this.traditionalEngine.updateStyle({ strokeWidth: value });
            });
            
            strokeWidth.addEventListener('change', () => {
                this.saveCurrentState();
            });
        }
        
        if (strokeColor) {
            strokeColor.addEventListener('change', () => {
                this.traditionalEngine.updateStyle({ strokeColor: strokeColor.value });
                this.saveCurrentState();
            });
        }

        // 阴影控件
        const shadowBlur = document.getElementById('shadowBlur');
        const shadowBlurValue = document.getElementById('shadowBlurValue');
        const shadowColor = document.getElementById('shadowColor');
        
        if (shadowBlur && shadowBlurValue) {
            shadowBlur.addEventListener('input', () => {
                const value = parseInt(shadowBlur.value);
                shadowBlurValue.textContent = value + 'px';
                this.traditionalEngine.updateStyle({ shadowBlur: value });
            });
            
            shadowBlur.addEventListener('change', () => {
                this.saveCurrentState();
            });
        }
        
        if (shadowColor) {
            shadowColor.addEventListener('change', () => {
                this.traditionalEngine.updateStyle({ shadowColor: shadowColor.value });
                this.saveCurrentState();
            });
        }
    }

    initASCIIControls() {
        // ASCII字体选择
        const asciiFont = document.getElementById('asciiFont');
        if (asciiFont) {
            asciiFont.addEventListener('change', () => {
                this.asciiEngine.updateStyle({ font: asciiFont.value });
                this.saveCurrentState();
            });
        }

        // 密度设置
        const densityRadios = document.querySelectorAll('input[name="density"]');
        densityRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.checked) {
                    this.asciiEngine.updateStyle({ density: radio.value });
                    this.saveCurrentState();
                }
            });
        });

        // 自定义字符集
        const customCharset = document.getElementById('customCharset');
        if (customCharset) {
            customCharset.addEventListener('input', utils.debounce(() => {
                this.asciiEngine.updateStyle({ customCharset: customCharset.value });
            }, 300));
            
            customCharset.addEventListener('change', () => {
                this.saveCurrentState();
            });
        }

        // 图片上传
        this.initImageUpload();
    }

    initImageUpload() {
        const imageUpload = document.getElementById('imageUpload');
        const uploadBtn = document.getElementById('uploadBtn');
        const dropZone = document.getElementById('dropZone');

        if (uploadBtn && imageUpload) {
            uploadBtn.addEventListener('click', () => {
                imageUpload.click();
            });
        }

        if (imageUpload) {
            imageUpload.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file && file.type.startsWith('image/')) {
                    this.processImageFile(file);
                }
            });
        }

        if (dropZone) {
            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('drag-over');
            });

            dropZone.addEventListener('dragleave', (e) => {
                if (!dropZone.contains(e.relatedTarget)) {
                    dropZone.classList.remove('drag-over');
                }
            });

            dropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropZone.classList.remove('drag-over');
                
                const files = Array.from(e.dataTransfer.files);
                const imageFile = files.find(file => file.type.startsWith('image/'));
                
                if (imageFile) {
                    this.processImageFile(imageFile);
                }
            });
        }
    }

    async processImageFile(file) {
        try {
            const loadingElement = document.getElementById('canvasLoading');
            if (loadingElement) {
                loadingElement.style.display = 'flex';
            }

            const ascii = await this.asciiEngine.imageToASCII(file);
            
            // 更新文本输入框
            const textInput = document.getElementById('textInput');
            if (textInput) {
                textInput.value = 'Image ASCII';
            }
            
            // 直接在ASCII引擎中显示结果
            this.asciiEngine.currentStyle.text = ascii;
            this.asciiEngine.render();
            
            this.saveCurrentState();
            
        } catch (error) {
            console.error('图片处理失败:', error);
        } finally {
            const loadingElement = document.getElementById('canvasLoading');
            if (loadingElement) {
                loadingElement.style.display = 'none';
            }
        }
    }

    initToolbar() {
        // 撤销/重做
        const undoBtn = document.getElementById('undoBtn');
        const redoBtn = document.getElementById('redoBtn');
        
        if (undoBtn) {
            undoBtn.addEventListener('click', () => {
                this.undo();
            });
        }
        
        if (redoBtn) {
            redoBtn.addEventListener('click', () => {
                this.redo();
            });
        }

        // 缩放控制
        const zoomInBtn = document.getElementById('zoomInBtn');
        const zoomOutBtn = document.getElementById('zoomOutBtn');
        const fitBtn = document.getElementById('fitBtn');
        
        if (zoomInBtn) {
            zoomInBtn.addEventListener('click', () => {
                this.zoomCanvas(1.2);
            });
        }
        
        if (zoomOutBtn) {
            zoomOutBtn.addEventListener('click', () => {
                this.zoomCanvas(0.8);
            });
        }
        
        if (fitBtn) {
            fitBtn.addEventListener('click', () => {
                this.fitCanvas();
            });
        }

        // 复制和清空
        const copyBtn = document.getElementById('copyBtn');
        const clearBtn = document.getElementById('clearBtn');
        
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                this.copyToClipboard();
            });
        }
        
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.clearCanvas();
            });
        }
    }

    initModals() {
        // 帮助弹窗
        const helpBtn = document.getElementById('helpBtn');
        const helpModal = document.getElementById('helpModal');
        const closeHelpModal = document.getElementById('closeHelpModal');
        
        if (helpBtn && helpModal) {
            helpBtn.addEventListener('click', () => {
                helpModal.style.display = 'flex';
            });
        }
        
        if (closeHelpModal && helpModal) {
            closeHelpModal.addEventListener('click', () => {
                helpModal.style.display = 'none';
            });
        }

        // 设置弹窗
        const settingsBtn = document.getElementById('settingsBtn');
        const settingsModal = document.getElementById('settingsModal');
        const closeSettingsModal = document.getElementById('closeSettingsModal');
        
        if (settingsBtn && settingsModal) {
            settingsBtn.addEventListener('click', () => {
                settingsModal.style.display = 'flex';
            });
        }
        
        if (closeSettingsModal && settingsModal) {
            closeSettingsModal.addEventListener('click', () => {
                settingsModal.style.display = 'none';
            });
        }

        // 点击背景关闭弹窗
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        });
    }

    initEventListeners() {
        // 窗口大小变化
        window.addEventListener('resize', utils.debounce(() => {
            this.updateCanvasInfo();
        }, 100));

        // 键盘快捷键事件
        document.addEventListener('save-request', () => {
            this.export();
        });
        
        document.addEventListener('undo-request', () => {
            this.undo();
        });
        
        document.addEventListener('redo-request', () => {
            this.redo();
        });
        
        document.addEventListener('copy-request', () => {
            this.copyToClipboard();
        });

        // 状态管理事件
        this.stateManager.on('statechange', (data) => {
            this.updateUndoRedoButtons(data.canUndo, data.canRedo);
        });
        
        this.stateManager.on('stateRestore', (state) => {
            this.restoreState(state);
        });
    }

    initPresets() {
        const presetGrid = document.getElementById('presetGrid');
        if (!presetGrid) return;

        this.updatePresetGrid();
        
        // 预设点击事件
        presetGrid.addEventListener('click', (e) => {
            const presetItem = e.target.closest('.preset-item');
            if (presetItem) {
                const presetIndex = parseInt(presetItem.dataset.preset);
                const mode = presetItem.dataset.mode;
                this.applyPreset(mode, presetIndex);
                
                // 更新激活状态
                presetGrid.querySelectorAll('.preset-item').forEach(item => {
                    item.classList.remove('active');
                });
                presetItem.classList.add('active');
            }
        });
    }

    updatePresetGrid() {
        const presetGrid = document.getElementById('presetGrid');
        if (!presetGrid) return;

        const presets = this.presetManager.getPresets(this.currentMode);
        presetGrid.innerHTML = this.presetManager.generatePresetHTML(presets, this.currentMode);
    }

    applyPreset(mode, presetIndex) {
        const presets = this.presetManager.getPresets(mode);
        const preset = presets[presetIndex];
        
        if (!preset) return;

        if (mode === 'traditional') {
            this.traditionalEngine.updateStyle(preset.style);
            this.updateTraditionalControls(preset.style);
        } else if (mode === 'ascii') {
            this.asciiEngine.updateStyle(preset.style);
            this.updateASCIIControls(preset.style);
        }
        
        this.saveCurrentState();
    }

    updateTraditionalControls(style) {
        Object.keys(style).forEach(key => {
            const element = document.getElementById(key);
            if (element) {
                element.value = style[key];
                
                // 更新滑块显示值
                const valueElement = document.getElementById(key + 'Value');
                if (valueElement) {
                    const unit = ['fontSize', 'strokeWidth', 'shadowBlur'].includes(key) ? 'px' : '';
                    valueElement.textContent = style[key] + unit;
                }
            }
        });
    }

    updateASCIIControls(style) {
        Object.keys(style).forEach(key => {
            const element = document.getElementById('ascii' + key.charAt(0).toUpperCase() + key.slice(1));
            if (element) {
                element.value = style[key];
            }
        });
    }

    switchMode(mode) {
        if (this.currentMode === mode) return;
        
        this.currentMode = mode;
        this.stateManager.switchMode(mode);
        
        // 切换UI显示
        const traditionalControls = document.querySelector('.traditional-controls');
        const asciiControls = document.querySelector('.ascii-controls');
        const asciiOutput = document.querySelector('.ascii-output');
        
        if (mode === 'traditional') {
            if (traditionalControls) traditionalControls.style.display = 'block';
            if (asciiControls) asciiControls.style.display = 'none';
            if (asciiOutput) asciiOutput.style.display = 'none';
        } else {
            if (traditionalControls) traditionalControls.style.display = 'none';
            if (asciiControls) asciiControls.style.display = 'block';
            if (asciiOutput) asciiOutput.style.display = 'block';
        }
        
        // 更新预设网格
        this.updatePresetGrid();
        
        // 重新渲染
        this.render();
    }

    updateText(text) {
        if (this.currentMode === 'traditional') {
            this.traditionalEngine.updateStyle({ text });
        } else {
            this.asciiEngine.updateStyle({ text });
        }
    }

    updateCharCounter() {
        const textInput = document.getElementById('textInput');
        const charCount = document.getElementById('charCount');
        
        if (textInput && charCount) {
            charCount.textContent = textInput.value.length;
        }
    }

    render() {
        if (this.currentMode === 'traditional') {
            this.traditionalEngine.render();
        } else {
            this.asciiEngine.render();
        }
    }

    updatePreview(mode, data) {
        const previewOutput = document.getElementById('previewOutput');
        const codeOutput = document.getElementById('codeOutput');
        
        if (mode === 'traditional' && previewOutput) {
            previewOutput.innerHTML = `
                <div style="
                    font-family: ${data.style.fontFamily}; 
                    font-size: ${Math.min(24, data.style.fontSize / 3)}px; 
                    color: ${data.style.color};
                    text-align: center;
                    padding: 20px;
                ">
                    ${data.style.text}
                </div>
            `;
        } else if (mode === 'ascii') {
            if (previewOutput) {
                previewOutput.textContent = data.ascii;
            }
            if (codeOutput) {
                codeOutput.textContent = `// ASCII艺术字\nconst asciiArt = \`\n${data.ascii}\n\`;`;
            }
        }
    }

    saveCurrentState() {
        const state = {
            mode: this.currentMode,
            traditional: this.traditionalEngine.currentStyle,
            ascii: this.asciiEngine.currentStyle
        };
        
        this.stateManager.saveState(state);
    }

    restoreState(state) {
        if (state.mode !== this.currentMode) {
            this.switchMode(state.mode);
        }
        
        if (state.traditional) {
            this.traditionalEngine.currentStyle = { ...state.traditional };
            this.updateTraditionalControls(state.traditional);
        }
        
        if (state.ascii) {
            this.asciiEngine.currentStyle = { ...state.ascii };
            this.updateASCIIControls(state.ascii);
        }
        
        // 更新文本输入框
        const textInput = document.getElementById('textInput');
        if (textInput) {
            const currentStyle = state.mode === 'traditional' ? state.traditional : state.ascii;
            textInput.value = currentStyle.text || '';
            this.updateCharCounter();
        }
        
        this.render();
    }

    undo() {
        this.stateManager.undo();
    }

    redo() {
        this.stateManager.redo();
    }

    updateUndoRedoButtons(canUndo, canRedo) {
        const undoBtn = document.getElementById('undoBtn');
        const redoBtn = document.getElementById('redoBtn');
        
        if (undoBtn) {
            undoBtn.disabled = !canUndo;
        }
        
        if (redoBtn) {
            redoBtn.disabled = !canRedo;
        }
    }

    zoomCanvas(scale) {
        const currentTransform = this.canvas.style.transform || 'scale(1)';
        const currentScale = parseFloat(currentTransform.match(/scale\(([^)]+)\)/)?.[1] || '1');
        const newScale = Math.max(0.1, Math.min(5, currentScale * scale));
        
        this.canvas.style.transform = `scale(${newScale})`;
        this.updateZoomLevel(newScale);
    }

    fitCanvas() {
        this.canvas.style.transform = 'scale(1)';
        this.updateZoomLevel(1);
    }

    updateZoomLevel(scale) {
        const zoomLevel = document.getElementById('zoomLevel');
        if (zoomLevel) {
            zoomLevel.textContent = Math.round(scale * 100) + '%';
        }
    }

    updateCanvasInfo() {
        const canvasSize = document.getElementById('canvasSize');
        if (canvasSize && this.canvas) {
            canvasSize.textContent = `${this.canvas.width} × ${this.canvas.height}`;
        }
    }

    async copyToClipboard() {
        try {
            if (this.currentMode === 'ascii') {
                const ascii = this.asciiEngine.exportAsText();
                await utils.copyToClipboard(ascii);
            } else {
                // 对于传统模式，复制为图片数据URL
                const dataURL = this.traditionalEngine.exportAsImage();
                await utils.copyToClipboard(dataURL);
            }
            
            // 显示成功提示
            this.showToast('已复制到剪贴板');
            
        } catch (error) {
            console.error('复制失败:', error);
            this.showToast('复制失败');
        }
    }

    clearCanvas() {
        const textInput = document.getElementById('textInput');
        if (textInput) {
            textInput.value = '';
            this.updateCharCounter();
        }
        
        this.updateText('');
        this.saveCurrentState();
    }

    export() {
        const exportBtn = document.getElementById('exportBtn');
        const exportFormat = document.getElementById('exportFormat');
        const exportQuality = document.getElementById('exportQuality');
        const backgroundRadios = document.querySelectorAll('input[name="background"]');
        
        const format = exportFormat?.value || 'png';
        const quality = parseFloat(exportQuality?.value) || 0.9;
        const background = Array.from(backgroundRadios).find(r => r.checked)?.value || 'transparent';
        
        try {
            let result;
            let filename;
            let mimeType;
            
            if (this.currentMode === 'traditional') {
                if (format === 'svg') {
                    result = this.traditionalEngine.exportAsSVG();
                    filename = 'arttext.svg';
                    mimeType = 'image/svg+xml';
                } else {
                    result = this.traditionalEngine.exportAsImage(format, quality, background);
                    filename = `arttext.${format}`;
                    mimeType = `image/${format}`;
                }
            } else {
                if (format === 'text') {
                    result = this.asciiEngine.exportAsText();
                    filename = 'ascii-art.txt';
                    mimeType = 'text/plain';
                } else {
                    result = this.asciiEngine.exportAsImage(format, quality, background);
                    filename = `ascii-art.${format}`;
                    mimeType = `image/${format}`;
                }
            }
            
            // 下载文件
            if (format === 'text' || format === 'svg') {
                utils.downloadFile(result, filename, mimeType);
            } else {
                // 对于图片格式，将data URL转换为blob并下载
                const link = document.createElement('a');
                link.href = result;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
            
            this.showToast('导出成功');
            
        } catch (error) {
            console.error('导出失败:', error);
            this.showToast('导出失败');
        }
    }

    showToast(message, duration = 3000) {
        // 简单的Toast实现
        const toast = document.createElement('div');
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--primary);
            color: var(--bg-primary);
            padding: var(--space-md) var(--space-lg);
            border-radius: var(--border-radius);
            box-shadow: 0 4px 12px var(--shadow-hover);
            z-index: 10000;
            font-size: var(--text-sm);
            animation: slideInRight 0.3s ease-out;
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease-out forwards';
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 300);
        }, duration);
    }
}

// ===== 应用初始化 =====
let app;

document.addEventListener('DOMContentLoaded', () => {
    app = new ArtTextStudioApp();
});

// ===== 暴露全局接口 =====
window.ArtTextStudioApp = ArtTextStudioApp;
window.TraditionalEngine = TraditionalEngine;
window.ASCIIEngine = ASCIIEngine;
window.AppStateManager = AppStateManager;
window.PresetManager = PresetManager;