/**
 * ArtText Studio - 风格选择模块
 * 负责处理字体风格选择和切换的交互逻辑
 */

class StyleSelector {
    constructor(containerSelector) {
        this.container = Utils.dom.find(containerSelector);
        this.currentStyle = 'calligraphy'; // 默认风格
        this.styleOptions = new Map();
        this.listeners = new Map();
        
        // 风格配置
        this.styles = {
            calligraphy: {
                name: '书法风格',
                description: '传统毛笔字效果，适合中式文字设计',
                preview: '墨',
                fontFamily: '楷体, KaiTi, serif',
                color: '#8B4513',
                className: 'style-calligraphy',
                tags: ['传统', '书法', '中式', '毛笔']
            },
            cartoon: {
                name: '卡通风格',
                description: '可爱活泼的字体，适合儿童和轻松场合',
                preview: '萌',
                fontFamily: 'Comic Sans MS, cursive, sans-serif',
                color: '#FF6B6B',
                className: 'style-cartoon',
                tags: ['可爱', '卡通', '活泼', '儿童']
            },
            '3d': {
                name: '3D立体',
                description: '立体阴影效果，增强视觉冲击力',
                preview: '立',
                fontFamily: 'Arial, sans-serif',
                color: '#4ECDC4',
                className: 'style-3d',
                tags: ['立体', '现代', '科技', '阴影']
            },
            neon: {
                name: '霓虹效果',
                description: '发光霓虹管效果，营造夜店氛围',
                preview: '霓',
                fontFamily: 'Arial, sans-serif',
                color: '#00FFFF',
                className: 'style-neon',
                tags: ['霓虹', '发光', '夜店', '炫酷']
            }
        };
        
        this.init();
    }

    init() {
        if (!this.container) {
            console.error('风格选择容器未找到');
            return;
        }

        this.createStyleOptions();
        this.setupEventListeners();
        this.selectStyle(this.currentStyle);
        
        console.log('风格选择模块初始化完成');
    }

    createStyleOptions() {
        const grid = this.container.querySelector('.style-grid');
        if (!grid) return;

        // 清空现有内容
        grid.innerHTML = '';
        
        // 为每个风格创建选项元素
        Object.entries(this.styles).forEach(([key, style]) => {
            const option = this.createStyleOption(key, style);
            grid.appendChild(option);
            this.styleOptions.set(key, option);
        });
    }

    createStyleOption(key, style) {
        const option = Utils.dom.createElement('div', {
            className: `style-option ${key === this.currentStyle ? 'active' : ''}`,
            attributes: {
                'data-style': key,
                'title': `${style.name}: ${style.description}`,
                'role': 'button',
                'tabindex': '0'
            }
        });

        // 预览区域
        const preview = Utils.dom.createElement('div', {
            className: 'style-preview',
            textContent: style.preview,
            attributes: {
                style: `font-family: ${style.fontFamily}; color: ${style.color}; font-weight: bold;`
            }
        });

        // 风格名称
        const name = Utils.dom.createElement('div', {
            className: 'style-name',
            textContent: style.name
        });

        // 风格标签
        const tags = Utils.dom.createElement('div', {
            className: 'style-tags',
            innerHTML: style.tags.map(tag => `<span class="style-tag">${tag}</span>`).join('')
        });

        option.appendChild(preview);
        option.appendChild(name);
        option.appendChild(tags);

        return option;
    }

    setupEventListeners() {
        // 点击选择风格
        Utils.events.on(this.container, 'click', this.onStyleClick.bind(this));
        
        // 键盘导航
        Utils.events.on(this.container, 'keydown', this.onKeyDown.bind(this));
        
        // 鼠标悬停效果
        Utils.events.on(this.container, 'mouseenter', this.onMouseEnter.bind(this), true);
        Utils.events.on(this.container, 'mouseleave', this.onMouseLeave.bind(this), true);
        
        // 全局键盘快捷键
        this.setupGlobalShortcuts();
    }

