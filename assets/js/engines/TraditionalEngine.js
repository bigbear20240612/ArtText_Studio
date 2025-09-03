/**
 * ArtText Studio 3.0 - 传统艺术字引擎
 * 生成经典风格的艺术字效果
 */

class TraditionalEngine {
    constructor() {
        this.name = '传统艺术字';
        this.version = '1.0.0';
        this.isActive = false;
        this.canvas = null;
        this.ctx = null;
        
        // 默认配置
        this.config = {
            text: 'ArtText Studio',
            fontSize: 48,
            fontFamily: 'Inter',
            color: '#6366F1',
            strokeColor: '#8B5CF6',
            strokeWidth: 2,
            shadowColor: '#6366F1',
            shadowBlur: 10,
            shadowOffsetX: 3,
            shadowOffsetY: 3,
            gradientType: 'linear',
            gradientDirection: 'horizontal',
            backgroundColor: 'transparent'
        };
        
        console.log('TraditionalEngine: 传统艺术字引擎初始化');
    }
    
    /**
     * 初始化引擎
     */
    async init() {
        // 创建Canvas元素
        this.canvas = document.createElement('canvas');
        this.canvas.width = 800;
        this.canvas.height = 400;
        this.canvas.style.maxWidth = '100%';
        this.canvas.style.height = 'auto';
        this.canvas.style.border = '1px solid var(--current-border)';
        this.canvas.style.borderRadius = 'var(--radius-lg)';
        this.canvas.style.background = 'var(--current-surface)';
        
        this.ctx = this.canvas.getContext('2d');
        
        console.log('TraditionalEngine: 引擎初始化完成');
        return true;
    }
    
    /**
     * 激活引擎
     */
    async activate() {
        this.isActive = true;
        
        // 将Canvas添加到预览区域
        const previewContainer = document.getElementById('traditional-preview');
        if (previewContainer) {
            previewContainer.innerHTML = '';
            previewContainer.appendChild(this.canvas);
        }
        
        // 设置控制面板事件
        this.setupControls();
        
        // 初始渲染
        this.render();
        
        console.log('TraditionalEngine: 引擎已激活');
        return true;
    }
    
    /**
     * 停用引擎
     */
    async deactivate() {
        this.isActive = false;
        console.log('TraditionalEngine: 引擎已停用');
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
        const textInput = document.getElementById('traditional-text');
        if (textInput) {
            textInput.value = this.config.text;
            textInput.addEventListener('input', (e) => {
                this.config.text = e.target.value || 'ArtText Studio';
                this.render();
            });
        }
        
        // 字体大小
        const fontSizeInput = document.getElementById('traditional-font-size');
        const fontSizeValue = document.getElementById('font-size-value');
        if (fontSizeInput) {
            fontSizeInput.value = this.config.fontSize;
            if (fontSizeValue) fontSizeValue.textContent = this.config.fontSize;
            
            fontSizeInput.addEventListener('input', (e) => {
                this.config.fontSize = parseInt(e.target.value);
                if (fontSizeValue) fontSizeValue.textContent = this.config.fontSize;
                this.render();
            });
        }
        
        // 字体选择
        const fontFamilySelect = document.getElementById('traditional-font-family');
        if (fontFamilySelect) {
            fontFamilySelect.value = this.config.fontFamily;
            fontFamilySelect.addEventListener('change', (e) => {
                this.config.fontFamily = e.target.value;
                this.render();
            });
        }
        
        // 颜色选择
        const colorInput = document.getElementById('traditional-color');
        if (colorInput) {
            colorInput.value = this.config.color;
            colorInput.addEventListener('input', (e) => {
                this.config.color = e.target.value;
                this.render();
            });
        }
        
        // 描边颜色
        const strokeColorInput = document.getElementById('traditional-stroke-color');
        if (strokeColorInput) {
            strokeColorInput.value = this.config.strokeColor;
            strokeColorInput.addEventListener('input', (e) => {
                this.config.strokeColor = e.target.value;
                this.render();
            });
        }
        
        // 描边宽度
        const strokeWidthInput = document.getElementById('traditional-stroke-width');
        const strokeWidthValue = document.getElementById('stroke-width-value');
        if (strokeWidthInput) {
            strokeWidthInput.value = this.config.strokeWidth;
            if (strokeWidthValue) strokeWidthValue.textContent = this.config.strokeWidth;
            
            strokeWidthInput.addEventListener('input', (e) => {
                this.config.strokeWidth = parseInt(e.target.value);
                if (strokeWidthValue) strokeWidthValue.textContent = this.config.strokeWidth;
                this.render();
            });
        }
        
        // 阴影模糊
        const shadowBlurInput = document.getElementById('traditional-shadow-blur');
        const shadowBlurValue = document.getElementById('shadow-blur-value');
        if (shadowBlurInput) {
            shadowBlurInput.value = this.config.shadowBlur;
            if (shadowBlurValue) shadowBlurValue.textContent = this.config.shadowBlur;
            
            shadowBlurInput.addEventListener('input', (e) => {
                this.config.shadowBlur = parseInt(e.target.value);
                if (shadowBlurValue) shadowBlurValue.textContent = this.config.shadowBlur;
                this.render();
            });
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
        
        // 设置字体
        ctx.font = `${this.config.fontSize}px ${this.config.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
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
        
        // 创建渐变
        let gradient;
        if (this.config.gradientDirection === 'horizontal') {
            gradient = ctx.createLinearGradient(0, y, canvas.width, y);
        } else {
            gradient = ctx.createLinearGradient(x, 0, x, canvas.height);
        }
        
        gradient.addColorStop(0, this.config.color);
        gradient.addColorStop(1, this.config.strokeColor);
        
        // 绘制填充文本
        ctx.fillStyle = gradient;
        ctx.fillText(this.config.text, x, y);
        
        // 清除阴影以避免影响后续绘制
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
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
        
        console.log('TraditionalEngine: 引擎已销毁');
    }
}

// 导出引擎类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TraditionalEngine;
} else {
    window.TraditionalEngine = TraditionalEngine;
}