/**
 * ArtText Studio - 帮助页面脚本
 * 负责帮助页面的导航、选项卡切换和交互功能
 */

document.addEventListener('DOMContentLoaded', function() {
    // 初始化页面功能
    initSidebarNavigation();
    initTabSwitching();
    initFAQAccordion();
    initBackToTop();
    initKeyboardShortcuts();
    
    console.log('❓ 帮助页面已加载');
});

/**
 * 初始化侧边栏导航
 */
function initSidebarNavigation() {
    const navLinks = document.querySelectorAll('.help-nav-link');
    const sections = document.querySelectorAll('.help-section');
    
    // 点击导航链接
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href').substring(1);
            const targetSection = document.getElementById(targetId);
            
            if (targetSection) {
                // 更新导航状态
                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                
                // 平滑滚动到目标区域
                const headerOffset = 100;
                const elementPosition = targetSection.offsetTop;
                const offsetPosition = elementPosition - headerOffset;
                
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
                
                // 添加临时高亮效果
                targetSection.style.backgroundColor = 'rgba(99, 102, 241, 0.05)';
                setTimeout(() => {
                    targetSection.style.backgroundColor = '';
                }, 2000);
            }
        });
    });
    
    // 滚动时更新活动导航
    initScrollSpy(navLinks, sections);
}

/**
 * 滚动监听更新导航状态
 */
function initScrollSpy(navLinks, sections) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                const correspondingLink = document.querySelector(`a[href="#${id}"]`);
                
                if (correspondingLink) {
                    navLinks.forEach(link => link.classList.remove('active'));
                    correspondingLink.classList.add('active');
                }
            }
        });
    }, {
        threshold: 0.3,
        rootMargin: '-100px 0px -50% 0px'
    });
    
    sections.forEach(section => observer.observe(section));
}

/**
 * 初始化选项卡切换
 */
function initTabSwitching() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');
    
    if (tabButtons.length === 0) return;
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            // 更新按钮状态
            tabButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            // 更新内容显示
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `${targetTab}-params`) {
                    content.classList.add('active');
                }
            });
            
            // 添加切换动画效果
            const activeContent = document.querySelector('.tab-content.active');
            if (activeContent) {
                activeContent.style.opacity = '0';
                activeContent.style.transform = 'translateY(10px)';
                
                setTimeout(() => {
                    activeContent.style.opacity = '1';
                    activeContent.style.transform = 'translateY(0)';
                }, 150);
            }
        });
    });
}

/**
 * 初始化FAQ手风琴
 */
function initFAQAccordion() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        
        if (!question || !answer) return;
        
        // 初始状态
        answer.style.display = 'none';
        answer.style.maxHeight = '0';
        answer.style.overflow = 'hidden';
        answer.style.transition = 'max-height 0.3s ease-out';
        
        question.addEventListener('click', function() {
            const isOpen = answer.style.display !== 'none';
            
            if (isOpen) {
                // 关闭
                answer.style.maxHeight = answer.scrollHeight + 'px';
                setTimeout(() => {
                    answer.style.maxHeight = '0';
                }, 10);
                
                setTimeout(() => {
                    answer.style.display = 'none';
                }, 300);
                
                // 更新问题样式
                question.style.backgroundColor = '';
                
            } else {
                // 打开
                answer.style.display = 'block';
                answer.style.maxHeight = '0';
                
                setTimeout(() => {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                }, 10);
                
                setTimeout(() => {
                    answer.style.maxHeight = 'none';
                }, 300);
                
                // 更新问题样式
                question.style.backgroundColor = 'rgba(99, 102, 241, 0.05)';
            }
            
            // 添加点击动画
            question.style.transform = 'scale(0.98)';
            setTimeout(() => {
                question.style.transform = '';
            }, 150);
        });
        
        // 悬停效果
        question.addEventListener('mouseenter', function() {
            if (answer.style.display === 'none') {
                this.style.backgroundColor = 'rgba(99, 102, 241, 0.03)';
            }
        });
        
        question.addEventListener('mouseleave', function() {
            if (answer.style.display === 'none') {
                this.style.backgroundColor = '';
            }
        });
    });
}

/**
 * 初始化返回顶部按钮
 */
function initBackToTop() {
    const backToTopBtn = document.querySelector('#backToTop');
    
    if (!backToTopBtn) return;
    
    // 监听滚动
    let scrollTimer = null;
    window.addEventListener('scroll', function() {
        if (scrollTimer) clearTimeout(scrollTimer);
        
        scrollTimer = setTimeout(() => {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            
            if (scrollTop > 500) {
                backToTopBtn.classList.add('visible');
            } else {
                backToTopBtn.classList.remove('visible');
            }
        }, 100);
    });
    
    // 点击返回顶部
    backToTopBtn.addEventListener('click', function() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
        
        // 添加点击反馈
        this.style.transform = 'scale(0.9)';
        setTimeout(() => {
            this.style.transform = '';
        }, 150);
    });
}

/**
 * 初始化键盘快捷键
 */
function initKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl + / 显示快捷键帮助（如果在主应用页面）
        if (e.ctrlKey && e.key === '/') {
            e.preventDefault();
            showShortcutHighlight();
        }
        
        // ESC 关闭所有展开的FAQ
        if (e.key === 'Escape') {
            closeAllFAQs();
        }
        
        // 数字键1-4快速跳转到对应章节
        if (!e.ctrlKey && !e.altKey && e.key >= '1' && e.key <= '4') {
            const sectionIndex = parseInt(e.key) - 1;
            const sections = ['getting-started', 'interface-guide', 'text-input', 'style-selection'];
            
            if (sections[sectionIndex]) {
                const targetLink = document.querySelector(`a[href="#${sections[sectionIndex]}"]`);
                if (targetLink) {
                    targetLink.click();
                }
            }
        }
    });
}

