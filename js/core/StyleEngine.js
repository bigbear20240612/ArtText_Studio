/**
 * ArtText Studio - 风格处理引擎
 * 负责处理不同艺术字风格的渲染逻辑
 */

class StyleEngine {
    constructor(textRenderer) {
        this.renderer = textRenderer;
        this.currentStyle = 'calligraphy';
        this.styleParams = {};
        
        // 预定义风格配置
        this.styleConfigs = {
            calligraphy: {
                name: '书法风格',
                fontFamily: '楷体, KaiTi, serif',
                defaultParams: {
                    brushThickness: 3,
                    inkEffect: 50,
                    strokeVariation: true,
                    textureIntensity: 0.3
                }
            },
            cartoon: {
                name: '卡通风格',
                fontFamily: 'Comic Sans MS, cursive, sans-serif',
                defaultParams: {
                    strokeWidth: 2,
                    strokeColor: '#000000',
                    roundness: 1.2,
                    brightness: 1.1
                }
            },
            '3d': {
                name: '3D立体',
                fontFamily: 'Arial, sans-serif',
                defaultParams: {
                    depth3d: 8,
                    shadowColor: '#666666',
                    angle3d: 45,
                    perspective: true,
                    lightDirection: 45
                }
            },
            neon: {
                name: '霓虹效果',
                fontFamily: 'Arial, sans-serif',
                defaultParams: {
                    glowIntensity: 15,
                    glowColor: '#00FFFF',
                    flickerEffect: false,
                    innerGlow: true,
                    outerGlow: true
                }
            }
        };

        this.init();
    }

    init() {
        // 设置默认风格参数
        this.setStyle(this.currentStyle);
    }

    setStyle(styleName, params = {}) {
        if (!this.styleConfigs[styleName]) {
            console.warn(`未知的风格: ${styleName}`);
            return;
        }

        this.currentStyle = styleName;
        const config = this.styleConfigs[styleName];
        
        // 合并默认参数和自定义参数
        this.styleParams = Object.assign({}, config.defaultParams, params);
        
        // 更新渲染器的字体设置
        this.renderer.updateParams({
            fontFamily: config.fontFamily
        });

        console.log(`切换到风格: ${config.name}`, this.styleParams);
    }

    updateStyleParams(params) {
        Object.assign(this.styleParams, params);
    }

    async render() {
        const timer = new Utils.performance.Timer(`渲染-${this.currentStyle}`);
        timer.start();

        try {
            switch (this.currentStyle) {
                case 'calligraphy':
                    await this.renderCalligraphy();
                    break;
                case 'cartoon':
                    await this.renderCartoon();
                    break;
                case '3d':
                    await this.render3D();
                    break;
                case 'neon':
                    await this.renderNeon();
                    break;
                default:
                    this.renderer.drawBasicText();
            }
        } catch (error) {
            console.error('渲染失败:', error);
            throw error;
        } finally {
            timer.end();
        }
    }

