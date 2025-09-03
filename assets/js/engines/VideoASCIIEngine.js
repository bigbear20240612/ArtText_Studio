/**
 * ArtText Studio 3.0 - 视频转ASCII引擎
 * 支持视频到ASCII动画的批量处理
 */

class VideoASCIIEngine {
    constructor() {
        this.name = 'VideoASCIIEngine';
        this.version = '3.0';
        this.isActive = false;
        
        // 引擎状态
        this.state = {
            video: null,
            processingMode: 'client', // client, cloud
            outputWidth: 60,
            outputHeight: 30,
            frameRate: 10,
            charset: 'blocks',
            quality: 'medium',
            outputFormat: 'gif', // gif, html5, frames
            duration: 0,
            currentFrame: 0,
            totalFrames: 0,
            processing: false,
            progress: 0
        };
        
        // 处理模式配置
        this.processingModes = {
            client: {
                name: '客户端处理',
                description: '适合小文件(<10MB)，速度快',
                maxSize: 10 * 1024 * 1024,
                maxDuration: 10 * 60 // 10分钟
            },
            cloud: {
                name: '云端处理',
                description: '适合大文件，质量高',
                maxSize: 1024 * 1024 * 1024, // 1GB
                maxDuration: 60 * 60 // 60分钟
            }
        };
        
        // 质量配置
        this.qualityLevels = {
            low: { scale: 0.5, fps: 5 },
            medium: { scale: 1.0, fps: 10 },
            high: { scale: 1.5, fps: 15 },
            ultra: { scale: 2.0, fps: 20 }
        };
        
        // 渲染配置
        this.videoElement = null;
        this.canvas = null;
        this.ctx = null;
        this.outputElement = null;
        this.eventBus = null;
        this.stateManager = null;
        
        // 处理队列
        this.processingQueue = [];
        this.currentProcessing = null;
        
        this.init();
    }
    
    init() {
        console.log('VideoASCIIEngine: 正在初始化视频转ASCII引擎...');
    }
    
    setDependencies(eventBus, stateManager) {
        this.eventBus = eventBus;
        this.stateManager = stateManager;
    }
    
    async activate(options = {}) {
        console.log('VideoASCIIEngine: 正在激活视频转ASCII引擎...');
        
        this.isActive = true;
        await this.restoreState();
        this.initUI();
        this.render();
        
        if (this.eventBus) {
            this.eventBus.emit('videoascii:activated', {
                engine: this,
                state: this.state
            });
        }
    }
    
    async deactivate() {
        this.isActive = false;
        await this.saveState();
        this.cleanupUI();
        
        if (this.eventBus) {
            this.eventBus.emit('videoascii:deactivated', { engine: this });
        }
    }
    
    initUI() {
        this.initVideoUploader();
        this.initProcessingModeSelector();
        this.initParameterControls();
        this.initPreviewArea();
        this.initProgressDisplay();
    }
    
    initVideoUploader() {
        const uploader = document.getElementById('video-uploader');
        if (uploader) {
            uploader.addEventListener('change', (e) => {
                this.handleVideoUpload(e.target.files[0]);
            });
        }
        
        const dropZone = document.getElementById('video-drop-zone');
        if (dropZone) {
            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('drag-over');
            });
            
            dropZone.addEventListener('dragleave', () => {
                dropZone.classList.remove('drag-over');
            });
            
            dropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropZone.classList.remove('drag-over');
                const file = e.dataTransfer.files[0];
                if (file && file.type.startsWith('video/')) {
                    this.handleVideoUpload(file);
                }
            });
        }
    }
    
    initProcessingModeSelector() {
        const modeSelector = document.getElementById('processing-mode-selector');
        if (modeSelector) {
            modeSelector.innerHTML = '';
            
            Object.entries(this.processingModes).forEach(([key, mode]) => {
                const modeOption = document.createElement('div');
                modeOption.className = `processing-mode ${key === this.state.processingMode ? 'active' : ''}`;
                modeOption.setAttribute('data-mode', key);
                modeOption.innerHTML = `
                    <div class="processing-mode-icon">${key === 'client' ? '💻' : '☁️'}</div>
                    <div class="processing-mode-title">${mode.name}</div>
                    <div class="processing-mode-description">${mode.description}</div>
                    <div class="processing-mode-specs">
                        最大文件: ${Math.round(mode.maxSize / 1024 / 1024)}MB<br>
                        最长时长: ${Math.round(mode.maxDuration / 60)}分钟
                    </div>
                `;
                
                modeOption.addEventListener('click', () => {
                    this.updateProcessingMode(key);
                });
                
                modeSelector.appendChild(modeOption);
            });
        }
    }
    
    initParameterControls() {
        // 输出尺寸控制
        this.initRangeControl('video-output-width', this.state.outputWidth, 20, 120, (value) => {
            this.updateOutputWidth(parseInt(value));
        });
        
        this.initRangeControl('video-output-height', this.state.outputHeight, 10, 60, (value) => {
            this.updateOutputHeight(parseInt(value));
        });
        
        // 帧率控制
        this.initRangeControl('video-frame-rate', this.state.frameRate, 1, 30, (value) => {
            this.updateFrameRate(parseInt(value));
        });
        
        // 质量选择
        this.initSelectControl('video-quality', this.state.quality, (value) => {
            this.updateQuality(value);
        });
        
        // 输出格式选择
        this.initSelectControl('video-output-format', this.state.outputFormat, (value) => {
            this.updateOutputFormat(value);
        });
        
        // 字符集选择
        this.initSelectControl('video-charset', this.state.charset, (value) => {
            this.updateCharset(value);
        });
    }
    
    initPreviewArea() {
        // 创建视频预览元素
        this.videoElement = document.getElementById('video-preview');
        if (!this.videoElement) {
            this.videoElement = document.createElement('video');
            this.videoElement.id = 'video-preview';
            this.videoElement.controls = true;
            this.videoElement.style.width = '100%';
            this.videoElement.style.maxHeight = '300px';
            this.videoElement.style.backgroundColor = '#000';
            this.videoElement.style.borderRadius = 'var(--border-radius-lg)';
        }
        
        // 创建处理画布
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // 输出区域
        this.outputElement = document.getElementById('video-ascii-output');
        if (this.outputElement) {
            this.outputElement.style.fontFamily = 'JetBrains Mono, Consolas, Monaco, Courier New, monospace';
            this.outputElement.style.lineHeight = '1';
            this.outputElement.style.whiteSpace = 'pre';
            this.outputElement.style.fontSize = '6px';
            this.outputElement.style.background = 'var(--video-background)';
            this.outputElement.style.color = 'var(--video-text-primary)';
            this.outputElement.style.padding = '20px';
            this.outputElement.style.borderRadius = 'var(--border-radius-lg)';
            this.outputElement.style.border = '1px solid var(--video-border)';
            this.outputElement.style.overflow = 'auto';
            this.outputElement.style.maxHeight = '400px';
        }
    }
    
    initProgressDisplay() {
        const progressContainer = document.getElementById('video-progress-container');
        if (progressContainer) {
            progressContainer.innerHTML = `
                <div class="processing-progress" style="display: none;">
                    <div class="progress-header">
                        <span class="progress-title">处理视频中...</span>
                        <span class="progress-percentage">0%</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar" style="width: 0%;"></div>
                    </div>
                    <div class="progress-steps">
                        <div class="progress-step">
                            <div class="progress-step-icon">1</div>
                            <div class="progress-step-label">解析视频</div>
                        </div>
                        <div class="progress-step">
                            <div class="progress-step-icon">2</div>
                            <div class="progress-step-label">提取帧</div>
                        </div>
                        <div class="progress-step">
                            <div class="progress-step-icon">3</div>
                            <div class="progress-step-label">转换ASCII</div>
                        </div>
                        <div class="progress-step">
                            <div class="progress-step-icon">4</div>
                            <div class="progress-step-label">生成动画</div>
                        </div>
                    </div>
                    <div class="technical-info">
                        <div class="info-row">
                            <span class="info-label">当前帧:</span>
                            <span class="info-value current-frame">0</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">总帧数:</span>
                            <span class="info-value total-frames">0</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">处理速度:</span>
                            <span class="info-value processing-speed">0 fps</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">预计时间:</span>
                            <span class="info-value estimated-time">计算中...</span>
                        </div>
                    </div>
                </div>
            `;
        }
    }
    
    handleVideoUpload(file) {
        if (!file || !file.type.startsWith('video/')) {
            this.showNotification('请选择有效的视频文件', 'error');
            return;
        }
        
        // 检查文件大小限制
        const mode = this.processingModes[this.state.processingMode];
        if (file.size > mode.maxSize) {
            this.showNotification(`文件大小超过${Math.round(mode.maxSize / 1024 / 1024)}MB限制`, 'error');
            return;
        }
        
        const url = URL.createObjectURL(file);
        this.videoElement.src = url;
        
        this.videoElement.addEventListener('loadedmetadata', () => {
            this.state.duration = this.videoElement.duration;
            this.state.totalFrames = Math.floor(this.state.duration * this.state.frameRate);
            
            // 检查时长限制
            if (this.state.duration > mode.maxDuration) {
                this.showNotification(`视频时长超过${Math.round(mode.maxDuration / 60)}分钟限制`, 'error');
                return;
            }
            
            this.showNotification('视频加载成功', 'success');
            this.updateTechnicalInfo();
        });
        
        this.state.video = file;
    }
    
    async startProcessing() {
        if (!this.state.video || this.state.processing) {
            return;
        }
        
        this.state.processing = true;
        this.state.progress = 0;
        this.state.currentFrame = 0;
        
        this.showProgressDisplay();
        
        try {
            if (this.state.processingMode === 'client') {
                await this.processVideoClient();
            } else {
                await this.processVideoCloud();
            }
            
            this.showNotification('视频处理完成', 'success');
        } catch (error) {
            console.error('视频处理失败:', error);
            this.showNotification(`处理失败: ${error.message}`, 'error');
        } finally {
            this.state.processing = false;
            this.hideProgressDisplay();
        }
    }
    
    async processVideoClient() {
        // 客户端处理逻辑
        const frames = [];
        const frameInterval = 1 / this.state.frameRate;
        
        // 设置画布尺寸
        this.canvas.width = this.state.outputWidth;
        this.canvas.height = this.state.outputHeight;
        
        for (let time = 0; time < this.state.duration; time += frameInterval) {
            this.videoElement.currentTime = time;
            
            // 等待视频跳转到指定时间
            await this.waitForVideoSeek();
            
            // 绘制当前帧到画布
            this.ctx.drawImage(this.videoElement, 0, 0, this.canvas.width, this.canvas.height);
            
            // 获取图像数据
            const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
            
            // 转换为ASCII
            const asciiFrame = this.convertFrameToASCII(imageData);
            frames.push(asciiFrame);
            
            // 更新进度
            this.state.currentFrame++;
            this.state.progress = (this.state.currentFrame / this.state.totalFrames) * 100;
            this.updateProgressDisplay();
            
            // 允许UI更新
            await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        // 生成最终输出
        this.generateFinalOutput(frames);
    }
    
    async processVideoCloud() {
        // 云端处理逻辑（模拟）
        this.showNotification('云端处理功能开发中...', 'info');
    }
    
    waitForVideoSeek() {
        return new Promise(resolve => {
            const onSeeked = () => {
                this.videoElement.removeEventListener('seeked', onSeeked);
                resolve();
            };
            this.videoElement.addEventListener('seeked', onSeeked);
        });
    }
    
    convertFrameToASCII(imageData) {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        const charset = ' ░▒▓█'; // 简化字符集
        
        let ascii = '';
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const r = data[index];
                const g = data[index + 1];
                const b = data[index + 2];
                
                // 计算亮度
                const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
                
                // 映射到字符
                const charIndex = Math.floor((luminance / 255) * (charset.length - 1));
                ascii += charset[charset.length - 1 - charIndex];
            }
            ascii += '\\n';
        }
        
        return ascii;
    }
    
    generateFinalOutput(frames) {
        if (this.state.outputFormat === 'gif') {
            this.generateGIF(frames);
        } else if (this.state.outputFormat === 'html5') {
            this.generateHTML5Animation(frames);
        } else {
            this.generateFrameSequence(frames);
        }
    }
    
    generateGIF(frames) {
        // GIF生成逻辑（简化）
        this.showNotification('GIF生成功能开发中...', 'info');
    }
    
    generateHTML5Animation(frames) {
        // HTML5动画生成
        let animationHTML = `
            <div class="ascii-animation" style="font-family: monospace; line-height: 1; white-space: pre;">
                ${frames[0] || ''}
            </div>
            <script>
                (function() {
                    const frames = ${JSON.stringify(frames)};
                    const element = document.querySelector('.ascii-animation');
                    let frameIndex = 0;
                    
                    setInterval(() => {
                        element.textContent = frames[frameIndex];
                        frameIndex = (frameIndex + 1) % frames.length;
                    }, ${1000 / this.state.frameRate});
                })();
            </script>
        `;
        
        if (this.outputElement) {
            this.outputElement.innerHTML = animationHTML;
        }
    }
    
    generateFrameSequence(frames) {
        // 生成帧序列
        if (this.outputElement) {
            this.outputElement.textContent = frames.join('\\n\\n--- FRAME ---\\n\\n');
        }
    }
    
    // 控制器和更新方法（简化版，类似ImageASCIIEngine）
    initRangeControl(id, value, min, max, callback) {
        const control = document.getElementById(id);
        if (control) {
            control.value = value;
            control.min = min;
            control.max = max;
            
            const updateValue = () => {
                callback(control.value);
                const display = document.getElementById(id + '-value');
                if (display) display.textContent = control.value;
            };
            
            control.addEventListener('input', updateValue);
            updateValue();
        }
    }
    
    initSelectControl(id, value, callback) {
        const control = document.getElementById(id);
        if (control) {
            control.value = value;
            control.addEventListener('change', (e) => callback(e.target.value));
        }
    }
    
    updateProcessingMode(mode) {
        this.state.processingMode = mode;
        document.querySelectorAll('.processing-mode').forEach(option => {
            option.classList.toggle('active', option.getAttribute('data-mode') === mode);
        });
        this.notifyStateChange();
    }
    
    updateOutputWidth(width) { this.state.outputWidth = width; this.notifyStateChange(); }
    updateOutputHeight(height) { this.state.outputHeight = height; this.notifyStateChange(); }
    updateFrameRate(rate) { this.state.frameRate = rate; this.state.totalFrames = Math.floor(this.state.duration * rate); this.notifyStateChange(); }
    updateQuality(quality) { this.state.quality = quality; this.notifyStateChange(); }
    updateOutputFormat(format) { this.state.outputFormat = format; this.notifyStateChange(); }
    updateCharset(charset) { this.state.charset = charset; this.notifyStateChange(); }
    
    showProgressDisplay() {
        const progress = document.querySelector('.processing-progress');
        if (progress) progress.style.display = 'block';
    }
    
    hideProgressDisplay() {
        const progress = document.querySelector('.processing-progress');
        if (progress) progress.style.display = 'none';
    }
    
    updateProgressDisplay() {
        const progressBar = document.querySelector('.progress-bar');
        const progressPercentage = document.querySelector('.progress-percentage');
        const currentFrame = document.querySelector('.current-frame');
        const totalFrames = document.querySelector('.total-frames');
        
        if (progressBar) progressBar.style.width = `${this.state.progress}%`;
        if (progressPercentage) progressPercentage.textContent = `${Math.round(this.state.progress)}%`;
        if (currentFrame) currentFrame.textContent = this.state.currentFrame;
        if (totalFrames) totalFrames.textContent = this.state.totalFrames;
    }
    
    updateTechnicalInfo() {
        const totalFrames = document.querySelector('.total-frames');
        if (totalFrames) totalFrames.textContent = this.state.totalFrames;
    }
    
    render() {
        if (!this.state.video) {
            this.renderPlaceholder();
        }
    }
    
    renderPlaceholder() {
        if (this.outputElement) {
            this.outputElement.innerHTML = `
                <div style="text-align: center; padding: 40px; color: var(--video-text-secondary);">
                    <div style="font-size: 48px; margin-bottom: 16px;">🎬</div>
                    <div style="font-size: 18px; margin-bottom: 8px;">上传视频开始转换</div>
                    <div style="font-size: 14px;">支持 MP4、WebM、MOV、AVI、MKV 格式</div>
                    <div style="font-size: 12px; margin-top: 8px;">客户端模式: 最大10MB，10分钟</div>
                    <div style="font-size: 12px;">云端模式: 最大1GB，60分钟</div>
                </div>
            `;
        }
    }
    
    showNotification(message, type = 'info') {
        if (this.eventBus) {
            this.eventBus.emit('notification', { message, type });
        }
    }
    
    notifyStateChange() {
        if (this.eventBus) {
            this.eventBus.emit('videoascii:stateChanged', {
                state: { ...this.state },
                engine: this
            });
        }
    }
    
    cleanupUI() {}
    
    getState() { return { ...this.state }; }
    setState(newState) { this.state = { ...this.state, ...newState }; }
    async saveState() { if (this.stateManager) this.stateManager.saveEngineState('videoascii', this.state); }
    async restoreState() { if (this.stateManager) { const saved = this.stateManager.getEngineState('videoascii'); if (saved) this.state = { ...this.state, ...saved }; } }
    
    exportData() {
        return {
            type: 'videoascii',
            state: { ...this.state },
            timestamp: Date.now()
        };
    }
    
    importData(data) {
        if (data.type === 'videoascii' && data.state) {
            this.setState(data.state);
            return true;
        }
        return false;
    }
    
    destroy() {
        if (this.isActive) this.deactivate();
        this.videoElement = null;
        this.canvas = null;
        this.ctx = null;
        this.outputElement = null;
        this.eventBus = null;
        this.stateManager = null;
        this.processingQueue = [];
        this.currentProcessing = null;
    }
}

// 导出视频转ASCII引擎
if (typeof module !== 'undefined' && module.exports) {
    module.exports = VideoASCIIEngine;
} else {
    window.VideoASCIIEngine = VideoASCIIEngine;
}