/**
 * ArtText Studio - 存储管理器
 * 负责处理历史记录、收藏、设置等数据的本地存储
 */

class StorageManager {
    constructor() {
        this.keys = {
            history: 'arttext_history',
            favorites: 'arttext_favorites', 
            settings: 'arttext_settings',
            user_preferences: 'arttext_user_preferences',
            temp_data: 'arttext_temp'
        };
        
        this.maxItems = {
            history: 50,
            favorites: 100
        };
        
        // 检查存储可用性
        this.isAvailable = this.checkStorageAvailability();
        
        if (!this.isAvailable) {
            console.warn('本地存储不可用，将使用内存存储');
            this.memoryStorage = new Map();
        }
    }

    // 检查本地存储可用性
    checkStorageAvailability() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }

    // 通用存储方法
    set(key, value, options = {}) {
        try {
            const data = {
                value,
                timestamp: Date.now(),
                version: window.ArtTextStudio.version,
                ...options
            };
            
            const serialized = JSON.stringify(data);
            
            if (this.isAvailable) {
                localStorage.setItem(key, serialized);
            } else {
                this.memoryStorage.set(key, serialized);
            }
            
            return true;
        } catch (error) {
            console.error(`存储失败 [${key}]:`, error);
            return false;
        }
    }

    // 通用读取方法
    get(key, defaultValue = null) {
        try {
            let item;
            
            if (this.isAvailable) {
                item = localStorage.getItem(key);
            } else {
                item = this.memoryStorage.get(key);
            }
            
            if (!item) return defaultValue;
            
            const data = JSON.parse(item);
            
            // 检查数据版本和有效期
            if (this.isDataExpired(data)) {
                this.remove(key);
                return defaultValue;
            }
            
            return data.value;
        } catch (error) {
            console.error(`读取存储失败 [${key}]:`, error);
            return defaultValue;
        }
    }

    // 删除存储项
    remove(key) {
        try {
            if (this.isAvailable) {
                localStorage.removeItem(key);
            } else {
                this.memoryStorage.delete(key);
            }
            return true;
        } catch (error) {
            console.error(`删除存储失败 [${key}]:`, error);
            return false;
        }
    }

    // 清空所有存储
    clear() {
        try {
            if (this.isAvailable) {
                // 只清除应用相关的存储项
                Object.values(this.keys).forEach(key => {
                    localStorage.removeItem(key);
                });
            } else {
                this.memoryStorage.clear();
            }
            return true;
        } catch (error) {
            console.error('清空存储失败:', error);
            return false;
        }
    }

    // 检查数据是否过期
    isDataExpired(data, maxAge = 30 * 24 * 60 * 60 * 1000) { // 默认30天
        if (!data.timestamp) return false;
        return Date.now() - data.timestamp > maxAge;
    }

    // ========== 历史记录管理 ==========

    // 添加历史记录
    addHistory(item) {
        const history = this.getHistory();
        const newItem = {
            id: Utils.generateId(),
            text: item.text,
            style: item.style,
            params: Utils.deepClone(item.params),
            thumbnail: item.thumbnail || null,
            createdAt: Date.now(),
            ...item
        };
        
        // 检查是否已存在相同的记录
        const existingIndex = history.findIndex(h => 
            h.text === newItem.text && h.style === newItem.style
        );
        
        if (existingIndex !== -1) {
            // 更新现有记录的时间
            history[existingIndex].createdAt = newItem.createdAt;
            history.splice(existingIndex, 1); // 移除旧位置
        }
        
        // 添加到开头
        history.unshift(newItem);
        
        // 限制数量
        if (history.length > this.maxItems.history) {
            history.splice(this.maxItems.history);
        }
        
        return this.set(this.keys.history, history);
    }

    // 获取历史记录
    getHistory() {
        return this.get(this.keys.history, []);
    }

    // 删除历史记录项
    removeHistoryItem(id) {
        const history = this.getHistory();
        const filtered = history.filter(item => item.id !== id);
        return this.set(this.keys.history, filtered);
    }

    // 清空历史记录
    clearHistory() {
        return this.set(this.keys.history, []);
    }

    // 搜索历史记录
    searchHistory(query) {
        const history = this.getHistory();
        const lowerQuery = query.toLowerCase();
        
        return history.filter(item => 
            item.text.toLowerCase().includes(lowerQuery) ||
            item.style.toLowerCase().includes(lowerQuery)
        );
    }

    // 获取历史记录统计
    getHistoryStats() {
        const history = this.getHistory();
        const styles = {};
        
        history.forEach(item => {
            styles[item.style] = (styles[item.style] || 0) + 1;
        });
        
        return {
            total: history.length,
            styles,
            mostUsedStyle: Object.keys(styles).reduce((a, b) => 
                styles[a] > styles[b] ? a : b, Object.keys(styles)[0]
            ),
            oldestItem: history[history.length - 1],
            newestItem: history[0]
        };
    }

    // ========== 收藏管理 ==========

    // 添加收藏
    addFavorite(item) {
        const favorites = this.getFavorites();
        const newItem = {
            id: Utils.generateId(),
            text: item.text,
            style: item.style,
            params: Utils.deepClone(item.params),
            thumbnail: item.thumbnail || null,
            name: item.name || item.text,
            description: item.description || '',
            tags: item.tags || [],
            createdAt: Date.now(),
            ...item
        };
        
        // 检查是否已收藏
        const exists = favorites.some(f => 
            f.text === newItem.text && f.style === newItem.style
        );
        
        if (exists) {
            return { success: false, message: '已经收藏过了' };
        }
        
        favorites.unshift(newItem);
        
        // 限制数量
        if (favorites.length > this.maxItems.favorites) {
            favorites.splice(this.maxItems.favorites);
        }
        
        const success = this.set(this.keys.favorites, favorites);
        return { success, item: newItem };
    }

    // 获取收藏列表
    getFavorites() {
        return this.get(this.keys.favorites, []);
    }

    // 删除收藏项
    removeFavorite(id) {
        const favorites = this.getFavorites();
        const filtered = favorites.filter(item => item.id !== id);
        return this.set(this.keys.favorites, filtered);
    }

    // 更新收藏项
    updateFavorite(id, updates) {
        const favorites = this.getFavorites();
        const index = favorites.findIndex(item => item.id === id);
        
        if (index === -1) return false;
        
        Object.assign(favorites[index], updates, { updatedAt: Date.now() });
        return this.set(this.keys.favorites, favorites);
    }

    // 清空收藏
    clearFavorites() {
        return this.set(this.keys.favorites, []);
    }

    // 搜索收藏
    searchFavorites(query) {
        const favorites = this.getFavorites();
        const lowerQuery = query.toLowerCase();
        
        return favorites.filter(item => 
            item.name.toLowerCase().includes(lowerQuery) ||
            item.text.toLowerCase().includes(lowerQuery) ||
            item.description.toLowerCase().includes(lowerQuery) ||
            item.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
        );
    }

    // 按标签过滤收藏
    getFavoritesByTag(tag) {
        const favorites = this.getFavorites();
        return favorites.filter(item => 
            item.tags && item.tags.includes(tag)
        );
    }

    // 获取所有标签
    getAllTags() {
        const favorites = this.getFavorites();
        const tags = new Set();
        
        favorites.forEach(item => {
            if (item.tags) {
                item.tags.forEach(tag => tags.add(tag));
            }
        });
        
        return Array.from(tags).sort();
    }

    // ========== 设置管理 ==========

    // 保存应用设置
    saveSettings(settings) {
        return this.set(this.keys.settings, settings);
    }

    // 获取应用设置
    getSettings() {
        const defaultSettings = {
            autoSaveHistory: true,
            maxHistoryItems: 20,
            renderQuality: 2,
            defaultExportFormat: 'png',
            theme: 'light',
            language: 'zh-CN',
            showWelcome: true,
            autoBackup: true
        };
        
        const savedSettings = this.get(this.keys.settings, {});
        return Object.assign({}, defaultSettings, savedSettings);
    }

    // 更新设置项
    updateSetting(key, value) {
        const settings = this.getSettings();
        settings[key] = value;
        return this.saveSettings(settings);
    }

    // 重置设置为默认值
    resetSettings() {
        return this.remove(this.keys.settings);
    }

    // ========== 用户偏好管理 ==========

    // 保存用户偏好
    saveUserPreferences(preferences) {
        return this.set(this.keys.user_preferences, preferences);
    }

    // 获取用户偏好
    getUserPreferences() {
        return this.get(this.keys.user_preferences, {
            favoriteStyles: [],
            recentColors: [],
            customFonts: [],
            shortcuts: {}
        });
    }

    // 添加最近使用的颜色
    addRecentColor(color) {
        const prefs = this.getUserPreferences();
        const colors = prefs.recentColors || [];
        
        // 移除重复的颜色
        const filtered = colors.filter(c => c !== color);
        filtered.unshift(color);
        
        // 限制数量
        if (filtered.length > 12) {
            filtered.splice(12);
        }
        
        prefs.recentColors = filtered;
        return this.saveUserPreferences(prefs);
    }

    // 添加喜爱的风格
    addFavoriteStyle(style) {
        const prefs = this.getUserPreferences();
        const styles = prefs.favoriteStyles || [];
        
        if (!styles.includes(style)) {
            styles.unshift(style);
            prefs.favoriteStyles = styles;
            return this.saveUserPreferences(prefs);
        }
        
        return true;
    }

    // ========== 临时数据管理 ==========

    // 保存临时数据
    saveTempData(key, data, ttl = 60 * 60 * 1000) { // 默认1小时
        return this.set(`${this.keys.temp_data}_${key}`, data, {
            expires: Date.now() + ttl
        });
    }

    // 获取临时数据
    getTempData(key, defaultValue = null) {
        const data = this.get(`${this.keys.temp_data}_${key}`, null);
        
        if (data && data.expires && Date.now() > data.expires) {
            this.remove(`${this.keys.temp_data}_${key}`);
            return defaultValue;
        }
        
        return data || defaultValue;
    }

    // 清理过期的临时数据
    cleanupTempData() {
        const keys = [];
        
        if (this.isAvailable) {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(this.keys.temp_data)) {
                    keys.push(key);
                }
            }
        } else {
            for (const [key] of this.memoryStorage.entries()) {
                if (key.startsWith(this.keys.temp_data)) {
                    keys.push(key);
                }
            }
        }
        
        let cleaned = 0;
        keys.forEach(key => {
            const data = this.get(key);
            if (data && data.expires && Date.now() > data.expires) {
                this.remove(key);
                cleaned++;
            }
        });
        
        return cleaned;
    }

    // ========== 数据导入导出 ==========

    // 导出所有数据
    exportAllData() {
        const data = {
            version: window.ArtTextStudio.version,
            exportedAt: Date.now(),
            history: this.getHistory(),
            favorites: this.getFavorites(),
            settings: this.getSettings(),
            userPreferences: this.getUserPreferences()
        };
        
        return data;
    }

    // 导入数据
    importData(data, options = {}) {
        const { 
            mergeHistory = true, 
            mergeFavorites = true, 
            overrideSettings = false 
        } = options;
        
        try {
            if (data.history && mergeHistory) {
                const currentHistory = this.getHistory();
                const mergedHistory = this.mergeArraysById(currentHistory, data.history);
                this.set(this.keys.history, mergedHistory);
            }
            
            if (data.favorites && mergeFavorites) {
                const currentFavorites = this.getFavorites();
                const mergedFavorites = this.mergeArraysById(currentFavorites, data.favorites);
                this.set(this.keys.favorites, mergedFavorites);
            }
            
            if (data.settings && overrideSettings) {
                this.saveSettings(data.settings);
            }
            
            if (data.userPreferences) {
                const currentPrefs = this.getUserPreferences();
                const mergedPrefs = Object.assign({}, currentPrefs, data.userPreferences);
                this.saveUserPreferences(mergedPrefs);
            }
            
            return { success: true };
            
        } catch (error) {
            console.error('数据导入失败:', error);
            return { success: false, error: error.message };
        }
    }

    // 合并数组（基于ID）
    mergeArraysById(current, imported) {
        const merged = [...current];
        const currentIds = new Set(current.map(item => item.id));
        
        imported.forEach(item => {
            if (!currentIds.has(item.id)) {
                merged.push(item);
            }
        });
        
        return merged;
    }

    // ========== 存储信息和统计 ==========

    // 获取存储使用情况
    getStorageInfo() {
        if (!this.isAvailable) {
            return {
                available: false,
                type: 'memory',
                usage: this.memoryStorage.size,
                quota: 'unlimited'
            };
        }
        
        try {
            const usage = new Blob(Object.values(localStorage)).size;
            const quota = 5 * 1024 * 1024; // 估算5MB配额
            
            return {
                available: true,
                type: 'localStorage',
                usage,
                quota,
                usageFormatted: Utils.file.formatSize(usage),
                quotaFormatted: Utils.file.formatSize(quota),
                usagePercent: Math.round((usage / quota) * 100)
            };
        } catch (error) {
            return {
                available: true,
                type: 'localStorage',
                usage: 0,
                quota: 0,
                error: error.message
            };
        }
    }

    // 获取详细统计
    getDetailedStats() {
        return {
            storage: this.getStorageInfo(),
            history: {
                count: this.getHistory().length,
                maxCount: this.maxItems.history,
                stats: this.getHistoryStats()
            },
            favorites: {
                count: this.getFavorites().length,
                maxCount: this.maxItems.favorites,
                tags: this.getAllTags()
            },
            settings: this.getSettings(),
            userPreferences: this.getUserPreferences(),
            tempDataCleaned: this.cleanupTempData()
        };
    }

    // 优化存储（清理和压缩）
    optimizeStorage() {
        const cleaned = this.cleanupTempData();
        
        // 清理过旧的历史记录
        const history = this.getHistory();
        const oneMonthAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
        const recentHistory = history.filter(item => item.createdAt > oneMonthAgo);
        
        if (recentHistory.length !== history.length) {
            this.set(this.keys.history, recentHistory);
        }
        
        return {
            tempDataCleaned: cleaned,
            historyItemsRemoved: history.length - recentHistory.length,
            storageOptimized: true
        };
    }
}

// 导出到全局作用域
window.StorageManager = StorageManager;