/**
 * ArtText Studio - 导出管理器
 * 负责处理各种格式的导出功能
 */

class ExportManager {
    constructor(textRenderer) {
        this.renderer = textRenderer;
        this.supportedFormats = {
            png: {
                name: 'PNG',
                description: '高质量位图格式，支持透明背景',
                mimeType: 'image/png',
                extension: 'png',
                supportsTransparency: true,
                supportsQuality: false
            },
            jpeg: {
                name: 'JPEG',
                description: '压缩位图格式，文件较小',
                mimeType: 'image/jpeg',
                extension: 'jpg',
                supportsTransparency: false,
                supportsQuality: true
            },
            webp: {
                name: 'WebP',
                description: '现代高效格式，体积更小',
                mimeType: 'image/webp',
                extension: 'webp',
                supportsTransparency: true,
                supportsQuality: true
            },
            svg: {
                name: 'SVG',
                description: '矢量格式，无损缩放',
                mimeType: 'image/svg+xml',
                extension: 'svg',
                supportsTransparency: true,
                supportsQuality: false
            },
            gif: {
                name: 'GIF',
                description: '支持简单动画效果',
                mimeType: 'image/gif',
                extension: 'gif',
                supportsTransparency: true,
                supportsQuality: false
            }
        };
        
        this.exportSettings = {
            format: 'png',
            quality: 0.9,
            scale: 1,
            customWidth: null,
            customHeight: null,
            backgroundColor: '#FFFFFF',
            includeWatermark: false,
            watermarkText: 'ArtText Studio',
            watermarkOpacity: 0.3
        };
    }

    // 更新导出设置
    updateSettings(settings) {
        Object.assign(this.exportSettings, settings);
    }

    // 获取支持的格式列表
    getSupportedFormats() {
        return Object.keys(this.supportedFormats).map(key => ({
            key,
            ...this.supportedFormats[key]
        }));
    }

    // 检查格式是否支持
    isFormatSupported(format) {
        return this.supportedFormats.hasOwnProperty(format);
    }

    // 导出为指定格式
    async export(format = null, customSettings = {}) {
        const exportFormat = format || this.exportSettings.format;
        const settings = Object.assign({}, this.exportSettings, customSettings);
        
        if (!this.isFormatSupported(exportFormat)) {
            throw new Error(`不支持的导出格式: ${exportFormat}`);
        }

        console.log(`开始导出 ${exportFormat.toUpperCase()} 格式`, settings);

        try {
            let result;
            
            switch (exportFormat) {
                case 'png':
                    result = await this.exportPNG(settings);
                    break;
                case 'jpeg':
                    result = await this.exportJPEG(settings);
                    break;
                case 'webp':
                    result = await this.exportWebP(settings);
                    break;
                case 'svg':
                    result = await this.exportSVG(settings);
                    break;
                case 'gif':
                    result = await this.exportGIF(settings);
                    break;
                default:
                    throw new Error(`未实现的导出格式: ${exportFormat}`);
            }

            console.log(`${exportFormat.toUpperCase()} 导出完成`);
            return result;
            
        } catch (error) {
            console.error(`导出失败:`, error);
            throw error;
        }
    }

    // 导出PNG格式
    async exportPNG(settings) {
        const canvas = await this.prepareCanvas(settings);
        
        return new Promise((resolve, reject) => {
            try {
                canvas.toBlob((blob) => {
                    if (blob) {
                        resolve({
                            blob,
                            dataURL: canvas.toDataURL('image/png'),
                            filename: this.generateFilename('png'),
                            size: blob.size,
                            dimensions: { width: canvas.width, height: canvas.height }
                        });
                    } else {
                        reject(new Error('PNG 导出失败'));
                    }
                }, 'image/png');
            } catch (error) {
                reject(error);
            }
        });
    }

    // 导出JPEG格式
    async exportJPEG(settings) {
        const canvas = await this.prepareCanvas(settings, false); // JPEG 不支持透明
        
        return new Promise((resolve, reject) => {
            try {
                canvas.toBlob((blob) => {
                    if (blob) {
                        resolve({
                            blob,
                            dataURL: canvas.toDataURL('image/jpeg', settings.quality),
                            filename: this.generateFilename('jpg'),
                            size: blob.size,
                            dimensions: { width: canvas.width, height: canvas.height }
                        });
                    } else {
                        reject(new Error('JPEG 导出失败'));
                    }
                }, 'image/jpeg', settings.quality);
            } catch (error) {
                reject(error);
            }
        });
    }

