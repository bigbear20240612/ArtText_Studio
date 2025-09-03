/**
 * ArtText Studio 3.0 - 主题管理器
 * 负责五个引擎的动态主题切换和视觉效果管理
 */

class ThemeManager {
    constructor() {
        this.themes = {
            traditional: {
                name: '传统艺术字',
                primary: '#6366F1',
                secondary: '#10B981',
                accent: '#8B5CF6',
                background: '#ffffff',
                surface: '#f8fafc',
                border: '#e2e8f0',
                textPrimary: '#1e293b',
                textSecondary: '#64748b',
                effects: {
                    gradients: true,
                    shadows: false,
                    animations: 'smooth'
                }
            },
            ascii: {
                name: 'ASCII艺术字',
                primary: '#10B981',
                secondary: '#569CD6',
                accent: '#4ADE80',
                background: '#0D1117',
                surface: '#161B22',
                border: '#21262D',
                textPrimary: '#C9D1D9',
                textSecondary: '#8B949E',
                effects: {
                    gradients: false,
                    shadows: true,
                    animations: 'glow',
                    terminalEffects: true
                }
            },
            chinese: {
                name: '中文艺术字',
                primary: '#DC2626',
                secondary: '#B91C1C',
                accent: '#F59E0B',
                background: '#FFF8DC',
                surface: '#FEFCE8',
                border: '#E5E7EB',
                textPrimary: '#2C3E50',
                textSecondary: '#718096',
                effects: {
                    gradients: true,
                    shadows: false,
                    animations: 'elegant',
                    culturalPatterns: true
                }
            },
            imageascii: {
                name: '图片转ASCII',
                primary: '#7C3AED',
                secondary: '#A855F7',
                accent: '#C084FC',
                background: '#FAFAFA',
                surface: '#F5F5F5',
                border: '#E0E0E0',
                textPrimary: '#424242',
                textSecondary: '#757575',
                effects: {
                    gradients: true,
                    shadows: false,
                    animations: 'smooth'
                }
            },
            videoascii: {
                name: '视频转ASCII',
                primary: '#EF4444',
                secondary: '#F97316',
                accent: '#FDE047',
                background: '#0A0A0A',
                surface: '#1A1A1A',
                border: '#2A2A2A',
                textPrimary: '#FAFAFA',
                textSecondary: '#A3A3A3',
                effects: {
                    gradients: true,
                    shadows: true,
                    animations: 'dynamic'
                }
            }
        };
        
        this.currentTheme = 'traditional';
        this.transitionDuration = 300;
        this.isTransitioning = false;
        
        // 监听状态管理器的引擎切换
        if (window.stateManager) {
            window.stateManager.subscribe('activeEngine', (engineName) => {
                this.switchTheme(engineName);
            });
        }
        
        // 监听系统主题变化
        this.setupSystemThemeListener();
        
        console.log('ThemeManager: 主题管理器初始化完成');
    }
    
    /**
     * 切换主题
     * @param {string} themeName - 主题名称
     */
    async switchTheme(themeName) {
        if (!this.themes[themeName]) {
            console.warn(`ThemeManager: 未找到主题 "${themeName}"`);
            return false;
        }
        
        if (this.currentTheme === themeName || this.isTransitioning) {
            return true;
        }
        
        this.isTransitioning = true;
        
        try {
            // 触发主题切换前事件
            if (window.eventBus) {
                window.eventBus.emit('theme:switching', {
                    from: this.currentTheme,
                    to: themeName
                });
            }
            
            // 应用主题
            await this.applyTheme(themeName);
            
            // 更新当前主题
            const previousTheme = this.currentTheme;
            this.currentTheme = themeName;
            
            // 保存到状态管理器
            if (window.stateManager) {
                window.stateManager.setUserPreferences({
                    currentTheme: themeName
                });
            }
            
            // 触发主题切换完成事件
            if (window.eventBus) {
                window.eventBus.emit('theme:switched', {
                    from: previousTheme,
                    to: themeName,
                    theme: this.themes[themeName]
                });
            }
            
            console.log(`ThemeManager: 切换到主题 "${themeName}"`);
            return true;
            
        } catch (error) {
            console.error('ThemeManager: 主题切换失败', error);
            return false;
        } finally {
            this.isTransitioning = false;
        }
    }
    
