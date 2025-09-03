/**
 * ArtText Studio - 文字渲染引擎
 * 负责在Canvas上渲染各种风格的艺术字
 */

class TextRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = window.devicePixelRatio || 1;
        
        // 渲染参数
        this.params = {
            text: '艺术字',
            fontSize: 48,
            fontFamily: 'Arial',
            color: '#333333',
            backgroundColor: 'transparent',
            backgroundType: 'transparent', // transparent, solid, gradient
            
            // Canvas设置
            width: 600,
            height: 200,
            quality: 2, // 渲染质量倍数
            
            // 通用效果参数
            shadowBlur: 0,
            shadowColor: 'rgba(0,0,0,0.3)',
            shadowOffsetX: 2,
            shadowOffsetY: 2,
            
            // 变换参数
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            skewX: 0,
            skewY: 0
        };
        
        this.init();
    }

    init() {
        this.setupCanvas();
        this.loadFonts();
    }

    setupCanvas() {
        // 设置高DPI显示
        const rect = this.canvas.getBoundingClientRect();
        const scale = this.dpr * this.params.quality;
        
        this.canvas.width = this.params.width * scale;
        this.canvas.height = this.params.height * scale;
        this.canvas.style.width = this.params.width + 'px';
        this.canvas.style.height = this.params.height + 'px';
        
        this.ctx.scale(scale, scale);
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
    }

    async loadFonts() {
        // 预加载字体
        const fonts = [
            'Arial',
            'serif',
            'monospace',
            'cursive',
            'fantasy'
        ];

        for (const font of fonts) {
            try {
                await document.fonts.load(`16px ${font}`);
            } catch (error) {
                console.warn(`字体加载失败: ${font}`, error);
            }
        }
    }

    updateParams(newParams) {
        Object.assign(this.params, newParams);
        
        // 如果尺寸改变，重新设置canvas
        if (newParams.width || newParams.height || newParams.quality) {
            this.setupCanvas();
        }
    }

    clear() {
        this.ctx.clearRect(0, 0, this.params.width, this.params.height);
    }

    drawBackground() {
        const { width, height, backgroundColor, backgroundType } = this.params;
        
        if (backgroundType === 'transparent') {
            // 绘制透明背景的棋盘格
            this.drawTransparencyGrid();
            return;
        }

        if (backgroundType === 'solid') {
            this.ctx.fillStyle = backgroundColor;
            this.ctx.fillRect(0, 0, width, height);
        } else if (backgroundType === 'gradient') {
            this.drawGradientBackground();
        }
    }

    drawTransparencyGrid() {
        const { width, height } = this.params;
        const gridSize = 10;
        
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fillRect(0, 0, width, height);
        
        this.ctx.fillStyle = '#F0F0F0';
        for (let x = 0; x < width; x += gridSize) {
            for (let y = 0; y < height; y += gridSize) {
                if (Math.floor(x / gridSize) % 2 !== Math.floor(y / gridSize) % 2) {
                    this.ctx.fillRect(x, y, gridSize, gridSize);
                }
            }
        }
    }

    drawGradientBackground() {
        const { width, height, color } = this.params;
        const gradient = this.ctx.createLinearGradient(0, 0, width, height);
        
        // 基于文字颜色生成渐变
        const rgb = Utils.color.hexToRgb(color);
        if (rgb) {
            const lightColor = Utils.color.rgbToHex(
                Math.min(255, rgb.r + 100),
                Math.min(255, rgb.g + 100),
                Math.min(255, rgb.b + 100)
            );
            gradient.addColorStop(0, lightColor);
            gradient.addColorStop(1, color);
        } else {
            gradient.addColorStop(0, '#FFFFFF');
            gradient.addColorStop(1, '#F0F0F0');
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, width, height);
    }

    setupTextStyle() {
        const { fontSize, fontFamily, color } = this.params;
        
        this.ctx.font = `${fontSize}px ${fontFamily}`;
        this.ctx.fillStyle = color;
        this.ctx.strokeStyle = color;
    }

    setupShadow() {
        const { shadowBlur, shadowColor, shadowOffsetX, shadowOffsetY } = this.params;
        
        this.ctx.shadowBlur = shadowBlur;
        this.ctx.shadowColor = shadowColor;
        this.ctx.shadowOffsetX = shadowOffsetX;
        this.ctx.shadowOffsetY = shadowOffsetY;
    }

    resetShadow() {
        this.ctx.shadowBlur = 0;
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
    }

    applyTransform() {
        const { width, height, rotation, scaleX, scaleY, skewX, skewY } = this.params;
        const centerX = width / 2;
        const centerY = height / 2;

        this.ctx.save();
        this.ctx.translate(centerX, centerY);
        
        if (rotation) {
            this.ctx.rotate(Utils.math.degToRad(rotation));
        }
        
        if (scaleX !== 1 || scaleY !== 1) {
            this.ctx.scale(scaleX, scaleY);
        }
        
        if (skewX || skewY) {
            this.ctx.transform(1, Utils.math.degToRad(skewY), Utils.math.degToRad(skewX), 1, 0, 0);
        }
        
        return { centerX: 0, centerY: 0 }; // 变换后的中心点
    }

    restoreTransform() {
        this.ctx.restore();
    }

    measureText(text = null) {
        const textToMeasure = text || this.params.text;
        this.setupTextStyle();
        
        const metrics = this.ctx.measureText(textToMeasure);
        return {
            width: metrics.width,
            height: metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent,
            ascent: metrics.actualBoundingBoxAscent,
            descent: metrics.actualBoundingBoxDescent
        };
    }

    // 基础文字渲染
    drawBasicText() {
        const { text, width, height } = this.params;
        if (!text.trim()) return;

        this.clear();
        this.drawBackground();
        this.setupTextStyle();
        this.setupShadow();
        
        const { centerX, centerY } = this.applyTransform();
        this.ctx.fillText(text, centerX, centerY);
        this.restoreTransform();
        this.resetShadow();
    }

    // 描边文字渲染
    drawStrokedText(strokeWidth = 2, strokeColor = '#000000') {
        const { text } = this.params;
        if (!text.trim()) return;

        this.clear();
        this.drawBackground();
        this.setupTextStyle();
        
        const { centerX, centerY } = this.applyTransform();
        
        // 绘制描边
        this.ctx.strokeStyle = strokeColor;
        this.ctx.lineWidth = strokeWidth;
        this.ctx.lineJoin = 'round';
        this.ctx.lineCap = 'round';
        this.ctx.strokeText(text, centerX, centerY);
        
        // 绘制填充
        this.ctx.fillText(text, centerX, centerY);
        
        this.restoreTransform();
    }

    // 多重阴影效果
    drawMultipleShadow(shadows) {
        const { text } = this.params;
        if (!text.trim()) return;

        this.clear();
        this.drawBackground();
        this.setupTextStyle();
        
        const { centerX, centerY } = this.applyTransform();
        
        // 绘制多个阴影
        shadows.forEach(shadow => {
            this.ctx.shadowBlur = shadow.blur || 0;
            this.ctx.shadowColor = shadow.color || 'rgba(0,0,0,0.3)';
            this.ctx.shadowOffsetX = shadow.offsetX || 2;
            this.ctx.shadowOffsetY = shadow.offsetY || 2;
            
            this.ctx.fillText(text, centerX, centerY);
        });
        
        // 绘制主文字
        this.resetShadow();
        this.ctx.fillText(text, centerX, centerY);
        
        this.restoreTransform();
    }

    // 渐变文字
    drawGradientText(gradientStops) {
        const { text } = this.params;
        if (!text.trim()) return;

        this.clear();
        this.drawBackground();
        this.setupTextStyle();
        
        const metrics = this.measureText();
        const { centerX, centerY } = this.applyTransform();
        
        // 创建渐变
        const gradient = this.ctx.createLinearGradient(
            centerX - metrics.width / 2,
            centerY - metrics.height / 2,
            centerX + metrics.width / 2,
            centerY + metrics.height / 2
        );
        
        gradientStops.forEach((stop, index) => {
            gradient.addColorStop(index / (gradientStops.length - 1), stop);
        });
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillText(text, centerX, centerY);
        
        this.restoreTransform();
    }

    // 发光效果
    drawGlowText(glowColor, intensity = 15) {
        const { text } = this.params;
        if (!text.trim()) return;

        this.clear();
        this.drawBackground();
        this.setupTextStyle();
        
        const { centerX, centerY } = this.applyTransform();
        
        // 创建发光效果
        const layers = 5;
        for (let i = layers; i > 0; i--) {
            const blur = (intensity * i) / layers;
            const alpha = 1 / (i + 1);
            
            this.ctx.shadowBlur = blur;
            this.ctx.shadowColor = glowColor.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
            this.ctx.shadowOffsetX = 0;
            this.ctx.shadowOffsetY = 0;
            
            this.ctx.fillText(text, centerX, centerY);
        }
        
        // 绘制主文字
        this.resetShadow();
        this.ctx.fillText(text, centerX, centerY);
        
        this.restoreTransform();
    }

    // 3D立体效果
    draw3DText(depth = 8, angle = 45, shadowColor = '#666666') {
        const { text } = this.params;
        if (!text.trim()) return;

        this.clear();
        this.drawBackground();
        this.setupTextStyle();
        
        const { centerX, centerY } = this.applyTransform();
        const rad = Utils.math.degToRad(angle);
        const offsetX = Math.cos(rad) * depth / depth;
        const offsetY = Math.sin(rad) * depth / depth;
        
        // 绘制立体层
        this.ctx.fillStyle = shadowColor;
        for (let i = depth; i > 0; i--) {
            this.ctx.fillText(
                text, 
                centerX + offsetX * i, 
                centerY + offsetY * i
            );
        }
        
        // 绘制主文字
        this.ctx.fillStyle = this.params.color;
        this.ctx.fillText(text, centerX, centerY);
        
        this.restoreTransform();
    }

    // 导出Canvas为图片
    exportAs(format = 'png', quality = 0.9) {
        return new Promise((resolve, reject) => {
            try {
                if (format === 'png') {
                    const dataURL = this.canvas.toDataURL('image/png');
                    resolve(dataURL);
                } else if (format === 'jpeg') {
                    const dataURL = this.canvas.toDataURL('image/jpeg', quality);
                    resolve(dataURL);
                } else if (format === 'webp') {
                    const dataURL = this.canvas.toDataURL('image/webp', quality);
                    resolve(dataURL);
                } else {
                    reject(new Error('不支持的导出格式'));
                }
            } catch (error) {
                reject(error);
            }
        });
    }

    // 导出为Blob
    exportAsBlob(format = 'png', quality = 0.9) {
        return new Promise((resolve, reject) => {
            try {
                this.canvas.toBlob((blob) => {
                    if (blob) {
                        resolve(blob);
                    } else {
                        reject(new Error('导出失败'));
                    }
                }, `image/${format}`, quality);
            } catch (error) {
                reject(error);
            }
        });
    }

    // 复制到剪贴板
    async copyToClipboard() {
        try {
            const blob = await this.exportAsBlob('png');
            await navigator.clipboard.write([
                new ClipboardItem({
                    'image/png': blob
                })
            ]);
            return true;
        } catch (error) {
            console.error('复制到剪贴板失败:', error);
            return false;
        }
    }

    // 获取图像数据用于分析
    getImageData() {
        return this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    }

    // 性能优化：判断是否需要重新渲染
    shouldRerender(newParams) {
        const criticalParams = [
            'text', 'fontSize', 'fontFamily', 'color', 
            'backgroundColor', 'backgroundType', 'width', 'height'
        ];
        
        return criticalParams.some(param => this.params[param] !== newParams[param]);
    }

    // 渲染统计信息
    getRenderInfo() {
        const metrics = this.measureText();
        return {
            canvasSize: `${this.params.width}x${this.params.height}`,
            textMetrics: metrics,
            dpr: this.dpr,
            quality: this.params.quality,
            actualCanvasSize: `${this.canvas.width}x${this.canvas.height}`
        };
    }

    // 销毁渲染器
    destroy() {
        this.clear();
        this.ctx = null;
        this.canvas = null;
    }
}

// 导出到全局作用域
window.TextRenderer = TextRenderer;