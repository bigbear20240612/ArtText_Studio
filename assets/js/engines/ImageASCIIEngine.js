/**
 * ArtText Studio 3.0 - 图片转ASCII引擎
 * 将图片转换为ASCII字符艺术
 */

class ImageASCIIEngine {
    constructor() {
        this.name = '图片转ASCII';
        this.version = '1.0.0';
        this.isActive = false;
        
        // 引擎状态
        this.state = {
            image: null,
            outputWidth: 80,
            outputHeight: 60,
            charset: 'standard', // standard, extended, blocks, custom
            invert: false,
            brightness: 0,
            contrast: 0,
            threshold: 128,
            colorMode: 'grayscale', // grayscale, color, ansi
            backgroundColor: 'transparent',
            textColor: '#00ff00',
            fontSize: 8,
            lineHeight: 1.0
        };
        
        // 字符集配置
        this.charsets = {
            standard: ' .:-=+*#%@',
            extended: ' ░▒▓█',
            blocks: ' ▁▂▃▄▅▆▇█',
            minimal: ' .:oO@',
            custom: ' .:-=+*#%@'
        };
        
        // 渲染元素
        this.canvas = null;
        this.ctx = null;
        this.outputElement = null;
        this.previewImage = null;
        
        console.log('ImageASCIIEngine: 图片转ASCII引擎初始化');
    }
    
    /**
     * 初始化引擎
     */
    async init() {
        // 创建处理用的canvas
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        
        console.log('ImageASCIIEngine: 引擎初始化完成');
        return true;
    }
    
    /**
     * 激活引擎
     */
    async activate() {
        this.isActive = true;
        
        // 初始化UI
        this.initUI();
        
        // 渲染初始状态
        this.render();
        
        console.log('ImageASCIIEngine: 引擎已激活');
        return true;
    }
    
    /**
     * 停用引擎
     */
    async deactivate() {
        this.isActive = false;
        console.log('ImageASCIIEngine: 引擎已停用');
        return true;
    }
    
    /**
     * 处理数据
     */
    async process(data) {
        Object.assign(this.state, data);
        
        if (this.state.image) {
            this.processImage();
        }
        
        return {
            success: true,
            result: this.state
        };
    }
    
    /**
     * 初始化UI
     */
    initUI() {
        this.initImageUploader();
        this.initControls();
        this.initOutputArea();
    }
    
