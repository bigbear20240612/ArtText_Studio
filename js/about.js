/**
 * ArtText Studio - 关于页面脚本
 * 负责关于页面的交互效果和动画
 */

document.addEventListener('DOMContentLoaded', function() {
    // 初始化页面功能
    initScrollAnimations();
    initInteractiveElements();
    initStatCounters();
    
    console.log('📖 关于页面已加载');
});

/**
 * 初始化滚动动画
 */
function initScrollAnimations() {
    // 检查是否支持Intersection Observer
    if (!window.IntersectionObserver) {
        console.warn('不支持Intersection Observer，跳过动画');
        return;
    }
    
    // 创建观察器
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    // 观察需要动画的元素
    const animatedElements = document.querySelectorAll(
        '.section-title, .feature-card, .use-case-item, .tech-feature, .value-item'
    );
    
    animatedElements.forEach(el => observer.observe(el));
}

/**
 * 初始化交互元素
 */
function initInteractiveElements() {
    // 功能卡片悬停效果
    initFeatureCards();
    
    // CTA按钮交互
    initCTAButtons();
    
    // 平滑滚动导航
    initSmoothScroll();
}

/**
 * 功能卡片交互
 */
function initFeatureCards() {
    const featureCards = document.querySelectorAll('.feature-card, .use-case-item');
    
    featureCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            // 添加悬停时的微动画
            this.style.transform = 'translateY(-8px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = '';
        });
        
        // 点击时的反馈效果
        card.addEventListener('click', function() {
            this.style.transform = 'translateY(-6px) scale(0.98)';
            setTimeout(() => {
                this.style.transform = 'translateY(-8px) scale(1.02)';
            }, 150);
        });
    });
}

/**
 * CTA按钮交互
 */
function initCTAButtons() {
    const ctaButtons = document.querySelectorAll('.contact-cta .btn');
    
    ctaButtons.forEach(btn => {
        btn.addEventListener('click', function(e) {
            // 添加点击波纹效果
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                background: rgba(255, 255, 255, 0.3);
                border-radius: 50%;
                transform: scale(0);
                animation: ripple 0.6s ease-out;
                pointer-events: none;
            `;
            
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            
            setTimeout(() => ripple.remove(), 600);
        });
    });
    
    // 添加波纹动画样式
    if (!document.querySelector('#ripple-style')) {
        const style = document.createElement('style');
        style.id = 'ripple-style';
        style.textContent = `
            @keyframes ripple {
                to {
                    transform: scale(2);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

/**
 * 平滑滚动导航
 */
function initSmoothScroll() {
    // 为页面内锚点链接添加平滑滚动
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    
    anchorLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                e.preventDefault();
                
                const headerOffset = 80; // 固定头部高度
                const elementPosition = targetElement.offsetTop;
                const offsetPosition = elementPosition - headerOffset;
                
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

/**
 * 初始化统计数字动画
 */
function initStatCounters() {
    const statNumbers = document.querySelectorAll('.stat-number');
    
    if (statNumbers.length === 0) return;
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    
    statNumbers.forEach(stat => observer.observe(stat));
}

/**
 * 数字计数动画
 */
function animateCounter(element) {
    const target = element.textContent;
    const isPercentage = target.includes('%');
    const targetNumber = parseInt(target.replace(/[^\d]/g, ''));
    
    if (isNaN(targetNumber)) return;
    
    let current = 0;
    const increment = targetNumber / 50; // 50帧动画
    const duration = 2000; // 2秒
    const stepTime = duration / 50;
    
    const timer = setInterval(() => {
        current += increment;
        
        if (current >= targetNumber) {
            current = targetNumber;
            clearInterval(timer);
        }
        
        const displayValue = Math.floor(current);
        element.textContent = isPercentage ? `${displayValue}%` : 
                              targetNumber > 10 ? `${displayValue}+` : displayValue;
    }, stepTime);
}

/**
 * 页面性能监控
 */
function trackPagePerformance() {
    // 页面加载性能
    window.addEventListener('load', () => {
        const perfData = performance.getEntriesByType('navigation')[0];
        const loadTime = perfData.loadEventEnd - perfData.loadEventStart;
        
        console.log(`关于页面加载时间: ${loadTime}ms`);
        
        // 如果加载时间过长，显示提示
        if (loadTime > 3000) {
            console.warn('页面加载较慢，建议优化资源');
        }
    });
}

// 启动性能监控
trackPagePerformance();

// 导出给其他脚本使用的函数
window.AboutPage = {
    initScrollAnimations,
    initInteractiveElements,
    animateCounter
};