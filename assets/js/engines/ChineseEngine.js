/**
 * ArtText Studio 3.0 - 中文艺术字引擎
 * 生成中国传统书法风格的艺术字效果
 */

class ChineseEngine {
    constructor() {
        this.name = '中文艺术字';
        this.version = '1.0.0';
        this.isActive = false;
        this.canvas = null;
        this.ctx = null;
        
        // 默认配置
        this.config = {
            text: '艺术字工坊',
            fontSize: 64,
            fontFamily: 'KaiTi, STKaiti, serif', // 楷体
            style: 'calligraphy', // calligraphy, seal, cursive
            color: '#8B4513',
            strokeColor: '#654321',
            strokeWidth: 3,
            shadowColor: '#CD853F',
            shadowBlur: 15,
            shadowOffsetX: 5,
            shadowOffsetY: 5,
            backgroundPattern: 'paper', // paper, silk, bamboo
            sealStyle: 'red', // red, black, blue
            brushEffect: true,
            verticalText: false
        };
        
        // 书法样式配置
        this.calligraphyStyles = {
            calligraphy: {
                name: '书法体',
                fontFamily: 'KaiTi, STKaiti, serif',
                strokeWidth: 2,
                shadowBlur: 10
            },
            seal: {
                name: '篆书体',
                fontFamily: 'SimSun, serif',
                strokeWidth: 4,
                shadowBlur: 8
            },
            cursive: {
                name: '草书体',
                fontFamily: 'STXingkai, KaiTi, serif',
                strokeWidth: 1,
                shadowBlur: 12
            }
        };
        
        console.log('ChineseEngine: 中文艺术字引擎初始化');
    }
    
    /**
     * 初始化引擎
     */
    async init() {
        // 创建Canvas元素
        this.canvas = document.createElement('canvas');
        this.canvas.width = 800;
        this.canvas.height = 600;
        this.canvas.style.maxWidth = '100%';
        this.canvas.style.height = 'auto';
        this.canvas.style.border = '1px solid var(--current-border)';
        this.canvas.style.borderRadius = 'var(--radius-lg)';
        this.canvas.style.background = 'var(--current-surface)';
        
        this.ctx = this.canvas.getContext('2d');
        
        console.log('ChineseEngine: 引擎初始化完成');
        return true;
    }
    
    /**
     * 激活引擎
     */
    async activate() {
        this.isActive = true;
        
        // 将Canvas添加到预览区域
        const previewContainer = document.getElementById('chinese-preview');
        if (previewContainer) {
            previewContainer.innerHTML = '';
            previewContainer.appendChild(this.canvas);
        }
        
        // 设置控制面板事件
        this.setupControls();
        
        // 初始渲染
        this.render();
        
        console.log('ChineseEngine: 引擎已激活');
        return true;
    }
    
    /**
     * 停用引擎
     */
    async deactivate() {
        this.isActive = false;
        console.log('ChineseEngine: 引擎已停用');
        return true;
    }
    
    /**
     * 处理数据
     */
    async process(data) {
        if (data.text !== undefined) {
            this.config.text = data.text;
        }
        
        Object.assign(this.config, data);
        this.render();
        
        return {
            success: true,
            result: this.config
        };
    }
    