    async renderCalligraphy() {
        const { brushThickness, inkEffect, strokeVariation, textureIntensity } = this.styleParams;
        const { text, fontSize, color } = this.renderer.params;
        
        if (!text.trim()) return;

        // 清空画布并绘制背景
        this.renderer.clear();
        this.renderer.drawBackground();

        const ctx = this.renderer.ctx;
        const { width, height } = this.renderer.params;
        const centerX = width / 2;
        const centerY = height / 2;

        // 设置书法风格的文字样式
        ctx.font = `bold ${fontSize}px ${this.styleConfigs.calligraphy.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 应用变换
        const transform = this.renderer.applyTransform();

        // 模拟毛笔效果 - 使用多层渲染
        const layers = Math.ceil(brushThickness);
        const baseColor = Utils.color.hexToRgb(color);
        
        for (let layer = 0; layer < layers; layer++) {
            const alpha = 1 - (layer / layers) * 0.3;
            const thickness = brushThickness * (1 - layer / layers * 0.2);
            
            // 添加笔画变化
            if (strokeVariation && layer === 0) {
                this.addBrushStrokeVariation(ctx, text, transform.centerX, transform.centerY, thickness);
            }
            
            // 设置颜色和透明度
            if (baseColor) {
                ctx.fillStyle = `rgba(${baseColor.r}, ${baseColor.g}, ${baseColor.b}, ${alpha})`;
            } else {
                ctx.fillStyle = color;
            }
            
            // 添加轻微偏移模拟墨水渗透
            const offsetX = (Math.random() - 0.5) * inkEffect / 50;
            const offsetY = (Math.random() - 0.5) * inkEffect / 50;
            
            ctx.fillText(text, transform.centerX + offsetX, transform.centerY + offsetY);
        }

        // 添加纸张纹理效果
        if (textureIntensity > 0) {
            this.addPaperTexture(textureIntensity);
        }

        this.renderer.restoreTransform();
    }

    addBrushStrokeVariation(ctx, text, x, y, thickness) {
        // 模拟毛笔笔画的粗细变化
        const originalLineWidth = ctx.lineWidth;
        
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = thickness;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        
        // 绘制描边来增强笔画效果
        ctx.strokeText(text, x, y);
        
        ctx.lineWidth = originalLineWidth;
    }

    addPaperTexture(intensity) {
        const { width, height } = this.renderer.params;
        const imageData = this.renderer.ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        // 添加纸张纹理噪点
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] > 0) { // 只处理非透明像素
                const noise = (Math.random() - 0.5) * intensity * 255;
                data[i] = Math.max(0, Math.min(255, data[i] + noise));
                data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
                data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
            }
        }

        this.renderer.ctx.putImageData(imageData, 0, 0);
    }

    async renderCartoon() {
        const { strokeWidth, strokeColor, roundness, brightness } = this.styleParams;
        const { text, color } = this.renderer.params;
        
        if (!text.trim()) return;

        // 清空画布并绘制背景
        this.renderer.clear();
        this.renderer.drawBackground();

        const ctx = this.renderer.ctx;
        ctx.font = `bold ${this.renderer.params.fontSize}px ${this.styleConfigs.cartoon.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 应用变换
        const transform = this.renderer.applyTransform();

        // 绘制描边（如果设置了描边宽度）
        if (strokeWidth > 0) {
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = strokeWidth * 2; // 加倍描边宽度以获得更好效果
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.strokeText(text, transform.centerX, transform.centerY);
        }

        // 应用亮度调整
        const adjustedColor = this.adjustColorBrightness(color, brightness);
        ctx.fillStyle = adjustedColor;

        // 绘制主文字
        ctx.fillText(text, transform.centerX, transform.centerY);

        // 添加卡通效果的高光
        this.addCartoonHighlight(ctx, text, transform.centerX, transform.centerY);

        this.renderer.restoreTransform();
    }

    adjustColorBrightness(color, brightness) {
        const rgb = Utils.color.hexToRgb(color);
        if (!rgb) return color;

        const adjust = (value) => Math.max(0, Math.min(255, Math.round(value * brightness)));
        
        return Utils.color.rgbToHex(
            adjust(rgb.r),
            adjust(rgb.g),
            adjust(rgb.b)
        );
    }

    addCartoonHighlight(ctx, text, x, y) {
        // 添加卡通风格的高光效果
        const originalFill = ctx.fillStyle;
        
        // 创建高光渐变
        const metrics = ctx.measureText(text);
        const gradient = ctx.createLinearGradient(
            x - metrics.width / 2, 
            y - this.renderer.params.fontSize / 2,
            x - metrics.width / 2, 
            y
        );
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.fillStyle = gradient;
        ctx.fillText(text, x, y);
        
        ctx.fillStyle = originalFill;
    }

    async render3D() {
        const { depth3d, shadowColor, angle3d, perspective, lightDirection } = this.styleParams;
        
        if (perspective) {
            this.renderPerspective3D();
        } else {
            this.renderer.draw3DText(depth3d, angle3d, shadowColor);
        }

        // 添加光照效果
        if (lightDirection !== undefined) {
            this.add3DLighting(lightDirection);
        }
    }

    renderPerspective3D() {
        const { depth3d, shadowColor, angle3d } = this.styleParams;
        const { text, fontSize, color } = this.renderer.params;
        
        if (!text.trim()) return;

        this.renderer.clear();
        this.renderer.drawBackground();

        const ctx = this.renderer.ctx;
        const { width, height } = this.renderer.params;
        
        ctx.font = `bold ${fontSize}px ${this.styleConfigs['3d'].fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const transform = this.renderer.applyTransform();
        const centerX = transform.centerX;
        const centerY = transform.centerY;

        // 计算透视效果的偏移
        const rad = Utils.math.degToRad(angle3d);
        const perspectiveScale = 0.8; // 透视缩放比例

        // 绘制3D层
        for (let i = depth3d; i >= 0; i--) {
            const depth = i / depth3d;
            const scale = 1 - depth * (1 - perspectiveScale);
            const offsetX = Math.cos(rad) * i;
            const offsetY = Math.sin(rad) * i;
            
            ctx.save();
            ctx.translate(centerX + offsetX, centerY + offsetY);
            ctx.scale(scale, scale);
            
            if (i > 0) {
                // 阴影层
                const alpha = 1 - depth;
                const rgb = Utils.color.hexToRgb(shadowColor);
                if (rgb) {
                    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha * 0.7})`;
                } else {
                    ctx.fillStyle = shadowColor;
                }
            } else {
                // 主文字层
                ctx.fillStyle = color;
            }
            
