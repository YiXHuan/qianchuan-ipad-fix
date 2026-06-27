// ==UserScript==
// @name         千川 iPad Safari 适配修复
// @namespace    https://github.com/qianchuan-ipad-fix
// @version      1.2.0
// @description  修复千川后台在 iPad Safari 上的页面裁剪和无法滚动问题。让数据报表右侧的转化、ROI 等数据列可以正常查看。
// @author       千川iPad适配工具
// @match        *://*.jinritemai.com/*
// @match        *://*.bytedance.com/*
// @match        *://*.oceanengine.com/*
// @match        *://*.juliang.com/*
// @match        *://*.qianchuan.com/*
// @match        *://*.pangle.cn/*
// @match        *://*.toutiao.com/*
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addElement
// @updateURL    https://raw.githubusercontent.com/YOUR_USERNAME/qianchuan-ipad-fix/main/qianchuan-ipad-fix.user.js
// @downloadURL  https://raw.githubusercontent.com/YOUR_USERNAME/qianchuan-ipad-fix/main/qianchuan-ipad-fix.user.js
// ==/UserScript==

(function () {
  'use strict';

  const isIPad = /iPad|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;

  // ============================================================
  //  第零部分：检查开关状态
  //  用户可通过浮动按钮关闭适配功能
  // ============================================================

  const STORAGE_KEY = 'qianchuan_fix_enabled';
  let isEnabled = GM_getValue(STORAGE_KEY, true); // 默认开启

  if (!isEnabled) {
    console.log('⚪ 千川适配：已暂停（可通过右下角按钮重新开启）');
    // 仍然创建按钮，让用户可以重新开启
    createToggleButton();
    return; // 不执行任何修复
  }

  // ============================================================
  //  第一部分：CSS - 仅修复滚动惯性，不做布局改动
  // ============================================================

  GM_addStyle(`
    /* 全局触摸滚动优化 */
    * {
      -webkit-overflow-scrolling: touch;
    }

    /* ── 浮动开关按钮样式 ─────────────────────────── */
    #qianchuan-fix-toggle {
      position: fixed !important;
      bottom: 24px !important;
      right: 24px !important;
      z-index: 999999 !important;
      width: 48px !important;
      height: 48px !important;
      border-radius: 50% !important;
      border: none !important;
      background: #22c55e !important;
      color: white !important;
      font-size: 22px !important;
      line-height: 48px !important;
      text-align: center !important;
      cursor: pointer !important;
      box-shadow: 0 4px 16px rgba(0,0,0,0.2) !important;
      transition: all 0.3s ease !important;
      -webkit-tap-highlight-color: transparent !important;
      touch-action: manipulation !important;
      user-select: none !important;
      padding: 0 !important;
      margin: 0 !important;
      min-width: unset !important;
      min-height: unset !important;
      font-family: -apple-system, sans-serif !important;
    }

    #qianchuan-fix-toggle:hover {
      transform: scale(1.1) !important;
      box-shadow: 0 6px 20px rgba(0,0,0,0.3) !important;
    }

    #qianchuan-fix-toggle:active {
      transform: scale(0.95) !important;
    }

    #qianchuan-fix-toggle.disabled {
      background: #9ca3af !important;
    }

    #qianchuan-fix-toggle-label {
      position: fixed !important;
      bottom: 30px !important;
      right: 80px !important;
      z-index: 999999 !important;
      background: rgba(0,0,0,0.75) !important;
      color: white !important;
      font-size: 12px !important;
      font-family: -apple-system, sans-serif !important;
      padding: 6px 12px !important;
      border-radius: 6px !important;
      pointer-events: none !important;
      opacity: 0 !important;
      transition: opacity 0.3s ease !important;
      white-space: nowrap !important;
      line-height: 1.4 !important;
      min-width: unset !important;
      min-height: unset !important;
      margin: 0 !important;
      border: none !important;
    }

    #qianchuan-fix-toggle-label.show {
      opacity: 1 !important;
    }
  `);

  // ============================================================
  //  第二部分：精准 DOM 修复
  // ============================================================

  function findTableScrollAncestor(el, maxDepth) {
    let current = el.parentElement;
    let depth = 0;

    while (current && depth < maxDepth) {
      if (current === document.body || current === document.documentElement) break;

      const style = window.getComputedStyle(current);
      const overflowX = style.getPropertyValue('overflow-x');

      if (overflowX === 'hidden' || overflowX === 'clip') {
        if (current.scrollWidth > current.clientWidth + 20) {
          return current;
        }
      }

      current = current.parentElement;
      depth++;
    }
    return null;
  }

  function fixTableViewport() {
    let viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) {
      viewport = document.createElement('meta');
      viewport.setAttribute('name', 'viewport');
      document.head.appendChild(viewport);
    }
    viewport.setAttribute(
      'content',
      'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes'
    );
  }

  function fixTableScroll() {
    const tables = document.querySelectorAll('table');
    if (tables.length === 0) return;

    const fixedContainers = new Set();

    tables.forEach((table) => {
      const container = findTableScrollAncestor(table, 10);
      if (container && !fixedContainers.has(container)) {
        fixedContainers.add(container);
        container.style.setProperty('overflow-x', 'auto', 'important');
        container.style.setProperty('overflow-y', 'visible', 'important');
        container.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important');
      }
    });

    if (fixedContainers.size > 0) {
      console.log('🔧 千川适配：修复了 ' + fixedContainers.size + ' 个表格容器');
    }
  }

  function run() {
    fixTableViewport();
    fixTableScroll();
  }

  // ── 页面加载 ──────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }

  window.addEventListener('load', () => {
    setTimeout(run, 500);
    setTimeout(run, 1500);
    setTimeout(run, 3000);
  });

  // ── SPA 路由切换 ──────────────────────────────────
  let debounceTimer;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(run, 500);
  });

  function startObserve() {
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    } else {
      setTimeout(startObserve, 100);
    }
  }
  startObserve();

  // ============================================================
  //  第三部分：浮动开关按钮（右下角）
  // ============================================================

  function createToggleButton() {
    // 等 body 出现
    if (!document.body) {
      setTimeout(createToggleButton, 200);
      return;
    }

    // 避免重复创建
    if (document.getElementById('qianchuan-fix-toggle')) return;

    // 创建按钮
    const btn = document.createElement('div');
    btn.id = 'qianchuan-fix-toggle';
    btn.innerHTML = isEnabled ? '✓' : '⏸';
    btn.className = isEnabled ? '' : 'disabled';
    btn.title = isEnabled ? '千川适配已开启 - 点击暂停' : '千川适配已暂停 - 点击开启';

    // 创建提示标签
    const label = document.createElement('div');
    label.id = 'qianchuan-fix-toggle-label';
    label.textContent = isEnabled ? '适配已开启' : '适配已暂停';

    document.body.appendChild(btn);
    document.body.appendChild(label);

    // ── 交互逻辑 ──────────────────────────────────
    let labelTimer;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      // 切换状态
      isEnabled = !isEnabled;
      GM_setValue(STORAGE_KEY, isEnabled);

      // 更新按钮外观
      if (isEnabled) {
        btn.innerHTML = '✓';
        btn.className = '';
        btn.title = '千川适配已开启 - 点击暂停';
        label.textContent = '适配已开启 ✓';
      } else {
        btn.innerHTML = '⏸';
        btn.className = 'disabled';
        btn.title = '千川适配已暂停 - 点击开启';
        label.textContent = '适配已暂停';
      }

      // 显示提示标签
      label.classList.add('show');
      clearTimeout(labelTimer);
      labelTimer = setTimeout(() => {
        label.classList.remove('show');
      }, 2000);

      // 刷新页面以应用/取消修复
      setTimeout(() => {
        location.reload();
      }, 400);
    });

    // ── 长按显示标签 ──────────────────────────────
    let longPressTimer;
    btn.addEventListener('touchstart', () => {
      longPressTimer = setTimeout(() => {
        label.classList.add('show');
        clearTimeout(labelTimer);
        labelTimer = setTimeout(() => {
          label.classList.remove('show');
        }, 2000);
      }, 500);
    });
    btn.addEventListener('touchend', () => {
      clearTimeout(longPressTimer);
    });
    btn.addEventListener('touchmove', () => {
      clearTimeout(longPressTimer);
    });
  }

  // 页面加载后创建按钮
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createToggleButton);
  } else {
    createToggleButton();
  }

  console.log('🟢 千川 iPad 适配 v1.2.0 已启动 | 设备：' + (isIPad ? 'iPad' : '其他'));

})();
