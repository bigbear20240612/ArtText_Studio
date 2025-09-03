/**
 * ArtText Studio - 历史记录模块
 * 负责管理历史记录和收藏功能
 */

class History {
    constructor(historySelector, favoritesSelector, storageManager) {
        this.historyContainer = Utils.dom.find(historySelector);
        this.favoritesContainer = Utils.dom.find(favoritesSelector);
        this.storage = storageManager;
        this.listeners = new Map();
        
        // 当前数据
        this.historyItems = [];
        this.favoriteItems = [];
        
        // UI元素
        this.historyList = null;
        this.favoritesList = null;
        this.historyEmpty = null;
        this.favoritesEmpty = null;
        
        this.init();
    }

    init() {
        if (!this.historyContainer || !this.favoritesContainer || !this.storage) {
            console.error('历史记录模块初始化失败');
            return;
        }

        this.setupUI();
        this.setupEventListeners();
        this.loadData();
        this.setupAutoSave();
        
        console.log('历史记录模块初始化完成');
    }

    setupUI() {
        // 历史记录UI
        this.historyList = this.historyContainer.querySelector('#historyList');
        this.historyEmpty = this.historyContainer.querySelector('#historyEmpty');
        
        // 收藏UI
        this.favoritesList = this.favoritesContainer.querySelector('#favoritesList');
        this.favoritesEmpty = this.favoritesContainer.querySelector('#favoritesEmpty');
    }

    setupEventListeners() {
        // 清空按钮
        const clearHistoryBtn = this.historyContainer.querySelector('#clearHistoryBtn');
        const clearFavoritesBtn = this.favoritesContainer.querySelector('#clearFavoritesBtn');
        
        if (clearHistoryBtn) {
            Utils.events.on(clearHistoryBtn, 'click', () => {
                this.showClearConfirmDialog('history');
            });
        }
        
        if (clearFavoritesBtn) {
            Utils.events.on(clearFavoritesBtn, 'click', () => {
                this.showClearConfirmDialog('favorites');
            });
        }
        
        // 监听渲染完成事件，自动保存历史记录
        Utils.events.on(document, 'preview-renderComplete', (e) => {
            this.autoSaveHistory(e.detail);
        });
        
        // 监听应用保存事件
        Utils.events.on(document, 'app-save', () => {
            this.addToFavorites();
        });
    }

    setupAutoSave() {
        // 检查设置中是否启用自动保存
        const settings = this.storage.getSettings();
        this.autoSaveEnabled = settings.autoSaveHistory;
    }

    loadData() {
        // 加载历史记录
        this.historyItems = this.storage.getHistory();
        this.renderHistoryList();
        
        // 加载收藏
        this.favoriteItems = this.storage.getFavorites();
        this.renderFavoritesList();
    }

    autoSaveHistory(renderData) {
        if (!this.autoSaveEnabled || !renderData) return;

        // 确保有有效的文字内容
        if (!renderData.renderData || !renderData.renderData.text.trim()) {
            return;
        }

        const historyItem = this.createHistoryItem(renderData.renderData);
        this.addHistoryItem(historyItem);
    }

    createHistoryItem(renderData) {
        return {
            text: renderData.text,
            style: renderData.style,
            params: Utils.deepClone(renderData.params),
            thumbnail: null, // 将异步生成
            createdAt: Date.now()
        };
    }

    async addHistoryItem(item) {
        // 生成缩略图
        try {
            item.thumbnail = await this.generateThumbnail();
        } catch (error) {
            console.warn('缩略图生成失败:', error);
        }
        
        // 保存到存储
        const success = this.storage.addHistory(item);
        
        if (success) {
            // 更新本地数据
            this.historyItems = this.storage.getHistory();
            this.renderHistoryList();
            
            this.emit('historyAdded', { item });
        }
    }

    async addToFavorites(customData = null) {
        let favoriteData;
        
        if (customData) {
            favoriteData = customData;
        } else {
            // 获取当前预览的数据
            const previewModule = window.app?.modules?.preview;
            if (!previewModule) {
                console.error('无法获取当前预览数据');
                return false;
            }
            
            favoriteData = previewModule.getCurrentRenderData();
        }
        
        if (!favoriteData.text.trim()) {
            if (window.ComponentManager?.toast) {
                window.ComponentManager.toast.warning('请先输入文字内容');
            }
            return false;
        }
        
        // 询问用户输入名称和描述
        const result = await this.showAddFavoriteDialog(favoriteData);
        if (!result) return false;
        
        const favoriteItem = {
            ...favoriteData,
            name: result.name,
            description: result.description,
            tags: result.tags,
            thumbnail: await this.generateThumbnail()
        };
        
        const addResult = this.storage.addFavorite(favoriteItem);
        
        if (addResult.success) {
            this.favoriteItems = this.storage.getFavorites();
            this.renderFavoritesList();
            
            this.emit('favoriteAdded', { item: addResult.item });
            
            if (window.ComponentManager?.toast) {
                window.ComponentManager.toast.success('已添加到收藏');
            }
            
            return true;
        } else {
            if (window.ComponentManager?.toast) {
                window.ComponentManager.toast.warning(addResult.message || '添加收藏失败');
            }
            return false;
        }
    }

