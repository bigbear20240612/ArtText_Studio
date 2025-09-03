/**
 * ArtText Studio - 参数控制模块
 * 负责处理各种参数控件的交互和数值管理
 */

class ParamControls {
    constructor(containerSelector) {
        this.container = Utils.dom.find(containerSelector);
        this.controls = new Map();
        this.currentParams = {};
        this.listeners = new Map();
        
        // 参数配置
        this.paramConfigs = {
            // 基础参数
            textColor: {
                type: 'color',
                label: '文字颜色',
                default: '#333333',
                category: 'basic'
            },
            fontSize: {
                type: 'range',
                label: '文字大小',
                default: 48,
                min: 12,
                max: 200,
                step: 1,
                unit: 'px',
                category: 'basic'
            },
            bgType: {
                type: 'select',
                label: '背景类型',
                default: 'transparent',
                options: [
                    { value: 'transparent', label: '透明背景' },
                    { value: 'solid', label: '纯色背景' },
                    { value: 'gradient', label: '渐变背景' }
                ],
                category: 'basic'
            },
            bgColor: {
                type: 'color',
                label: '背景颜色',
                default: '#FFFFFF',
                category: 'basic',
                dependency: 'bgType',
                dependencyValue: ['solid', 'gradient']
            },
            
            // 书法风格参数
            brushThickness: {
                type: 'range',
                label: '笔画粗细',
                default: 3,
                min: 1,
                max: 10,
                step: 0.5,
                category: 'calligraphy'
            },
            inkEffect: {
                type: 'range',
                label: '墨水效果',
                default: 50,
                min: 0,
                max: 100,
                step: 5,
                unit: '%',
                category: 'calligraphy'
            },
            
            // 卡通风格参数
            strokeWidth: {
                type: 'range',
                label: '描边宽度',
                default: 2,
                min: 0,
                max: 10,
                step: 0.5,
                unit: 'px',
                category: 'cartoon'
            },
            strokeColor: {
                type: 'color',
                label: '描边颜色',
                default: '#000000',
                category: 'cartoon'
            },
            
            // 3D风格参数
            depth3d: {
                type: 'range',
                label: '3D深度',
                default: 8,
                min: 0,
                max: 20,
                step: 1,
                unit: 'px',
                category: '3d'
            },
            shadowColor: {
                type: 'color',
                label: '阴影颜色',
                default: '#666666',
                category: '3d'
            },
            angle3d: {
                type: 'range',
                label: '3D角度',
                default: 45,
                min: 0,
                max: 360,
                step: 5,
                unit: '°',
                category: '3d'
            },
            
            // 霓虹风格参数
            glowIntensity: {
                type: 'range',
                label: '发光强度',
                default: 15,
                min: 0,
                max: 30,
                step: 1,
                unit: 'px',
                category: 'neon'
            },
            glowColor: {
                type: 'color',
                label: '发光颜色',
                default: '#00FFFF',
                category: 'neon'
            },
            flickerEffect: {
                type: 'switch',
                label: '闪烁效果',
                default: false,
                category: 'neon'
            }
        };
        
        this.init();
    }

    init() {
        if (!this.container) {
            console.error('参数控制容器未找到');
            return;
        }

        this.initializeParams();
        this.setupEventListeners();
        this.setupGlobalShortcuts();
        
        console.log('参数控制模块初始化完成');
    }

    initializeParams() {
        // 设置默认值
        Object.entries(this.paramConfigs).forEach(([key, config]) => {
            this.currentParams[key] = config.default;
        });
        
        // 查找并设置控件
        this.findAndSetupControls();
        this.updateDependencies();
    }

    findAndSetupControls() {
        Object.keys(this.paramConfigs).forEach(paramKey => {
            const element = this.container.querySelector(`#${paramKey}`);
            if (element) {
                this.setupControl(paramKey, element);
            }
        });
    }