    /**
     * 应用主题
     * @param {string} themeName - 主题名称
     */
    async applyTheme(themeName) {
        const theme = this.themes[themeName];
        const root = document.documentElement;
        const body = document.body;
        
        // 添加过渡效果
        this.addTransitionStyles();
        
        // 设置 data-engine 属性
        body.setAttribute('data-engine', themeName);
        
        // 应用CSS变量
        root.style.setProperty('--current-primary', theme.primary);
        root.style.setProperty('--current-secondary', theme.secondary);
        root.style.setProperty('--current-accent', theme.accent);
        root.style.setProperty('--current-background', theme.background);
        root.style.setProperty('--current-surface', theme.surface);
        root.style.setProperty('--current-border', theme.border);
        root.style.setProperty('--current-text-primary', theme.textPrimary);
        root.style.setProperty('--current-text-secondary', theme.textSecondary);
        
        // 应用特殊效果
        await this.applyThemeEffects(themeName, theme.effects);
        
        // 等待过渡完成
        await this.waitForTransition();
        
        // 清理过渡样式
        this.removeTransitionStyles();
    }
    
    /**
     * 应用主题特效
     * @param {string} themeName - 主题名称
     * @param {object} effects - 特效配置
     */
    async applyThemeEffects(themeName, effects) {
        const body = document.body;
        
        // 清理之前的特效类
        body.classList.remove('theme-glow', 'theme-elegant', 'theme-dynamic', 'theme-smooth');
        
        // 应用新的特效类
        if (effects.animations) {
            body.classList.add(`theme-${effects.animations}`);
        }
        
        // 特殊效果处理
        switch (themeName) {
            case 'ascii':
                await this.applyASCIIEffects(effects);
                break;
            case 'chinese':
                await this.applyChineseEffects(effects);
                break;
            case 'videoascii':
                await this.applyVideoEffects(effects);
                break;
        }
    }
    
    /**
     * 应用ASCII主题特效
     * @param {object} effects - 特效配置
     */
    async applyASCIIEffects(effects) {
        if (effects.terminalEffects) {
            // 添加终端效果
            this.createTerminalBackground();
            
            // 添加打字机效果到标题
            this.addTypewriterEffect();
        }
        
        if (effects.shadows) {
            // 添加发光效果
            this.addGlowEffects();
        }
    }
    
    /**
     * 应用中文主题特效
     * @param {object} effects - 特效配置
     */
    async applyChineseEffects(effects) {
        if (effects.culturalPatterns) {
            // 添加文化图案背景
            this.createCulturalPatterns();
        }
        
        // 应用书法字体
        this.applyChineseTypography();
    }
    
    /**
     * 应用视频主题特效
     * @param {object} effects - 特效配置
     */
    async applyVideoEffects(effects) {
        if (effects.animations === 'dynamic') {
            // 添加动态背景效果
            this.createDynamicBackground();
        }
    }
    
    /**
     * 创建终端背景效果
     */
    createTerminalBackground() {
        // 移除旧的终端背景
        const oldBg = document.querySelector('.terminal-background');
        if (oldBg) {
            oldBg.remove();
        }
        
        // 创建新的终端背景
        const terminalBg = document.createElement('div');
        terminalBg.className = 'terminal-background';
        terminalBg.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: 
                radial-gradient(circle at 20% 50%, rgba(16, 185, 129, 0.03) 0%, transparent 50%),
                radial-gradient(circle at 80% 20%, rgba(86, 156, 214, 0.03) 0%, transparent 50%);
            pointer-events: none;
            z-index: -1;
            opacity: 0;
            transition: opacity 0.5s ease;
        `;
        
        document.body.appendChild(terminalBg);
        
        // 淡入效果
        requestAnimationFrame(() => {
            terminalBg.style.opacity = '1';
        });
    }
    
    /**
     * 添加打字机效果
     */
    addTypewriterEffect() {
        const titles = document.querySelectorAll('[data-engine="ascii"] .workspace-title h2');
        
        titles.forEach(title => {
            if (!title.classList.contains('typewriter-active')) {
                title.classList.add('typewriter-active');
                
                // 添加打字机样式
                title.style.cssText += `
                    overflow: hidden;
                    white-space: nowrap;
                    animation: typewriter 2s steps(${title.textContent.length}) 1s both;
                `;
            }
        });
        
        // 添加打字机动画CSS
        this.addTypewriterCSS();
    }
    
    /**
     * 添加发光效果
     */
    addGlowEffects() {
        const glowElements = document.querySelectorAll('[data-engine="ascii"] .btn-primary, [data-engine="ascii"] .nav-item.active');
        
        glowElements.forEach(element => {
            element.style.cssText += `
                box-shadow: 0 0 20px rgba(16, 185, 129, 0.4);
                transition: box-shadow 0.3s ease;
            `;
        });
    }
    
    /**
     * 创建文化图案背景
     */
    createCulturalPatterns() {
        // 移除旧的图案背景
        const oldPattern = document.querySelector('.cultural-background');
        if (oldPattern) {
            oldPattern.remove();
        }
        
        // 创建文化图案背景
        const culturalBg = document.createElement('div');
        culturalBg.className = 'cultural-background';
        culturalBg.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: 
                radial-gradient(circle at 30% 40%, rgba(212, 184, 150, 0.1) 0%, transparent 50%),
                radial-gradient(circle at 70% 70%, rgba(212, 184, 150, 0.1) 0%, transparent 50%);
            pointer-events: none;
            z-index: -1;
            opacity: 0;
            transition: opacity 0.5s ease;
        `;
        
        document.body.appendChild(culturalBg);
        
        // 淡入效果
        requestAnimationFrame(() => {
            culturalBg.style.opacity = '1';
        });
    }
    