    /**
     * 设置控制面板
     */
    setupControls() {
        // 文本输入
        const textInput = document.getElementById('chinese-text');
        if (textInput) {
            textInput.value = this.config.text;
            textInput.addEventListener('input', (e) => {
                this.config.text = e.target.value || '艺术字工坊';
                this.render();
            });
        }
        
        // 字体大小
        const fontSizeInput = document.getElementById('chinese-font-size');
        const fontSizeValue = document.getElementById('chinese-font-size-value');
        if (fontSizeInput) {
            fontSizeInput.value = this.config.fontSize;
            if (fontSizeValue) fontSizeValue.textContent = this.config.fontSize;
            
            fontSizeInput.addEventListener('input', (e) => {
                this.config.fontSize = parseInt(e.target.value);
                if (fontSizeValue) fontSizeValue.textContent = this.config.fontSize;
                this.render();
            });
        }
        
        // 书法样式选择
        const styleSelect = document.getElementById('chinese-style');
        if (styleSelect) {
            styleSelect.value = this.config.style;
            styleSelect.addEventListener('change', (e) => {
                this.config.style = e.target.value;
                this.updateStyleSettings();
                this.render();
            });
        }
        
        // 颜色选择
        const colorInput = document.getElementById('chinese-color');
        if (colorInput) {
            colorInput.value = this.config.color;
            colorInput.addEventListener('input', (e) => {
                this.config.color = e.target.value;
                this.render();
            });
        }
        
        // 描边颜色
        const strokeColorInput = document.getElementById('chinese-stroke-color');
        if (strokeColorInput) {
            strokeColorInput.value = this.config.strokeColor;
            strokeColorInput.addEventListener('input', (e) => {
                this.config.strokeColor = e.target.value;
                this.render();
            });
        }
        
        // 垂直文本切换
        const verticalToggle = document.getElementById('chinese-vertical');
        if (verticalToggle) {
            verticalToggle.checked = this.config.verticalText;
            verticalToggle.addEventListener('change', (e) => {
                this.config.verticalText = e.target.checked;
                this.render();
            });
        }
        
        // 毛笔效果切换
        const brushToggle = document.getElementById('chinese-brush');
        if (brushToggle) {
            brushToggle.checked = this.config.brushEffect;
            brushToggle.addEventListener('change', (e) => {
                this.config.brushEffect = e.target.checked;
                this.render();
            });
        }
    }
    
    /**
     * 更新样式设置
     */
    updateStyleSettings() {
        const style = this.calligraphyStyles[this.config.style];
        if (style) {
            this.config.fontFamily = style.fontFamily;
            this.config.strokeWidth = style.strokeWidth;
            this.config.shadowBlur = style.shadowBlur;
        }
    }
    