    setupControl(paramKey, element) {
        const config = this.paramConfigs[paramKey];
        if (!config) return;

        // 创建控件包装器
        const controlWrapper = {
            element,
            config,
            paramKey,
            setValue: null,
            getValue: null
        };

        // 根据类型设置控件
        switch (config.type) {
            case 'range':
                this.setupRangeControl(controlWrapper);
                break;
            case 'color':
                this.setupColorControl(controlWrapper);
                break;
            case 'select':
                this.setupSelectControl(controlWrapper);
                break;
            case 'switch':
                this.setupSwitchControl(controlWrapper);
                break;
        }

        this.controls.set(paramKey, controlWrapper);
        
        // 设置初始值
        this.setControlValue(paramKey, this.currentParams[paramKey]);
    }

    setupRangeControl(wrapper) {
        const { element, config, paramKey } = wrapper;
        
        // 设置滑块属性
        element.min = config.min;
        element.max = config.max;
        element.step = config.step;
        
        // 找到显示值的元素
        const valueDisplay = element.parentNode.querySelector('.param-value');
        
        wrapper.setValue = (value) => {
            element.value = value;
            this.updateRangeDisplay(element, valueDisplay, config);
        };
        
        wrapper.getValue = () => parseFloat(element.value);
        
        // 事件监听
        const updateHandler = Utils.debounce(() => {
            const newValue = wrapper.getValue();
            this.updateParam(paramKey, newValue);
        }, 100);
        
        Utils.events.on(element, 'input', () => {
            this.updateRangeDisplay(element, valueDisplay, config);
            updateHandler();
        });
        
        Utils.events.on(element, 'change', updateHandler);
        
        // 键盘快捷键
        Utils.events.on(element, 'keydown', (e) => {
            let delta = 0;
            switch (e.key) {
                case 'ArrowUp':
                case 'ArrowRight':
                    delta = config.step;
                    break;
                case 'ArrowDown':
                case 'ArrowLeft':
                    delta = -config.step;
                    break;
                case 'PageUp':
                    delta = config.step * 10;
                    break;
                case 'PageDown':
                    delta = -config.step * 10;
                    break;
            }
            
            if (delta !== 0) {
                e.preventDefault();
                const currentValue = wrapper.getValue();
                const newValue = Utils.math.clamp(
                    currentValue + delta,
                    config.min,
                    config.max
                );
                wrapper.setValue(newValue);
                this.updateParam(paramKey, newValue);
            }
        });
    }

    setupColorControl(wrapper) {
        const { element, paramKey } = wrapper;
        
        wrapper.setValue = (value) => {
            element.value = value;
        };
        
        wrapper.getValue = () => element.value;
        
        // 事件监听
        const updateHandler = Utils.debounce(() => {
            const newValue = wrapper.getValue();
            this.updateParam(paramKey, newValue);
        }, 150);
        
        Utils.events.on(element, 'input', updateHandler);
        Utils.events.on(element, 'change', updateHandler);
        
        // 添加颜色预设快捷选择
        this.addColorPresets(element);
    }

