/**
 * ArtText Studio - 文字输入模块
 * 负责处理文字输入的交互和验证
 */

class TextInput {
    constructor(inputSelector, counterSelector) {
        this.input = Utils.dom.find(inputSelector);
        this.counter = Utils.dom.find(counterSelector);
        this.maxLength = window.ArtTextStudio.config.maxTextLength;
        this.currentText = '';
        this.listeners = new Map();
        
        // 防抖处理
        this.debouncedUpdate = Utils.debounce(
            this.handleTextChange.bind(this), 
            window.ArtTextStudio.config.debounceDelay
        );
        
        this.init();
    }

    init() {
        if (!this.input) {
            console.error('文字输入框未找到');
            return;
        }

        this.setupEventListeners();
        this.updateCounter();
        
        // 设置初始值
        if (this.input.value.trim()) {
            this.currentText = this.input.value.trim();
            this.handleTextChange();
        }
        
        console.log('文字输入模块初始化完成');
    }

    setupEventListeners() {
        // 输入事件
        Utils.events.on(this.input, 'input', this.onInput.bind(this));
        Utils.events.on(this.input, 'keydown', this.onKeyDown.bind(this));
        Utils.events.on(this.input, 'paste', this.onPaste.bind(this));
        Utils.events.on(this.input, 'focus', this.onFocus.bind(this));
        Utils.events.on(this.input, 'blur', this.onBlur.bind(this));
        
        // 全局键盘事件
        Utils.events.on(document, 'keydown', this.onGlobalKeyDown.bind(this));
    }

    onInput(e) {
        const value = e.target.value;
        
        // 长度限制
        if (value.length > this.maxLength) {
            e.target.value = value.substring(0, this.maxLength);
            this.showLengthWarning();
        }
        
        this.updateCounter();
        this.debouncedUpdate();
    }

    onKeyDown(e) {
        // Enter键触发立即更新
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.handleTextChange();
        }
        
        // Ctrl+A 全选
        if (e.ctrlKey && e.key === 'a') {
            e.preventDefault();
            this.input.select();
        }
        
