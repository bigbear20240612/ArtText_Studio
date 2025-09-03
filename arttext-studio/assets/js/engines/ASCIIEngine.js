/**
 * ArtText Studio - ASCII艺术字渲染引擎
 * 
 * 专业的ASCII艺术字渲染引擎，支持多种ASCII字体和图案
 * 提供文字转ASCII、图片转ASCII、代码生成等功能
 * 
 * 支持的ASCII字体：
 * - Block：使用█▄▀等块状字符
 * - Slant：使用/\|-等线条字符
 * - Fancy：使用装饰性Unicode字符
 * - Dotted：使用点状字符
 * - Double：使用双线字符
 * 
 * @author ArtText Studio Team
 * @version 2.0.0
 */

class ASCIIEngine {
    constructor() {
        // 引擎配置
        this.config = {
            maxTextLength: 200,       // 最大文字长度
            maxImageSize: 2000,       // 最大图片尺寸
            maxOutputWidth: 200,      // 最大输出宽度
            cacheEnabled: true,       // 是否启用缓存
            defaultCharset: '*#@-.',  // 默认字符集
            supportedImageFormats: ['image/jpeg', 'image/png', 'image/webp']
        };

        // ASCII字体映射表（基础字符A-Z, 0-9）
        this.fonts = {
            block: {
                name: 'Block字体',
                height: 3,
                chars: this.generateBlockFont()
            },
            slant: {
                name: 'Slant字体',
                height: 3,
                chars: this.generateSlantFont()
            },
            fancy: {
                name: 'Fancy字体',
                height: 3,
                chars: this.generateFancyFont()
            },
            dotted: {
                name: 'Dotted字体',
                height: 3,
                chars: this.generateDottedFont()
            },
            double: {
                name: 'Double字体',
                height: 3,
                chars: this.generateDoubleFont()
            }
        };

        // 字符集定义
        this.charsets = {
            standard: '*#@-.',
            dense: '█▓▒░ ',
            sparse: ".:'` ",
            binary: '10 ',
            braille: '⠀⠁⠂⠃⠄⠅⠆⠇⡀⡁⡂⡃⡄⡅⡆⡇⠈⠉⠊⠋⠌⠍⠎⠏⡈⡉⡊⡋⡌⡍⡎⡏',
            custom: ''
        };

        // 图案库数据（将从外部文件加载）
        this.patterns = {
            animals: [],
            geometry: [],
            symbols: [],
            tech: []
        };

        // 当前渲染状态
        this.currentText = '';
        this.currentFont = 'block';
        this.currentCharset = 'standard';
        this.codeViewMode = false;
        
        // 渲染缓存
        this.renderCache = new Map();
        this.cacheKeys = [];
        this.maxCacheSize = 30;

        // 图片处理
        this.imageConverter = null;
        this.loadedImage = null;

        // DOM元素引用
        this.displayElement = null;
        this.codeElement = null;

        // 性能监控
        this.performanceMetrics = {
            renderTime: 0,
            cacheHits: 0,
            cacheMisses: 0,
            totalRenders: 0,
            imageConversions: 0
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
        this.debug('ASCIIEngine initializing...');
        
        // 等待依赖加载完成
        this.waitForDependencies().then(() => {
            this.setupReferences();
            this.setupDOMElements();
            this.setupEventListeners();
            this.bindStateListeners();
            this.loadPatterns();
            
            this.debug('ASCIIEngine initialized');
            this.eventBus.emit('engine:ascii-ready');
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
        this.imageConverter = window.ImageConverter || null;
    }

    /**
     * 设置DOM元素引用
     */
    setupDOMElements() {
        this.displayElement = document.getElementById('ascii-text');
        this.codeElement = document.getElementById('code-text');
        
        if (!this.displayElement || !this.codeElement) {
            this.error('ASCII display elements not found');
            return;
        }

        this.debug('DOM elements setup completed');
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 监听模式切换
        this.eventBus.on('mode:switched', (data) => {
            if (data.toMode === 'ascii') {
                this.onModeActivated();
            }
        });

        // 监听引擎激活
        this.eventBus.on('engine:activated-ascii', () => {
            this.onModeActivated();
        });

        // 监听代码视图切换
        this.eventBus.on('ascii:toggle-code-view', () => {
            this.toggleCodeView();
        });
    }

    /**
     * 绑定状态监听器
     */
    bindStateListeners() {
        // 监听ASCII模式状态变化
        this.stateManager.subscribe('ascii.*', (value, oldValue, path) => {
            if (this.stateManager.get('app.currentMode') === 'ascii') {
                this.handleStateChange(path, value, oldValue);
            }
        });

        // 监听UI设置变化
        this.stateManager.subscribe('ui.autoPreview', (autoPreview) => {
            if (autoPreview && this.stateManager.get('app.currentMode') === 'ascii') {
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
        }, 150);
    }

    /**
     * 模式激活处理
     */
    onModeActivated() {
        this.debug('ASCII mode activated');
        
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
            this.renderPlaceholder();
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
        const result = await this.performRender(config);

        // 更新显示
        this.updateDisplay(result);

        // 保存到缓存
        if (this.config.cacheEnabled && result) {
            this.saveRenderCache(cacheKey, result);
            this.performanceMetrics.cacheMisses++;
        }

        // 更新性能指标
        this.performanceMetrics.renderTime = performance.now() - startTime;
        this.performanceMetrics.totalRenders++;

        this.debug(`Render completed in ${this.performanceMetrics.renderTime.toFixed(2)}ms`);

        // 发送渲染完成事件
        this.eventBus.emit('engine:ascii-rendered', {
            config,
            result,
            renderTime: this.performanceMetrics.renderTime
        });
    }

    /**
     * 获取当前渲染配置
     * @returns {Object} - 渲染配置
     */
    getCurrentRenderConfig() {
        const state = this.stateManager.getState();
        
        return {
            text: state.ascii.text || '',
            font: state.ascii.font || 'block',
            charset: state.ascii.charset || 'standard',
            customChars: state.ascii.customChars || '',
            pattern: state.ascii.pattern,
            image: state.ascii.image,
            codeView: state.ascii.codeView || false,
            codeLanguage: state.ascii.codeLanguage || 'html'
        };
    }

    /**
     * 验证渲染配置
     * @param {Object} config - 配置对象
     * @returns {boolean} - 是否有效
     */
    validateConfig(config) {
        if (!config) {
            return false;
        }

        // 检查文字长度
        if (config.text && config.text.length > this.config.maxTextLength) {
            this.debug('Text too long:', config.text.length);
            return false;
        }

        // 检查字体是否存在
        if (config.text && !this.fonts[config.font]) {
            this.debug('Unknown font:', config.font);
            return false;
        }

        // 至少要有文字、图案或图片之一
        if (!config.text && !config.pattern && !config.image.file) {
            return false;
        }

        return true;
    }

    /**
     * 执行实际渲染
     * @param {Object} config - 渲染配置
     * @returns {Promise<Object>} - 渲染结果
     */
    async performRender(config) {
        const { text, font, charset, customChars, pattern, image } = config;

        let result = {
            asciiText: '',
            type: 'text',
            width: 0,
            height: 0
        };

        // 确定字符集
        const finalCharset = this.getFinalCharset(charset, customChars);

        if (text && text.trim()) {
            // 文字转ASCII
            result = await this.renderText(text, font, finalCharset);
            result.type = 'text';
        } else if (pattern) {
            // 图案渲染
            result = await this.renderPattern(pattern, finalCharset);
            result.type = 'pattern';
        } else if (image.file) {
            // 图片转ASCII
            result = await this.renderImage(image, finalCharset);
            result.type = 'image';
        }

        return result;
    }

    /**
     * 渲染文字为ASCII
     * @param {string} text - 文字
     * @param {string} font - 字体
     * @param {string} charset - 字符集
     * @returns {Promise<Object>} - 渲染结果
     */
    async renderText(text, font, charset) {
        const fontData = this.fonts[font];
        if (!fontData) {
            throw new Error(`Font not found: ${font}`);
        }

        const lines = [];
        const chars = text.toUpperCase().split('');
        
        // 为每一行创建数组
        for (let i = 0; i < fontData.height; i++) {
            lines[i] = [];
        }

        // 处理每个字符
        for (const char of chars) {
            const charData = this.getCharacterData(char, fontData);
            
            for (let lineIndex = 0; lineIndex < fontData.height; lineIndex++) {
                const charLine = charData[lineIndex] || '';
                lines[lineIndex].push(charLine);
            }
        }

        // 合并行并计算尺寸
        const asciiLines = lines.map(line => line.join(' '));
        const asciiText = asciiLines.join('\n');
        
        const width = Math.max(...asciiLines.map(line => line.length));
        const height = asciiLines.length;

        return {
            asciiText,
            width,
            height,
            lines: asciiLines
        };
    }

    /**
     * 渲染图案
     * @param {Object} pattern - 图案数据
     * @param {string} charset - 字符集
     * @returns {Promise<Object>} - 渲染结果
     */
    async renderPattern(pattern, charset) {
        if (!pattern || !pattern.data) {
            throw new Error('Invalid pattern data');
        }

        const lines = pattern.data.split('\n');
        const width = Math.max(...lines.map(line => line.length));
        const height = lines.length;

        return {
            asciiText: pattern.data,
            width,
            height,
            lines
        };
    }

    /**
     * 渲染图片为ASCII
     * @param {Object} imageConfig - 图片配置
     * @param {string} charset - 字符集
     * @returns {Promise<Object>} - 渲染结果
     */
    async renderImage(imageConfig, charset) {
        if (!this.imageConverter) {
            throw new Error('ImageConverter not available');
        }

        const { file, width, contrast } = imageConfig;
        
        this.performanceMetrics.imageConversions++;

        // 使用图片转换器
        const result = await this.imageConverter.convertToASCII(file, {
            width: width || 50,
            charset: charset,
            contrast: contrast || 1.0
        });

        return {
            asciiText: result.ascii,
            width: result.width,
            height: result.height,
            lines: result.ascii.split('\n')
        };
    }

    /**
     * 获取字符数据
     * @param {string} char - 字符
     * @param {Object} fontData - 字体数据
     * @returns {Array} - 字符的ASCII表示
     */
    getCharacterData(char, fontData) {
        const charCode = char.charCodeAt(0);
        
        // 处理字母A-Z
        if (charCode >= 65 && charCode <= 90) {
            const index = charCode - 65;
            return fontData.chars.letters[index] || this.getDefaultChar(fontData);
        }
        
        // 处理数字0-9
        if (charCode >= 48 && charCode <= 57) {
            const index = charCode - 48;
            return fontData.chars.numbers[index] || this.getDefaultChar(fontData);
        }
        
        // 处理空格
        if (char === ' ') {
            return fontData.chars.space || this.getSpaceChar(fontData);
        }
        
        // 其他字符返回默认字符
        return this.getDefaultChar(fontData);
    }

    /**
     * 获取默认字符
     * @param {Object} fontData - 字体数据
     * @returns {Array} - 默认字符数据
     */
    getDefaultChar(fontData) {
        const height = fontData.height;
        const defaultChar = [];
        
        for (let i = 0; i < height; i++) {
            defaultChar.push('?');
        }
        
        return defaultChar;
    }

    /**
     * 获取空格字符
     * @param {Object} fontData - 字体数据
     * @returns {Array} - 空格字符数据
     */
    getSpaceChar(fontData) {
        const height = fontData.height;
        const spaceChar = [];
        
        for (let i = 0; i < height; i++) {
            spaceChar.push('  ');
        }
        
        return spaceChar;
    }

    /**
     * 获取最终字符集
     * @param {string} charset - 字符集名称
     * @param {string} customChars - 自定义字符
     * @returns {string} - 最终字符集
     */
    getFinalCharset(charset, customChars) {
        if (charset === 'custom' && customChars) {
            return customChars;
        }
        
        return this.charsets[charset] || this.charsets.standard;
    }

    /**
     * 更新显示
     * @param {Object} result - 渲染结果
     */
    updateDisplay(result) {
        if (!result || !result.asciiText) {
            this.renderPlaceholder();
            return;
        }

        // 更新ASCII显示
        if (this.displayElement) {
            this.displayElement.textContent = result.asciiText;
        }

        // 更新代码显示
        if (this.codeElement) {
            const codeLanguage = this.stateManager.get('ascii.codeLanguage') || 'html';
            const codeContent = this.generateCode(result, codeLanguage);
            this.codeElement.textContent = codeContent;
        }

        // 更新当前状态
        this.currentText = result.asciiText;
    }

    /**
     * 渲染占位符
     */
    renderPlaceholder() {
        const placeholder = [
            '  ╔═══════════════════════════════════════════╗',
            '  ║                                           ║',
            '  ║     输入文字或选择图案开始ASCII创作...      ║',
            '  ║                                           ║',
            '  ║     • 支持多种ASCII字体风格               ║',
            '  ║     • 内置丰富的图案库                    ║',
            '  ║     • 支持图片转ASCII功能                 ║',
            '  ║     • 可生成多种编程语言代码               ║',
            '  ║                                           ║',
            '  ╚═══════════════════════════════════════════╝'
        ].join('\n');

        if (this.displayElement) {
            this.displayElement.textContent = placeholder;
        }

        if (this.codeElement) {
            this.codeElement.textContent = '// 等待内容生成...';
        }
    }

    /**
     * 切换代码视图
     */
    toggleCodeView() {
        const codeView = !this.stateManager.get('ascii.codeView');
        this.stateManager.set('ascii.codeView', codeView);
        
        this.updateCodeViewUI(codeView);
    }

    /**
     * 更新代码视图UI
     * @param {boolean} codeView - 是否显示代码视图
     */
    updateCodeViewUI(codeView) {
        const asciiDisplay = document.getElementById('ascii-display');
        const codeDisplay = document.getElementById('code-display');
        const toggleBtn = document.getElementById('toggle-code-view');

        if (asciiDisplay && codeDisplay) {
            if (codeView) {
                asciiDisplay.style.display = 'none';
                codeDisplay.style.display = 'block';
                if (toggleBtn) {
                    toggleBtn.classList.add('active');
                    toggleBtn.title = '切换到标准视图';
                }
            } else {
                asciiDisplay.style.display = 'block';
                codeDisplay.style.display = 'none';
                if (toggleBtn) {
                    toggleBtn.classList.remove('active');
                    toggleBtn.title = '切换到代码视图';
                }
            }
        }
    }

    /**
     * 生成代码
     * @param {Object} result - 渲染结果
     * @param {string} language - 编程语言
     * @returns {string} - 生成的代码
     */
    generateCode(result, language) {
        const { asciiText } = result;
        
        switch (language) {
            case 'html':
                return this.generateHTMLCode(asciiText);
            case 'css':
                return this.generateCSSCode(asciiText);
            case 'javascript':
                return this.generateJavaScriptCode(asciiText);
            case 'python':
                return this.generatePythonCode(asciiText);
            case 'plain':
            default:
                return asciiText;
        }
    }

    /**
     * 生成HTML代码
     * @param {string} asciiText - ASCII文本
     * @returns {string} - HTML代码
     */
    generateHTMLCode(asciiText) {
        return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ASCII Art</title>
    <style>
        .ascii-art {
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 12px;
            line-height: 1.2;
            white-space: pre;
            color: #00ff41;
            background-color: #0d1117;
            padding: 20px;
            border-radius: 8px;
            overflow: auto;
        }
    </style>
</head>
<body>
    <div class="ascii-art">${asciiText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
</body>
</html>`;
    }

    /**
     * 生成CSS代码
     * @param {string} asciiText - ASCII文本
     * @returns {string} - CSS代码
     */
    generateCSSCode(asciiText) {
        return `.ascii-art::before {
    content: "${asciiText.replace(/\n/g, '\\A ').replace(/"/g, '\\"')}";
    font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
    font-size: 12px;
    line-height: 1.2;
    white-space: pre;
    color: #00ff41;
    background-color: #0d1117;
    padding: 20px;
    border-radius: 8px;
    display: block;
    overflow: auto;
}`;
    }

    /**
     * 生成JavaScript代码
     * @param {string} asciiText - ASCII文本
     * @returns {string} - JavaScript代码
     */
    generateJavaScriptCode(asciiText) {
        return `// ASCII艺术字 - 由ArtText Studio生成
const asciiArt = \`${asciiText}\`;

// 在控制台输出
console.log(asciiArt);

// 插入到HTML元素
function displayASCII(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = asciiArt;
        element.style.fontFamily = "'Consolas', 'Monaco', 'Courier New', monospace";
        element.style.fontSize = '12px';
        element.style.lineHeight = '1.2';
        element.style.whiteSpace = 'pre';
        element.style.color = '#00ff41';
        element.style.backgroundColor = '#0d1117';
        element.style.padding = '20px';
        element.style.borderRadius = '8px';
    }
}

// 使用示例：displayASCII('ascii-container');`;
    }

    /**
     * 生成Python代码
     * @param {string} asciiText - ASCII文本
     * @returns {string} - Python代码
     */
    generatePythonCode(asciiText) {
        return `#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ASCII艺术字 - 由ArtText Studio生成

ascii_art = """${asciiText}"""

def print_ascii():
    """打印ASCII艺术字"""
    print(ascii_art)

def save_ascii(filename="ascii_art.txt"):
    """保存ASCII艺术字到文件"""
    with open(filename, 'w', encoding='utf-8') as f:
        f.write(ascii_art)
    print(f"ASCII艺术字已保存到: {filename}")

if __name__ == "__main__":
    print_ascii()`;
    }

    /**
     * 生成Block字体数据
     * @returns {Object} - 字体数据
     */
    generateBlockFont() {
        return {
            letters: [
                // A
                ['█▀█', '█▀█', '█ █'],
                // B
                ['█▀▄', '█▀▄', '█▄▀'],
                // C
                ['▄▀█', '█  ', '▀▄▄'],
                // D
                ['█▀▄', '█ █', '█▄▀'],
                // E
                ['█▀▀', '█▀▀', '▀▀▀'],
                // F
                ['█▀▀', '█▀▀', '█  '],
                // G
                ['▄▀█', '█▀█', '▀▄█'],
                // H
                ['█ █', '███', '█ █'],
                // I
                ['███', ' █ ', '███'],
                // J
                ['  █', '  █', '▄▄█'],
                // K
                ['█ █', '██ ', '█ █'],
                // L
                ['█  ', '█  ', '███'],
                // M
                ['█▄█', '█▀█', '█ █'],
                // N
                ['█▄█', '█▀█', '█ █'],
                // O
                ['▄▀█', '█ █', '▀▄▀'],
                // P
                ['█▀▄', '█▀▄', '█  '],
                // Q
                ['▄▀█', '█ █', '▀▄█'],
                // R
                ['█▀▄', '█▀▄', '█ █'],
                // S
                ['▄▀▀', '▀▀▄', '▄▄▀'],
                // T
                ['███', ' █ ', ' █ '],
                // U
                ['█ █', '█ █', '▀▄▀'],
                // V
                ['█ █', '█ █', ' ▀ '],
                // W
                ['█ █', '█▀█', '█▄█'],
                // X
                ['█ █', ' ▀ ', '█ █'],
                // Y
                ['█ █', ' ▀ ', ' █ '],
                // Z
                ['███', ' ▄▀', '███']
            ],
            numbers: [
                // 0
                ['▄▀█', '█ █', '▀▄▀'],
                // 1
                [' █ ', ' █ ', ' █ '],
                // 2
                ['▀▀▄', ' ▄▀', '███'],
                // 3
                ['▀▀▄', ' ▀▄', '▄▄▀'],
                // 4
                ['█ █', '▀▀█', '  █'],
                // 5
                ['███', '▀▀▄', '▄▄▀'],
                // 6
                ['▄▀▀', '█▀▄', '▀▄▀'],
                // 7
                ['███', '  █', '  █'],
                // 8
                ['▄▀▄', '▄▀▄', '▀▄▀'],
                // 9
                ['▄▀█', '▀▀█', '▄▄▀']
            ],
            space: ['   ', '   ', '   ']
        };
    }

    /**
     * 生成Slant字体数据
     * @returns {Object} - 字体数据
     */
    generateSlantFont() {
        return {
            letters: [
                // A
                ['  /\\ ', ' /  \\', '/____\\'],
                // B
                ['|\\   \\', '|/__ /', '|___/'],
                // C
                [' ___', '/   ', '\\___'],
                // D
                ['|\\   \\', '| \\   \\', '|_/___/'],
                // E
                [' ___', '|___ ', '|___'],
                // F
                [' ___', '|___ ', '|    '],
                // G
                [' ___', '/  __', '\\___/'],
                // H
                ['|   |', '|___|', '|   |'],
                // I
                [' ___ ', '  |  ', ' _|_ '],
                // J
                ['    |', '    |', ' \\_|'],
                // K
                ['|  /', '| / ', '|/  '],
                // L
                ['|    ', '|    ', '|____'],
                // M
                ['|\\/|', '|  |', '|  |'],
                // N
                ['|\\  |', '| \\ |', '|  \\|'],
                // O
                [' ___ ', '|   |', ' \\_/ '],
                // P
                ['|\\   \\', '|/__ /', '|    '],
                // Q
                [' ___ ', '|   |', ' \\_\\|'],
                // R
                ['|\\   \\', '|/__ /', '|  \\ '],
                // S
                [' ____', '/____', '\\____/'],
                // T
                [' ___ ', '  |  ', '  |  '],
                // U
                ['|   |', '|   |', ' \\_/ '],
                // V
                ['\\   /', ' \\ / ', '  V  '],
                // W
                ['|   |', '| | |', ' \\_/ '],
                // X
                ['\\ /', ' X ', '/ \\'],
                // Y
                ['\\ /', ' V ', ' |  '],
                // Z
                [' ____', '   /', '  /__']
            ],
            numbers: [
                // 0-9
                [' ___ ', '|   |', ' \\_/ '],
                ['  |  ', '  |  ', '  |  '],
                [' ___ ', '  _/ ', ' /___ '],
                [' ___ ', '  _/ ', '  _/ '],
                ['|  | ', '|__| ', '   | '],
                [' ___ ', '|___ ', ' ___/'],
                [' ___ ', '|___ ', '|___/'],
                [' ___ ', '   / ', '  /  '],
                [' ___ ', '|___|', '|___|'],
                [' ___ ', '|___|', ' ___/']
            ],
            space: ['     ', '     ', '     ']
        };
    }

    /**
     * 生成Fancy字体数据
     * @returns {Object} - 字体数据
     */
    generateFancyFont() {
        return {
            letters: [
                // A-Z using Unicode box drawing characters
                ['╔═╗', '╠═╣', '╩ ╩'],
                ['╔═╗', '╠═╗', '╚═╝'],
                ['╔═╗', '║  ', '╚═╝'],
                ['╔═╗', '║ ║', '╚═╝'],
                ['╔═╗', '╠══', '╚══'],
                ['╔═╗', '╠══', '╩  '],
                ['╔═╗', '║╦╗', '╚═╝'],
                ['╦ ╦', '╠═╣', '╩ ╩'],
                ['╦', '║', '╩'],
                ['  ╦', '  ║', '╚═╝'],
                ['╦ ╦', '╠╦╝', '╩ ╩'],
                ['╦  ', '║  ', '╚══'],
                ['╔╦╗', '║║║', '╩ ╩'],
                ['╔╗╔', '║║║', '╝╚╝'],
                ['╔═╗', '║ ║', '╚═╝'],
                ['╔═╗', '╠═╝', '╩  '],
                ['╔═╗', '║ ║', '╚═╩'],
                ['╦═╗', '╠╦╝', '╩╚═'],
                ['╔═╗', '╚═╗', '╚═╝'],
                ['╔╦╗', ' ║ ', ' ╩ '],
                ['╦ ╦', '║ ║', '╚═╝'],
                ['╦  ╦', '╚╗╔╝', ' ╚╝ '],
                ['╦ ╦', '║║║', '╚╩╝'],
                ['═╬═', ' ╩ ', '╔╩╗'],
                ['╦ ╦', '╚╦╝', ' ╩ '],
                ['╔══', ' ══', '══╝']
            ],
            numbers: [
                ['╔═╗', '║ ║', '╚═╝'],
                [' ╦ ', ' ║ ', ' ╩ '],
                ['╔═╗', ' ═╣', '╚═╝'],
                ['╔═╗', ' ═╣', '╚═╝'],
                ['╦ ╦', '╚═╣', '  ╩'],
                ['╔══', '╚═╗', '╚═╝'],
                ['╔══', '╠═╗', '╚═╝'],
                ['╔══', '  ╩', '  ╩'],
                ['╔═╗', '╠═╣', '╚═╝'],
                ['╔═╗', '╚═╣', '╚═╝']
            ],
            space: ['   ', '   ', '   ']
        };
    }

    /**
     * 生成Dotted字体数据
     * @returns {Object} - 字体数据
     */
    generateDottedFont() {
        return {
            letters: [
                ['∘●∘', '●●●', '● ●'],
                ['●●∘', '●●∘', '●●∘'],
                ['∘●●', '●∘∘', '∘●●'],
                ['●●∘', '● ●', '●●∘'],
                ['●●●', '●●∘', '●●●'],
                ['●●●', '●●∘', '●∘∘'],
                ['∘●●', '●∘●', '∘●●'],
                ['● ●', '●●●', '● ●'],
                ['●●●', '∘●∘', '●●●'],
                ['∘∘●', '∘∘●', '●●●'],
                ['● ●', '●●∘', '● ●'],
                ['●∘∘', '●∘∘', '●●●'],
                ['●∘●', '●●●', '● ●'],
                ['●∘●', '●●●', '● ●'],
                ['∘●∘', '● ●', '∘●∘'],
                ['●●∘', '●●∘', '●∘∘'],
                ['∘●∘', '● ●', '∘●●'],
                ['●●∘', '●●∘', '● ●'],
                ['∘●●', '∘●∘', '●●∘'],
                ['●●●', '∘●∘', '∘●∘'],
                ['● ●', '● ●', '∘●∘'],
                ['● ●', '● ●', '∘●∘'],
                ['● ●', '●●●', '●∘●'],
                ['● ●', '∘●∘', '● ●'],
                ['● ●', '∘●∘', '∘●∘'],
                ['●●●', '∘●∘', '●●●']
            ],
            numbers: [
                ['∘●∘', '● ●', '∘●∘'],
                ['∘●∘', '∘●∘', '∘●∘'],
                ['●●∘', '∘●∘', '●●●'],
                ['●●∘', '∘●∘', '●●∘'],
                ['● ●', '●●●', '∘∘●'],
                ['●●●', '●●∘', '●●∘'],
                ['∘●●', '●●∘', '●●∘'],
                ['●●●', '∘∘●', '∘∘●'],
                ['∘●∘', '∘●∘', '∘●∘'],
                ['∘●∘', '∘●●', '∘●∘']
            ],
            space: ['   ', '   ', '   ']
        };
    }

    /**
     * 生成Double字体数据
     * @returns {Object} - 字体数据
     */
    generateDoubleFont() {
        return {
            letters: [
                ['╔╦╗', '╠╬╣', '╩╚╝'],
                ['╔══', '╠══', '╚══'],
                ['╔══', '║  ', '╚══'],
                ['╔══', '║ ║', '╚══'],
                ['╔══', '╠══', '╚══'],
                ['╔══', '╠══', '╚  '],
                ['╔══', '║╔═', '╚══'],
                ['╦ ╦', '╠═╣', '╩ ╩'],
                ['╦', '║', '╩'],
                ['  ╦', '  ║', '══╝'],
                ['╦ ╦', '╠╦╝', '╩ ╩'],
                ['╦  ', '║  ', '╚══'],
                ['╔╦╗', '║║║', '╩ ╩'],
                ['╔╗╔', '║║║', '╝╚╝'],
                ['╔══', '║ ║', '╚══'],
                ['╔══', '╠══', '╩  '],
                ['╔══', '║ ║', '╚═╩'],
                ['╦═╗', '╠╦╝', '╩╚═'],
                ['╔══', '╚═╗', '══╝'],
                ['╔╦╗', ' ║ ', ' ╩ '],
                ['╦ ╦', '║ ║', '╚═╝'],
                ['╦  ╦', '╚╗╔╝', ' ╚╝ '],
                ['╦ ╦', '║║║', '╚╩╝'],
                ['═╬═', ' ╩ ', '╔╩╗'],
                ['╦ ╦', '╚╦╝', ' ╩ '],
                ['╔══', ' ══', '══╝']
            ],
            numbers: [
                ['╔══', '║ ║', '╚══'],
                [' ╦ ', ' ║ ', ' ╩ '],
                ['╔══', ' ══', '══╝'],
                ['╔══', ' ══', '══╝'],
                ['╦ ╦', '╚═╣', '  ╩'],
                ['╔══', '╚═╗', '══╝'],
                ['╔══', '╠═╗', '╚══'],
                ['╔══', '  ╩', '  ╩'],
                ['╔══', '╠══', '╚══'],
                ['╔══', '╚═╣', '══╝']
            ],
            space: ['   ', '   ', '   ']
        };
    }

    /**
     * 加载图案数据
     */
    async loadPatterns() {
        try {
            // 如果有外部图案数据加载器，使用它
            if (window.ASCIIPatterns) {
                this.patterns = window.ASCIIPatterns;
                this.debug('Patterns loaded from external source');
                return;
            }

            // 否则使用内置图案
            this.patterns = this.getBuiltinPatterns();
            this.debug('Using builtin patterns');
            
        } catch (error) {
            this.error('Failed to load patterns:', error);
            this.patterns = this.getBuiltinPatterns();
        }
    }

    /**
     * 获取内置图案
     * @returns {Object} - 内置图案数据
     */
    getBuiltinPatterns() {
        return {
            animals: [
                {
                    name: 'Cat',
                    data: [
                        ' /\\_/\\  ',
                        '( o.o ) ',
                        ' > ^ <  '
                    ].join('\n')
                },
                {
                    name: 'Dog',
                    data: [
                        '  __   __',
                        ' (  \\_/  )',
                        '  \\  o  /',
                        '   \\___/ '
                    ].join('\n')
                }
            ],
            geometry: [
                {
                    name: 'Triangle',
                    data: [
                        '    /\\    ',
                        '   /  \\   ',
                        '  /    \\  ',
                        ' /______\\ '
                    ].join('\n')
                },
                {
                    name: 'Square',
                    data: [
                        '┌────────┐',
                        '│        │',
                        '│        │',
                        '└────────┘'
                    ].join('\n')
                }
            ],
            symbols: [
                {
                    name: 'Heart',
                    data: [
                        ' ♥♥   ♥♥ ',
                        '♥♥♥♥ ♥♥♥♥',
                        ' ♥♥♥♥♥♥♥ ',
                        '  ♥♥♥♥♥  ',
                        '   ♥♥♥   '
                    ].join('\n')
                },
                {
                    name: 'Star',
                    data: [
                        '    ★    ',
                        '   ★★★   ',
                        ' ★★★★★★★ ',
                        '   ★★★   ',
                        '    ★    '
                    ].join('\n')
                }
            ],
            tech: [
                {
                    name: 'Code',
                    data: [
                        '  < />  ',
                        ' {code} ',
                        '  < />  '
                    ].join('\n')
                },
                {
                    name: 'Terminal',
                    data: [
                        '┌─────────────┐',
                        '│ $ _         │',
                        '│             │',
                        '└─────────────┘'
                    ].join('\n')
                }
            ]
        };
    }

    /**
     * 生成缓存键
     * @param {Object} config - 配置
     * @returns {string} - 缓存键
     */
    generateCacheKey(config) {
        const keyParts = [
            config.text || '',
            config.font || '',
            config.charset || '',
            config.customChars || '',
            config.pattern ? JSON.stringify(config.pattern) : '',
            config.image ? JSON.stringify({
                width: config.image.width,
                contrast: config.image.contrast,
                size: config.image.file ? config.image.file.size : 0
            }) : ''
        ];
        
        return btoa(keyParts.join('|')).replace(/[^a-zA-Z0-9]/g, '');
    }

    /**
     * 获取渲染缓存
     * @param {string} key - 缓存键
     * @returns {Object|null} - 缓存数据
     */
    getRenderCache(key) {
        return this.renderCache.get(key) || null;
    }

    /**
     * 保存渲染缓存
     * @param {string} key - 缓存键
     * @param {Object} data - 缓存数据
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
     * @param {Object} result - 缓存的渲染结果
     */
    applyCache(result) {
        this.updateDisplay(result);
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
     * 获取所有字体
     * @returns {Object} - 字体数据
     */
    getFonts() {
        return Object.keys(this.fonts).map(key => ({
            id: key,
            name: this.fonts[key].name,
            height: this.fonts[key].height
        }));
    }

    /**
     * 获取所有字符集
     * @returns {Object} - 字符集数据
     */
    getCharsets() {
        return Object.keys(this.charsets).map(key => ({
            id: key,
            name: this.getCharsetName(key),
            chars: this.charsets[key],
            preview: this.charsets[key].substr(0, 5)
        }));
    }

    /**
     * 获取字符集名称
     * @param {string} id - 字符集ID
     * @returns {string} - 字符集名称
     */
    getCharsetName(id) {
        const names = {
            standard: '标准字符',
            dense: '密集字符',
            sparse: '稀疏字符',
            binary: '二进制',
            braille: '盲文字符',
            custom: '自定义'
        };
        return names[id] || id;
    }

    /**
     * 获取图案列表
     * @param {string} category - 分类
     * @returns {Array} - 图案列表
     */
    getPatterns(category = null) {
        if (category && this.patterns[category]) {
            return this.patterns[category];
        }
        return this.patterns;
    }

    /**
     * 导出ASCII文本
     * @param {Object} options - 导出选项
     * @returns {string} - 导出内容
     */
    export(options = {}) {
        const {
            format = 'txt',
            includeComments = true
        } = options;

        if (!this.currentText) {
            throw new Error('No content to export');
        }

        const config = this.getCurrentRenderConfig();
        
        switch (format) {
            case 'txt':
                return this.exportAsText(includeComments);
            case 'html':
                return this.generateHTMLCode(this.currentText);
            case 'markdown':
                return this.exportAsMarkdown(includeComments);
            case 'json':
                return this.exportAsJSON(config);
            default:
                return this.currentText;
        }
    }

    /**
     * 导出为纯文本
     * @param {boolean} includeComments - 是否包含注释
     * @returns {string} - 文本内容
     */
    exportAsText(includeComments = true) {
        let content = '';
        
        if (includeComments) {
            content += '// ASCII艺术字 - 由ArtText Studio生成\n';
            content += `// 生成时间: ${new Date().toLocaleString()}\n`;
            content += `// 字体: ${this.getCurrentRenderConfig().font}\n`;
            content += '\n';
        }
        
        content += this.currentText;
        return content;
    }

    /**
     * 导出为Markdown
     * @param {boolean} includeComments - 是否包含注释
     * @returns {string} - Markdown内容
     */
    exportAsMarkdown(includeComments = true) {
        let content = '';
        
        if (includeComments) {
            content += '# ASCII艺术字\n\n';
            content += '*由ArtText Studio生成*\n\n';
        }
        
        content += '```\n';
        content += this.currentText;
        content += '\n```\n';
        
        return content;
    }

    /**
     * 导出为JSON
     * @param {Object} config - 配置信息
     * @returns {string} - JSON内容
     */
    exportAsJSON(config) {
        const exportData = {
            ascii: this.currentText,
            config: config,
            metadata: {
                generator: 'ArtText Studio',
                version: '2.0.0',
                timestamp: new Date().toISOString()
            }
        };
        
        return JSON.stringify(exportData, null, 2);
    }

    /**
     * 调试日志
     * @param {string} message - 消息
     * @param {*} data - 数据
     */
    debug(message, data = null) {
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            if (data !== null) {
                console.log(`[ASCIIEngine] ${message}`, data);
            } else {
                console.log(`[ASCIIEngine] ${message}`);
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
            console.error(`[ASCIIEngine] ${message}`, error);
        } else {
            console.error(`[ASCIIEngine] ${message}`);
        }
    }
}

// 创建ASCII引擎实例
const asciiEngine = new ASCIIEngine();

// 导出引擎实例
window.ASCIIEngine = asciiEngine;

// 兼容性导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ASCIIEngine;
}
}