    /**
     * 渲染艺术字
     */
    render() {
        if (!this.canvas || !this.ctx || !this.isActive) return;
        
        const ctx = this.ctx;
        const canvas = this.canvas;
        
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 绘制背景纹理
        this.renderBackground();
        
        // 设置字体
        ctx.font = `${this.config.fontSize}px ${this.config.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        if (this.config.verticalText) {
            this.renderVerticalText();
        } else {
            this.renderHorizontalText();
        }
        
        // 添加印章效果（可选）
        if (this.config.style === 'seal') {
            this.renderSeal();
        }
    }
    
    /**
     * 渲染背景纹理
     */
    renderBackground() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        
        if (this.config.backgroundPattern === 'paper') {
            // 宣纸纹理
            const gradient = ctx.createRadialGradient(
                canvas.width/2, canvas.height/2, 0,
                canvas.width/2, canvas.height/2, Math.max(canvas.width, canvas.height)/2
            );
            gradient.addColorStop(0, '#FDF5E6');
            gradient.addColorStop(1, '#F5E6D3');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // 添加纸张纹理
            ctx.globalCompositeOperation = 'multiply';
            for (let i = 0; i < 200; i++) {
                ctx.fillStyle = `rgba(139, 69, 19, ${Math.random() * 0.03})`;
                ctx.fillRect(
                    Math.random() * canvas.width,
                    Math.random() * canvas.height,
                    Math.random() * 3,
                    Math.random() * 3
                );
            }
            ctx.globalCompositeOperation = 'source-over';
        }
    }
    
    /**
     * 渲染横向文本
     */
    renderHorizontalText() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        const x = canvas.width / 2;
        const y = canvas.height / 2;
        
        // 设置阴影
        ctx.shadowColor = this.config.shadowColor;
        ctx.shadowBlur = this.config.shadowBlur;
        ctx.shadowOffsetX = this.config.shadowOffsetX;
        ctx.shadowOffsetY = this.config.shadowOffsetY;
        
        // 绘制描边
        if (this.config.strokeWidth > 0) {
            ctx.strokeStyle = this.config.strokeColor;
            ctx.lineWidth = this.config.strokeWidth;
            ctx.strokeText(this.config.text, x, y);
        }
        
        // 绘制填充文本
        ctx.fillStyle = this.config.color;
        ctx.fillText(this.config.text, x, y);
        
        // 毛笔效果
        if (this.config.brushEffect) {
            this.addBrushEffect(x, y);
        }
        
        // 清除阴影
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    }
    
    /**
     * 渲染竖向文本
     */
    renderVerticalText() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        const characters = this.config.text.split('');
        const charHeight = this.config.fontSize * 1.2;
        const totalHeight = characters.length * charHeight;
        const startY = (canvas.height - totalHeight) / 2;
        const x = canvas.width / 2;
        
        // 设置阴影
        ctx.shadowColor = this.config.shadowColor;
        ctx.shadowBlur = this.config.shadowBlur;
        ctx.shadowOffsetX = this.config.shadowOffsetX;
        ctx.shadowOffsetY = this.config.shadowOffsetY;
        
        characters.forEach((char, index) => {
            const y = startY + (index + 0.5) * charHeight;
            
            // 绘制描边
            if (this.config.strokeWidth > 0) {
                ctx.strokeStyle = this.config.strokeColor;
                ctx.lineWidth = this.config.strokeWidth;
                ctx.strokeText(char, x, y);
            }
            
            // 绘制填充文本
            ctx.fillStyle = this.config.color;
            ctx.fillText(char, x, y);
            
            // 毛笔效果
            if (this.config.brushEffect) {
                this.addBrushEffect(x, y, char);
            }
        });
        
        // 清除阴影
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    }
    
    /**
     * 添加毛笔效果
     */
    addBrushEffect(x, y, char = null) {
        const ctx = this.ctx;
        
        // 添加墨滴效果
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        
        for (let i = 0; i < 3; i++) {
            const offsetX = (Math.random() - 0.5) * this.config.fontSize * 0.1;
            const offsetY = (Math.random() - 0.5) * this.config.fontSize * 0.1;
            const radius = Math.random() * 2 + 1;
            
            ctx.fillStyle = `rgba(139, 69, 19, ${Math.random() * 0.3})`;
            ctx.beginPath();
            ctx.arc(x + offsetX, y + offsetY, radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
    
    /**
     * 渲染印章
     */
    renderSeal() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        const sealSize = 80;
        const sealX = canvas.width - sealSize - 20;
        const sealY = canvas.height - sealSize - 20;
        
        ctx.save();
        
        // 绘制印章背景
        ctx.fillStyle = this.config.sealStyle === 'red' ? '#CC0000' : '#000000';
        ctx.beginPath();
        ctx.arc(sealX + sealSize/2, sealY + sealSize/2, sealSize/2, 0, Math.PI * 2);
        ctx.fill();
        
        // 绘制印章文字
        ctx.fillStyle = this.config.sealStyle === 'red' ? '#FFFFFF' : '#FFFFFF';
        ctx.font = `${sealSize * 0.3}px STXingkai, KaiTi, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('工', sealX + sealSize/2, sealY + sealSize/2 - 10);
        ctx.fillText('坊', sealX + sealSize/2, sealY + sealSize/2 + 15);
        
        ctx.restore();
    }
    
    /**
     * 获取当前状态
     */
    getState() {
        return {
            config: { ...this.config },
            isActive: this.isActive
        };
    }
    
    /**
     * 设置状态
     */
    setState(state) {
        if (state.config) {
            Object.assign(this.config, state.config);
            this.render();
        }
    }
    
    /**
     * 导出结果
     */
    export(format = 'png') {
        if (!this.canvas) return null;
        
        switch (format.toLowerCase()) {
            case 'png':
                return this.canvas.toDataURL('image/png');
            case 'jpg':
            case 'jpeg':
                return this.canvas.toDataURL('image/jpeg', 0.9);
            default:
                return this.canvas.toDataURL();
        }
    }
    
    /**
     * 销毁引擎
     */
    destroy() {
        if (this.canvas) {
            this.canvas.remove();
            this.canvas = null;
            this.ctx = null;
        }
        
        console.log('ChineseEngine: 引擎已销毁');
    }
}

// 导出引擎类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChineseEngine;
} else {
    window.ChineseEngine = ChineseEngine;
}