/**
 * 高亮显示快捷键部分
 */
function showShortcutHighlight() {
    const shortcutsSection = document.querySelector('#shortcuts');
    
    if (shortcutsSection) {
        // 滚动到快捷键部分
        const headerOffset = 80;
        const elementPosition = shortcutsSection.offsetTop;
        const offsetPosition = elementPosition - headerOffset;
        
        window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
        });
        
        // 添加高亮效果
        shortcutsSection.style.backgroundColor = 'rgba(99, 102, 241, 0.1)';
        shortcutsSection.style.transition = 'background-color 0.3s ease';
        
        setTimeout(() => {
            shortcutsSection.style.backgroundColor = '';
        }, 3000);
    }
}

/**
 * 关闭所有FAQ
 */
function closeAllFAQs() {
    const faqAnswers = document.querySelectorAll('.faq-answer');
    const faqQuestions = document.querySelectorAll('.faq-question');
    
    faqAnswers.forEach((answer, index) => {
        if (answer.style.display !== 'none') {
            answer.style.maxHeight = '0';
            setTimeout(() => {
                answer.style.display = 'none';
            }, 300);
        }
    });
    
    faqQuestions.forEach(question => {
        question.style.backgroundColor = '';
    });
}

/**
 * 搜索功能（可选扩展）
 */
function initSearchFunctionality() {
    // 创建搜索框
    const searchContainer = document.createElement('div');
    searchContainer.className = 'help-search';
    searchContainer.innerHTML = `
        <input type="text" placeholder="搜索帮助内容..." id="helpSearch">
        <button type="button" id="clearSearch">×</button>
    `;
    
    const helpNav = document.querySelector('.help-nav');
    if (helpNav) {
        helpNav.insertBefore(searchContainer, helpNav.firstChild);
    }
    
    const searchInput = document.getElementById('helpSearch');
    const clearButton = document.getElementById('clearSearch');
    
    if (!searchInput) return;
    
    let searchTimer = null;
    
    searchInput.addEventListener('input', function() {
        if (searchTimer) clearTimeout(searchTimer);
        
        searchTimer = setTimeout(() => {
            const query = this.value.toLowerCase().trim();
            performSearch(query);
        }, 300);
    });
    
    clearButton.addEventListener('click', function() {
        searchInput.value = '';
        performSearch('');
    });
}

/**
 * 执行搜索
 */
function performSearch(query) {
    const sections = document.querySelectorAll('.help-section');
    const navLinks = document.querySelectorAll('.help-nav-link');
    
    if (!query) {
        // 清空搜索，显示所有内容
        sections.forEach(section => {
            section.style.display = '';
        });
        navLinks.forEach(link => {
            link.style.display = '';
        });
        return;
    }
    
    sections.forEach((section, index) => {
        const content = section.textContent.toLowerCase();
        const shouldShow = content.includes(query);
        
        section.style.display = shouldShow ? '' : 'none';
        
        if (navLinks[index]) {
            navLinks[index].style.display = shouldShow ? '' : 'none';
        }
    });
}

/**
 * 添加复制代码功能
 */
function initCopyCodeFeature() {
    const codeBlocks = document.querySelectorAll('pre, .shortcut-key');
    
    codeBlocks.forEach(block => {
        // 添加复制按钮
        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-code-btn';
        copyBtn.textContent = '复制';
        copyBtn.style.cssText = `
            position: absolute;
            top: 5px;
            right: 5px;
            padding: 2px 8px;
            font-size: 12px;
            background: rgba(99, 102, 241, 0.1);
            border: 1px solid rgba(99, 102, 241, 0.2);
            border-radius: 4px;
            cursor: pointer;
            opacity: 0;
            transition: opacity 0.2s;
        `;
        
        block.style.position = 'relative';
        block.appendChild(copyBtn);
        
        // 悬停显示复制按钮
        block.addEventListener('mouseenter', () => {
            copyBtn.style.opacity = '1';
        });
        
        block.addEventListener('mouseleave', () => {
            copyBtn.style.opacity = '0';
        });
        
        // 复制功能
        copyBtn.addEventListener('click', async () => {
            try {
                const text = block.textContent.replace('复制', '').trim();
                await navigator.clipboard.writeText(text);
                
                copyBtn.textContent = '已复制';
                copyBtn.style.background = 'rgba(16, 185, 129, 0.1)';
                copyBtn.style.borderColor = 'rgba(16, 185, 129, 0.2)';
                
                setTimeout(() => {
                    copyBtn.textContent = '复制';
                    copyBtn.style.background = 'rgba(99, 102, 241, 0.1)';
                    copyBtn.style.borderColor = 'rgba(99, 102, 241, 0.2)';
                }, 2000);
                
            } catch (err) {
                console.warn('复制失败:', err);
                copyBtn.textContent = '失败';
                setTimeout(() => {
                    copyBtn.textContent = '复制';
                }, 2000);
            }
        });
    });
}

// 页面性能监控
function trackHelpPagePerformance() {
    window.addEventListener('load', () => {
        const perfData = performance.getEntriesByType('navigation')[0];
        if (perfData) {
            const loadTime = perfData.loadEventEnd - perfData.loadEventStart;
            console.log(`帮助页面加载时间: ${loadTime}ms`);
        }
    });
}

// 初始化可选功能
setTimeout(() => {
    initCopyCodeFeature();
    trackHelpPagePerformance();
}, 1000);

// 导出供其他脚本使用的函数
window.HelpPage = {
    initSidebarNavigation,
    initTabSwitching,
    initFAQAccordion,
    showShortcutHighlight,
    performSearch
};