    /**
     * 初始化图片上传
     */
    initImageUploader() {
        // 文件上传控件
        const uploader = document.getElementById('image-uploader');
        if (uploader) {
            uploader.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file && file.type.startsWith('image/')) {
                    this.loadImage(file);
                }
            });
        }
        
        // 拖拽区域
        const dropZone = document.getElementById('image-drop-zone');
        if (dropZone) {
            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('drag-over');
            });
            
            dropZone.addEventListener('dragleave', () => {
                dropZone.classList.remove('drag-over');
            });
            
            dropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropZone.classList.remove('drag-over');
                
                const file = e.dataTransfer.files[0];
                if (file && file.type.startsWith('image/')) {
                    this.loadImage(file);
                }
            });
        }
        
        // 预览图片元素
        this.previewImage = document.getElementById('image-preview');
        if (!this.previewImage) {
            this.previewImage = document.createElement('img');
            this.previewImage.id = 'image-preview';
            this.previewImage.style.maxWidth = '100%';
            this.previewImage.style.maxHeight = '300px';
            this.previewImage.style.objectFit = 'contain';
            this.previewImage.style.border = '1px solid var(--current-border)';
            this.previewImage.style.borderRadius = 'var(--radius-lg)';
        }
    }
    
    /**
     * 初始化控制面板
     */
    initControls() {
        // 输出宽度
        this.initRangeControl('image-width', this.state.outputWidth, 20, 200, (value) => {
            this.updateOutputWidth(parseInt(value));
        });
        
        // 输出高度
        this.initRangeControl('image-height', this.state.outputHeight, 15, 150, (value) => {
            this.updateOutputHeight(parseInt(value));
        });
        
        // 字符集选择
        this.initSelectControl('image-charset', this.state.charset, (value) => {
            this.updateCharset(value);
        });
        
        // 反转
        this.initCheckboxControl('image-invert', this.state.invert, (checked) => {
            this.updateInvert(checked);
        });
        
        // 亮度
        this.initRangeControl('image-brightness', this.state.brightness, -100, 100, (value) => {
            this.updateBrightness(parseInt(value));
        });
        
        // 对比度
        this.initRangeControl('image-contrast', this.state.contrast, -100, 100, (value) => {
            this.updateContrast(parseInt(value));
        });
        
        // 字体大小
        this.initRangeControl('image-font-size', this.state.fontSize, 4, 20, (value) => {
            this.updateFontSize(parseInt(value));
        });
        
        // 文本颜色
        const colorInput = document.getElementById('image-text-color');
        if (colorInput) {
            colorInput.value = this.state.textColor;
            colorInput.addEventListener('input', (e) => {
                this.updateTextColor(e.target.value);
            });
        }
    }
    
    /**
     * 初始化输出区域
     */
    initOutputArea() {
        this.outputElement = document.getElementById('image-ascii-output');
        if (this.outputElement) {
            this.outputElement.style.fontFamily = 'JetBrains Mono, Consolas, Monaco, Courier New, monospace';
            this.outputElement.style.lineHeight = this.state.lineHeight;
            this.outputElement.style.whiteSpace = 'pre';
            this.outputElement.style.fontSize = `${this.state.fontSize}px`;
            this.outputElement.style.background = 'var(--image-background)';
            this.outputElement.style.color = this.state.textColor;
            this.outputElement.style.padding = '20px';
            this.outputElement.style.borderRadius = 'var(--radius-lg)';
            this.outputElement.style.border = '1px solid var(--image-border)';
            this.outputElement.style.overflow = 'auto';
            this.outputElement.style.maxHeight = '500px';
        }
    }
    
    /**
     * 范围控制初始化辅助函数
     */
    initRangeControl(id, value, min, max, callback) {
        const control = document.getElementById(id);
        if (control) {
            control.value = value;
            control.min = min;
            control.max = max;
            
            const updateValue = () => {
                callback(control.value);
                // 更新显示值
                const display = document.getElementById(id + '-value');
                if (display) {
                    display.textContent = control.value;
                }
            };
            
            control.addEventListener('input', updateValue);
            updateValue(); // 初始化显示
        }
    }
    
    /**
     * 选择控制初始化辅助函数
     */
    initSelectControl(id, value, callback) {
        const control = document.getElementById(id);
        if (control) {
            control.value = value;
            control.addEventListener('change', (e) => {
                callback(e.target.value);
            });
        }
    }
    
    /**
     * 复选框控制初始化辅助函数
     */
    initCheckboxControl(id, checked, callback) {
        const control = document.getElementById(id);
        if (control) {
            control.checked = checked;
            control.addEventListener('change', (e) => {
                callback(e.target.checked);
            });
        }
    }
    
    /**
     * 加载图片
     */
    loadImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.state.image = img;
                
                // 显示预览
                if (this.previewImage) {
                    this.previewImage.src = e.target.result;
                    
                    // 将预览图片添加到界面
                    const previewContainer = document.getElementById('image-preview-container');
                    if (previewContainer) {
                        previewContainer.innerHTML = '';
                        previewContainer.appendChild(this.previewImage);
                    }
                }
                
                // 处理图片
                this.processImage();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
    
    /**
     * 处理图片转ASCII
     */
    processImage() {
        if (!this.state.image) return;
        
        const img = this.state.image;
        
        // 设置canvas尺寸
        this.canvas.width = this.state.outputWidth;
        this.canvas.height = this.state.outputHeight;
        
        // 绘制缩放后的图片
        this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
        
        // 获取图像数据
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        
        // 应用图像处理效果
        this.applyImageEffects(imageData);
        
        // 转换为ASCII
        const asciiArt = this.convertToASCII(imageData);
        
        // 显示结果
        this.displayASCII(asciiArt);
    }
    
    /**
     * 应用图像效果
     */
    applyImageEffects(imageData) {
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];
            
            // 应用亮度
            if (this.state.brightness !== 0) {
                r = Math.max(0, Math.min(255, r + this.state.brightness));
                g = Math.max(0, Math.min(255, g + this.state.brightness));
                b = Math.max(0, Math.min(255, b + this.state.brightness));
            }
            
            // 应用对比度
            if (this.state.contrast !== 0) {
                const factor = (259 * (this.state.contrast + 255)) / (255 * (259 - this.state.contrast));
                r = Math.max(0, Math.min(255, factor * (r - 128) + 128));
                g = Math.max(0, Math.min(255, factor * (g - 128) + 128));
                b = Math.max(0, Math.min(255, factor * (b - 128) + 128));
            }
            
            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
        }
    }
    
    /**
     * 转换为ASCII
     */
    convertToASCII(imageData) {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        const charset = this.charsets[this.state.charset];
        
        let ascii = '';
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const r = data[index];
                const g = data[index + 1];
                const b = data[index + 2];
                
                // 计算亮度（灰度值）
                let luminance = 0.299 * r + 0.587 * g + 0.114 * b;
                
                // 反转颜色
                if (this.state.invert) {
                    luminance = 255 - luminance;
                }
                
                // 映射到字符
                const charIndex = Math.floor((luminance / 255) * (charset.length - 1));
                ascii += charset[charIndex];
            }
            ascii += '\n';
        }
        
        return ascii;
    }
    
    /**
     * 显示ASCII艺术
     */
    displayASCII(ascii) {
        if (this.outputElement) {
            this.outputElement.textContent = ascii;
            this.outputElement.style.fontSize = `${this.state.fontSize}px`;
            this.outputElement.style.color = this.state.textColor;
        }
    }
    
    /**
     * 更新函数
     */
    updateOutputWidth(width) {
        this.state.outputWidth = width;
        if (this.state.image) {
            this.processImage();
        }
    }
    
    updateOutputHeight(height) {
        this.state.outputHeight = height;
        if (this.state.image) {
            this.processImage();
        }
    }
    
    updateCharset(charset) {
        this.state.charset = charset;
        if (this.state.image) {
            this.processImage();
        }
    }
    
    updateInvert(invert) {
        this.state.invert = invert;
        if (this.state.image) {
            this.processImage();
        }
    }
    
    updateBrightness(brightness) {
        this.state.brightness = brightness;
        if (this.state.image) {
            this.processImage();
        }
    }
    
    updateContrast(contrast) {
        this.state.contrast = contrast;
        if (this.state.image) {
            this.processImage();
        }
    }
    
    updateFontSize(fontSize) {
        this.state.fontSize = fontSize;
        if (this.outputElement) {
            this.outputElement.style.fontSize = `${fontSize}px`;
        }
    }
    
    updateTextColor(color) {
        this.state.textColor = color;
        if (this.outputElement) {
            this.outputElement.style.color = color;
        }
    }
    
    /**
     * 渲染
     */
    render() {
        if (!this.state.image) {
            this.renderPlaceholder();
        }
    }
    
    /**
     * 渲染占位符
     */
    renderPlaceholder() {
        if (this.outputElement) {
            this.outputElement.innerHTML = `
                <div style="text-align: center; padding: 40px; color: var(--image-text-secondary);">
                    <div style="font-size: 48px; margin-bottom: 16px;">🖼️</div>
                    <div style="font-size: 18px; margin-bottom: 8px;">上传图片开始转换</div>
                    <div style="font-size: 14px;">支持 JPG、PNG、GIF、WebP 格式</div>
                    <div style="font-size: 12px; margin-top: 8px;">拖拽图片到此区域或点击上传按钮</div>
                </div>
            `;
        }
    }
    
    /**
     * 导出ASCII艺术
     */
    exportASCII() {
        if (!this.outputElement || !this.outputElement.textContent) {
            return null;
        }
        
        return {
            type: 'text',
            content: this.outputElement.textContent,
            settings: { ...this.state }
        };
    }
    
    /**
     * 获取当前状态
     */
    getState() {
        return {
            ...this.state,
            isActive: this.isActive
        };
    }
    
    /**
     * 设置状态
     */
    setState(state) {
        Object.assign(this.state, state);
        if (this.state.image) {
            this.processImage();
        }
    }
    
    /**
     * 销毁引擎
     */
    destroy() {
        if (this.canvas) {
            this.canvas = null;
            this.ctx = null;
        }
        
        this.outputElement = null;
        this.previewImage = null;
        
        console.log('ImageASCIIEngine: 引擎已销毁');
    }
}

// 导出引擎类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ImageASCIIEngine;
} else {
    window.ImageASCIIEngine = ImageASCIIEngine;
}