    // 导出WebP格式
    async exportWebP(settings) {
        const canvas = await this.prepareCanvas(settings);
        
        return new Promise((resolve, reject) => {
            try {
                canvas.toBlob((blob) => {
                    if (blob) {
                        resolve({
                            blob,
                            dataURL: canvas.toDataURL('image/webp', settings.quality),
                            filename: this.generateFilename('webp'),
                            size: blob.size,
                            dimensions: { width: canvas.width, height: canvas.height }
                        });
                    } else {
                        reject(new Error('WebP 导出失败'));
                    }
                }, 'image/webp', settings.quality);
            } catch (error) {
                reject(error);
            }
        });
    }

    // 导出SVG格式
    async exportSVG(settings) {
        const { text, fontSize, color, fontFamily } = this.renderer.params;
        const { scale, customWidth, customHeight } = settings;
        
        // 计算SVG尺寸
        const baseWidth = customWidth || this.renderer.params.width;
        const baseHeight = customHeight || this.renderer.params.height;
        const width = baseWidth * scale;
        const height = baseHeight * scale;
        const scaledFontSize = fontSize * scale;
        
        // 构建SVG内容
        const svgContent = this.buildSVGContent({
            width,
            height,
            text,
            fontSize: scaledFontSize,
            color,
            fontFamily,
            backgroundColor: settings.backgroundColor
        });
        
        const blob = new Blob([svgContent], { type: 'image/svg+xml' });
        
        return {
            blob,
            dataURL: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`,
            filename: this.generateFilename('svg'),
            size: blob.size,
            dimensions: { width, height },
            svgContent
        };
    }

    buildSVGContent({ width, height, text, fontSize, color, fontFamily, backgroundColor }) {
        let backgroundElement = '';
        
        if (backgroundColor && backgroundColor !== 'transparent') {
            backgroundElement = `<rect width="${width}" height="${height}" fill="${backgroundColor}"/>`;
        }
        
        const textX = width / 2;
        const textY = height / 2 + fontSize / 3; // 调整垂直对齐
        
        return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    ${backgroundElement}
    <text x="${textX}" y="${textY}" font-family="${fontFamily}" font-size="${fontSize}" 
          fill="${color}" text-anchor="middle" dominant-baseline="middle">${this.escapeXML(text)}</text>
</svg>`;
    }

    escapeXML(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // 导出GIF格式（简单静态版本）
    async exportGIF(settings) {
        // 对于静态GIF，我们实际上转换为PNG格式
        console.warn('当前版本只支持静态GIF导出');
        return await this.exportPNG(settings);
    }

    // 准备导出用的Canvas
    async prepareCanvas(settings, supportTransparency = true) {
        const { scale, customWidth, customHeight, includeWatermark } = settings;
        
        // 计算目标尺寸
        const baseWidth = customWidth || this.renderer.params.width;
        const baseHeight = customHeight || this.renderer.params.height;
        const targetWidth = baseWidth * scale;
        const targetHeight = baseHeight * scale;
        
        // 创建导出用的Canvas
        const exportCanvas = document.createElement('canvas');
        const exportCtx = exportCanvas.getContext('2d');
        
        exportCanvas.width = targetWidth;
        exportCanvas.height = targetHeight;
        
        // 如果不支持透明度，先填充背景色
        if (!supportTransparency) {
            exportCtx.fillStyle = settings.backgroundColor || '#FFFFFF';
            exportCtx.fillRect(0, 0, targetWidth, targetHeight);
        }
        
        // 缩放并绘制原始内容
        exportCtx.save();
        exportCtx.scale(scale, scale);
        exportCtx.drawImage(this.renderer.canvas, 0, 0);
        exportCtx.restore();
        
        // 添加水印（如果需要）
        if (includeWatermark) {
            await this.addWatermark(exportCtx, targetWidth, targetHeight, settings);
        }
        
        return exportCanvas;
    }

    // 添加水印
    async addWatermark(ctx, width, height, settings) {
        const { watermarkText, watermarkOpacity } = settings;
        
        ctx.save();
        
        // 设置水印样式
        const watermarkSize = Math.max(12, Math.min(width, height) / 40);
        ctx.font = `${watermarkSize}px Arial`;
        ctx.fillStyle = `rgba(128, 128, 128, ${watermarkOpacity})`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        
        // 在右下角绘制水印
        const margin = watermarkSize;
        ctx.fillText(watermarkText, width - margin, height - margin);
        
        ctx.restore();
    }

    // 生成文件名
    generateFilename(extension) {
        const timestamp = new Date().toISOString()
            .replace(/[:.]/g, '-')
            .replace(/T/, '_')
            .replace(/Z/, '');
        const text = this.renderer.params.text.substring(0, 10).replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '');
        return `arttext_${text}_${timestamp}.${extension}`;
    }

    // 下载导出的文件
    async download(format = null, customSettings = {}) {
        try {
            const result = await this.export(format, customSettings);
            
            // 创建下载链接
            const url = URL.createObjectURL(result.blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = result.filename;
            
            // 触发下载
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // 清理URL对象
            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);
            
            return result;
            
        } catch (error) {
            console.error('下载失败:', error);
            throw error;
        }
    }

    // 复制到剪贴板
    async copyToClipboard(format = 'png', customSettings = {}) {
        try {
            const result = await this.export(format, customSettings);
            
            if (navigator.clipboard && navigator.clipboard.write) {
                await navigator.clipboard.write([
                    new ClipboardItem({
                        [result.blob.type]: result.blob
                    })
                ]);
                return true;
            } else {
                // 降级方案：复制DataURL到剪贴板
                const textArea = document.createElement('textarea');
                textArea.value = result.dataURL;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                return true;
            }
            
        } catch (error) {
            console.error('复制到剪贴板失败:', error);
            return false;
        }
    }

    // 获取导出预览
    async getPreview(format = 'png', customSettings = {}) {
        try {
            const result = await this.export(format, customSettings);
            return {
                dataURL: result.dataURL,
                filename: result.filename,
                size: Utils.file.formatSize(result.size),
                dimensions: `${result.dimensions.width}×${result.dimensions.height}`,
                format: format.toUpperCase()
            };
        } catch (error) {
            console.error('生成预览失败:', error);
            throw error;
        }
    }

    // 批量导出多种格式
    async exportMultiple(formats, customSettings = {}) {
        const results = {};
        
        for (const format of formats) {
            try {
                results[format] = await this.export(format, customSettings);
            } catch (error) {
                results[format] = { error: error.message };
            }
        }
        
        return results;
    }

    // 计算导出文件大小估算
    estimateFileSize(format, scale = 1) {
        const { width, height } = this.renderer.params;
        const pixels = width * height * scale * scale;
        
        let estimatedBytes;
        
        switch (format) {
            case 'png':
                estimatedBytes = pixels * 3; // 估算值
                break;
            case 'jpeg':
                estimatedBytes = pixels * 0.3; // 压缩后估算
                break;
            case 'webp':
                estimatedBytes = pixels * 0.2; // WebP压缩更好
                break;
            case 'svg':
                estimatedBytes = this.renderer.params.text.length * 100; // 基于文本长度估算
                break;
            case 'gif':
                estimatedBytes = pixels * 1; // GIF估算
                break;
            default:
                estimatedBytes = pixels * 2;
        }
        
        return {
            bytes: estimatedBytes,
            formatted: Utils.file.formatSize(estimatedBytes)
        };
    }

    // 获取导出统计信息
    getExportStats() {
        return {
            supportedFormats: this.getSupportedFormats().length,
            currentSettings: Utils.deepClone(this.exportSettings),
            canvasDimensions: {
                width: this.renderer.params.width,
                height: this.renderer.params.height
            },
            browserSupport: {
                clipboard: !!navigator.clipboard,
                webp: this.checkWebPSupport(),
                canvas: !!document.createElement('canvas').getContext
            }
        };
    }

    checkWebPSupport() {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        return canvas.toDataURL('image/webp').indexOf('webp') !== -1;
    }

    // 重置导出设置
    resetSettings() {
        this.exportSettings = {
            format: 'png',
            quality: 0.9,
            scale: 1,
            customWidth: null,
            customHeight: null,
            backgroundColor: '#FFFFFF',
            includeWatermark: false,
            watermarkText: 'ArtText Studio',
            watermarkOpacity: 0.3
        };
    }
}

// 导出到全局作用域
window.ExportManager = ExportManager;