        // Escape 清空输入
        if (e.key === 'Escape') {
            this.clear();
        }
    }

    onPaste(e) {
        // 处理粘贴事件
        setTimeout(() => {
            const value = this.input.value;
            if (value.length > this.maxLength) {
                this.input.value = value.substring(0, this.maxLength);
                this.showLengthWarning();
            }
            this.updateCounter();
            this.debouncedUpdate();
        }, 10);
    }

    onFocus(e) {
        Utils.dom.addClass(this.input.parentNode, 'focused');
        this.emit('focus', { text: this.currentText });
    }

    onBlur(e) {
        Utils.dom.removeClass(this.input.parentNode, 'focused');
        this.handleTextChange(); // 失焦时立即更新
        this.emit('blur', { text: this.currentText });
    }

    onGlobalKeyDown(e) {
        // 全局快捷键处理
        if (e.ctrlKey) {
            switch (e.key) {
                case 'l': // Ctrl+L 聚焦到输入框
                    if (!this.input.matches(':focus')) {
                        e.preventDefault();
                        this.focus();
                    }
                    break;
                case 'k': // Ctrl+K 清空输入
                    if (!this.input.matches(':focus')) {
                        e.preventDefault();
                        this.clear();
                    }
                    break;
            }
        }
    }

    handleTextChange() {
        const newText = this.input.value.trim();
        
        if (newText !== this.currentText) {
            const oldText = this.currentText;
            this.currentText = newText;
            
            // 验证文字
            const validation = this.validateText(newText);
            this.updateValidationState(validation);
            
            // 触发变更事件
            this.emit('textchange', {
                text: newText,
                oldText,
                validation,
                timestamp: Date.now()
            });
            
            console.log('文字更新:', newText);
        }
    }

    validateText(text) {
        const validation = Utils.text.validate(text);
        
        return {
            ...validation,
            hasSpecialChars: /[^\u4e00-\u9fa5a-zA-Z0-9\s]/.test(text),
            wordCount: text.split(/\s+/).filter(word => word.length > 0).length,
            charTypes: this.analyzeCharTypes(text)
        };
    }

    analyzeCharTypes(text) {
        const types = {
            chinese: 0,
            english: 0,
            numbers: 0,
            punctuation: 0,
            spaces: 0,
            special: 0
        };
        
        for (const char of text) {
            if (/[\u4e00-\u9fa5]/.test(char)) {
                types.chinese++;
            } else if (/[a-zA-Z]/.test(char)) {
                types.english++;
            } else if (/[0-9]/.test(char)) {
                types.numbers++;
            } else if (/[.,;:!?，。；：！？]/.test(char)) {
                types.punctuation++;
            } else if (/\s/.test(char)) {
                types.spaces++;
            } else {
                types.special++;
            }
        }
        
        return types;
    }

    updateValidationState(validation) {
        const container = this.input.parentNode;
        
        // 移除之前的验证样式
        Utils.dom.removeClass(container, 'input-valid');
        Utils.dom.removeClass(container, 'input-warning');
        Utils.dom.removeClass(container, 'input-error');
        
        if (validation.isEmpty) {
            // 空文本状态
            Utils.dom.addClass(container, 'input-empty');
        } else if (!validation.isValid) {
            if (validation.tooLong) {
                Utils.dom.addClass(container, 'input-error');
            } else {
                Utils.dom.addClass(container, 'input-warning');
            }
        } else {
            Utils.dom.addClass(container, 'input-valid');
            Utils.dom.removeClass(container, 'input-empty');
        }
    }

    updateCounter() {
        if (!this.counter) return;
        
        const currentLength = this.input.value.length;
        const percentage = (currentLength / this.maxLength) * 100;
        
        this.counter.textContent = `${currentLength}/${this.maxLength}`;
        
        // 更新计数器样式
        Utils.dom.removeClass(this.counter, 'warning', 'error');
        
        if (percentage >= 100) {
            Utils.dom.addClass(this.counter, 'error');
        } else if (percentage >= 80) {
            Utils.dom.addClass(this.counter, 'warning');
        }
    }

    showLengthWarning() {
        if (window.ComponentManager && window.ComponentManager.toast) {
            window.ComponentManager.toast.warning(
                `文字长度不能超过 ${this.maxLength} 个字符`, 
                2000
            );
        }
    }

    // 公共方法

    getText() {
        return this.currentText;
    }

    setText(text) {
        const limitedText = text.substring(0, this.maxLength);
        this.input.value = limitedText;
        this.updateCounter();
        this.handleTextChange();
    }

    clear() {
        this.input.value = '';
        this.updateCounter();
        this.handleTextChange();
        this.emit('clear');
    }

    focus() {
        this.input.focus();
        this.input.select();
    }

    disable() {
        this.input.disabled = true;
        Utils.dom.addClass(this.input.parentNode, 'disabled');
    }

    enable() {
        this.input.disabled = false;
        Utils.dom.removeClass(this.input.parentNode, 'disabled');
    }

    // 设置占位符文本
    setPlaceholder(text) {
        this.input.placeholder = text;
    }

    // 插入文本到光标位置
    insertText(text) {
        const start = this.input.selectionStart;
        const end = this.input.selectionEnd;
        const currentValue = this.input.value;
        
        const newValue = currentValue.substring(0, start) + text + currentValue.substring(end);
        
        if (newValue.length <= this.maxLength) {
            this.input.value = newValue;
            this.input.setSelectionRange(start + text.length, start + text.length);
            this.updateCounter();
            this.handleTextChange();
        } else {
            this.showLengthWarning();
        }
    }

    // 获取选中的文本
    getSelectedText() {
        const start = this.input.selectionStart;
        const end = this.input.selectionEnd;
        return this.input.value.substring(start, end);
    }

    // 替换选中的文本
    replaceSelectedText(text) {
        const start = this.input.selectionStart;
        const end = this.input.selectionEnd;
        const currentValue = this.input.value;
        
        const newValue = currentValue.substring(0, start) + text + currentValue.substring(end);
        
        if (newValue.length <= this.maxLength) {
            this.input.value = newValue;
            this.input.setSelectionRange(start + text.length, start + text.length);
            this.updateCounter();
            this.handleTextChange();
        } else {
            this.showLengthWarning();
        }
    }

    // 获取文本统计信息
    getTextStats() {
        const text = this.currentText;
        const validation = this.validateText(text);
        
        return {
            text,
            length: text.length,
            maxLength: this.maxLength,
            validation,
            isEmpty: validation.isEmpty,
            isValid: validation.isValid,
            usage: Math.round((text.length / this.maxLength) * 100),
            readingTime: Math.ceil(text.length / 200) // 估算阅读时间（每分钟200字）
        };
    }

    // 撤销功能（简单实现）
    setupUndo() {
        this.history = [];
        this.historyIndex = -1;
        this.maxHistorySize = 50;
        
        // 保存当前状态到历史
        this.saveToHistory(this.currentText);
    }

    saveToHistory(text) {
        if (!this.history) return;
        
        // 如果文本没有变化，不保存
        if (this.history[this.historyIndex] === text) return;
        
        // 移除当前位置之后的历史
        this.history = this.history.slice(0, this.historyIndex + 1);
        
        // 添加新状态
        this.history.push(text);
        this.historyIndex++;
        
        // 限制历史大小
        if (this.history.length > this.maxHistorySize) {
            this.history.shift();
            this.historyIndex--;
        }
    }

    undo() {
        if (!this.history || this.historyIndex <= 0) return false;
        
        this.historyIndex--;
        const text = this.history[this.historyIndex];
        this.setText(text);
        return true;
    }

    redo() {
        if (!this.history || this.historyIndex >= this.history.length - 1) return false;
        
        this.historyIndex++;
        const text = this.history[this.historyIndex];
        this.setText(text);
        return true;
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
                    console.error(`文字输入事件处理错误 [${event}]:`, error);
                }
            });
        }
        
        // 同时发送全局事件
        Utils.events.emit(document, `textinput-${event}`, data);
    }

    // 销毁模块
    destroy() {
        // 移除事件监听器
        if (this.input) {
            this.input.removeEventListener('input', this.onInput);
            this.input.removeEventListener('keydown', this.onKeyDown);
            this.input.removeEventListener('paste', this.onPaste);
            this.input.removeEventListener('focus', this.onFocus);
            this.input.removeEventListener('blur', this.onBlur);
        }
        
        // 清理引用
        this.input = null;
        this.counter = null;
        this.listeners.clear();
        this.history = null;
    }
}

// 导出到全局作用域
window.TextInput = TextInput;