            ctx.fillText(text, 0, 0);
            ctx.restore();
        }

        this.renderer.restoreTransform();
    }

    add3DLighting(lightDirection) {
        const { width, height } = this.renderer.params;
        const ctx = this.renderer.ctx;
        
        // 创建光照渐变
        const rad = Utils.math.degToRad(lightDirection);
        const gradient = ctx.createLinearGradient(
            width / 2 - Math.cos(rad) * width / 4,
            height / 2 - Math.sin(rad) * height / 4,
            width / 2 + Math.cos(rad) * width / 4,
            height / 2 + Math.sin(rad) * height / 4
        );
        
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.1)');
        
        // 应用光照效果
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
    }

    async renderNeon() {
        const { glowIntensity, glowColor, flickerEffect, innerGlow, outerGlow } = this.styleParams;
        const { text } = this.renderer.params;
        
        if (!text.trim()) return;

        this.renderer.clear();
        this.renderer.drawBackground();

        // 应用闪烁效果
        const flickerIntensity = flickerEffect ? Math.random() * 0.3 + 0.7 : 1;
        const adjustedGlowIntensity = glowIntensity * flickerIntensity;

        // 绘制霓虹效果
        if (outerGlow) {
            this.drawNeonGlow(glowColor, adjustedGlowIntensity, 'outer');
        }
        
        if (innerGlow) {
            this.drawNeonGlow(glowColor, adjustedGlowIntensity * 0.6, 'inner');
        }

        // 绘制主文字
        this.drawNeonCore();

        // 添加管状效果
        this.addNeonTube();
    }

    drawNeonGlow(glowColor, intensity, type) {
        const ctx = this.renderer.ctx;
        const { text, fontSize, color } = this.renderer.params;
        
        ctx.font = `bold ${fontSize}px ${this.styleConfigs.neon.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const transform = this.renderer.applyTransform();
        const layers = type === 'outer' ? 8 : 4;
        
        for (let i = layers; i > 0; i--) {
            const blur = (intensity * i) / layers;
            const alpha = type === 'outer' ? (1 / (i + 1)) * 0.8 : (1 / (i + 1)) * 0.6;
            
            // 解析颜色并添加透明度
            const rgb = Utils.color.hexToRgb(glowColor);
            const glowColorRgba = rgb ? 
                `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})` : 
                glowColor;
            
            ctx.shadowBlur = blur;
            ctx.shadowColor = glowColorRgba;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
            
            ctx.fillStyle = glowColorRgba;
            ctx.fillText(text, transform.centerX, transform.centerY);
        }

        this.renderer.restoreTransform();
        this.renderer.resetShadow();
    }

    drawNeonCore() {
        const { text, color } = this.renderer.params;
        const ctx = this.renderer.ctx;
        
        const transform = this.renderer.applyTransform();
        
        // 使用原色或更亮的版本作为核心颜色
        const coreColor = Utils.color.adjustBrightness(color, 20);
        ctx.fillStyle = coreColor;
        ctx.fillText(text, transform.centerX, transform.centerY);
        
        this.renderer.restoreTransform();
    }

    addNeonTube() {
        const { text, fontSize } = this.renderer.params;
        const { glowColor } = this.styleParams;
        const ctx = this.renderer.ctx;
        
        const transform = this.renderer.applyTransform();
        
        // 绘制管状轮廓
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        // 添加轻微的发光描边
        ctx.shadowBlur = 3;
        ctx.shadowColor = glowColor;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        
        ctx.strokeText(text, transform.centerX, transform.centerY);
        
        this.renderer.restoreTransform();
        this.renderer.resetShadow();
    }

    // 获取当前风格的参数配置
    getStyleConfig(styleName = null) {
        const style = styleName || this.currentStyle;
        return this.styleConfigs[style] || null;
    }

    // 获取所有可用风格列表
    getAvailableStyles() {
        return Object.keys(this.styleConfigs).map(key => ({
            key,
            name: this.styleConfigs[key].name,
            defaultParams: this.styleConfigs[key].defaultParams
        }));
    }

    // 重置风格参数为默认值
    resetStyleParams() {
        const config = this.styleConfigs[this.currentStyle];
        if (config) {
            this.styleParams = Object.assign({}, config.defaultParams);
        }
    }

    // 导出风格配置
    exportStyleConfig() {
        return {
            style: this.currentStyle,
            params: Utils.deepClone(this.styleParams),
            rendererParams: {
                text: this.renderer.params.text,
                fontSize: this.renderer.params.fontSize,
                color: this.renderer.params.color,
                backgroundColor: this.renderer.params.backgroundColor,
                backgroundType: this.renderer.params.backgroundType
            }
        };
    }

    // 导入风格配置
    importStyleConfig(config) {
        if (config.style && this.styleConfigs[config.style]) {
            this.setStyle(config.style, config.params || {});
            
            if (config.rendererParams) {
                this.renderer.updateParams(config.rendererParams);
            }
            
            return true;
        }
        return false;
    }

    // 预览风格效果（不实际渲染）
    previewStyle(styleName, params = {}) {
        const config = this.styleConfigs[styleName];
        if (!config) return null;
        
        return {
            name: config.name,
            fontFamily: config.fontFamily,
            previewParams: Object.assign({}, config.defaultParams, params)
        };
    }
}

// 导出到全局作用域
window.StyleEngine = StyleEngine;