    async generateThumbnail() {
        try {
            const previewModule = window.app?.modules?.preview;
            if (!previewModule) return null;
            
            const dataURL = await previewModule.takeScreenshot();
            return dataURL;
        } catch (error) {
            console.warn('缩略图生成失败:', error);
            return null;
        }
    }

    renderHistoryList() {
        if (!this.historyList || !this.historyEmpty) return;
        
        if (this.historyItems.length === 0) {
            this.historyList.style.display = 'none';
            this.historyEmpty.style.display = 'block';
        } else {
            this.historyList.style.display = 'block';
            this.historyEmpty.style.display = 'none';
            
            this.historyList.innerHTML = '';
            
            this.historyItems.forEach(item => {
                const element = this.createHistoryItemElement(item);
                this.historyList.appendChild(element);
            });
        }
    }

    renderFavoritesList() {
        if (!this.favoritesList || !this.favoritesEmpty) return;
        
        if (this.favoriteItems.length === 0) {
            this.favoritesList.style.display = 'none';
            this.favoritesEmpty.style.display = 'block';
        } else {
            this.favoritesList.style.display = 'block';
            this.favoritesEmpty.style.display = 'none';
            
            this.favoritesList.innerHTML = '';
            
            this.favoriteItems.forEach(item => {
                const element = this.createFavoriteItemElement(item);
                this.favoritesList.appendChild(element);
            });
        }
    }