    setupGlobalShortcuts() {
        // 数字键1-4快速选择风格
        Utils.events.on(document, 'keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return; // 在输入框中不处理快捷键
            }

            const num = parseInt(e.key);
            if (num >= 1 && num <= 4) {
                const styles = Object.keys(this.styles);
                if (styles[num - 1]) {
                    e.preventDefault();
                    this.selectStyle(styles[num - 1]);
                }
            }
            
            // Tab键循环选择风格
            if (e.key === 'Tab' && e.shiftKey && e.ctrlKey) {
                e.preventDefault();
                this.selectNextStyle();
            }
        });
    }

    onStyleClick(e) {
        const option = e.target.closest('.style-option');
        if (!option) return;

        const styleKey = option.dataset.style;
        if (styleKey && this.styles[styleKey]) {
            this.selectStyle(styleKey);
        }
    }

    onKeyDown(e) {
        const option = e.target.closest('.style-option');
        if (!option) return;

        switch (e.key) {
            case 'Enter':
            case ' ':
                e.preventDefault();
                const styleKey = option.dataset.style;
                if (styleKey) {
                    this.selectStyle(styleKey);
                }
                break;
                
            case 'ArrowRight':
            case 'ArrowDown':
                e.preventDefault();
                this.focusNextOption(option);
                break;
                
            case 'ArrowLeft':
            case 'ArrowUp':
                e.preventDefault();
                this.focusPrevOption(option);
                break;
        }
    }

    onMouseEnter(e) {
        const option = e.target.closest('.style-option');
        if (!option || option.classList.contains('active')) return;

        // 添加悬停效果
        Utils.dom.addClass(option, 'hover');
        
        // 显示预览提示
        this.showPreviewTooltip(option);
    }

    onMouseLeave(e) {
        const option = e.target.closest('.style-option');
        if (!option) return;

        Utils.dom.removeClass(option, 'hover');
        this.hidePreviewTooltip();
    }

    focusNextOption(current) {
        const options = Array.from(this.container.querySelectorAll('.style-option'));
        const currentIndex = options.indexOf(current);
        const nextIndex = (currentIndex + 1) % options.length;
        options[nextIndex].focus();
    }

    focusPrevOption(current) {
        const options = Array.from(this.container.querySelectorAll('.style-option'));
        const currentIndex = options.indexOf(current);
        const prevIndex = currentIndex === 0 ? options.length - 1 : currentIndex - 1;
        options[prevIndex].focus();
    }

    selectStyle(styleKey) {
        if (!this.styles[styleKey] || styleKey === this.currentStyle) {
            return;
        }

        const previousStyle = this.currentStyle;
        this.currentStyle = styleKey;
        
        // 更新UI状态
        this.updateActiveState();
        
        // 触发风格变更事件
        this.emit('stylechange', {
            style: styleKey,
            previousStyle,
            styleData: this.styles[styleKey],
            timestamp: Date.now()
        });
        
        // 显示选择反馈
        this.showSelectionFeedback(styleKey);
        
        console.log('风格已切换:', styleKey, this.styles[styleKey]);
    }

    updateActiveState() {
        // 移除所有激活状态
        this.styleOptions.forEach(option => {
            Utils.dom.removeClass(option, 'active');
        });
        
        // 激活当前选择的风格
        const currentOption = this.styleOptions.get(this.currentStyle);
        if (currentOption) {
            Utils.dom.addClass(currentOption, 'active');
        }
    }

    showSelectionFeedback(styleKey) {
        const style = this.styles[styleKey];
        const option = this.styleOptions.get(styleKey);
        
        if (option) {
            // 添加选择动画效果
            Utils.dom.addClass(option, 'selected-animation');
            setTimeout(() => {
                Utils.dom.removeClass(option, 'selected-animation');
            }, 600);
        }
        
        // 显示toast通知
        if (window.ComponentManager && window.ComponentManager.toast) {
            window.ComponentManager.toast.success(
                `已切换到 ${style.name}`, 
                1500
            );
        }
    }

    showPreviewTooltip(option) {
        const styleKey = option.dataset.style;
        const style = this.styles[styleKey];
        if (!style) return;

        // 创建或更新提示框
        let tooltip = document.querySelector('.style-tooltip');
        if (!tooltip) {
            tooltip = Utils.dom.createElement('div', {
                className: 'style-tooltip'
            });
            document.body.appendChild(tooltip);
        }

        tooltip.innerHTML = `
            <div class="tooltip-title">${style.name}</div>
            <div class="tooltip-description">${style.description}</div>
            <div class="tooltip-tags">
                ${style.tags.map(tag => `<span class="tooltip-tag">${tag}</span>`).join('')}
            </div>
        `;

        // 定位提示框
        const rect = option.getBoundingClientRect();
        tooltip.style.left = rect.left + rect.width / 2 + 'px';
        tooltip.style.top = rect.bottom + 10 + 'px';
        tooltip.style.transform = 'translateX(-50%)';
        
        Utils.dom.addClass(tooltip, 'visible');
    }

    hidePreviewTooltip() {
        const tooltip = document.querySelector('.style-tooltip');
        if (tooltip) {
            Utils.dom.removeClass(tooltip, 'visible');
        }
    }

    selectNextStyle() {
        const styles = Object.keys(this.styles);
        const currentIndex = styles.indexOf(this.currentStyle);
        const nextIndex = (currentIndex + 1) % styles.length;
        this.selectStyle(styles[nextIndex]);
    }

    selectPrevStyle() {
        const styles = Object.keys(this.styles);
        const currentIndex = styles.indexOf(this.currentStyle);
        const prevIndex = currentIndex === 0 ? styles.length - 1 : currentIndex - 1;
        this.selectStyle(styles[prevIndex]);
    }

    // 公共方法

    getCurrentStyle() {
        return this.currentStyle;
    }

    getStyleData(styleKey = null) {
        const key = styleKey || this.currentStyle;
        return this.styles[key] || null;
    }

    getAllStyles() {
        return Utils.deepClone(this.styles);
    }

    // 添加自定义风格
    addStyle(key, styleData) {
        if (this.styles[key]) {
            console.warn(`风格 ${key} 已存在，将被覆盖`);
        }

        this.styles[key] = {
            name: styleData.name || key,
            description: styleData.description || '',
            preview: styleData.preview || '字',
            fontFamily: styleData.fontFamily || 'Arial',
            color: styleData.color || '#333333',
            className: styleData.className || `style-${key}`,
            tags: styleData.tags || [],
            custom: true
        };

        // 重新创建选项
        this.createStyleOptions();
        
        this.emit('styleadded', { key, styleData: this.styles[key] });
        
        return true;
    }

    // 移除自定义风格
    removeStyle(key) {
        if (!this.styles[key] || !this.styles[key].custom) {
            return false; // 不能移除内置风格
        }

        // 如果正在使用要删除的风格，切换到默认风格
        if (this.currentStyle === key) {
            this.selectStyle('calligraphy');
        }

        delete this.styles[key];
        this.styleOptions.delete(key);
        
        // 重新创建选项
        this.createStyleOptions();
        
        this.emit('styleremoved', { key });
        
        return true;
    }

    // 搜索风格
    searchStyles(query) {
        const lowerQuery = query.toLowerCase();
        const results = [];

        Object.entries(this.styles).forEach(([key, style]) => {
            const searchText = [
                style.name,
                style.description,
                ...style.tags
            ].join(' ').toLowerCase();

            if (searchText.includes(lowerQuery)) {
                results.push({ key, ...style });
            }
        });

        return results;
    }

    // 按标签筛选风格
    filterByTag(tag) {
        const results = [];

        Object.entries(this.styles).forEach(([key, style]) => {
            if (style.tags.includes(tag)) {
                results.push({ key, ...style });
            }
        });

        return results;
    }

    // 获取所有标签
    getAllTags() {
        const tags = new Set();
        
        Object.values(this.styles).forEach(style => {
            style.tags.forEach(tag => tags.add(tag));
        });
        
        return Array.from(tags).sort();
    }

    // 获取风格使用统计
    getUsageStats() {
        // 这里可以结合存储管理器获取使用统计
        return {
            currentStyle: this.currentStyle,
            totalStyles: Object.keys(this.styles).length,
            customStyles: Object.values(this.styles).filter(s => s.custom).length,
            allTags: this.getAllTags()
        };
    }

    // 重置为默认风格
    resetToDefault() {
        this.selectStyle('calligraphy');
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
                    console.error(`风格选择事件处理错误 [${event}]:`, error);
                }
            });
        }
        
        // 同时发送全局事件
        Utils.events.emit(document, `styleselector-${event}`, data);
    }

    // 销毁模块
    destroy() {
        // 清理提示框
        const tooltip = document.querySelector('.style-tooltip');
        if (tooltip) {
            tooltip.remove();
        }
        
        // 清理引用
        this.container = null;
        this.styleOptions.clear();
        this.listeners.clear();
        this.styles = null;
    }
}

// 导出到全局作用域
window.StyleSelector = StyleSelector;