    /**
     * 应用中文字体
     */
    applyChineseTypography() {
        const chineseElements = document.querySelectorAll('[data-engine="chinese"] .control-section h3, [data-engine="chinese"] .workspace-title h2');
        
        chineseElements.forEach(element => {
            element.style.fontFamily = 'var(--font-chinese)';
        });
    }
    
    /**
     * 创建动态背景效果
     */
    createDynamicBackground() {
        // 移除旧的动态背景
        const oldDynamic = document.querySelector('.dynamic-background');
        if (oldDynamic) {
            oldDynamic.remove();
        }
        
        // 创建动态背景
        const dynamicBg = document.createElement('div');
        dynamicBg.className = 'dynamic-background';
        dynamicBg.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: 
                radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.05) 0%, transparent 70%),
                radial-gradient(circle at 25% 25%, rgba(249, 115, 22, 0.05) 0%, transparent 70%);
            pointer-events: none;
            z-index: -1;
            opacity: 0;
            animation: dynamicPulse 4s ease-in-out infinite;
            transition: opacity 0.5s ease;
        `;
        
        document.body.appendChild(dynamicBg);
        
        // 淡入效果
        requestAnimationFrame(() => {
            dynamicBg.style.opacity = '1';
        });
        
        // 添加动态脉冲动画
        this.addDynamicPulseCSS();
    }
    
    /**
     * 添加过渡样式
     */
    addTransitionStyles() {
        const style = document.createElement('style');
        style.id = 'theme-transition-styles';
        style.textContent = `
            * {
                transition: 
                    background-color ${this.transitionDuration}ms ease,
                    color ${this.transitionDuration}ms ease,
                    border-color ${this.transitionDuration}ms ease,
                    box-shadow ${this.transitionDuration}ms ease !important;
            }
        `;
        
        document.head.appendChild(style);
    }
    
    /**
     * 移除过渡样式
     */
    removeTransitionStyles() {
        const style = document.getElementById('theme-transition-styles');
        if (style) {
            style.remove();
        }
    }
    
    /**
     * 等待过渡完成
     */
    waitForTransition() {
        return new Promise(resolve => {
            setTimeout(resolve, this.transitionDuration);
        });
    }
    
    /**
     * 添加打字机CSS动画
     */
    addTypewriterCSS() {
        if (!document.getElementById('typewriter-styles')) {
            const style = document.createElement('style');
            style.id = 'typewriter-styles';
            style.textContent = `
                @keyframes typewriter {
                    from { width: 0; }
                    to { width: 100%; }
                }
                @keyframes blink {
                    50% { border-color: transparent; }
                }
                .typewriter-active {
                    border-right: 2px solid var(--current-primary);
                    animation: typewriter 2s steps(var(--chars)) 1s both,
                               blink 1s step-end infinite;
                }
            `;
            
            document.head.appendChild(style);
        }
    }
    
    /**
     * 添加动态脉冲CSS动画
     */
    addDynamicPulseCSS() {
        if (!document.getElementById('dynamic-pulse-styles')) {
            const style = document.createElement('style');
            style.id = 'dynamic-pulse-styles';
            style.textContent = `
                @keyframes dynamicPulse {
                    0%, 100% { 
                        opacity: 0.3;
                        transform: scale(1);
                    }
                    50% { 
                        opacity: 0.6;
                        transform: scale(1.1);
                    }
                }
            `;
            
            document.head.appendChild(style);
        }
    }
    
    /**
     * 设置系统主题监听器
     */
    setupSystemThemeListener() {
        if (window.matchMedia) {
            const darkThemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
            
            const handleThemeChange = (e) => {
                if (window.stateManager) {
                    const userTheme = window.stateManager.getUserPreference('theme');
                    if (userTheme === 'auto') {
                        // 根据系统主题调整当前主题
                        this.adjustForSystemTheme(e.matches);
                    }
                }
            };
            
            darkThemeQuery.addListener(handleThemeChange);
            handleThemeChange(darkThemeQuery); // 初始检查
        }
    }
    
    /**
     * 根据系统主题调整
     * @param {boolean} isDark - 是否为深色主题
     */
    adjustForSystemTheme(isDark) {
        const theme = this.themes[this.currentTheme];
        if (!theme) return;
        
        // 为支持深色模式的主题调整颜色
        if (isDark && (this.currentTheme === 'traditional' || this.currentTheme === 'imageascii')) {
            this.applyDarkVariant(theme);
        }
    }
    
    /**
     * 应用深色变体
     * @param {object} theme - 主题对象
     */
    applyDarkVariant(theme) {
        const root = document.documentElement;
        
        // 深色模式下的颜色调整
        const darkVariants = {
            traditional: {
                background: '#0f172a',
                surface: '#1e293b',
                border: '#334155',
                textPrimary: '#f1f5f9',
                textSecondary: '#cbd5e1'
            },
            imageascii: {
                background: '#18181b',
                surface: '#27272a',
                border: '#3f3f46',
                textPrimary: '#fafafa',
                textSecondary: '#a1a1aa'
            }
        };
        
        const darkTheme = darkVariants[this.currentTheme];
        if (darkTheme) {
            Object.entries(darkTheme).forEach(([key, value]) => {
                const cssVar = `--current-${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`;
                root.style.setProperty(cssVar, value);
            });
        }
    }
    
    /**
     * 获取当前主题信息
     */
    getCurrentTheme() {
        return {
            name: this.currentTheme,
            ...this.themes[this.currentTheme]
        };
    }
    
    /**
     * 获取所有主题列表
     */
    getThemesList() {
        return Object.keys(this.themes).map(key => ({
            key,
            name: this.themes[key].name,
            primary: this.themes[key].primary
        }));
    }
    
    /**
     * 自定义主题颜色
     * @param {string} themeName - 主题名称
     * @param {object} colors - 颜色配置
     */
    customizeTheme(themeName, colors) {
        if (!this.themes[themeName]) {
            console.warn(`ThemeManager: 主题 "${themeName}" 不存在`);
            return false;
        }
        
        // 合并自定义颜色
        this.themes[themeName] = {
            ...this.themes[themeName],
            ...colors
        };
        
        // 如果是当前主题，立即应用
        if (this.currentTheme === themeName) {
            this.applyTheme(themeName);
        }
        
        console.log(`ThemeManager: 主题 "${themeName}" 已自定义`);
        return true;
    }
    
    /**
     * 重置主题到默认状态
     */
    resetThemes() {
        // 清理所有特效背景
        const backgrounds = document.querySelectorAll('.terminal-background, .cultural-background, .dynamic-background');
        backgrounds.forEach(bg => bg.remove());
        
        // 清理动态样式
        const dynamicStyles = document.querySelectorAll('#typewriter-styles, #dynamic-pulse-styles');
        dynamicStyles.forEach(style => style.remove());
        
        // 重置到传统主题
        this.switchTheme('traditional');
        
        console.log('ThemeManager: 所有主题已重置');
    }
    
    /**
     * 销毁主题管理器
     */
    destroy() {
        // 清理所有特效和样式
        this.resetThemes();
        
        // 移除过渡样式
        this.removeTransitionStyles();
        
        console.log('ThemeManager: 主题管理器已销毁');
    }
}

// 创建全局主题管理器实例
const themeManager = new ThemeManager();

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ThemeManager, themeManager };
} else {
    window.ThemeManager = ThemeManager;
    window.themeManager = themeManager;
}