    createHistoryItemElement(item) {
        const element = Utils.dom.createElement('div', {
            className: 'history-item',
            attributes: {
                'data-id': item.id,
                'title': `${item.text} - ${item.style}`,
                'tabindex': '0',
                'role': 'button'
            }
        });

        const thumbnail = Utils.dom.createElement('div', {
            className: 'history-thumbnail'
        });
        
        if (item.thumbnail) {
            thumbnail.style.backgroundImage = `url(${item.thumbnail})`;
            thumbnail.style.backgroundSize = 'cover';
            thumbnail.style.backgroundPosition = 'center';
        }

        const info = Utils.dom.createElement('div', {
            className: 'history-info'
        });

        const text = Utils.dom.createElement('div', {
            className: 'history-text',
            textContent: Utils.text.truncate(item.text, 15)
        });

        const time = Utils.dom.createElement('div', {
            className: 'history-time',
            textContent: Utils.formatDateTime(new Date(item.createdAt))
        });

        info.appendChild(text);
        info.appendChild(time);

        const actions = Utils.dom.createElement('div', {
            className: 'history-actions'
        });

        const useBtn = Utils.dom.createElement('button', {
            className: 'history-action',
            innerHTML: '↩️',
            attributes: { title: '使用此配置' }
        });

        const favoriteBtn = Utils.dom.createElement('button', {
            className: 'history-action',
            innerHTML: '⭐',
            attributes: { title: '添加到收藏' }
        });

        const deleteBtn = Utils.dom.createElement('button', {
            className: 'history-action',
            innerHTML: '🗑️',
            attributes: { title: '删除' }
        });

        // 事件监听
        Utils.events.on(useBtn, 'click', (e) => {
            e.stopPropagation();
            this.useHistoryItem(item);
        });

        Utils.events.on(favoriteBtn, 'click', (e) => {
            e.stopPropagation();
            this.addToFavorites(item);
        });

        Utils.events.on(deleteBtn, 'click', (e) => {
            e.stopPropagation();
            this.deleteHistoryItem(item.id);
        });

        Utils.events.on(element, 'click', () => {
            this.useHistoryItem(item);
        });

        Utils.events.on(element, 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.useHistoryItem(item);
            }
        });

        actions.appendChild(useBtn);
        actions.appendChild(favoriteBtn);
        actions.appendChild(deleteBtn);

        element.appendChild(thumbnail);
        element.appendChild(info);
        element.appendChild(actions);

        return element;
    }

    createFavoriteItemElement(item) {
        const element = Utils.dom.createElement('div', {
            className: 'history-item favorite-item',
            attributes: {
                'data-id': item.id,
                'title': `${item.name || item.text}`,
                'tabindex': '0',
                'role': 'button'
            }
        });

        const thumbnail = Utils.dom.createElement('div', {
            className: 'history-thumbnail'
        });
        
        if (item.thumbnail) {
            thumbnail.style.backgroundImage = `url(${item.thumbnail})`;
            thumbnail.style.backgroundSize = 'cover';
            thumbnail.style.backgroundPosition = 'center';
        }

        const info = Utils.dom.createElement('div', {
            className: 'history-info'
        });

        const name = Utils.dom.createElement('div', {
            className: 'history-text',
            textContent: Utils.text.truncate(item.name || item.text, 15)
        });

        const description = Utils.dom.createElement('div', {
            className: 'history-time',
            textContent: Utils.text.truncate(item.description || '', 20)
        });

        info.appendChild(name);
        info.appendChild(description);

        // 标签显示
        if (item.tags && item.tags.length > 0) {
            const tags = Utils.dom.createElement('div', {
                className: 'favorite-tags'
            });
            
            item.tags.slice(0, 2).forEach(tag => {
                const tagElement = Utils.dom.createElement('span', {
                    className: 'favorite-tag',
                    textContent: tag
                });
                tags.appendChild(tagElement);
            });
            
            info.appendChild(tags);
        }

        const actions = Utils.dom.createElement('div', {
            className: 'history-actions'
        });

        const useBtn = Utils.dom.createElement('button', {
            className: 'history-action',
            innerHTML: '↩️',
            attributes: { title: '使用此配置' }
        });

        const editBtn = Utils.dom.createElement('button', {
            className: 'history-action',
            innerHTML: '✏️',
            attributes: { title: '编辑' }
        });

        const deleteBtn = Utils.dom.createElement('button', {
            className: 'history-action',
            innerHTML: '🗑️',
            attributes: { title: '删除' }
        });

        // 事件监听
        Utils.events.on(useBtn, 'click', (e) => {
            e.stopPropagation();
            this.useFavoriteItem(item);
        });

        Utils.events.on(editBtn, 'click', (e) => {
            e.stopPropagation();
            this.editFavoriteItem(item);
        });

        Utils.events.on(deleteBtn, 'click', (e) => {
            e.stopPropagation();
            this.deleteFavoriteItem(item.id);
        });

        Utils.events.on(element, 'click', () => {
            this.useFavoriteItem(item);
        });

        actions.appendChild(useBtn);
        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        element.appendChild(thumbnail);
        element.appendChild(info);
        element.appendChild(actions);

        return element;
    }

    useHistoryItem(item) {
        this.applyItemConfiguration(item);
        this.emit('historyItemUsed', { item });
        
        if (window.ComponentManager?.toast) {
            window.ComponentManager.toast.success('已应用历史配置');
        }
    }

    useFavoriteItem(item) {
        this.applyItemConfiguration(item);
        this.emit('favoriteItemUsed', { item });
        
        if (window.ComponentManager?.toast) {
            window.ComponentManager.toast.success(`已应用收藏: ${item.name || item.text}`);
        }
    }

    applyItemConfiguration(item) {
        // 应用配置到各个模块
        const app = window.app;
        if (!app) return;

        // 更新文字输入
        if (app.modules.textInput) {
            app.modules.textInput.setText(item.text);
        }

        // 更新风格选择
        if (app.modules.styleSelector) {
            app.modules.styleSelector.selectStyle(item.style);
        }

        // 更新参数控制
        if (app.modules.paramControls && item.params) {
            Object.entries(item.params).forEach(([key, value]) => {
                app.modules.paramControls.setParam(key, value);
            });
        }
    }

    deleteHistoryItem(id) {
        const success = this.storage.removeHistoryItem(id);
        if (success) {
            this.historyItems = this.storage.getHistory();
            this.renderHistoryList();
            this.emit('historyItemDeleted', { id });
        }
    }

    deleteFavoriteItem(id) {
        const success = this.storage.removeFavorite(id);
        if (success) {
            this.favoriteItems = this.storage.getFavorites();
            this.renderFavoritesList();
            this.emit('favoriteItemDeleted', { id });
        }
    }

    async editFavoriteItem(item) {
        const result = await this.showEditFavoriteDialog(item);
        if (result) {
            const success = this.storage.updateFavorite(item.id, {
                name: result.name,
                description: result.description,
                tags: result.tags
            });
            
            if (success) {
                this.favoriteItems = this.storage.getFavorites();
                this.renderFavoritesList();
                this.emit('favoriteItemUpdated', { item, updates: result });
                
                if (window.ComponentManager?.toast) {
                    window.ComponentManager.toast.success('收藏已更新');
                }
            }
        }
    }

    showClearConfirmDialog(type) {
        const typeName = type === 'history' ? '历史记录' : '收藏';
        const count = type === 'history' ? this.historyItems.length : this.favoriteItems.length;
        
        if (count === 0) {
            if (window.ComponentManager?.toast) {
                window.ComponentManager.toast.info(`${typeName}为空`);
            }
            return;
        }
        
        const confirmed = confirm(`确定要清空所有${typeName}吗？共 ${count} 项将被删除，此操作不可恢复。`);
        
        if (confirmed) {
            if (type === 'history') {
                this.clearHistory();
            } else {
                this.clearFavorites();
            }
        }
    }

    clearHistory() {
        const success = this.storage.clearHistory();
        if (success) {
            this.historyItems = [];
            this.renderHistoryList();
            this.emit('historyCleared');
            
            if (window.ComponentManager?.toast) {
                window.ComponentManager.toast.success('历史记录已清空');
            }
        }
    }

    clearFavorites() {
        const success = this.storage.clearFavorites();
        if (success) {
            this.favoriteItems = [];
            this.renderFavoritesList();
            this.emit('favoritesCleared');
            
            if (window.ComponentManager?.toast) {
                window.ComponentManager.toast.success('收藏已清空');
            }
        }
    }

    async showAddFavoriteDialog(data) {
        return new Promise((resolve) => {
            // 创建对话框内容
            const dialogContent = `
                <div class="param-control">
                    <label class="param-label" for="favoriteName">收藏名称 *</label>
                    <input type="text" id="favoriteName" class="input" value="${data.text}" maxlength="50" required>
                </div>
                <div class="param-control">
                    <label class="param-label" for="favoriteDescription">描述</label>
                    <textarea id="favoriteDescription" class="input textarea" placeholder="可选的描述信息" maxlength="200"></textarea>
                </div>
                <div class="param-control">
                    <label class="param-label" for="favoriteTags">标签</label>
                    <input type="text" id="favoriteTags" class="input" placeholder="用逗号分隔多个标签">
                </div>
            `;
            
            // 显示对话框（简化实现，实际项目中可能使用更复杂的模态框）
            const name = prompt('收藏名称:', data.text);
            if (!name) {
                resolve(null);
                return;
            }
            
            const description = prompt('描述 (可选):', '') || '';
            const tagsInput = prompt('标签 (用逗号分隔):', '') || '';
            const tags = tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
            
            resolve({ name, description, tags });
        });
    }

    async showEditFavoriteDialog(item) {
        return new Promise((resolve) => {
            const name = prompt('收藏名称:', item.name || item.text);
            if (!name) {
                resolve(null);
                return;
            }
            
            const description = prompt('描述:', item.description || '') || '';
            const tagsInput = prompt('标签 (用逗号分隔):', (item.tags || []).join(', ')) || '';
            const tags = tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
            
            resolve({ name, description, tags });
        });
    }

    // 搜索功能
    searchHistory(query) {
        const results = this.storage.searchHistory(query);
        // 临时显示搜索结果
        this.renderHistorySearchResults(results);
    }

    searchFavorites(query) {
        const results = this.storage.searchFavorites(query);
        this.renderFavoritesSearchResults(results);
    }

    renderHistorySearchResults(results) {
        // 实现搜索结果显示
        this.historyItems = results;
        this.renderHistoryList();
    }

    renderFavoritesSearchResults(results) {
        this.favoriteItems = results;
        this.renderFavoritesList();
    }

    // 获取统计信息
    getStats() {
        return {
            historyCount: this.historyItems.length,
            favoritesCount: this.favoriteItems.length,
            historyStats: this.storage.getHistoryStats(),
            autoSaveEnabled: this.autoSaveEnabled,
            totalTags: this.storage.getAllTags().length
        };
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
                    console.error(`历史记录事件处理错误 [${event}]:`, error);
                }
            });
        }
        
        // 同时发送全局事件
        Utils.events.emit(document, `history-${event}`, data);
    }

    // 销毁模块
    destroy() {
        this.historyContainer = null;
        this.favoritesContainer = null;
        this.storage = null;
        this.listeners.clear();
        this.historyItems = [];
        this.favoriteItems = [];
    }
}

// 导出到全局作用域
window.History = History;