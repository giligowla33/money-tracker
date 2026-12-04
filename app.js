(() => {
  'use strict';

  // ===================== 常數與分類定義 =====================
  const EXPENSE_CATEGORIES = [
    { name: '餐飲', emoji: '🍜', color: '#f99482' },
    { name: '飲料咖啡', emoji: '☕', color: '#b48ce2' },
    { name: '交通', emoji: '🚇', color: '#7cb5f9' },
    { name: '日用採買', emoji: '🛒', color: '#6dd3c0' },
    { name: '購物', emoji: '🛍️', color: '#f28ab2' },
    { name: '居住水電', emoji: '🏠', color: '#9c8df2' },
    { name: '娛樂訂閱', emoji: '🎬', color: '#f6c453' },
    { name: '醫療保健', emoji: '💊', color: '#f57c96' },
    { name: '社交送禮', emoji: '🎁', color: '#d896e8' },
    { name: '其他', emoji: '📦', color: '#a695c0' },
  ];

  const INCOME_CATEGORIES = [
    { name: '薪資收入', emoji: '💰', color: '#10b981' },
    { name: '獎金回饋', emoji: '✨', color: '#14b8a6' },
    { name: '副業投資', emoji: '📈', color: '#0ea5e9' },
    { name: '其他收入', emoji: '💵', color: '#64748b' },
  ];

  const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

  const PAYMENT_METHODS = [
    { name: 'LINE Pay', color: '#06c755' },
    { name: 'Apple Pay', color: '#1e293b' },
    { name: '現金', color: '#f59e0b' },
    { name: '信用卡', color: '#6366f1' },
    { name: '街口支付', color: '#ef4444' },
    { name: '轉帳', color: '#0ea5e9' },
  ];

  const DEFAULT_RULES = [
    { keyword: '7-ELEVEN', category: '餐飲' },
    { keyword: '7-11', category: '餐飲' },
    { keyword: '全家', category: '餐飲' },
    { keyword: '麥當勞', category: '餐飲' },
    { keyword: '八方雲集', category: '餐飲' },
    { keyword: 'Uber Eats', category: '餐飲' },
    { keyword: 'foodpanda', category: '餐飲' },
    { keyword: '星巴克', category: '飲料咖啡' },
    { keyword: '路易莎', category: '飲料咖啡' },
    { keyword: '50嵐', category: '飲料咖啡' },
    { keyword: '得正', category: '飲料咖啡' },
    { keyword: '捷運', category: '交通' },
    { keyword: '高鐵', category: '交通' },
    { keyword: 'Uber', category: '交通' },
    { keyword: '中油', category: '交通' },
    { keyword: '全聯', category: '日用採買' },
    { keyword: '家樂福', category: '日用採買' },
    { keyword: '好市多', category: '日用採買' },
    { keyword: '寶雅', category: '日用採買' },
    { keyword: '屈臣氏', category: '日用採買' },
    { keyword: '蝦皮', category: '購物' },
    { keyword: 'momo', category: '購物' },
    { keyword: 'UNIQLO', category: '購物' },
    { keyword: 'Netflix', category: '娛樂訂閱' },
    { keyword: 'Spotify', category: '娛樂訂閱' },
    { keyword: '中華電信', category: '居住水電' },
  ];

  const STORAGE_KEYS = {
    TRANSACTIONS: 'mt_transactions_v1',
    RULES: 'mt_rules_v1',
    BUDGETS: 'mt_budgets_v1',
    SETTINGS: 'mt_settings_v1',
    QUEUE: 'mt_pending_queue_v1',
    THEME: 'mt_theme_v1',
    FONT_SIZE: 'mt_font_size_v1',
  };

  const FONT_SIZES = [
    { key: 'large', label: '大字' },
    { key: 'xlarge', label: '超大' },
    { key: 'normal', label: '適中' },
  ];

  // ===================== 應用程式狀態 =====================
  const state = {
    activeTab: 'home',
    selectedMonth: getCurrentMonthStr(),
    searchQuery: '',
    paymentFilter: 'ALL',
    expandedCategory: null,

    transactions: [],
    demoTransactions: [],
    rules: [],
    budgets: { default: 20000 },
    pendingQueue: [],
    settings: {
      demoMode: true,
      apiUrl: '',
      apiToken: '',
    },

    // Modal 狀態
    editingId: null,
    modalType: '支出',
    modalCategory: '餐飲',
    modalPayment: 'LINE Pay',
    keypadVisible: true,
    isSyncing: false,
  };

  // ===================== DOM 快取 =====================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ===================== 初始化 =====================
  function init() {
    loadLocalState();
    applyTheme(localStorage.getItem(STORAGE_KEYS.THEME) || 'light');
    applyFontSize(localStorage.getItem(STORAGE_KEYS.FONT_SIZE) || 'large');
    state.demoTransactions = buildDemoTransactions();

    bindEvents();
    populateRuleCategorySelect();
    renderAll();
    registerServiceWorker();

    // 若已設定雲端且非展示模式，啟動時自動背景同步
    if (!state.settings.demoMode && state.settings.apiUrl && state.settings.apiToken) {
      syncWithCloud(true);
    }
  }

  function loadLocalState() {
    try {
      const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || 'null');
      if (savedSettings) state.settings = { ...state.settings, ...savedSettings };

      const savedTx = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || 'null');
      if (Array.isArray(savedTx)) state.transactions = savedTx.map(normalizeTransaction);

      const savedRules = JSON.parse(localStorage.getItem(STORAGE_KEYS.RULES) || 'null');
      state.rules = Array.isArray(savedRules) && savedRules.length > 0 ? savedRules : [...DEFAULT_RULES];

      const savedBudgets = JSON.parse(localStorage.getItem(STORAGE_KEYS.BUDGETS) || 'null');
      if (savedBudgets && typeof savedBudgets === 'object') state.budgets = { default: 20000, ...savedBudgets };

      const savedQueue = JSON.parse(localStorage.getItem(STORAGE_KEYS.QUEUE) || 'null');
      if (Array.isArray(savedQueue)) state.pendingQueue = savedQueue;
    } catch (e) {
      console.warn('讀取本機設定失敗，使用預設值', e);
    }
  }

  function persistLocalState() {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(state.transactions));
    localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(state.rules));
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(state.budgets));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
    localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(state.pendingQueue));
  }

  function getActiveTransactions() {
    return state.settings.demoMode ? state.demoTransactions : state.transactions;
  }

  // ===================== 事件綁定 =====================
  function bindEvents() {
    // 底部導覽切換
    $$('.nav-item[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // 月份切換
    $('#btn-prev-month').addEventListener('click', () => shiftMonth(-1));
    $('#btn-next-month').addEventListener('click', () => shiftMonth(1));
    $('#month-input').addEventListener('change', (e) => {
      if (e.target.value) {
        state.selectedMonth = e.target.value;
        state.expandedCategory = null;
        renderAll();
      }
    });

    // 字體大小切換、深淺色切換 & 雲端同步
    $('#btn-font-size').addEventListener('click', cycleFontSize);
    $('#btn-theme').addEventListener('click', toggleTheme);
    $('#btn-sync').addEventListener('click', () => {
      if (state.settings.demoMode) {
        showToast('目前為展示模式，請至「設定」關閉展示模式並串接 Google Sheets');
        return;
      }
      syncWithCloud(false);
    });

    // 搜尋與支付篩選
    $('#search-input').addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim();
      $('#btn-clear-search').classList.toggle('hidden', !state.searchQuery);
      renderHome();
    });
    $('#btn-clear-search').addEventListener('click', () => {
      state.searchQuery = '';
      $('#search-input').value = '';
      $('#btn-clear-search').classList.add('hidden');
      renderHome();
    });
    $('#payment-filter-bar').addEventListener('click', (e) => {
      const chip = e.target.closest('.filter-chip');
      if (!chip) return;
      state.paymentFilter = chip.dataset.payment;
      $$('#payment-filter-bar .filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderHome();
    });

    // 記帳 Modal 開關
    $('#btn-open-add').addEventListener('click', () => openTxModal(null));
    $('#btn-close-tx-modal').addEventListener('click', closeTxModal);
    $('#tx-modal').addEventListener('click', (e) => {
      if (e.target.id === 'tx-modal') closeTxModal();
    });

    // 支出/收入切換
    $$('#tx-modal .type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.modalType = btn.dataset.type;
        $$('#tx-modal .type-btn').forEach((b) => b.classList.toggle('active', b === btn));
        state.modalCategory = state.modalType === '收入' ? '薪資收入' : '餐飲';
        renderModalCategories();
      });
    });

    // 金額與計算機鍵盤
    $('#tx-amount-input').addEventListener('input', updateCalcPreview);
    $('#btn-calc-toggle').addEventListener('click', () => {
      state.keypadVisible = !state.keypadVisible;
      $('#quick-keypad').classList.toggle('hidden', !state.keypadVisible);
    });
    $('#quick-keypad').addEventListener('click', (e) => {
      const keyBtn = e.target.closest('button[data-key]');
      if (!keyBtn) return;
      handleKeypadPress(keyBtn.dataset.key);
    });

    // 商家輸入時自動推測分類
    $('#tx-merchant').addEventListener('input', (e) => {
      if (state.modalType !== '支出') return;
      const matched = matchRuleCategory(e.target.value);
      if (matched) {
        state.modalCategory = matched;
        renderModalCategories();
      }
    });

    // 儲存 & 刪除交易
    $('#btn-save-tx').addEventListener('click', handleSaveTx);
    $('#btn-delete-tx').addEventListener('click', handleDeleteTx);

    // LINE 訊息貼上 Modal
    $('#btn-quick-line-paste').addEventListener('click', openLinePasteModal);
    $('#btn-close-line-modal').addEventListener('click', closeLinePasteModal);
    $('#line-paste-modal').addEventListener('click', (e) => {
      if (e.target.id === 'line-paste-modal') closeLinePasteModal();
    });
    $('#line-paste-input').addEventListener('input', renderLinePastePreview);
    $('#btn-read-clipboard').addEventListener('click', readClipboardForLine);
    $('#btn-confirm-line-paste').addEventListener('click', confirmLinePasteSave);

    // 設定頁事件
    $('#toggle-demo-mode').addEventListener('change', (e) => {
      state.settings.demoMode = e.target.checked;
      persistLocalState();
      renderAll();
      showToast(state.settings.demoMode ? '已切換至展示模式（範例資料）' : '已切換至個人記帳模式');
    });

    $('#btn-save-api').addEventListener('click', saveAndTestApi);
    $('#btn-force-sync').addEventListener('click', () => syncWithCloud(false));
    $('#btn-save-budget').addEventListener('click', handleSaveBudget);
    $('#btn-add-rule').addEventListener('click', handleAddRule);

    $$('.copy-snippet-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = document.getElementById(btn.dataset.target).textContent;
        copyText(text, '已複製到剪貼簿！');
      });
    });

    $('#btn-export-csv').addEventListener('click', exportCSV);
    $('#btn-export-json').addEventListener('click', exportJSON);
    $('#btn-clear-local').addEventListener('click', () => {
      if (!confirm('確定要清空本機儲存的所有記帳紀錄嗎？（不會刪除 Google Sheets 上的資料）')) return;
      state.transactions = [];
      state.pendingQueue = [];
      persistLocalState();
      renderAll();
      showToast('已清空本機紀錄');
    });

    // 恢復連線時自動補傳佇列
    window.addEventListener('online', () => {
      if (!state.settings.demoMode && state.pendingQueue.length > 0) {
        syncWithCloud(true);
      }
    });
  }

  // ===================== 導覽與整體渲染 =====================
  function switchTab(tab) {
    state.activeTab = tab;
    $$('.tab-view').forEach((v) => v.classList.remove('active'));
    $(`#view-${tab}`).classList.add('active');
    $$('.nav-item[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));

    // 設定頁不需要月份條
    $('#month-bar').classList.toggle('hidden', tab === 'settings');
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (tab === 'analytics') renderAnalytics();
    if (tab === 'settings') renderSettings();
  }

  function shiftMonth(delta) {
    const [y, m] = state.selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    state.selectedMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    state.expandedCategory = null;
    renderAll();
  }

  function renderAll() {
    renderHeader();
    renderHome();
    if (state.activeTab === 'analytics') renderAnalytics();
    if (state.activeTab === 'settings') renderSettings();
  }

  function renderHeader() {
    const [y, m] = state.selectedMonth.split('-');
    $('#month-label').textContent = `${y}年 ${Number(m)}月`;
    $('#month-input').value = state.selectedMonth;

    const badge = $('#mode-badge');
    if (state.settings.demoMode) {
      badge.textContent = '展示模式';
      badge.classList.remove('cloud');
    } else if (state.settings.apiUrl && state.settings.apiToken) {
      badge.textContent = 'Sheets 同步';
      badge.classList.add('cloud');
    } else {
      badge.textContent = '本機模式';
      badge.classList.remove('cloud');
    }

    $('#sync-badge').classList.toggle('hidden', state.pendingQueue.length === 0 || state.settings.demoMode);
  }

  // ===================== TAB 1: 本月總覽與流水 =====================
  function renderHome() {
    const allTx = getActiveTransactions();
    const monthTx = allTx.filter((t) => t.month === state.selectedMonth);
    const expenses = monthTx.filter((t) => t.type === '支出');
    const incomes = monthTx.filter((t) => t.type === '收入');

    const totalExpense = sumBy(expenses, (t) => t.amount);
    const totalIncome = sumBy(incomes, (t) => t.amount);

    // 計算當月已經過天數（歷史月份用該月總天數）
    const daysElapsed = getDaysElapsedInMonth(state.selectedMonth);
    const dailyAvg = daysElapsed > 0 ? Math.round(totalExpense / daysElapsed) : 0;

    $('#home-total-expense').textContent = formatNum(totalExpense);
    $('#home-daily-avg').textContent = `NT$ ${formatNum(dailyAvg)}`;
    $('#home-total-income').textContent = `NT$ ${formatNum(totalIncome)}`;

    // 預算進度
    const budget = state.budgets[state.selectedMonth] || state.budgets.default || 20000;
    const pct = Math.min(100, Math.round((totalExpense / budget) * 100));
    const fill = $('#budget-progress-fill');
    fill.style.width = `${pct}%`;
    fill.classList.remove('warn', 'over');
    if (totalExpense > budget) {
      fill.classList.add('over');
      $('#budget-status-text').textContent = `⚠️ 已超出預算 NT$ ${formatNum(totalExpense - budget)}`;
    } else if (pct >= 80) {
      fill.classList.add('warn');
      $('#budget-status-text').textContent = `接近預算上限（剩餘 NT$ ${formatNum(budget - totalExpense)}）`;
    } else {
      $('#budget-status-text').textContent = `預算剩餘 NT$ ${formatNum(budget - totalExpense)}（已用 ${pct}%）`;
    }
    $('#budget-numbers').textContent = `NT$ ${formatNum(totalExpense)} / ${formatNum(budget)}`;

    // 來源筆數統計
    const appleCount = monthTx.filter((t) => t.payment_method === 'Apple Pay').length;
    const lineCount = monthTx.filter((t) => t.payment_method === 'LINE Pay').length;
    const otherCount = monthTx.length - appleCount - lineCount;
    $('#count-apple').textContent = appleCount;
    $('#count-line').textContent = lineCount;
    $('#count-other').textContent = otherCount;

    // 篩選流水
    const q = state.searchQuery.toLowerCase();
    const filtered = monthTx
      .filter((t) => state.paymentFilter === 'ALL' || t.payment_method === state.paymentFilter)
      .filter((t) => {
        if (!q) return true;
        return (
          (t.merchant || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.note || '').toLowerCase().includes(q) ||
          (t.payment_method || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.date + ' ' + b.time).localeCompare(a.date + ' ' + a.time));

    const container = $('#tx-list-container');
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">🧾</div>
          <strong>本月尚無符合條件的記帳紀錄</strong>
          <p>點下方「＋」快速手記，或點「LINE貼上」匯入 LINE 錢包訊息</p>
        </div>
      `;
      return;
    }

    // 依日期分組
    const grouped = new Map();
    filtered.forEach((tx) => {
      if (!grouped.has(tx.date)) grouped.set(tx.date, []);
      grouped.get(tx.date).push(tx);
    });

    container.innerHTML = Array.from(grouped.entries())
      .map(([dateStr, items]) => {
        const dayExp = sumBy(items.filter((i) => i.type === '支出'), (i) => i.amount);
        const dayInc = sumBy(items.filter((i) => i.type === '收入'), (i) => i.amount);
        const subtotalParts = [];
        if (dayExp > 0) subtotalParts.push(`支出 NT$ ${formatNum(dayExp)}`);
        if (dayInc > 0) subtotalParts.push(`收入 +${formatNum(dayInc)}`);

        const rowsHtml = items.map((tx) => renderTxRow(tx)).join('');
        return `
          <div class="day-group">
            <div class="day-header">
              <span>${formatDateWithWeekday(dateStr)}</span>
              <span class="day-subtotal">${subtotalParts.join(' · ')}</span>
            </div>
            ${rowsHtml}
          </div>
        `;
      })
      .join('');

    // 綁定點擊編輯
    container.querySelectorAll('.tx-row').forEach((rowEl) => {
      rowEl.addEventListener('click', () => {
        const tx = allTx.find((t) => t.id === rowEl.dataset.id);
        if (tx) openTxModal(tx);
      });
    });
  }

  function renderTxRow(tx) {
    const cat = getCategoryMeta(tx.category);
    const payClass =
      tx.payment_method === 'Apple Pay' ? 'apple' : tx.payment_method === 'LINE Pay' ? 'line' : '';
    const sourceLabel = getSourceLabel(tx.source);
    const isIncome = tx.type === '收入';

    return `
      <div class="tx-row" data-id="${escapeHtml(tx.id)}">
        <div class="tx-cat-icon" style="background: ${cat.color}1c">${cat.emoji}</div>
        <div class="tx-main">
          <div class="tx-title-row">
            <span class="tx-merchant">${escapeHtml(tx.merchant || tx.category)}</span>
          </div>
          <div class="tx-meta">
            <span>${escapeHtml(tx.time)}</span>
            <span>·</span>
            <span>${escapeHtml(tx.category)}</span>
            <span class="tag-badge ${payClass}">${escapeHtml(tx.payment_method)}</span>
            ${sourceLabel ? `<span class="tag-badge auto">${sourceLabel}</span>` : ''}
            ${tx.note ? `<span>· ${escapeHtml(tx.note)}</span>` : ''}
          </div>
        </div>
        <div class="tx-amount ${isIncome ? 'income' : 'expense'}">
          ${isIncome ? '+' : '-'}NT$ ${formatNum(tx.amount)}
        </div>
      </div>
    `;
  }

  // ===================== TAB 2: 月度消費習慣分析 =====================
  function renderAnalytics() {
    const allTx = getActiveTransactions();
    const monthExpenses = allTx.filter((t) => t.month === state.selectedMonth && t.type === '支出');
    const totalExpense = sumBy(monthExpenses, (t) => t.amount);

    renderMonthlyTrendChart(allTx);
    renderCategoryBreakdown(monthExpenses, totalExpense);
    renderPaymentBreakdown(monthExpenses, totalExpense);
    renderHabitInsights(allTx, monthExpenses, totalExpense);
    renderTimeSlotDistribution(monthExpenses);
    renderTopMerchants(monthExpenses);
  }

  function renderMonthlyTrendChart(allTx) {
    const months = getRecentMonths(state.selectedMonth, 6);
    const budget = state.budgets[state.selectedMonth] || state.budgets.default || 20000;
    const data = months.map((m) => ({
      month: m,
      short: `${Number(m.split('-')[1])}月`,
      total: sumBy(allTx.filter((t) => t.month === m && t.type === '支出'), (t) => t.amount),
    }));

    const nonZero = data.filter((d) => d.total > 0);
    const avg = nonZero.length ? Math.round(sumBy(nonZero, (d) => d.total) / nonZero.length) : 0;
    $('#trend-avg-badge').textContent = `月均 NT$ ${formatNum(avg)}`;

    const maxVal = Math.max(budget * 1.12, ...data.map((d) => d.total), 5000);
    const W = 420;
    const H = 185;
    const padTop = 26;
    const padBottom = 30;
    const chartH = H - padTop - padBottom;
    const step = W / data.length;
    const barW = 34;

    const budgetY = padTop + chartH * (1 - budget / maxVal);

    const barsSvg = data
      .map((d, i) => {
        const barH = Math.max(4, (d.total / maxVal) * chartH);
        const x = i * step + (step - barW) / 2;
        const y = padTop + chartH - barH;
        const isSelected = d.month === state.selectedMonth;
        const isOver = d.total > budget;
        const fill = isSelected
          ? isOver ? '#f06586' : '#a77de0'
          : isOver ? '#fbc2d0' : '#e4d0fa';
        const valText = d.total > 0 ? formatCompactNum(d.total) : '0';

        return `
          <g class="trend-bar-group" data-month="${d.month}">
            <rect class="trend-bar-rect" x="${x}" y="${y}" width="${barW}" height="${barH}" rx="10" fill="${fill}" />
            <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="13" font-weight="${isSelected ? '700' : '600'}" fill="currentColor" opacity="${isSelected ? '1' : '0.78'}">${valText}</text>
            <text x="${x + barW / 2}" y="${H - 8}" text-anchor="middle" font-size="14" font-weight="${isSelected ? '700' : '600'}" fill="currentColor" opacity="${isSelected ? '1' : '0.75'}">${d.short}</text>
          </g>
        `;
      })
      .join('');

    $('#chart-monthly-trend').innerHTML = `
      <svg class="trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="近 6 個月消費趨勢圖">
        <line x1="8" y1="${budgetY}" x2="${W - 8}" y2="${budgetY}" stroke="#f28ab2" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.9" />
        <text x="${W - 10}" y="${budgetY - 5}" text-anchor="end" font-size="12" font-weight="700" fill="#e26d9a">預算 ${formatCompactNum(budget)}</text>
        ${barsSvg}
      </svg>
    `;

    $$('#chart-monthly-trend .trend-bar-group').forEach((g) => {
      g.addEventListener('click', () => {
        state.selectedMonth = g.dataset.month;
        state.expandedCategory = null;
        renderAll();
      });
    });
  }

  function renderCategoryBreakdown(monthExpenses, totalExpense) {
    const map = new Map();
    monthExpenses.forEach((tx) => {
      if (!map.has(tx.category)) map.set(tx.category, []);
      map.get(tx.category).push(tx);
    });

    const ranked = Array.from(map.entries())
      .map(([name, items]) => ({
        name,
        items,
        total: sumBy(items, (i) => i.amount),
        meta: getCategoryMeta(name),
      }))
      .sort((a, b) => b.total - a.total);

    $('#cat-count-badge').textContent = `${ranked.length} 個分類`;

    if (ranked.length === 0 || totalExpense === 0) {
      $('#chart-category-donut').innerHTML = '<p class="helper-msg">本月尚無支出資料可供統計。</p>';
      $('#category-rank-list').innerHTML = '';
      return;
    }

    // SVG 甜甜圈圖
    const size = 210;
    const strokeW = 30;
    const r = (size - strokeW) / 2;
    const C = 2 * Math.PI * r;
    let offset = 0;

    const segments = ranked
      .map((item) => {
        const ratio = item.total / totalExpense;
        const dash = ratio * C;
        const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${item.meta.color}" stroke-width="${strokeW}" stroke-dasharray="${dash} ${C - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})" />`;
        offset += dash;
        return seg;
      })
      .join('');

    $('#chart-category-donut').innerHTML = `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="分類佔比甜甜圈圖">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="${strokeW}" />
        ${segments}
        <text x="${size / 2}" y="${size / 2 - 8}" text-anchor="middle" font-size="14" fill="var(--text-muted)" font-weight="700">本月總支出</text>
        <text x="${size / 2}" y="${size / 2 + 18}" text-anchor="middle" font-size="21" fill="var(--text-primary)" font-weight="700">NT$ ${formatNum(totalExpense)}</text>
      </svg>
    `;

    // 排行榜 + 點擊下鑽明細
    $('#category-rank-list').innerHTML = ranked
      .map((item) => {
        const pct = Math.round((item.total / totalExpense) * 1000) / 10;
        const isOpen = state.expandedCategory === item.name;
        const drillHtml = isOpen
          ? `<div class="cat-drilldown">
              ${item.items
                .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
                .map(
                  (t) => `
                  <div class="cat-drill-row">
                    <span>${t.date.slice(5)} · ${escapeHtml(t.merchant)} (${escapeHtml(t.payment_method)})</span>
                    <strong>NT$ ${formatNum(t.amount)}</strong>
                  </div>`
                )
                .join('')}
            </div>`
          : '';

        return `
          <div class="cat-rank-item">
            <div class="cat-rank-head" data-cat="${escapeHtml(item.name)}">
              <span class="cat-dot" style="background: ${item.meta.color}"></span>
              <div class="cat-rank-info">
                <div class="cat-rank-top">
                  <span>${item.meta.emoji} ${escapeHtml(item.name)} <small style="color:var(--text-muted)">(${item.items.length}筆)</small></span>
                  <span>NT$ ${formatNum(item.total)} <small style="color:var(--text-muted)">${pct}%</small></span>
                </div>
                <div class="cat-bar-track">
                  <div class="cat-bar-fill" style="width:${pct}%; background:${item.meta.color}"></div>
                </div>
              </div>
            </div>
            ${drillHtml}
          </div>
        `;
      })
      .join('');

    $$('#category-rank-list .cat-rank-head').forEach((el) => {
      el.addEventListener('click', () => {
        const cat = el.dataset.cat;
        state.expandedCategory = state.expandedCategory === cat ? null : cat;
        renderCategoryBreakdown(monthExpenses, totalExpense);
      });
    });
  }

  function renderPaymentBreakdown(monthExpenses, totalExpense) {
    const box = $('#payment-breakdown');
    if (totalExpense === 0) {
      box.innerHTML = '<p class="helper-msg">本月尚無支出紀錄。</p>';
      return;
    }

    const byPay = new Map();
    monthExpenses.forEach((t) => {
      byPay.set(t.payment_method, (byPay.get(t.payment_method) || 0) + t.amount);
    });

    const sorted = Array.from(byPay.entries())
      .map(([name, amount]) => {
        const meta = PAYMENT_METHODS.find((p) => p.name === name) || { color: '#64748b' };
        return { name, amount, pct: Math.round((amount / totalExpense) * 100), color: meta.color };
      })
      .sort((a, b) => b.amount - a.amount);

    const barSegments = sorted
      .map((p) => `<div style="width:${(p.amount / totalExpense) * 100}%; background:${p.color}" title="${p.name}: NT$ ${formatNum(p.amount)}"></div>`)
      .join('');

    const legendItems = sorted
      .map(
        (p) => `
        <div class="pay-legend-item">
          <span class="pay-legend-left">
            <span class="cat-dot" style="background:${p.color}"></span>
            <span>${escapeHtml(p.name)}</span>
          </span>
          <span><strong>NT$ ${formatNum(p.amount)}</strong> <small style="color:var(--text-muted)">${p.pct}%</small></span>
        </div>`
      )
      .join('');

    box.innerHTML = `
      <div class="stacked-bar">${barSegments}</div>
      <div class="payment-legend">${legendItems}</div>
    `;
  }

  function renderHabitInsights(allTx, monthExpenses, totalExpense) {
    const grid = $('#habit-insights-grid');
    if (monthExpenses.length === 0) {
      grid.innerHTML = '<p class="helper-msg">本月記錄幾筆消費後，系統將自動產生你的專屬消費習慣洞察。</p>';
      return;
    }

    // 1) 平日 vs 週末
    let weekdaySum = 0;
    let weekendSum = 0;
    monthExpenses.forEach((t) => {
      const dow = new Date(t.date + 'T00:00:00').getDay();
      if (dow === 0 || dow === 6) weekendSum += t.amount;
      else weekdaySum += t.amount;
    });
    const weekendPct = totalExpense ? Math.round((weekendSum / totalExpense) * 100) : 0;
    const habitWeekendText =
      weekendPct >= 42
        ? '屬於「週末享樂型」，假日消費比例偏高'
        : '屬於「平日規律型」，主要為通勤與日常餐飲';

    // 2) 與上月環比變化
    const prevMonth = getShiftedMonth(state.selectedMonth, -1);
    const prevExpenses = allTx.filter((t) => t.month === prevMonth && t.type === '支出');
    const prevTotal = sumBy(prevExpenses, (t) => t.amount);
    let momValue = '首次紀錄';
    let momDesc = '累積下個月後可自動比較花費增減';
    if (prevTotal > 0) {
      const diff = totalExpense - prevTotal;
      const pct = Math.round((diff / prevTotal) * 100);
      momValue = `${diff >= 0 ? '+' : ''}${pct}%`;
      momDesc =
        diff >= 0
          ? `較上月多花 NT$ ${formatNum(diff)}，建議留意高佔比分類`
          : `較上月節省了 NT$ ${formatNum(Math.abs(diff))}，控制得很棒！`;
    }

    // 3) 單筆最高消費
    const maxTx = [...monthExpenses].sort((a, b) => b.amount - a.amount)[0];

    // 4) 行動支付/自動化佔比
    const digitalCount = monthExpenses.filter(
      (t) => t.payment_method === 'LINE Pay' || t.payment_method === 'Apple Pay'
    ).length;
    const digitalPct = Math.round((digitalCount / monthExpenses.length) * 100);

    grid.innerHTML = `
      <div class="insight-tile">
        <span class="insight-kicker">較上月支出變化</span>
        <span class="insight-value">${momValue}</span>
        <span class="insight-desc">${momDesc}</span>
      </div>
      <div class="insight-tile">
        <span class="insight-kicker">最高單筆消費</span>
        <span class="insight-value">NT$ ${formatNum(maxTx.amount)}</span>
        <span class="insight-desc">${escapeHtml(maxTx.merchant)}（${maxTx.date.slice(5)} · ${escapeHtml(maxTx.category)}）</span>
      </div>
      <div class="insight-tile">
        <span class="insight-kicker">行動支付比例</span>
        <span class="insight-value">${digitalPct}%</span>
        <span class="insight-desc">LINE Pay + Apple Pay 共 ${digitalCount} / ${monthExpenses.length} 筆</span>
      </div>
      <div class="insight-tile">
        <span class="insight-kicker">週末消費佔比</span>
        <span class="insight-value">${weekendPct}%</span>
        <span class="insight-desc">週末 NT$ ${formatNum(weekendSum)} vs 平日 NT$ ${formatNum(weekdaySum)}</span>
      </div>
      <div class="insight-tile wide">
        <span class="insight-kicker">💡 消費習慣小結</span>
        <span class="insight-desc">${habitWeekendText}；本月共消費 ${monthExpenses.length} 筆，單筆平均 NT$ ${formatNum(Math.round(totalExpense / monthExpenses.length))}。</span>
      </div>
    `;
  }

  function renderTimeSlotDistribution(monthExpenses) {
    const slots = [
      { label: '🌅 早晨 05-11', sum: 0, count: 0 },
      { label: '🍱 午餐 11-14', sum: 0, count: 0 },
      { label: '🧋 下午 14-17', sum: 0, count: 0 },
      { label: '🍽️ 晚餐 17-21', sum: 0, count: 0 },
      { label: '🌙 深夜 21-05', sum: 0, count: 0 },
    ];

    monthExpenses.forEach((t) => {
      const hour = parseInt((t.time || '12:00').split(':')[0], 10) || 12;
      let idx = 4;
      if (hour >= 5 && hour < 11) idx = 0;
      else if (hour >= 11 && hour < 14) idx = 1;
      else if (hour >= 14 && hour < 17) idx = 2;
      else if (hour >= 17 && hour < 21) idx = 3;
      slots[idx].sum += t.amount;
      slots[idx].count += 1;
    });

    const maxSum = Math.max(...slots.map((s) => s.sum), 1);
    $('#time-slot-bars').innerHTML = slots
      .map(
        (s) => `
        <div class="slot-row">
          <span>${s.label}</span>
          <div class="slot-track">
            <div class="slot-fill" style="width:${Math.round((s.sum / maxSum) * 100)}%"></div>
          </div>
          <span class="slot-amount">NT$ ${formatNum(s.sum)}</span>
        </div>`
      )
      .join('');
  }

  function renderTopMerchants(monthExpenses) {
    const box = $('#top-merchants-list');
    if (monthExpenses.length === 0) {
      box.innerHTML = '<p class="helper-msg">本月尚無商家統計資料。</p>';
      return;
    }

    const map = new Map();
    monthExpenses.forEach((t) => {
      const key = (t.merchant || t.category).trim();
      if (!map.has(key)) map.set(key, { name: key, total: 0, count: 0, category: t.category });
      const entry = map.get(key);
      entry.total += t.amount;
      entry.count += 1;
    });

    const top5 = Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    box.innerHTML = top5
      .map(
        (m, idx) => `
        <div class="merchant-rank-row">
          <span class="rank-num">${idx + 1}</span>
          <div style="flex:1; min-width:0">
            <div class="merchant-rank-name">${escapeHtml(m.name)}</div>
            <div class="merchant-rank-sub">造訪 ${m.count} 次 · ${escapeHtml(m.category)}</div>
          </div>
          <span class="merchant-rank-total">NT$ ${formatNum(m.total)}</span>
        </div>`
      )
      .join('');
  }

  // ===================== TAB 3: 設定與自動化中心 =====================
  function renderSettings() {
    $('#toggle-demo-mode').checked = state.settings.demoMode;
    $('#setting-api-url').value = state.settings.apiUrl || '';
    $('#setting-api-token').value = state.settings.apiToken || '';
    $('#setting-budget').value = state.budgets[state.selectedMonth] || state.budgets.default || 20000;

    const statusEl = $('#api-status-msg');
    if (state.settings.apiUrl && state.settings.apiToken) {
      const qCount = state.pendingQueue.length;
      statusEl.textContent = qCount > 0
        ? `已設定雲端串接，目前有 ${qCount} 筆離線待同步紀錄。`
        : '已設定 Google Sheets 雲端串接，點「立即同步」可拉取最新 Apple Pay / LINE 紀錄。';
    } else {
      statusEl.textContent = '尚未設定雲端網址，目前紀錄僅儲存在此瀏覽器本機。';
    }

    // 渲染規則列表
    $('#rules-list').innerHTML = state.rules
      .map(
        (r) => `
        <span class="rule-chip">
          <span>${escapeHtml(r.keyword)} → <strong>${escapeHtml(r.category)}</strong></span>
          <button type="button" data-kw="${escapeHtml(r.keyword)}" aria-label="刪除規則">✕</button>
        </span>`
      )
      .join('');

    $$('#rules-list .rule-chip button').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteRule(btn.dataset.kw));
    });

    // 更新 iPhone 捷徑 JSON 範例
    const tokenPreview = state.settings.apiToken || '你的_API_TOKEN';
    $('#snippet-apple').textContent = JSON.stringify(
      {
        action: 'apple_pay',
        token: tokenPreview,
        amount: '[快捷指令變數: 交易金額]',
        merchant: '[快捷指令變數: 商家]',
        card: '[快捷指令變數: 卡片或票卡]',
        payment_method: 'Apple Pay',
        source: 'apple_pay_auto',
      },
      null,
      2
    );

    $('#snippet-ocr').textContent = JSON.stringify(
      {
        action: 'ocr',
        token: tokenPreview,
        ocr_text: '[快捷指令變數: 從影像擷取的文字]',
        payment_method: 'LINE Pay',
      },
      null,
      2
    );
  }

  function populateRuleCategorySelect() {
    $('#rule-category-select').innerHTML = EXPENSE_CATEGORIES.map(
      (c) => `<option value="${c.name}">${c.emoji} ${c.name}</option>`
    ).join('');
  }

  // ===================== 記帳 / 編輯 Modal 邏輯 =====================
  function openTxModal(existingTx) {
    state.editingId = existingTx ? existingTx.id : null;
    state.modalType = existingTx ? existingTx.type : '支出';
    state.modalCategory = existingTx ? existingTx.category : '餐飲';
    state.modalPayment = existingTx ? existingTx.payment_method : 'LINE Pay';

    $('#tx-modal-title').textContent = existingTx ? '編輯記帳紀錄' : '記一筆';
    $('#btn-delete-tx').classList.toggle('hidden', !existingTx);

    $$('#tx-modal .type-btn').forEach((b) => b.classList.toggle('active', b.dataset.type === state.modalType));

    const now = new Date();
    const todayStr = toDateInputStr(now);
    const nowTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    $('#tx-amount-input').value = existingTx ? String(existingTx.amount) : '';
    $('#tx-merchant').value = existingTx ? existingTx.merchant : '';
    $('#tx-date').value = existingTx ? existingTx.date : todayStr;
    $('#tx-time').value = existingTx ? existingTx.time : nowTimeStr;
    $('#tx-note').value = existingTx ? existingTx.note : '';
    $('#tx-remember-rule').checked = false;

    state.keypadVisible = !existingTx;
    $('#quick-keypad').classList.toggle('hidden', !state.keypadVisible);

    renderModalCategories();
    renderModalPayments();
    updateCalcPreview();

    $('#tx-modal').classList.remove('hidden');
  }

  function closeTxModal() {
    $('#tx-modal').classList.add('hidden');
  }

  function renderModalCategories() {
    const list = state.modalType === '收入' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    $('#tx-category-grid').innerHTML = list
      .map(
        (c) => `
        <button type="button" class="cat-option ${c.name === state.modalCategory ? 'active' : ''}" data-cat="${c.name}">
          <span class="cat-emoji">${c.emoji}</span>
          <span>${c.name}</span>
        </button>`
      )
      .join('');

    $$('#tx-category-grid .cat-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.modalCategory = btn.dataset.cat;
        renderModalCategories();
      });
    });
  }

  function renderModalPayments() {
    $('#tx-payment-pills').innerHTML = PAYMENT_METHODS.map(
      (p) => `<button type="button" class="pay-pill ${p.name === state.modalPayment ? 'active' : ''}" data-pay="${p.name}">${p.name}</button>`
    ).join('');

    $$('#tx-payment-pills .pay-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.modalPayment = btn.dataset.pay;
        renderModalPayments();
      });
    });
  }

  function handleKeypadPress(key) {
    const input = $('#tx-amount-input');
    let val = input.value;
    if (key === 'C') {
      val = '';
    } else if (key === 'BACK') {
      val = val.slice(0, -1);
    } else if (key === '=') {
      const res = evaluateExpression(val);
      if (res !== null) val = String(res);
    } else {
      val += key;
    }
    input.value = val;
    updateCalcPreview();
  }

  function updateCalcPreview() {
    const val = $('#tx-amount-input').value.trim();
    const preview = $('#calc-preview');
    if (/[+\-]/.test(val.slice(1))) {
      const res = evaluateExpression(val);
      if (res !== null) {
        preview.textContent = `= NT$ ${formatNum(res)}`;
        preview.classList.remove('hidden');
        return;
      }
    }
    preview.classList.add('hidden');
  }

  async function handleSaveTx() {
    const rawAmount = $('#tx-amount-input').value.trim();
    const amount = evaluateExpression(rawAmount);
    if (!amount || amount <= 0) {
      showToast('請輸入大於 0 的正確金額');
      return;
    }

    const dateStr = $('#tx-date').value || toDateInputStr(new Date());
    const timeStr = $('#tx-time').value || '12:00';
    const merchant = $('#tx-merchant').value.trim() || state.modalCategory;
    const note = $('#tx-note').value.trim();

    const txObj = {
      id: state.editingId || `tx_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      date: dateStr,
      time: timeStr,
      month: dateStr.slice(0, 7),
      type: state.modalType,
      amount: Math.round(amount),
      category: state.modalCategory,
      merchant,
      payment_method: state.modalPayment,
      source: 'pwa_manual',
      note,
    };

    const list = getActiveTransactions();
    const isEdit = Boolean(state.editingId);
    if (isEdit) {
      const idx = list.findIndex((t) => t.id === state.editingId);
      if (idx >= 0) {
        txObj.source = list[idx].source || 'pwa_manual';
        list[idx] = txObj;
      }
    } else {
      list.unshift(txObj);
    }

    // 若勾選記住自動分類規則
    if ($('#tx-remember-rule').checked && merchant && state.modalType === '支出') {
      upsertLocalRule(merchant, state.modalCategory);
      if (!state.settings.demoMode) {
        pushOrQueueMutation({ action: 'save_rule', keyword: merchant, category: state.modalCategory });
      }
    }

    if (!state.settings.demoMode) {
      persistLocalState();
      pushOrQueueMutation({ action: isEdit ? 'update' : 'add', ...txObj });
    }

    state.selectedMonth = txObj.month;
    closeTxModal();
    renderAll();
    showToast(isEdit ? '已更新記帳紀錄' : `已記帳：${merchant} NT$ ${formatNum(txObj.amount)}`);
  }

  async function handleDeleteTx() {
    if (!state.editingId) return;
    if (!confirm('確定要刪除這筆記帳紀錄嗎？')) return;

    const targetId = state.editingId;
    if (state.settings.demoMode) {
      state.demoTransactions = state.demoTransactions.filter((t) => t.id !== targetId);
    } else {
      state.transactions = state.transactions.filter((t) => t.id !== targetId);
      persistLocalState();
      pushOrQueueMutation({ action: 'delete', id: targetId });
    }

    closeTxModal();
    renderAll();
    showToast('已刪除紀錄');
  }

  // ===================== LINE 訊息快速貼上解析 =====================
  function openLinePasteModal() {
    $('#line-paste-input').value = '';
    $('#line-parse-preview').classList.add('hidden');
    $('#line-paste-modal').classList.remove('hidden');
  }

  function closeLinePasteModal() {
    $('#line-paste-modal').classList.add('hidden');
  }

  async function readClipboardForLine() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        showToast('剪貼簿目前沒有文字');
        return;
      }
      $('#line-paste-input').value = text;
      renderLinePastePreview();
    } catch {
      showToast('請長按上方輸入框手動點「貼上」');
    }
  }

  function renderLinePastePreview() {
    const raw = $('#line-paste-input').value.trim();
    const box = $('#line-parse-preview');
    if (!raw) {
      box.classList.add('hidden');
      return;
    }
    const parsed = parseTaiwanPaymentTextClient(raw);
    if (!parsed || !parsed.amount) {
      box.innerHTML = '⚠️ 尚未偵測到金額，請貼上包含 NT$ 或數字金額的 LINE 通知訊息。';
      box.classList.remove('hidden');
      return;
    }
    box.innerHTML = `
      <strong>✨ 解析預覽：</strong><br/>
      🏪 商家：<strong>${escapeHtml(parsed.merchant)}</strong><br/>
      💰 金額：<strong>NT$ ${formatNum(parsed.amount)}</strong>（${parsed.type}）<br/>
      🏷️ 自動分類：<strong>${escapeHtml(parsed.category)}</strong> ｜ 💳 ${escapeHtml(parsed.payment_method)}
      ${parsed.note ? `<br/>📝 備註：${escapeHtml(parsed.note)}` : ''}
    `;
    box.classList.remove('hidden');
  }

  function confirmLinePasteSave() {
    const raw = $('#line-paste-input').value.trim();
    const parsed = parseTaiwanPaymentTextClient(raw);
    if (!parsed || !parsed.amount) {
      showToast('無法辨識消費金額，請確認貼上的訊息內容');
      return;
    }

    const now = new Date();
    const dateStr = toDateInputStr(now);
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const txObj = {
      id: `tx_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      date: dateStr,
      time: timeStr,
      month: dateStr.slice(0, 7),
      type: parsed.type,
      amount: parsed.amount,
      category: parsed.category,
      merchant: parsed.merchant,
      payment_method: parsed.payment_method,
      source: 'line_paste',
      note: parsed.note,
    };

    getActiveTransactions().unshift(txObj);
    if (!state.settings.demoMode) {
      persistLocalState();
      pushOrQueueMutation({ action: 'add', ...txObj });
    }

    state.selectedMonth = txObj.month;
    closeLinePasteModal();
    renderAll();
    showToast(`✅ LINE 消費已入帳：${txObj.merchant} NT$ ${formatNum(txObj.amount)}`);
  }

  function parseTaiwanPaymentTextClient(rawText) {
    const text = rawText.replace(/\r/g, '\n').trim();
    let amount = 0;
    let merchant = '';
    let paymentMethod = 'LINE Pay';
    let type = /^(收入|入帳|退款|\+)/.test(text) ? '收入' : '支出';
    let note = '';

    if (/apple\s*pay/i.test(text)) paymentMethod = 'Apple Pay';
    else if (/街口/i.test(text)) paymentMethod = '街口支付';
    else if (/信用卡|刷卡|尾號|消費通知/.test(text) && !/line\s*pay/i.test(text)) paymentMethod = '信用卡';
    else if (/現金/.test(text)) paymentMethod = '現金';

    const amtMatch =
      text.match(/(?:實付金額|付款金額|消費金額|交易金額|支付金額|總金額|金額)[\s:：]*(?:NT\$?|TWD|\$)?\s*([0-9,]+(?:\.[0-9]+)?)/i) ||
      text.match(/(?:NT\$?|TWD)\s*([0-9,]+(?:\.[0-9]+)?)/i) ||
      text.match(/\$\s*([0-9,]+(?:\.[0-9]+)?)/);

    if (amtMatch) amount = Math.round(parseFloat(amtMatch[1].replace(/,/g, '')));

    const ptsMatch = text.match(/LINE\s*POINTS[^\d]*([0-9,]+)/i);
    if (ptsMatch) note = `含 LINE POINTS 折抵 ${ptsMatch[1]} 點`;

    const merchantPatterns = [
      /(?:商家名稱|商店名稱|特約商店|消費商店|消費地點|店家|商家)[\s:：]+([^\n]+)/,
      /您已於\s*([^\s\n]+(?:\s+[^\s\n]+)?)\s*(?:使用|消費|付款)/,
      /於\s*([^\s\n]+)\s*(?:消費|刷卡|付款)/,
    ];
    for (const re of merchantPatterns) {
      const m = text.match(re);
      if (m && m[1]) {
        merchant = m[1].trim().slice(0, 40);
        break;
      }
    }

    if (!amount) {
      const simple = text.match(/([0-9,]+(?:\.[0-9]+)?)\s*元?$/);
      if (simple) {
        amount = Math.round(parseFloat(simple[1].replace(/,/g, '')));
        merchant = text.slice(0, simple.index).trim().slice(0, 40);
      }
    }

    if (!merchant) merchant = `${paymentMethod} 消費`;
    const category = type === '收入' ? '薪資收入' : matchRuleCategory(merchant) || '其他';

    return { type, amount, merchant, payment_method: paymentMethod, category, note };
  }

  // ===================== Google Sheets 雲端同步 =====================
  async function saveAndTestApi() {
    const url = $('#setting-api-url').value.trim();
    const token = $('#setting-api-token').value.trim();
    if (!url || !token) {
      showToast('請完整填寫 Apps Script 網址與 API Token');
      return;
    }

    state.settings.apiUrl = url;
    state.settings.apiToken = token;
    state.settings.demoMode = false;
    persistLocalState();

    try {
      const pingUrl = `${url}?action=ping&token=${encodeURIComponent(token)}`;
      const res = await fetch(pingUrl);
      const data = await res.json();
      if (data && data.ok) {
        showToast('✅ Google Sheets 連線成功！正在同步資料...');
        await syncWithCloud(false);
      } else {
        showToast('❌ 驗證失敗：' + (data.error || '請檢查 API_TOKEN'));
      }
    } catch (err) {
      showToast('❌ 連線失敗，請確認 Apps Script 已部署為「所有人」可存取');
    }
    renderAll();
  }

  async function pushOrQueueMutation(payload) {
    if (!state.settings.apiUrl || !state.settings.apiToken) return;
    try {
      const ok = await postToGas(payload);
      if (!ok) throw new Error('GAS post failed');
    } catch {
      state.pendingQueue.push(payload);
      persistLocalState();
      renderHeader();
      showToast('目前離線，已暫存至本機，聯網後自動同步');
    }
  }

  async function postToGas(payload) {
    // 使用 text/plain 避開 CORS OPTIONS 預檢，GAS 端仍以 JSON.parse 讀取
    const res = await fetch(state.settings.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, token: state.settings.apiToken }),
    });
    const data = await res.json();
    return Boolean(data && data.ok);
  }

  async function syncWithCloud(silent) {
    if (state.isSyncing) return;
    if (!state.settings.apiUrl || !state.settings.apiToken) {
      if (!silent) showToast('請先在「設定」填入 Google Apps Script 網址與金鑰');
      return;
    }

    state.isSyncing = true;
    $('#btn-sync').classList.add('spinning');

    try {
      // 1) 先補傳離線佇列
      if (state.pendingQueue.length > 0) {
        const remaining = [];
        for (const item of state.pendingQueue) {
          const ok = await postToGas(item).catch(() => false);
          if (!ok) remaining.push(item);
        }
        state.pendingQueue = remaining;
      }

      // 2) 從 Google Sheets 拉取完整最新資料
      const syncUrl = `${state.settings.apiUrl}?action=sync&token=${encodeURIComponent(state.settings.apiToken)}`;
      const res = await fetch(syncUrl);
      const data = await res.json();

      if (data && data.ok) {
        if (Array.isArray(data.transactions)) {
          state.transactions = data.transactions.map(normalizeTransaction);
        }
        if (Array.isArray(data.rules) && data.rules.length > 0) state.rules = data.rules;
        if (data.budgets && typeof data.budgets === 'object') state.budgets = { default: 20000, ...data.budgets };

        // 若目前檢視的月份沒有資料，但其他月份有雲端紀錄，自動切換到最新有資料的月份
        let switchedNotice = '';
        if (state.transactions.length > 0) {
          const hasInSelected = state.transactions.some((t) => t.month === state.selectedMonth);
          if (!hasInSelected) {
            const latestMonth = state.transactions
              .map((t) => t.month)
              .filter((m) => /^\d{4}-\d{2}$/.test(m))
              .sort()
              .pop();
            if (latestMonth) {
              state.selectedMonth = latestMonth;
              switchedNotice = `（已切換至 ${latestMonth}）`;
            }
          }
        }

        persistLocalState();
        renderAll();
        if (!silent) showToast(`✅ 同步完成！共 ${state.transactions.length} 筆雲端紀錄${switchedNotice}`);
      } else {
        if (!silent) showToast('❌ 同步失敗：' + (data.error || '未知錯誤'));
      }
    } catch {
      if (!silent) showToast('❌ 無法連線至 Google Sheets，請檢查網路或部署權限');
    } finally {
      state.isSyncing = false;
      $('#btn-sync').classList.remove('spinning');
      renderHeader();
    }
  }

  // ===================== 預算與規則操作 =====================
  function handleSaveBudget() {
    const val = Number($('#setting-budget').value);
    if (!val || val < 500) {
      showToast('請輸入有效的月度預算金額');
      return;
    }
    state.budgets.default = val;
    state.budgets[state.selectedMonth] = val;
    persistLocalState();
    if (!state.settings.demoMode) {
      pushOrQueueMutation({ action: 'save_budget', month: 'default', total_budget: val });
    }
    renderAll();
    showToast(`已更新每月預算為 NT$ ${formatNum(val)}`);
  }

  function handleAddRule() {
    const kw = $('#rule-keyword-input').value.trim();
    const cat = $('#rule-category-select').value;
    if (!kw) {
      showToast('請輸入商家關鍵字');
      return;
    }
    upsertLocalRule(kw, cat);
    $('#rule-keyword-input').value = '';
    if (!state.settings.demoMode) {
      pushOrQueueMutation({ action: 'save_rule', keyword: kw, category: cat });
    }
    renderSettings();
    showToast(`已新增規則：${kw} → ${cat}`);
  }

  function handleDeleteRule(keyword) {
    state.rules = state.rules.filter((r) => r.keyword.toLowerCase() !== keyword.toLowerCase());
    persistLocalState();
    if (!state.settings.demoMode) {
      pushOrQueueMutation({ action: 'delete_rule', keyword });
    }
    renderSettings();
  }

  function upsertLocalRule(keyword, category) {
    const idx = state.rules.findIndex((r) => r.keyword.toLowerCase() === keyword.toLowerCase());
    if (idx >= 0) state.rules[idx].category = category;
    else state.rules.unshift({ keyword, category });
    persistLocalState();
  }

  function matchRuleCategory(merchantText) {
    const t = (merchantText || '').toLowerCase();
    if (!t) return null;
    for (const r of state.rules) {
      if (t.includes(r.keyword.toLowerCase())) return r.category;
    }
    return null;
  }

  // ===================== 匯出功能 =====================
  function exportCSV() {
    const list = getActiveTransactions();
    const headers = ['日期', '時間', '月份', '類型', '金額(NT$)', '分類', '商家/項目', '支付方式', '來源', '備註'];
    const rows = list.map((t) => [
      t.date, t.time, t.month, t.type, t.amount, t.category,
      t.merchant, t.payment_method, t.source, t.note || '',
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadFile(csv, `輕記帳_明細_${state.selectedMonth}.csv`, 'text/csv;charset=utf-8;');
    showToast('已匯出 CSV 檔案');
  }

  function exportJSON() {
    const payload = {
      exportedAt: new Date().toISOString(),
      budgets: state.budgets,
      rules: state.rules,
      transactions: getActiveTransactions(),
    };
    downloadFile(JSON.stringify(payload, null, 2), `輕記帳_備份_${state.selectedMonth}.json`, 'application/json');
    showToast('已匯出 JSON 備份');
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // ===================== 台灣 3 個月擬真範例資料 =====================
  function buildDemoTransactions() {
    const m0 = getCurrentMonthStr();
    const m1 = getShiftedMonth(m0, -1);
    const m2 = getShiftedMonth(m0, -2);
    const m3 = getShiftedMonth(m0, -3);

    const make = (id, month, day, time, type, amount, category, merchant, payment, source, note = '') => ({
      id,
      date: `${month}-${String(day).padStart(2, '0')}`,
      time,
      month,
      type,
      amount,
      category,
      merchant,
      payment_method: payment,
      source,
      note,
    });

    return [
      // 本月（m0）
      make('d1', m0, 28, '19:15', '支出', 385, '日用採買', '全聯福利中心', 'LINE Pay', 'line_bot', '含 LINE POINTS 折抵 15 點'),
      make('d2', m0, 28, '12:20', '支出', 135, '餐飲', '八方雲集', '現金', 'pwa_manual', '午餐水餃＋酸辣湯'),
      make('d3', m0, 28, '08:42', '支出', 155, '飲料咖啡', '星巴克', 'Apple Pay', 'apple_pay_auto', '卡片：國泰 CUBE'),
      make('d4', m0, 27, '20:10', '支出', 520, '餐飲', '壽司郎', 'Apple Pay', 'apple_pay_auto', '卡片：玉山 U Bear'),
      make('d5', m0, 27, '15:30', '支出', 65, '飲料咖啡', '50嵐', 'LINE Pay', 'ocr_shortcut', '四季春珍波椰'),
      make('d6', m0, 26, '18:05', '支出', 1280, '交通', '台灣高鐵', 'Apple Pay', 'apple_pay_auto', '台北往返'),
      make('d7', m0, 25, '13:10', '支出', 89, '餐飲', '7-ELEVEN', 'LINE Pay', 'line_bot', ''),
      make('d8', m0, 24, '21:45', '支出', 390, '娛樂訂閱', 'Netflix', '信用卡', 'pwa_manual', '月費自動扣款'),
      make('d9', m0, 23, '16:20', '支出', 1490, '購物', 'UNIQLO', 'Apple Pay', 'apple_pay_auto', '秋冬外套'),
      make('d10', m0, 22, '12:35', '支出', 245, '餐飲', 'Uber Eats', 'LINE Pay', 'line_bot', '健康餐盒'),
      make('d11', m0, 21, '19:40', '支出', 680, '日用採買', '屈臣氏', 'LINE Pay', 'ocr_shortcut', '洗面乳與衛生紙'),
      make('d12', m0, 19, '09:05', '支出', 1200, '交通', '台北捷運 TPASS', 'Apple Pay', 'apple_pay_auto', '月票續費'),
      make('d13', m0, 18, '14:50', '支出', 110, '飲料咖啡', '路易莎咖啡', 'LINE Pay', 'line_bot', '莊園拿鐵'),
      make('d14', m0, 16, '18:30', '支出', 950, '社交送禮', '藏壽司聚餐', 'Apple Pay', 'apple_pay_auto', '朋友生日'),
      make('d15', m0, 14, '11:55', '支出', 185, '餐飲', '麥當勞', 'Apple Pay', 'apple_pay_auto', ''),
      make('d16', m0, 12, '10:00', '支出', 799, '居住水電', '中華電信', '信用卡', 'pwa_manual', '手機門號費'),
      make('d17', m0, 10, '19:20', '支出', 860, '購物', '蝦皮購物', 'LINE Pay', 'line_bot', '手機保護殼＋線材'),
      make('d18', m0, 8, '17:10', '支出', 450, '醫療保健', '聯合診所', '現金', 'pwa_manual', '看診掛號'),
      make('d19', m0, 5, '09:30', '收入', 52000, '薪資收入', '本月薪資入帳', '轉帳', 'pwa_manual', ''),
      make('d20', m0, 4, '12:40', '支出', 125, '餐飲', '7-ELEVEN', 'LINE Pay', 'line_bot', ''),
      make('d21', m0, 2, '15:10', '支出', 210, '飲料咖啡', '星巴克', 'Apple Pay', 'apple_pay_auto', ''),

      // 上個月（m1）
      make('d31', m1, 26, '19:30', '支出', 2150, '日用採買', '好市多 Costco', '信用卡', 'pwa_manual', '補貨採買'),
      make('d32', m1, 22, '12:30', '支出', 1850, '餐飲', '鼎泰豐', 'Apple Pay', 'apple_pay_auto', '家人聚餐'),
      make('d33', m1, 18, '16:15', '支出', 3400, '購物', 'momo 購物網', 'LINE Pay', 'line_bot', '藍牙耳機'),
      make('d34', m1, 15, '08:50', '支出', 1200, '交通', '台北捷運 TPASS', 'Apple Pay', 'apple_pay_auto', ''),
      make('d35', m1, 12, '14:20', '支出', 920, '飲料咖啡', '星巴克儲值', 'LINE Pay', 'line_bot', ''),
      make('d36', m1, 10, '10:00', '支出', 1850, '居住水電', '台電電費＋電信', '轉帳', 'pwa_manual', ''),
      make('d37', m1, 6, '19:00', '支出', 3200, '餐飲', '日常餐飲零散彙總', '現金', 'pwa_manual', ''),
      make('d38', m1, 5, '09:30', '收入', 52000, '薪資收入', '薪資入帳', '轉帳', 'pwa_manual', ''),

      // 前 2 個月（m2）
      make('d41', m2, 24, '18:30', '支出', 4800, '餐飲', '中秋聚餐與日常餐飲', 'Apple Pay', 'apple_pay_auto', ''),
      make('d42', m2, 19, '15:00', '支出', 5600, '購物', '百貨週年慶', 'Apple Pay', 'apple_pay_auto', ''),
      make('d43', m2, 14, '11:20', '支出', 2400, '日用採買', '全聯與家樂福', 'LINE Pay', 'line_bot', ''),
      make('d44', m2, 9, '20:10', '支出', 1900, '娛樂訂閱', '電影與串流訂閱', '信用卡', 'pwa_manual', ''),
      make('d45', m2, 6, '08:40', '支出', 1450, '交通', '高鐵與捷運', 'Apple Pay', 'apple_pay_auto', ''),
      make('d46', m2, 4, '14:30', '支出', 2100, '社交送禮', '中秋禮盒', 'LINE Pay', 'line_bot', ''),

      // 前 3 個月（m3）
      make('d51', m3, 21, '19:00', '支出', 6200, '餐飲', '餐飲月結', 'LINE Pay', 'line_bot', ''),
      make('d52', m3, 16, '14:00', '支出', 4100, '日用採買', '家居採買', 'Apple Pay', 'apple_pay_auto', ''),
      make('d53', m3, 11, '17:30', '支出', 2800, '交通', '加油與高鐵', 'Apple Pay', 'apple_pay_auto', ''),
      make('d54', m3, 7, '20:00', '支出', 3500, '娛樂訂閱', '旅遊住宿分攤', '轉帳', 'pwa_manual', ''),
    ];
  }

  // ===================== 工具函式 =====================
  function normalizeTransaction(raw) {
    const t = raw && typeof raw === 'object' ? raw : {};
    // 修正 Google Sheets 將 "2026-12" 自動轉為 Date 字串（如 "Tue Dec"）的問題
    let dateStr = '';
    if (t.date) {
      const m = String(t.date).trim().replace(/\//g, '-').match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (m) {
        dateStr = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
      } else {
        const parsed = new Date(t.date);
        if (!isNaN(parsed.getTime())) dateStr = toDateInputStr(parsed);
      }
    }
    if (!dateStr) dateStr = toDateInputStr(new Date());

    const monthStr = /^\d{4}-\d{2}$/.test(String(t.month || ''))
      ? String(t.month)
      : dateStr.slice(0, 7);

    let timeStr = '12:00';
    if (t.time) {
      const tm = String(t.time).trim().match(/(\d{1,2}):(\d{2})/);
      if (tm) timeStr = `${tm[1].padStart(2, '0')}:${tm[2]}`;
    }

    const typeStr = String(t.type || '').trim() === '收入' ? '收入' : '支出';
    const amountNum =
      typeof t.amount === 'number'
        ? Math.round(t.amount)
        : Math.round(parseFloat(String(t.amount || '0').replace(/[^0-9.\-]/g, ''))) || 0;

    return {
      id: String(t.id || `tx_${Date.now()}_${Math.floor(Math.random() * 10000)}`),
      date: dateStr,
      time: timeStr,
      month: dateStr.slice(0, 7) || monthStr,
      type: typeStr,
      amount: amountNum,
      category: String(t.category || (typeStr === '收入' ? '薪資收入' : '其他')).trim(),
      merchant: String(t.merchant || '').trim(),
      payment_method: String(t.payment_method || '現金').trim(),
      source: String(t.source || 'pwa_manual').trim(),
      note: String(t.note || '').trim(),
    };
  }

  function evaluateExpression(expr) {
    const cleaned = String(expr || '').replace(/[^0-9.+\-]/g, '');
    if (!cleaned) return null;
    const tokens = cleaned.match(/[+\-]?[0-9]+(?:\.[0-9]+)?/g);
    if (!tokens) return null;
    const total = tokens.reduce((acc, t) => acc + parseFloat(t), 0);
    return isNaN(total) ? null : Math.round(total);
  }

  function getCategoryMeta(name) {
    return ALL_CATEGORIES.find((c) => c.name === name) || { name: name || '其他', emoji: '📦', color: '#64748b' };
  }

  function getSourceLabel(source) {
    switch (source) {
      case 'apple_pay_auto': return '⚡ 自動';
      case 'line_bot': return '💬 LINE自動';
      case 'ocr_shortcut': return '📸 截圖辨識';
      case 'line_paste': return '📋 LINE貼上';
      default: return '';
    }
  }

  function getCurrentMonthStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function toDateInputStr(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getShiftedMonth(monthStr, delta) {
    const [y, m] = monthStr.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function getRecentMonths(endMonth, count) {
    const list = [];
    for (let i = count - 1; i >= 0; i--) {
      list.push(getShiftedMonth(endMonth, -i));
    }
    return list;
  }

  function getDaysElapsedInMonth(monthStr) {
    const [y, m] = monthStr.split('-').map(Number);
    const now = new Date();
    if (y === now.getFullYear() && m === now.getMonth() + 1) {
      return now.getDate();
    }
    return new Date(y, m, 0).getDate();
  }

  function formatDateWithWeekday(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const days = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
    return `${Number(dateStr.slice(5, 7))}月${Number(dateStr.slice(8, 10))}日 ${days[d.getDay()]}`;
  }

  function sumBy(arr, fn) {
    return arr.reduce((sum, item) => sum + (Number(fn(item)) || 0), 0);
  }

  function formatNum(n) {
    return Number(n || 0).toLocaleString('zh-TW');
  }

  function formatCompactNum(n) {
    if (n >= 10000) return `${(n / 10000).toFixed(1)}萬`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cycleFontSize() {
    const current = document.documentElement.getAttribute('data-font-size') || 'large';
    const idx = FONT_SIZES.findIndex((f) => f.key === current);
    const next = FONT_SIZES[(idx + 1) % FONT_SIZES.length];
    applyFontSize(next.key);
    showToast(`字體大小已切換為：${next.label}`);
  }

  function applyFontSize(sizeKey) {
    const found = FONT_SIZES.find((f) => f.key === sizeKey) || FONT_SIZES[0];
    document.documentElement.setAttribute('data-font-size', found.key);
    localStorage.setItem(STORAGE_KEYS.FONT_SIZE, found.key);
    const btn = $('#btn-font-size');
    if (btn) btn.textContent = found.label;
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    $('#icon-theme-sun').classList.toggle('hidden', theme !== 'dark');
    $('#icon-theme-moon').classList.toggle('hidden', theme === 'dark');
    $('#meta-theme-color').setAttribute('content', theme === 'dark' ? '#181326' : '#a77de0');
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      showToast('無法自動複製，請長按文字手動複製');
    }
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