    setupSelectControl(wrapper) {
        const { element, config, paramKey } = wrapper;
        
        // 确保选项存在
        if (config.options && element.children.length === 0) {
            config.options.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option.value;
                optionElement.textContent = option.label;
                element.appendChild(optionElement);
            });
        }
        
        wrapper.setValue = (value) => {
            element.value = value;
        };
        
        wrapper.getValue = () => element.value;
        
        // 事件监听
        Utils.events.on(element, 'change', () => {
            const newValue = wrapper.getValue();
            this.updateParam(paramKey, newValue);
        });
    }

    setupSwitchControl(wrapper) {
        const { element, paramKey } = wrapper;
        
        wrapper.setValue = (value) => {
            element.checked = !!value;
        };
        
        wrapper.getValue = () => element.checked;
        
        // 事件监听
        Utils.events.on(element, 'change', () => {
            const newValue = wrapper.getValue();
            this.updateParam(paramKey, newValue);
        });
    }

    updateRangeDisplay(element, display, config) {
        if (!display) return;
        
        const value = parseFloat(element.value);
        let displayValue = value;
        
        // 格式化显示值
        if (config.unit === '%') {
            displayValue = Math.round(value) + '%';
        } else if (config.unit === '°') {
            displayValue = Math.round(value) + '°';
        } else if (config.unit === 'px') {
            displayValue = Math.round(value) + 'px';
        } else if (config.step < 1) {
            displayValue = value.toFixed(1);
        } else {
            displayValue = Math.round(value);
        }
        
        display.textContent = displayValue;
    }

    addColorPresets(colorInput) {
        const container = colorInput.parentNode;
        let presetsContainer = container.querySelector('.color-presets');
        
        if (!presetsContainer) {
            presetsContainer = Utils.dom.createElement('div', {
                className: 'color-presets'
            });
            
            // 常用颜色预设
            const presetColors = [
                '#FF0000', '#00FF00', '#0000FF', '#FFFF00', 
                '#FF00FF', '#00FFFF', '#FFA500', '#800080',
                '#FFC0CB', '#A0522D', '#000000', '#FFFFFF'
            ];
            
            presetColors.forEach(color => {
                const preset = Utils.dom.createElement('div', {
                    className: 'color-preset',
                    attributes: {
                        style: `background-color: ${color}`,
                        title: color,
                        tabindex: '0',
                        role: 'button'
                    }
                });
                
                Utils.events.on(preset, 'click', () => {
                    colorInput.value = color;
                    Utils.events.emit(colorInput, 'change');
                });
                
                presetsContainer.appendChild(preset);
            });
            
            container.appendChild(presetsContainer);
        }
    }

    setupEventListeners() {
        // 监听风格变更事件，显示/隐藏对应的参数组
        Utils.events.on(document, 'styleselector-stylechange', (e) => {
            this.switchStyleParams(e.detail.style);
        });
        
        // 重置按钮
        const resetBtn = this.container.querySelector('#resetParams');
        if (resetBtn) {
            Utils.events.on(resetBtn, 'click', () => {
                this.resetToDefaults();
            });
        }
    }

    setupGlobalShortcuts() {
        Utils.events.on(document, 'keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }
            
            // Ctrl+R 重置参数
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.resetToDefaults();
            }
            
            // Ctrl+数字键 快速调整字体大小
            if (e.ctrlKey && /^[1-9]$/.test(e.key)) {
                e.preventDefault();
                const sizes = [24, 32, 48, 64, 80, 96, 128, 160, 200];
                const size = sizes[parseInt(e.key) - 1];
                if (size) {
                    this.setParam('fontSize', size);
                }
            }
        });
    }

    switchStyleParams(styleName) {
        // 隐藏所有风格特定参数
        const paramGroups = this.container.querySelectorAll('.style-params');
        paramGroups.forEach(group => {
            group.style.display = 'none';
            Utils.dom.removeClass(group, 'active');
        });
        
        // 显示当前风格的参数
        const currentGroup = this.container.querySelector(`#${styleName}Params`);
        if (currentGroup) {
            currentGroup.style.display = 'block';
            Utils.dom.addClass(currentGroup, 'active');
        }
        
        this.updateDependencies();
    }

    updateDependencies() {
        Object.entries(this.paramConfigs).forEach(([paramKey, config]) => {
            if (config.dependency) {
                const dependencyValue = this.currentParams[config.dependency];
                const shouldShow = config.dependencyValue.includes(dependencyValue);
                
                const control = this.controls.get(paramKey);
                if (control && control.element) {
                    const controlContainer = control.element.closest('.param-control');
                    if (controlContainer) {
                        controlContainer.style.display = shouldShow ? 'block' : 'none';
                    }
                }
            }
        });
    }

    updateParam(paramKey, value) {
        if (this.currentParams[paramKey] === value) {
            return;
        }
        
        const oldValue = this.currentParams[paramKey];
        this.currentParams[paramKey] = value;
        
        // 更新依赖关系
        this.updateDependencies();
        
        // 触发参数变更事件
        this.emit('paramchange', {
            param: paramKey,
            value,
            oldValue,
            allParams: Utils.deepClone(this.currentParams),
            timestamp: Date.now()
        });
        
        console.log('参数更新:', paramKey, value);
    }

    // 公共方法

    getParam(paramKey) {
        return this.currentParams[paramKey];
    }

    setParam(paramKey, value) {
        const control = this.controls.get(paramKey);
        if (control && control.setValue) {
            control.setValue(value);
            this.updateParam(paramKey, value);
        }
    }

    getAllParams() {
        return Utils.deepClone(this.currentParams);
    }

    setAllParams(params) {
        Object.entries(params).forEach(([key, value]) => {
            if (this.paramConfigs[key]) {
                this.setParam(key, value);
            }
        });
    }

    setControlValue(paramKey, value) {
        const control = this.controls.get(paramKey);
        if (control && control.setValue) {
            control.setValue(value);
        }
    }

    resetToDefaults(category = null) {
        const paramsToReset = category
            ? Object.entries(this.paramConfigs).filter(([_, config]) => config.category === category)
            : Object.entries(this.paramConfigs);

        paramsToReset.forEach(([paramKey, config]) => {
            this.setParam(paramKey, config.default);
        });

        this.emit('reset', {
            category,
            params: this.getAllParams()
        });

        if (window.ComponentManager && window.ComponentManager.toast) {
            window.ComponentManager.toast.success('参数已重置为默认值', 2000);
        }
    }

    // 获取当前风格的参数
    getStyleParams(styleName) {
        return Object.entries(this.currentParams)
            .filter(([key]) => {
                const config = this.paramConfigs[key];
                return config && config.category === styleName;
            })
            .reduce((obj, [key, value]) => {
                obj[key] = value;
                return obj;
            }, {});
    }

    // 验证参数值
    validateParam(paramKey, value) {
        const config = this.paramConfigs[paramKey];
        if (!config) return { isValid: false, error: '未知参数' };

        switch (config.type) {
            case 'range':
                if (value < config.min || value > config.max) {
                    return {
                        isValid: false,
                        error: `值必须在 ${config.min} 到 ${config.max} 之间`
                    };
                }
                break;
            case 'color':
                if (!/^#[0-9A-Fa-f]{6}$/.test(value)) {
                    return {
                        isValid: false,
                        error: '无效的颜色格式'
                    };
                }
                break;
            case 'select':
                if (config.options && !config.options.some(opt => opt.value === value)) {
                    return {
                        isValid: false,
                        error: '选项值无效'
                    };
                }
                break;
        }

        return { isValid: true };
    }

    // 批量验证参数
    validateAllParams() {
        const results = {};
        let allValid = true;

        Object.entries(this.currentParams).forEach(([paramKey, value]) => {
            const result = this.validateParam(paramKey, value);
            results[paramKey] = result;
            if (!result.isValid) {
                allValid = false;
            }
        });

        return {
            allValid,
            results
        };
    }

    // 保存参数配置
    savePreset(name) {
        const preset = {
            name,
            params: Utils.deepClone(this.currentParams),
            createdAt: Date.now(),
            id: Utils.generateId()
        };

        // 这里可以结合存储管理器保存预设
        this.emit('presetsave', { preset });

        return preset;
    }

    // 加载参数配置
    loadPreset(preset) {
        if (!preset || !preset.params) return false;

        this.setAllParams(preset.params);
        this.emit('presetload', { preset });

        return true;
    }

    // 获取参数统计信息
    getParamStats() {
        const stats = {};
        
        Object.entries(this.paramConfigs).forEach(([key, config]) => {
            const category = config.category;
            if (!stats[category]) {
                stats[category] = { count: 0, params: [] };
            }
            stats[category].count++;
            stats[category].params.push({
                key,
                value: this.currentParams[key],
                default: config.default,
                isDefault: this.currentParams[key] === config.default
            });
        });

        return stats;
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
                    console.error(`参数控制事件处理错误 [${event}]:`, error);
                }
            });
        }
        
        // 同时发送全局事件
        Utils.events.emit(document, `paramcontrols-${event}`, data);
    }

    // 销毁模块
    destroy() {
        this.controls.clear();
        this.listeners.clear();
        this.currentParams = {};
        this.container = null;
    }
}

// 导出到全局作用域
window.ParamControls = ParamControls;