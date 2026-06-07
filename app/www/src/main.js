import {
  addRecord,
  createInitialState,
  deleteRecord,
  getCategoryBreakdown,
  getCategoryName,
  getDailyTrend,
  getMonthSummary,
  getRecordsByMonth,
  getTrendScale,
  searchRecords,
  updateRecord,
} from "./dataService.js";

const storageKey = "jiyibi-state-v4";
const app = document.querySelector("#app");

let selectedDate = new Date();
let state = loadState();
let activeTab = state.settings.defaultPage;
let addForm = createAddForm();
let searchKeyword = "";
let breakdownType = "expense";
let statsMode = "month";
let showStatsTimePicker = false;
let tempStatsPickerYear = selectedDate.getFullYear();
let tempStatsPickerMonth = selectedDate.getMonth() + 1;
let statsCustomStart = toDateValue(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
let statsCustomEnd = toDateValue(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0));
let showDetailMonthPicker = false;
let showDetailSearch = false;
let tempDetailPickerYear = selectedDate.getFullYear();
let tempDetailPickerMonth = selectedDate.getMonth() + 1;
let homeRange = "month";
let showHomeCalendarPicker = false;
let showHomeRangePicker = false;
let tempHomeRange = homeRange;
let tempHomePickerYear = selectedDate.getFullYear();
let tempHomePickerMonth = selectedDate.getMonth() + 1;
let showAddDatePicker = false;
let tempAddPickerYear = new Date(addForm.recordTime).getFullYear();
let tempAddPickerMonth = new Date(addForm.recordTime).getMonth() + 1;
let tempAddPickerDay = new Date(addForm.recordTime).getDate();
let amountVisible = state.settings.defaultAmountVisible;
let selectedDetailRecordId = null;
let activeRecordMenuId = null;
let confirmDeleteRecordId = null;
let editRecordId = null;
let profileView = "main";
let categoryManageType = "expense";
let selectedCategoryParentId = null;
let categoryDraftName = "";
let passwordDraft = "";
let passwordConfirmDraft = "";
let lockDraft = "";
let isUnlocked = !state.settings.passwordEnabled;
let audioContext = null;
let lastFeedbackAt = 0;

render();

function loadState() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return normalizeState(createInitialState());
  try {
    const parsed = JSON.parse(saved);
    return normalizeState(hasCurrentDefaultCategories(parsed) ? parsed : createInitialState());
  } catch {
    return normalizeState(createInitialState());
  }
}

function saveState(nextState) {
  state = normalizeState(nextState);
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function normalizeState(nextState) {
  const defaults = createInitialState();
  return {
    ...nextState,
    records: Array.isArray(nextState.records) ? nextState.records : [],
    categories: Array.isArray(nextState.categories) ? nextState.categories : defaults.categories,
    settings: {
      ...defaults.settings,
      ...(nextState.settings ?? {}),
    },
  };
}

function hasCurrentDefaultCategories(nextState) {
  return Array.isArray(nextState?.categories)
    && nextState.categories.some((category) => category.name === "吃喝")
    && nextState.categories.some((category) => category.name === "家庭")
    && nextState.categories.some((category) => category.name === "经营");
}

function createAddForm() {
  return {
    type: "expense",
    amountText: "",
    mainCategoryId: null,
    subCategoryId: null,
    recordTime: toLocalDateTime(new Date()),
    remark: "",
  };
}

function render() {
  if (state.settings.passwordEnabled && !isUnlocked) {
    app.innerHTML = renderLockScreen();
    bindEvents();
    bindInteractionFeedback();
    return;
  }
  app.innerHTML = `${renderScreen()}${renderNav()}${renderGlobalOverlays()}`;
  bindEvents();
  bindInteractionFeedback();
}

function renderGlobalOverlays() {
  if (activeTab === "home" && showHomeRangePicker) return renderHomeRangePicker();
  if (activeTab === "home" && showHomeCalendarPicker) return renderHomeCalendarPicker();
  if (activeTab === "detail" && showDetailMonthPicker) return renderDetailMonthPicker();
  if (activeTab === "add" && showAddDatePicker) return renderAddDatePicker();
  if (activeTab === "statistics" && showStatsTimePicker) return renderStatsTimePicker();
  if (confirmDeleteRecordId) return renderDeleteConfirm(confirmDeleteRecordId);
  if (selectedDetailRecordId) return renderRecordDetailSheet(selectedDetailRecordId);
  return "";
}

function renderScreen() {
  if (activeTab === "home") return renderHome();
  if (activeTab === "detail") return renderDetail();
  if (activeTab === "add") return renderAddRecord();
  if (activeTab === "statistics") return renderStatistics();
  return renderProfile();
}

function renderHome() {
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth() + 1;
  const records = getHomeRangeRecords(state.records, selectedDate, homeRange);
  const summary = getRangeSummary(records);
  const trend = getHomeTrend(records, selectedDate, homeRange);
  const breakdown = breakdownType === "expense" ? summary.expenseBreakdown : summary.incomeBreakdown;

  return `
    <section class="screen stack">
      <header class="topbar">
        <div class="home-filter-left">${renderHomeRangeControl()}</div>
        <div class="home-actions">
          <button class="plain-button" data-home-calendar aria-label="日历筛选">${icon("calendar")}</button>
        </div>
      </header>
      <section class="card hero-card">
        <div class="hero-label">${homeRangeTitle()}支出</div>
        <div class="hero-row">
          <div class="hero-amount">${displayAmount(summary.expense)}<button class="eye-button" data-toggle-amount aria-label="显示或隐藏金额">${icon(amountVisible ? "eye" : "eye-off")}</button></div>
          ${sparkline(trend)}
        </div>
        <div class="hero-foot">
          <span class="hero-metric">收入 <strong>${displayAmount(summary.income)}</strong></span>
          <span class="hero-metric">结余 <strong>${displayAmount(summary.balance)}</strong></span>
        </div>
      </section>

      <section class="card pad trend-card">
        <h2 class="section-title">收支趋势 <span class="unit">单位：元</span></h2>
        ${records.length ? renderTrend(trend, homeTrendMode(), homeRange) : empty("暂无收支记录")}
      </section>

      <section class="card pad breakdown-card">
        <h2 class="section-title">
          分类占比
          ${segmented(["expense", "income"], { expense: "支出", income: "收入" }, breakdownType, "data-breakdown")}
        </h2>
        ${breakdown.length ? renderBreakdown(breakdown, breakdownType === "expense" ? summary.expense : summary.income) : empty("暂无分类数据")}
      </section>
    </section>
  `;
}

function renderDetail() {
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth() + 1;
  const monthRecords = getRecordsByMonth(state, year, month);
  const visibleRecords = searchKeyword ? searchRecords({ ...state, records: monthRecords }, searchKeyword) : monthRecords;
  const summary = getMonthSummary(state, year, month);
  const isEmptyMonth = !monthRecords.length && !searchKeyword;

  return `
    <section class="screen stack detail-screen ${visibleRecords.length === 0 ? "sparse" : ""}">
      <header class="topbar detail-topbar">
        <div class="detail-titlebar ${showDetailSearch ? "is-hidden" : "is-open"}">
          <h1 class="page-title">明细</h1>
          <button class="top-action" data-open-detail-search aria-label="搜索明细">${icon("search")}</button>
        </div>
        <div class="detail-searchbar ${showDetailSearch ? "is-open" : "is-hidden"}">
          <input class="search detail-search" data-search type="search" enterkeyhint="search" autocomplete="off" placeholder="搜索分类、备注" value="${escapeHtml(searchKeyword)}" />
          <button data-close-detail-search>取消</button>
        </div>
      </header>
      <div class="filter-row">
        <button class="chip primary" data-toggle-detail-month>${icon("calendar")}${year}年${month}月${icon("chevron-down")}</button>
      </div>
      ${isEmptyMonth ? renderDetailEmptySummary(summary) : renderDetailSummary(summary)}
      ${visibleRecords.length ? renderGroupedRecords(visibleRecords) : renderDetailEmptyState(searchKeyword)}
    </section>
  `;
}

function renderDetailSummary(summary) {
  return `
    <div class="detail-summary-card">
      <div class="detail-summary-item expense">
        <small>支出</small>
        <strong>${displayAmount(summary.expense)}</strong>
      </div>
      <div class="detail-summary-divider"></div>
      <div class="detail-summary-item income">
        <small>收入</small>
        <strong>${displayAmount(summary.income)}</strong>
      </div>
    </div>
  `;
}

function renderDetailEmptySummary(summary) {
  return `
    <div class="detail-summary-card empty">
      <div class="detail-summary-item expense">
        <small>支出</small>
        <strong>${displayAmount(summary.expense)}</strong>
      </div>
      <div class="detail-summary-divider"></div>
      <div class="detail-summary-item income">
        <small>收入</small>
        <strong>${displayAmount(summary.income)}</strong>
      </div>
    </div>
  `;
}

function renderDetailEmptyState(keyword) {
  if (keyword) {
    return `
      <section class="detail-empty-state compact">
        <span class="detail-empty-icon">${icon("search")}</span>
        <strong>未找到相关记录</strong>
        <p>换个分类或备注关键词再试试</p>
      </section>
    `;
  }
  return `
    <section class="detail-empty-state">
      <span class="detail-empty-icon">${icon("receipt")}</span>
      <strong>本月暂无记录</strong>
      <p>记录第一笔后，这里会按日期展示每天的收入和支出。</p>
      <div class="empty-ledger-preview" aria-hidden="true">
        <span class="preview-date"></span>
        <span class="preview-row"><i></i><b></b><em></em></span>
        <span class="preview-row"><i></i><b></b><em></em></span>
        <span class="preview-row short"><i></i><b></b><em></em></span>
      </div>
      <button class="empty-action" data-tab="add">${icon("plus")}记一笔</button>
    </section>
  `;
}

function renderAddRecord() {
  const mainCategories = state.categories.filter((category) => category.type === addForm.type && category.parentId === null);
  const selectedMain = addForm.mainCategoryId
    ? state.categories.find((category) => category.id === Number(addForm.mainCategoryId))
    : mainCategories[0];
  if (!addForm.mainCategoryId && selectedMain) addForm.mainCategoryId = selectedMain.id;

  const subCategories = state.categories.filter((category) => category.parentId === Number(addForm.mainCategoryId));
  if (!addForm.subCategoryId && subCategories[0]) addForm.subCategoryId = subCategories[0].id;
  const selectedSub = state.categories.find((category) => category.id === Number(addForm.subCategoryId));
  const quickRecords = getQuickRecordSuggestions();

  return `
    <section class="screen sheet-screen compact-add stack">
      <header class="sheet-top">
        <button class="plain-button" data-close-add aria-label="关闭">${icon("x")}</button>
        <h1 class="page-title">${editRecordId ? "编辑记录" : "记一笔"}</h1>
        <button class="save-button" data-save-record>保存</button>
      </header>

      <section class="amount-card">
        <div class="record-type-switch">${typeTab("expense", "支出")}${typeTab("income", "收入")}</div>
        <div class="amount-display"><span class="amount-currency">¥</span>${addForm.amountText || "0.00"}</div>
        <div class="amount-context">
          <span>${selectedMain?.name ?? "选择大类"}</span>
          <span>${selectedSub?.name ?? "选择小类"}</span>
        </div>
      </section>

      ${quickRecords.length ? renderQuickRecordSuggestions(quickRecords) : ""}

      <section class="category-panel">
        <div class="panel-head">
          <strong>选择类目</strong>
          <span>${selectedMain?.name ?? ""}${selectedSub ? ` · ${selectedSub.name}` : ""}</span>
        </div>
        <div class="add-main-category-grid">
          ${mainCategories.map((category) => categoryCard(category)).join("")}
        </div>
        <div class="add-sub-category-grid">
          ${subCategories.map((category) => subCategoryChip(category)).join("")}
        </div>
      </section>

      <section class="record-extra-panel">
        <button class="record-extra-row" data-open-add-date>
          <span class="row-icon">${icon("calendar")}</span>
          <span>
            <span class="row-title">日期</span>
            <span class="row-detail">${formatReadableDate(new Date(addForm.recordTime))}</span>
          </span>
          <span class="chevron">${icon("chevron-right")}</span>
        </button>
        <label class="record-note-row">
          <span class="row-icon">${icon("receipt")}</span>
          <textarea class="note-field" data-remark maxlength="100" rows="1" placeholder="备注（可不填）">${escapeHtml(addForm.remark)}</textarea>
        </label>
      </section>
      <input data-record-time hidden type="datetime-local" value="${addForm.recordTime}" />

      ${renderKeypad()}
    </section>
  `;
}

function renderQuickRecordSuggestions(items) {
  return `
    <section class="quick-record-panel">
      <div class="panel-head">
        <strong>常用记录</strong>
        <span>点一下快速填充</span>
      </div>
      <div class="quick-record-list">
        ${items.map((item) => `
          <button class="quick-record-chip" data-quick-record="${encodeURIComponent(item.key)}">
            <span>${escapeHtml(item.label)}</span>
            <strong>${formatSmartMoney(item.amount)}</strong>
          </button>
        `).join("")}
      </div>
    </section>
  `;
}

function renderStatistics() {
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth() + 1;
  const records = getStatsRecords();
  const summary = {
    income: sum(records, "income"),
    expense: sum(records, "expense"),
  };
  summary.balance = roundMoney(summary.income - summary.expense);
  const expenseBreakdown = getCategoryBreakdown(state, records, "expense");
  const incomeBreakdown = getCategoryBreakdown(state, records, "income");
  const highFrequencyTop = getTopSubCategories(records, "frequency");
  const largeAmountTop = getTopExpenseRecords(records);
  const expenseTrend = getStatsExpenseTrend(records);
  const isSparseStats = records.length <= 2;

  return `
    <section class="screen stack stats-screen ${isSparseStats ? "sparse" : ""}">
      <header class="topbar">
        <h1 class="page-title">统计</h1>
      </header>
      <div class="segmented stats-mode-tabs">${statsTab("month", "月")}${statsTab("year", "年")}${statsTab("custom", "自定义")}</div>
      <div class="topbar stats-timebar">
        <button class="plain-button" data-prev-month>${icon("chevron-left")}</button>
        <button class="stats-time-title" data-open-stats-time>
          <strong>${statsTimeTitle()}</strong>
          ${icon("chevron-down")}
        </button>
        <button class="plain-button" data-next-month>${icon("chevron-right")}</button>
      </div>
      <section class="card pad metrics-strip big">
        <span>支出 <strong>${displayAmount(summary.expense)}</strong></span>
        <span>收入 <strong>${displayAmount(summary.income)}</strong></span>
        <span>结余 <strong>${displayAmount(summary.balance)}</strong></span>
      </section>
      <section class="card pad stats-card">
        <h2 class="section-title">支出分类占比</h2>
        ${expenseBreakdown.length ? renderStatsDonutBreakdown(expenseBreakdown, summary.expense, "expense") : empty("暂无支出记录")}
      </section>
      <section class="card pad stats-card ${incomeBreakdown.length ? "" : "stats-empty-grid"}">
        <h2 class="section-title">收入分类占比</h2>
        ${incomeBreakdown.length ? renderStatsDonutBreakdown(incomeBreakdown, summary.income, "income") : empty("暂无收入记录")}
      </section>
      <section class="card pad stats-card">
        <h2 class="section-title">支出趋势</h2>
        ${renderExpenseLineChart(expenseTrend)}
      </section>
      <section class="card pad stats-card ${highFrequencyTop.length ? "" : "stats-empty-grid"}">
        <h2 class="section-title">高频项目 TOP5</h2>
        ${highFrequencyTop.length ? renderTopSubCategories(highFrequencyTop, "frequency") : empty("暂无统计数据")}
      </section>
      <section class="card pad stats-card ${largeAmountTop.length ? "" : "stats-empty-grid"}">
        <h2 class="section-title">单次大额项目 TOP5</h2>
        ${largeAmountTop.length ? renderTopSubCategories(largeAmountTop, "amount") : empty("暂无统计数据")}
      </section>
    </section>
  `;
}

function renderProfile() {
  if (profileView === "categories") return renderCategoryManager();
  if (profileView === "preferences") return renderPreferencePanel();
  if (profileView === "password") return renderPasswordPanel();
  if (profileView === "about") return renderAboutPanel();

  return `
    <section class="screen profile-screen stack">
      <div class="profile-cover">
        <div class="profile-header">
          <div class="profile-mark">记</div>
          <div>
            <h1>记一笔</h1>
            <p>本地专属个人账本</p>
            <span class="profile-signature">by 第七墨</span>
          </div>
        </div>
      </div>

      <div class="profile-menu">
        ${profileSettingRow("类目管理", "支出/收入分类维护", "tag", 'data-profile-view="categories"')}
        ${profileSettingRow("密码锁", state.settings.passwordEnabled ? "已开启" : "未开启", "lock", 'data-profile-view="password"')}
        ${profileSettingRow("显示与偏好", "金额显示、首页、保存去向", "sliders", 'data-profile-view="preferences"')}
        ${profileSettingRow("关于记一笔", "版本、理念与作者", "info", 'data-profile-view="about"')}
      </div>
    </section>
  `;
}

function renderProfileSubscreen(title, content) {
  return `
    <section class="screen profile-screen stack">
      <header class="topbar">
        <button class="top-action" data-profile-view="main" aria-label="返回">${icon("chevron-left")}</button>
        <h1 class="page-title">${title}</h1>
        <span style="width:34px"></span>
      </header>
      ${content}
    </section>
  `;
}

function renderCategoryManager() {
  const parents = state.categories.filter((category) => category.type === categoryManageType && category.parentId === null);
  if (!selectedCategoryParentId || !parents.some((item) => item.id === Number(selectedCategoryParentId))) {
    selectedCategoryParentId = parents[0]?.id ?? null;
  }
  const selectedParent = parents.find((item) => item.id === Number(selectedCategoryParentId));
  const children = state.categories.filter((category) => category.parentId === Number(selectedCategoryParentId));
  return renderProfileSubscreen("类目管理", `
    <section class="profile-panel">
      <div class="segmented">${profileSegmentButton("expense", "支出", categoryManageType, "data-category-manage-type")}${profileSegmentButton("income", "收入", categoryManageType, "data-category-manage-type")}</div>
      <div class="category-parent-list">
        ${parents.map((category) => `
          <button class="${category.id === Number(selectedCategoryParentId) ? "active" : ""}" data-category-parent="${category.id}">
            ${icon(categoryIcon(category.name, category.type))}
            <span>${category.name}</span>
          </button>
        `).join("")}
      </div>
      <div class="category-manage-card">
        <div class="panel-head">
          <strong>${selectedParent?.name ?? "选择类目"}</strong>
          <span>二级类目</span>
        </div>
        <div class="managed-sub-list">
          ${children.map((category) => `
            <div class="managed-sub-row">
              <span>${category.name}</span>
              <button data-delete-category="${category.id}">${icon("x")}</button>
            </div>
          `).join("")}
        </div>
        <div class="add-category-row">
          <input data-category-draft maxlength="12" value="${escapeHtml(categoryDraftName)}" placeholder="新增二级类目" />
          <button data-add-subcategory>添加</button>
        </div>
      </div>
    </section>
  `);
}

function renderPreferencePanel() {
  return renderProfileSubscreen("显示与偏好", `
    <section class="profile-panel">
      <div class="preference-block">
        <h2>金额显示</h2>
        <div class="choice-row">
          ${choiceButton("默认显示", "true", String(state.settings.defaultAmountVisible), "data-pref-amount")}
          ${choiceButton("默认隐藏", "false", String(state.settings.defaultAmountVisible), "data-pref-amount")}
        </div>
      </div>
      <div class="preference-block">
        <h2>默认打开页</h2>
        <div class="choice-grid">
          ${choiceButton("首页", "home", state.settings.defaultPage, "data-pref-page")}
          ${choiceButton("明细", "detail", state.settings.defaultPage, "data-pref-page")}
          ${choiceButton("记一笔", "add", state.settings.defaultPage, "data-pref-page")}
          ${choiceButton("统计", "statistics", state.settings.defaultPage, "data-pref-page")}
        </div>
      </div>
      <div class="preference-block">
        <h2>记账后行为</h2>
        <div class="choice-grid">
          ${choiceButton("返回明细", "detail", state.settings.afterSaveAction, "data-pref-after-save")}
          ${choiceButton("返回首页", "home", state.settings.afterSaveAction, "data-pref-after-save")}
          ${choiceButton("继续记账", "add", state.settings.afterSaveAction, "data-pref-after-save")}
        </div>
      </div>
    </section>
  `);
}

function renderPasswordPanel() {
  const enabled = state.settings.passwordEnabled;
  return renderProfileSubscreen("密码锁", `
    <section class="profile-panel password-panel">
      <div class="password-status ${enabled ? "active" : ""}">
        <span>${icon("lock")}</span>
        <strong>${enabled ? "密码锁已开启" : "密码锁未开启"}</strong>
        <p>${enabled ? "下次打开应用需要输入 4 位密码。" : "设置 4 位数字密码，防止他人查看账本。"}</p>
      </div>
      ${enabled ? `
        <button class="danger-action" data-password-disable>关闭密码锁</button>
      ` : `
        <div class="pin-form password-form-stack">
          <label>设置 4 位密码<input data-password-draft inputmode="numeric" maxlength="4" value="${passwordDraft}" placeholder="输入 4 位数字" /></label>
          <label>再次确认<input data-password-confirm inputmode="numeric" maxlength="4" value="${passwordConfirmDraft}" placeholder="再次输入" /></label>
          <button data-password-save>开启密码锁</button>
        </div>
      `}
      <div class="pin-pad">
        ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"].map((key) => `
          <button data-password-digit="${key}">${key === "clear" ? "清空" : key === "back" ? "退格" : key}</button>
        `).join("")}
      </div>
    </section>
  `);
}

function renderAboutPanel() {
  return renderProfileSubscreen("关于记一笔", `
    <section class="about-panel">
      <div class="about-brand">
        <div class="profile-mark">记</div>
        <h2>记一笔</h2>
        <p>V1.0.0</p>
      </div>
      <div class="about-copy">
        <p>为个人日常收支而设计，强调快速记录、分类清晰、本地保存和隐私优先。</p>
        <p>所有数据默认保存在当前设备，适合把账本当作一件贴身的小工具来使用。</p>
      </div>
      <div class="craft-signature">
        <span>作者</span>
        <strong>by 第七墨</strong>
      </div>
    </section>
  `);
}

function renderLockScreen() {
  return `
    <section class="lock-screen">
      <div class="lock-card">
        <div class="profile-mark">记</div>
        <h1>输入密码</h1>
        <p>输入 4 位密码后查看账本</p>
        <div class="pin-dots">${Array.from({ length: 4 }, (_, index) => `<span class="${lockDraft.length > index ? "filled" : ""}"></span>`).join("")}</div>
        <div class="pin-pad lock-pad">
          ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"].map((key) => `
            <button data-lock-digit="${key}">${key === "clear" ? "清空" : key === "back" ? "退格" : key}</button>
          `).join("")}
        </div>
        <button class="primary-action" data-lock-submit>进入</button>
      </div>
    </section>
  `;
}

function renderNav() {
  const items = [
    ["home", "home", "首页"],
    ["detail", "list", "明细"],
    ["add", "plus", "记一笔"],
    ["statistics", "bar-chart", "统计"],
    ["profile", "user", "我的"],
  ];
  return `
    <nav class="bottom-nav">
      ${items.map(([key, iconName, label]) => `
        <button class="nav-item ${key === activeTab ? "active" : ""} ${key === "add" ? "primary" : ""}" data-tab="${key}">
          <span class="nav-icon">${icon(iconName)}</span>
          <span>${label}</span>
        </button>
      `).join("")}
    </nav>
  `;
}

function bindEvents() {
  app.querySelectorAll("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      activeTab = button.dataset.tab;
      if (activeTab === "add") editRecordId = null;
      if (activeTab === "add") addForm = createAddForm();
      if (activeTab === "profile") profileView = "main";
      showAddDatePicker = false;
      render();
    });
  });

  app.querySelector("[data-close-add]")?.addEventListener("click", () => {
    activeTab = editRecordId ? "detail" : "home";
    editRecordId = null;
    addForm = createAddForm();
    showAddDatePicker = false;
    render();
  });

  app.querySelector("[data-prev-month]")?.addEventListener("click", () => {
    selectedDate = activeTab === "statistics" && statsMode === "year"
      ? new Date(selectedDate.getFullYear() - 1, 0, 1)
      : new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1);
    render();
  });

  app.querySelector("[data-next-month]")?.addEventListener("click", () => {
    selectedDate = activeTab === "statistics" && statsMode === "year"
      ? new Date(selectedDate.getFullYear() + 1, 0, 1)
      : new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1);
    render();
  });

  app.querySelector("[data-open-home-range]")?.addEventListener("click", () => {
    tempHomeRange = homeRange;
    showHomeRangePicker = true;
    showHomeCalendarPicker = false;
    render();
  });

  app.querySelectorAll("[data-cancel-home-range]").forEach((button) => {
    button.addEventListener("click", () => {
      showHomeRangePicker = false;
      render();
    });
  });

  app.querySelectorAll("[data-temp-home-range]").forEach((button) => {
    button.addEventListener("click", () => {
      tempHomeRange = button.dataset.tempHomeRange;
      showHomeRangePicker = true;
      render();
    });
  });

  app.querySelector("[data-confirm-home-range]")?.addEventListener("click", () => {
    homeRange = tempHomeRange;
    showHomeRangePicker = false;
    render();
  });

  app.querySelector("[data-home-calendar]")?.addEventListener("click", () => {
    tempHomePickerYear = selectedDate.getFullYear();
    tempHomePickerMonth = selectedDate.getMonth() + 1;
    showHomeCalendarPicker = true;
    showHomeRangePicker = false;
    render();
  });

  app.querySelectorAll("[data-cancel-home-picker]").forEach((button) => {
    button.addEventListener("click", () => {
      showHomeCalendarPicker = false;
      render();
    });
  });

  app.querySelector("[data-confirm-home-picker]")?.addEventListener("click", () => {
    selectedDate = new Date(tempHomePickerYear, tempHomePickerMonth - 1, 1);
    homeRange = "month";
    showHomeCalendarPicker = false;
    render();
  });

  app.querySelectorAll("[data-temp-home-year]").forEach((button) => {
    button.addEventListener("click", () => {
      tempHomePickerYear = Number(button.dataset.tempHomeYear);
      showHomeCalendarPicker = true;
      render();
    });
  });

  app.querySelectorAll("[data-temp-home-month]").forEach((button) => {
    button.addEventListener("click", () => {
      tempHomePickerMonth = Number(button.dataset.tempHomeMonth);
      showHomeCalendarPicker = true;
      render();
    });
  });

  app.querySelectorAll("[data-home-wheel]").forEach(bindHomeWheel);

  app.querySelector("[data-return-current]")?.addEventListener("click", () => {
    selectedDate = new Date();
    homeRange = "month";
    tempHomeRange = "month";
    showHomeCalendarPicker = false;
    showHomeRangePicker = false;
    render();
  });

  app.querySelector("[data-toggle-amount]")?.addEventListener("click", () => {
    amountVisible = !amountVisible;
    render();
  });

  bindRecordActions();

  app.querySelector("[data-toggle-detail-month]")?.addEventListener("click", () => {
    tempDetailPickerYear = selectedDate.getFullYear();
    tempDetailPickerMonth = selectedDate.getMonth() + 1;
    showDetailMonthPicker = true;
    render();
  });

  app.querySelector("[data-open-detail-search]")?.addEventListener("click", () => {
    showDetailSearch = true;
    openDetailSearchInput();
  });

  app.querySelector("[data-close-detail-search]")?.addEventListener("click", () => {
    showDetailSearch = false;
    searchKeyword = "";
    render();
  });

  app.querySelectorAll("[data-cancel-detail-month]").forEach((button) => {
    button.addEventListener("click", () => {
      showDetailMonthPicker = false;
      render();
    });
  });

  app.querySelector("[data-confirm-detail-month]")?.addEventListener("click", () => {
    selectedDate = new Date(tempDetailPickerYear, tempDetailPickerMonth - 1, 1);
    showDetailMonthPicker = false;
    render();
  });

  app.querySelectorAll("[data-temp-detail-year]").forEach((button) => {
    button.addEventListener("click", () => {
      tempDetailPickerYear = Number(button.dataset.tempDetailYear);
      showDetailMonthPicker = true;
      render();
    });
  });

  app.querySelectorAll("[data-temp-detail-month]").forEach((button) => {
    button.addEventListener("click", () => {
      tempDetailPickerMonth = Number(button.dataset.tempDetailMonth);
      showDetailMonthPicker = true;
      render();
    });
  });

  app.querySelectorAll("[data-detail-wheel]").forEach(bindDetailWheel);

  app.querySelectorAll("[data-breakdown]").forEach((button) => {
    button.addEventListener("click", () => {
      breakdownType = button.dataset.breakdown;
      render();
    });
  });

  app.querySelectorAll("[data-type]").forEach((button) => {
    button.addEventListener("click", () => {
      addForm = { ...createAddForm(), type: button.dataset.type };
      showAddDatePicker = false;
      render();
    });
  });

  app.querySelectorAll("[data-stats-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      statsMode = button.dataset.statsMode;
      showStatsTimePicker = false;
      render();
    });
  });

  app.querySelector("[data-open-stats-time]")?.addEventListener("click", () => {
    tempStatsPickerYear = selectedDate.getFullYear();
    tempStatsPickerMonth = selectedDate.getMonth() + 1;
    showStatsTimePicker = true;
    render();
  });

  app.querySelectorAll("[data-cancel-stats-time]").forEach((button) => {
    button.addEventListener("click", () => {
      showStatsTimePicker = false;
      render();
    });
  });

  app.querySelector("[data-confirm-stats-time]")?.addEventListener("click", () => {
    if (statsMode === "month") selectedDate = new Date(tempStatsPickerYear, tempStatsPickerMonth - 1, 1);
    if (statsMode === "year") selectedDate = new Date(tempStatsPickerYear, 0, 1);
    showStatsTimePicker = false;
    render();
  });

  app.querySelectorAll("[data-temp-stats-year]").forEach((button) => {
    button.addEventListener("click", () => {
      tempStatsPickerYear = Number(button.dataset.tempStatsYear);
      showStatsTimePicker = true;
      render();
    });
  });

  app.querySelectorAll("[data-temp-stats-month]").forEach((button) => {
    button.addEventListener("click", () => {
      tempStatsPickerMonth = Number(button.dataset.tempStatsMonth);
      showStatsTimePicker = true;
      render();
    });
  });

  app.querySelector("[data-stats-custom-start]")?.addEventListener("input", (event) => {
    statsCustomStart = event.target.value;
  });

  app.querySelector("[data-stats-custom-end]")?.addEventListener("input", (event) => {
    statsCustomEnd = event.target.value;
  });

  app.querySelectorAll("[data-stats-wheel]").forEach(bindStatsWheel);

  app.querySelectorAll("[data-main-category]").forEach((button) => {
    button.addEventListener("click", () => {
      addForm.mainCategoryId = Number(button.dataset.mainCategory);
      addForm.subCategoryId = null;
      render();
    });
  });

  app.querySelectorAll("[data-sub-category]").forEach((button) => {
    button.addEventListener("click", () => {
      addForm.subCategoryId = Number(button.dataset.subCategory);
      render();
    });
  });

  app.querySelectorAll("[data-quick-record]").forEach((button) => {
    button.addEventListener("click", () => applyQuickRecord(button.dataset.quickRecord));
  });

  app.querySelector("[data-open-add-date]")?.addEventListener("click", () => {
    const current = new Date(addForm.recordTime);
    tempAddPickerYear = current.getFullYear();
    tempAddPickerMonth = current.getMonth() + 1;
    tempAddPickerDay = current.getDate();
    showAddDatePicker = true;
    render();
  });

  app.querySelectorAll("[data-cancel-add-date]").forEach((button) => {
    button.addEventListener("click", () => {
      showAddDatePicker = false;
      render();
    });
  });

  app.querySelector("[data-confirm-add-date]")?.addEventListener("click", () => {
    const current = new Date(addForm.recordTime);
    const next = new Date(tempAddPickerYear, tempAddPickerMonth - 1, clamp(tempAddPickerDay, 1, daysInMonth(tempAddPickerYear, tempAddPickerMonth)), current.getHours(), current.getMinutes());
    addForm.recordTime = toLocalDateTime(next);
    showAddDatePicker = false;
    render();
  });

  app.querySelectorAll("[data-temp-add-year]").forEach((button) => {
    button.addEventListener("click", () => {
      tempAddPickerYear = Number(button.dataset.tempAddYear);
      tempAddPickerDay = clamp(tempAddPickerDay, 1, daysInMonth(tempAddPickerYear, tempAddPickerMonth));
      showAddDatePicker = true;
      render();
    });
  });

  app.querySelectorAll("[data-temp-add-month]").forEach((button) => {
    button.addEventListener("click", () => {
      tempAddPickerMonth = Number(button.dataset.tempAddMonth);
      tempAddPickerDay = clamp(tempAddPickerDay, 1, daysInMonth(tempAddPickerYear, tempAddPickerMonth));
      showAddDatePicker = true;
      render();
    });
  });

  app.querySelectorAll("[data-temp-add-day]").forEach((button) => {
    button.addEventListener("click", () => {
      tempAddPickerDay = Number(button.dataset.tempAddDay);
      showAddDatePicker = true;
      render();
    });
  });

  app.querySelectorAll("[data-add-date-wheel]").forEach(bindAddDateWheel);

  app.querySelector("[data-record-time]")?.addEventListener("input", (event) => {
    addForm.recordTime = event.target.value;
  });

  app.querySelector("[data-remark]")?.addEventListener("input", (event) => {
    addForm.remark = event.target.value;
  });

  app.querySelectorAll("[data-key]").forEach((button) => {
    button.addEventListener("click", () => {
      updateAmount(button.dataset.key);
      render();
    });
  });

  app.querySelectorAll("[data-save-record]").forEach((button) => {
    button.addEventListener("click", saveRecord);
  });

  app.querySelector("[data-search]")?.addEventListener("input", (event) => {
    searchKeyword = event.target.value;
    render();
    focusDetailSearchInput();
  });

  app.querySelectorAll("[data-profile-view]").forEach((button) => {
    button.addEventListener("click", () => {
      profileView = button.dataset.profileView;
      categoryDraftName = "";
      passwordDraft = "";
      passwordConfirmDraft = "";
      render();
    });
  });

  app.querySelectorAll("[data-category-manage-type]").forEach((button) => {
    button.addEventListener("click", () => {
      categoryManageType = button.dataset.categoryManageType;
      selectedCategoryParentId = null;
      categoryDraftName = "";
      render();
    });
  });

  app.querySelectorAll("[data-category-parent]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedCategoryParentId = Number(button.dataset.categoryParent);
      categoryDraftName = "";
      render();
    });
  });

  app.querySelector("[data-category-draft]")?.addEventListener("input", (event) => {
    categoryDraftName = event.target.value;
  });

  app.querySelector("[data-add-subcategory]")?.addEventListener("click", addSubCategory);

  app.querySelectorAll("[data-delete-category]").forEach((button) => {
    button.addEventListener("click", () => deleteSubCategory(Number(button.dataset.deleteCategory)));
  });

  app.querySelectorAll("[data-pref-amount]").forEach((button) => {
    button.addEventListener("click", () => {
      const visible = button.dataset.prefAmount === "true";
      amountVisible = visible;
      saveState({ ...state, settings: { ...state.settings, defaultAmountVisible: visible } });
      render();
    });
  });

  app.querySelectorAll("[data-pref-page]").forEach((button) => {
    button.addEventListener("click", () => {
      saveState({ ...state, settings: { ...state.settings, defaultPage: button.dataset.prefPage } });
      render();
    });
  });

  app.querySelectorAll("[data-pref-after-save]").forEach((button) => {
    button.addEventListener("click", () => {
      saveState({ ...state, settings: { ...state.settings, afterSaveAction: button.dataset.prefAfterSave } });
      render();
    });
  });

  app.querySelector("[data-password-draft]")?.addEventListener("input", (event) => {
    passwordDraft = digitsOnly(event.target.value).slice(0, 4);
    render();
  });

  app.querySelector("[data-password-confirm]")?.addEventListener("input", (event) => {
    passwordConfirmDraft = digitsOnly(event.target.value).slice(0, 4);
    render();
  });

  app.querySelectorAll("[data-password-digit]").forEach((button) => {
    button.addEventListener("click", () => updatePasswordDraft(button.dataset.passwordDigit));
  });

  app.querySelector("[data-password-save]")?.addEventListener("click", savePasswordLock);
  app.querySelector("[data-password-disable]")?.addEventListener("click", disablePasswordLock);

  app.querySelectorAll("[data-lock-digit]").forEach((button) => {
    button.addEventListener("click", () => updateLockDraft(button.dataset.lockDigit));
  });

  app.querySelector("[data-lock-submit]")?.addEventListener("click", unlockApp);
}

function bindInteractionFeedback() {
  app.querySelectorAll("button, [role='button'], input, textarea").forEach((node) => {
    if (node.getAttribute("data-feedback") === "bound") return;
    node.setAttribute("data-feedback", "bound");
    node.addEventListener("pointerdown", () => {
      feedbackTarget(node);
    }, { passive: true });
  });
}

function feedbackTarget(node) {
  const now = Date.now();
  if (now - lastFeedbackAt < 34) return;
  lastFeedbackAt = now;
  const isStrong = node.matches("[data-save-record], [data-confirm-delete], [data-password-save], .primary-action, .finish-tall");
  const isKeypad = node.matches("[data-key], [data-password-digit], [data-lock-digit]");
  const isSoft = node.matches("input, textarea");
  vibrate(isStrong ? [80, 24, 95] : isKeypad ? [55, 18, 70] : isSoft ? 18 : 52);
  playTapSound(isStrong ? "confirm" : "tap");
}

function vibrate(duration) {
  if (!("navigator" in window) || !navigator.vibrate) return;
  navigator.vibrate(duration);
}

function playTapSound(kind = "tap") {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  try {
    audioContext ??= new AudioCtor();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(kind === "confirm" ? 920 : 680, now);
    gain.gain.setValueAtTime(kind === "confirm" ? 0.32 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.11);
  } catch {
    // Some Android WebViews block audio until the first user gesture is fully resolved.
  }
}

function addSubCategory() {
  const name = categoryDraftName.trim();
  if (!name || !selectedCategoryParentId) {
    toast("请输入类目名称");
    return;
  }
  const siblings = state.categories.filter((category) => category.parentId === Number(selectedCategoryParentId));
  if (siblings.some((category) => category.name === name)) {
    toast("类目已存在");
    return;
  }
  const parent = state.categories.find((category) => category.id === Number(selectedCategoryParentId));
  const nextId = Math.max(0, ...state.categories.map((category) => category.id)) + 1;
  const nextCategory = {
    id: nextId,
    type: parent.type,
    name,
    parentId: parent.id,
    icon: "",
    sort: siblings.length,
  };
  saveState({ ...state, categories: [...state.categories, nextCategory] });
  categoryDraftName = "";
  toast("类目已添加");
  render();
}

function deleteSubCategory(categoryId) {
  if (state.records.some((record) => Number(record.subCategoryId) === Number(categoryId))) {
    toast("已使用的类目暂不可删除");
    return;
  }
  saveState({ ...state, categories: state.categories.filter((category) => category.id !== Number(categoryId)) });
  toast("类目已删除");
  render();
}

function updatePasswordDraft(key) {
  if (key === "clear") {
    passwordDraft = "";
    passwordConfirmDraft = "";
  } else if (key === "back") {
    if (passwordConfirmDraft) passwordConfirmDraft = passwordConfirmDraft.slice(0, -1);
    else passwordDraft = passwordDraft.slice(0, -1);
  } else if (passwordDraft.length < 4) {
    passwordDraft += key;
  } else if (passwordConfirmDraft.length < 4) {
    passwordConfirmDraft += key;
  }
  render();
}

function savePasswordLock() {
  const pin = digitsOnly(passwordDraft);
  const confirm = digitsOnly(passwordConfirmDraft);
  if (pin.length === 4 && confirm.length === 4 && pin === confirm) {
    saveState({ ...state, settings: { ...state.settings, passwordEnabled: true, passwordPin: pin } });
    isUnlocked = true;
    passwordDraft = "";
    passwordConfirmDraft = "";
    toast("密码锁已开启");
    render();
    return;
  }
  toast("请输入一致的 4 位密码");
}

function disablePasswordLock() {
  saveState({ ...state, settings: { ...state.settings, passwordEnabled: false, passwordPin: "" } });
  isUnlocked = true;
  toast("密码锁已关闭");
  render();
}

function updateLockDraft(key) {
  if (key === "clear") lockDraft = "";
  else if (key === "back") lockDraft = lockDraft.slice(0, -1);
  else if (lockDraft.length < 4) lockDraft += key;
  render();
}

function unlockApp() {
  if (lockDraft === state.settings.passwordPin) {
    isUnlocked = true;
    lockDraft = "";
    render();
    return;
  }
  lockDraft = "";
  toast("密码不正确");
  render();
}

function digitsOnly(value) {
  return String(value ?? "").replace(/\D/g, "");
}

function focusDetailSearchInput() {
  const input = app.querySelector("[data-search]");
  if (!input) return;
  input.focus({ preventScroll: true });
  const cursor = input.value.length;
  input.setSelectionRange?.(cursor, cursor);
}

function openDetailSearchInput() {
  const input = app.querySelector("[data-search]");
  const titlebar = app.querySelector(".detail-titlebar");
  const searchbar = app.querySelector(".detail-searchbar");
  if (!input || !titlebar || !searchbar) {
    render();
    focusDetailSearchInput();
    return;
  }
  titlebar.classList.remove("is-open");
  titlebar.classList.add("is-hidden");
  searchbar.classList.remove("is-hidden");
  searchbar.classList.add("is-open");
  focusDetailSearchInput();
}

function saveRecord() {
  try {
    const isEditing = Boolean(editRecordId);
    const input = {
      type: addForm.type,
      mainCategoryId: addForm.mainCategoryId,
      subCategoryId: addForm.subCategoryId,
      amount: Number(addForm.amountText),
      remark: addForm.remark,
      recordTime: new Date(addForm.recordTime).toISOString(),
    };
    saveState(isEditing ? updateRecord(state, editRecordId, input) : addRecord(state, input));
    addForm = createAddForm();
    activeTab = isEditing ? "detail" : state.settings.afterSaveAction;
    editRecordId = null;
    showAddDatePicker = false;
    toast(isEditing ? "修改成功" : "记录成功");
    render();
  } catch (error) {
    toast(error.message || "保存失败，请重试");
  }
}

function bindRecordActions() {
  let longPressTimer = null;

  app.querySelectorAll("[data-record-id]").forEach((row) => {
    const recordId = Number(row.dataset.recordId);
    row.addEventListener("click", (event) => {
      if (event.target.closest(".record-action-menu")) return;
      selectedDetailRecordId = recordId;
      activeRecordMenuId = null;
      render();
    });
    row.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      activeRecordMenuId = recordId;
      render();
    });
    row.addEventListener("touchstart", () => {
      longPressTimer = window.setTimeout(() => {
        activeRecordMenuId = recordId;
        render();
      }, 520);
    }, { passive: true });
    row.addEventListener("touchend", () => window.clearTimeout(longPressTimer));
    row.addEventListener("touchmove", () => window.clearTimeout(longPressTimer));
  });

  app.querySelectorAll("[data-view-record]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      selectedDetailRecordId = Number(button.dataset.viewRecord);
      activeRecordMenuId = null;
      render();
    });
  });

  app.querySelectorAll("[data-edit-record]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      startEditRecord(Number(button.dataset.editRecord));
    });
  });

  app.querySelectorAll("[data-delete-record]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      confirmDeleteRecordId = Number(button.dataset.deleteRecord);
      activeRecordMenuId = null;
      render();
    });
  });

  app.querySelectorAll("[data-detail-delete-record]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      selectedDetailRecordId = null;
      confirmDeleteRecordId = Number(button.dataset.detailDeleteRecord);
      render();
    });
  });

  app.querySelectorAll("[data-close-record-detail]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedDetailRecordId = null;
      render();
    });
  });

  app.querySelectorAll("[data-cancel-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      confirmDeleteRecordId = null;
      render();
    });
  });

  app.querySelector("[data-confirm-delete]")?.addEventListener("click", (event) => {
    saveState(deleteRecord(state, Number(event.currentTarget.dataset.confirmDelete)));
    confirmDeleteRecordId = null;
    selectedDetailRecordId = null;
    activeRecordMenuId = null;
    toast("删除成功");
    render();
  });
}

function startEditRecord(recordId) {
  const record = state.records.find((item) => item.id === Number(recordId));
  if (!record) return;
  editRecordId = record.id;
  selectedDetailRecordId = null;
  activeRecordMenuId = null;
  confirmDeleteRecordId = null;
  addForm = {
    type: record.type,
    amountText: String(record.amount),
    mainCategoryId: record.mainCategoryId,
    subCategoryId: record.subCategoryId,
    recordTime: toLocalDateTime(new Date(record.recordTime)),
    remark: record.remark,
  };
  activeTab = "add";
  render();
}

function updateAmount(key) {
  if (key === "delete") {
    addForm.amountText = addForm.amountText.slice(0, -1);
    return;
  }
  if (key === "." && addForm.amountText.includes(".")) return;
  const next = `${addForm.amountText}${key}`;
  if (!/^\d{0,9}(\.\d{0,2})?$/.test(next)) return;
  addForm.amountText = next.replace(/^0+(\d)/, "$1");
}

function getQuickRecordSuggestions(limit = 3) {
  const activeCategoryIds = new Set(state.categories.map((category) => Number(category.id)));
  const records = [...state.records]
    .filter((record) => record.type === addForm.type && activeCategoryIds.has(Number(record.mainCategoryId)) && activeCategoryIds.has(Number(record.subCategoryId)))
    .sort((a, b) => new Date(b.recordTime) - new Date(a.recordTime));
  const map = new Map();
  const recent = [];

  for (const record of records) {
    const key = quickRecordKey(record);
    const current = map.get(key) ?? {
      key,
      type: record.type,
      mainCategoryId: record.mainCategoryId,
      subCategoryId: record.subCategoryId,
      amount: record.amount,
      remark: record.remark ?? "",
      label: quickRecordLabel(record),
      count: 0,
      latestTime: record.recordTime,
    };
    current.count += 1;
    if (new Date(record.recordTime) > new Date(current.latestTime)) current.latestTime = record.recordTime;
    map.set(key, current);
    if (!recent.some((item) => item.key === key)) recent.push(current);
  }

  const frequent = [...map.values()]
    .filter((item) => item.count > 1)
    .sort((a, b) => b.count - a.count || new Date(b.latestTime) - new Date(a.latestTime))
    .slice(0, 3);

  const merged = [...frequent];
  for (const item of recent) {
    if (merged.length >= limit) break;
    if (!merged.some((current) => current.key === item.key)) merged.push(item);
  }
  return merged.slice(0, limit);
}

function quickRecordKey(record) {
  return [
    record.type,
    record.mainCategoryId,
    record.subCategoryId,
    roundQuickAmount(record.amount),
    record.remark?.trim() ?? "",
  ].join("|");
}

function roundQuickAmount(amount) {
  return Math.round(Number(amount) * 100) / 100;
}

function quickRecordLabel(record) {
  return record.remark?.trim() || getCategoryName(state, record.subCategoryId) || getCategoryName(state, record.mainCategoryId) || "记录";
}

function applyQuickRecord(key) {
  const decodedKey = decodeURIComponent(key);
  const item = getQuickRecordSuggestions().find((suggestion) => suggestion.key === decodedKey);
  if (!item) return;
  addForm = {
    ...addForm,
    type: item.type,
    mainCategoryId: item.mainCategoryId,
    subCategoryId: item.subCategoryId,
    amountText: String(item.amount),
    remark: item.remark,
    recordTime: toLocalDateTime(new Date()),
  };
  toast("已填入常用记录");
  render();
}

function typeTab(key, label) {
  return `<button class="${addForm.type === key ? "active" : ""}" data-type="${key}">${label}</button>`;
}

function categoryCard(category) {
  const active = Number(addForm.mainCategoryId) === Number(category.id);
  return `
    <button class="category-card ${active ? "active" : ""}" data-main-category="${category.id}">
      <span class="category-card-icon category-${categoryClass(category.name)}">${icon(categoryIcon(category.name, category.type))}</span>
      <span>${category.name}</span>
    </button>
  `;
}

function subCategoryChip(category) {
  return `
    <button class="sub-category-chip ${Number(addForm.subCategoryId) === Number(category.id) ? "active" : ""}" data-sub-category="${category.id}">
      ${category.name}
    </button>
  `;
}

function statsTab(key, label) {
  return `<button class="${statsMode === key ? "active" : ""}" data-stats-mode="${key}">${label}</button>`;
}

function profileSegmentButton(value, label, active, attr) {
  return `<button class="${active === value ? "active" : ""}" ${attr}="${value}">${label}</button>`;
}

function choiceButton(label, value, active, attr) {
  return `<button class="${String(active) === String(value) ? "active" : ""}" ${attr}="${value}">${label}</button>`;
}

function homeTrendMode() {
  return "both";
}

function renderHomeRangeControl() {
  if (!isViewingCurrentMonth()) {
    return `<button class="return-current" data-return-current>${returnCurrentLabel()}</button>`;
  }
  return `
    <button class="home-range-trigger" data-open-home-range>
      <span>${homeRangeLabel()}</span>
      ${icon("chevron-down")}
    </button>
  `;
}

function homeRangeLabel() {
  return { week: "本周", month: "本月", year: "本年" }[homeRange];
}

function homeRangeTitle() {
  if (homeRange === "year") return `${selectedDate.getFullYear()}年`;
  if (homeRange === "week") {
    const [start, end] = getRangeBounds(selectedDate, "week");
    return `${start.getMonth() + 1}月${start.getDate()}日-${end.getMonth() + 1}月${end.getDate()}日`;
  }
  return `${selectedDate.getFullYear()}年${selectedDate.getMonth() + 1}月`;
}

function isViewingCurrentRange() {
  const today = new Date();
  if (homeRange === "year") return selectedDate.getFullYear() === today.getFullYear();
  if (homeRange === "month") return selectedDate.getFullYear() === today.getFullYear() && selectedDate.getMonth() === today.getMonth();
  const [start, end] = getRangeBounds(selectedDate, "week");
  return today >= start && today <= end;
}

function isViewingCurrentMonth() {
  const today = new Date();
  return selectedDate.getFullYear() === today.getFullYear() && selectedDate.getMonth() === today.getMonth();
}

function returnCurrentLabel() {
  return "回到本月";
}

function renderHomeRangePicker() {
  const ranges = [
    ["week", "本周"],
    ["month", "本月"],
    ["year", "本年"],
  ];
  return `
    <div class="picker-backdrop strong" data-cancel-home-range></div>
    <section class="picker-sheet range-picker-sheet">
      <div class="picker-actionbar">
        <button data-cancel-home-range>取消</button>
        <strong>选择范围</strong>
        <button data-confirm-home-range>确定</button>
      </div>
      <div class="range-picker-options">
        ${ranges.map(([key, label]) => `
          <button class="${tempHomeRange === key ? "active" : ""}" data-temp-home-range="${key}">
            <span>${label}</span>
            ${tempHomeRange === key ? icon("check") : ""}
          </button>
        `).join("")}
      </div>
    </section>
  `;
}

function renderHomeCalendarPicker() {
  const years = getWheelOptions(tempHomePickerYear, 2020, 2100);
  const months = getWheelOptions(tempHomePickerMonth, 1, 12);
  return `
    <div class="picker-backdrop strong" data-cancel-home-picker></div>
    <section class="picker-sheet month-picker-sheet">
      <div class="picker-actionbar">
        <button data-cancel-home-picker>取消</button>
        <strong>选择月份</strong>
        <button data-confirm-home-picker>确定</button>
      </div>
      <div class="picker-wheel month-confirm-picker">
        <div class="picker-column" data-home-wheel="year" aria-label="选择年份">
          ${years.map((item) => `
            <button class="${item === tempHomePickerYear ? "active" : ""}" data-temp-home-year="${item}">
              ${item}
            </button>
          `).join("")}
        </div>
        <div class="picker-column" data-home-wheel="month" aria-label="选择月份">
          ${months.map((item) => `
            <button class="${item === tempHomePickerMonth ? "active" : ""}" data-temp-home-month="${item}" aria-label="${item}月">
              ${item}
            </button>
          `).join("")}
        </div>
      </div>
    </section>
  `;
}

function renderAddDatePicker() {
  const years = getCenteredWheelOptions(tempAddPickerYear, 2020, 2100);
  const months = getCenteredWheelOptions(tempAddPickerMonth, 1, 12);
  const days = getCenteredWheelOptions(tempAddPickerDay, 1, daysInMonth(tempAddPickerYear, tempAddPickerMonth));
  return `
    <div class="picker-backdrop strong" data-cancel-add-date></div>
    <section class="picker-sheet month-picker-sheet add-date-picker-sheet">
      <div class="picker-actionbar">
        <button data-cancel-add-date>取消</button>
        <strong>选择日期</strong>
        <button data-confirm-add-date>确定</button>
      </div>
      <div class="add-date-labels" aria-hidden="true">
        <span>年</span>
        <span>月</span>
        <span>日</span>
      </div>
      <div class="picker-wheel add-date-wheel">
        <div class="picker-column" data-add-date-wheel="year" aria-label="选择年份">
          ${years.map((item) => renderWheelOption(item, tempAddPickerYear, "data-temp-add-year")).join("")}
        </div>
        <div class="picker-column" data-add-date-wheel="month" aria-label="选择月份">
          ${months.map((item) => renderWheelOption(item, tempAddPickerMonth, "data-temp-add-month", "月")).join("")}
        </div>
        <div class="picker-column" data-add-date-wheel="day" aria-label="选择日期">
          ${days.map((item) => renderWheelOption(item, tempAddPickerDay, "data-temp-add-day", "日")).join("")}
        </div>
      </div>
    </section>
  `;
}

function renderStatsTimePicker() {
  const years = getCenteredWheelOptions(tempStatsPickerYear, 2020, 2100);
  const months = getCenteredWheelOptions(tempStatsPickerMonth, 1, 12);
  if (statsMode === "custom") {
    return `
      <div class="picker-backdrop strong" data-cancel-stats-time></div>
      <section class="picker-sheet month-picker-sheet stats-time-picker-sheet">
        <div class="picker-actionbar">
          <button data-cancel-stats-time>取消</button>
          <strong>选择时间范围</strong>
          <button data-confirm-stats-time>确定</button>
        </div>
        <div class="stats-date-range">
          <label>
            <span>开始日期</span>
            <input data-stats-custom-start type="date" value="${statsCustomStart}" />
          </label>
          <label>
            <span>结束日期</span>
            <input data-stats-custom-end type="date" value="${statsCustomEnd}" />
          </label>
        </div>
      </section>
    `;
  }

  return `
    <div class="picker-backdrop strong" data-cancel-stats-time></div>
    <section class="picker-sheet month-picker-sheet stats-time-picker-sheet">
      <div class="picker-actionbar">
        <button data-cancel-stats-time>取消</button>
        <strong>${statsMode === "year" ? "选择年份" : "选择月份"}</strong>
        <button data-confirm-stats-time>确定</button>
      </div>
      <div class="picker-wheel ${statsMode === "year" ? "year-confirm-picker" : "month-confirm-picker"}">
        <div class="picker-column" data-stats-wheel="year" aria-label="选择年份">
          ${years.map((item) => renderStatsWheelOption(item, tempStatsPickerYear, "data-temp-stats-year")).join("")}
        </div>
        ${statsMode === "month" ? `
          <div class="picker-column" data-stats-wheel="month" aria-label="选择月份">
            ${months.map((item) => renderStatsWheelOption(item, tempStatsPickerMonth, "data-temp-stats-month", "月")).join("")}
          </div>
        ` : ""}
      </div>
    </section>
  `;
}

function getCenteredWheelOptions(value, min, max) {
  return [
    value > min ? value - 1 : null,
    value,
    value < max ? value + 1 : null,
  ];
}

function renderStatsWheelOption(item, active, attr, suffix = "") {
  return renderWheelOption(item, active, attr, suffix);
}

function renderWheelOption(item, active, attr, suffix = "") {
  if (item === null) return '<span class="wheel-spacer" aria-hidden="true"></span>';
  return `
    <button class="${item === active ? "active" : ""}" ${attr}="${item}" aria-label="${item}${suffix}">
      ${item}
    </button>
  `;
}

function bindStatsWheel(wheel) {
  let touchStartY = null;
  let wheelLocked = false;

  wheel.addEventListener("wheel", (event) => {
    event.preventDefault();
    if (wheelLocked || Math.abs(event.deltaY) < 8) return;
    wheelLocked = true;
    moveStatsWheelBy(wheel, Math.sign(event.deltaY));
    window.setTimeout(() => {
      wheelLocked = false;
    }, 180);
  }, { passive: false });

  wheel.addEventListener("touchstart", (event) => {
    touchStartY = event.touches[0]?.clientY ?? null;
  }, { passive: true });

  wheel.addEventListener("touchmove", (event) => {
    event.preventDefault();
  }, { passive: false });

  wheel.addEventListener("touchend", (event) => {
    if (touchStartY === null) return;
    const touchEndY = event.changedTouches[0]?.clientY ?? touchStartY;
    const delta = touchStartY - touchEndY;
    touchStartY = null;
    if (Math.abs(delta) < 18) return;
    moveStatsWheelBy(wheel, Math.sign(delta));
  });
}

function moveStatsWheelBy(wheel, step) {
  const type = wheel.dataset.statsWheel;
  if (type === "year") tempStatsPickerYear = clamp(tempStatsPickerYear + step, 2020, 2100);
  if (type === "month") tempStatsPickerMonth = clamp(tempStatsPickerMonth + step, 1, 12);
  render();
}

function bindHomeWheel(wheel) {
  let touchStartY = null;
  let wheelLocked = false;

  wheel.addEventListener("wheel", (event) => {
    event.preventDefault();
    if (wheelLocked || Math.abs(event.deltaY) < 8) return;
    wheelLocked = true;
    moveHomeWheelBy(wheel, Math.sign(event.deltaY));
    window.setTimeout(() => {
      wheelLocked = false;
    }, 180);
  }, { passive: false });

  wheel.addEventListener("touchstart", (event) => {
    touchStartY = event.touches[0]?.clientY ?? null;
  }, { passive: true });

  wheel.addEventListener("touchmove", (event) => {
    event.preventDefault();
  }, { passive: false });

  wheel.addEventListener("touchend", (event) => {
    if (touchStartY === null) return;
    const touchEndY = event.changedTouches[0]?.clientY ?? touchStartY;
    const delta = touchStartY - touchEndY;
    touchStartY = null;
    if (Math.abs(delta) < 18) return;
    moveHomeWheelBy(wheel, Math.sign(delta));
  });
}

function moveHomeWheelBy(wheel, step) {
  const type = wheel.dataset.homeWheel;
  if (type === "year") tempHomePickerYear = clamp(tempHomePickerYear + step, 2020, 2100);
  if (type === "month") tempHomePickerMonth = clamp(tempHomePickerMonth + step, 1, 12);
  render();
}

function bindAddDateWheel(wheel) {
  let touchStartY = null;
  let wheelLocked = false;

  wheel.addEventListener("wheel", (event) => {
    event.preventDefault();
    if (wheelLocked || Math.abs(event.deltaY) < 8) return;
    wheelLocked = true;
    moveAddDateWheelBy(wheel, Math.sign(event.deltaY));
    window.setTimeout(() => {
      wheelLocked = false;
    }, 180);
  }, { passive: false });

  wheel.addEventListener("touchstart", (event) => {
    touchStartY = event.touches[0]?.clientY ?? null;
  }, { passive: true });

  wheel.addEventListener("touchmove", (event) => {
    event.preventDefault();
  }, { passive: false });

  wheel.addEventListener("touchend", (event) => {
    if (touchStartY === null) return;
    const touchEndY = event.changedTouches[0]?.clientY ?? touchStartY;
    const delta = touchStartY - touchEndY;
    touchStartY = null;
    if (Math.abs(delta) < 18) return;
    moveAddDateWheelBy(wheel, Math.sign(delta));
  });
}

function moveAddDateWheelBy(wheel, step) {
  const type = wheel.dataset.addDateWheel;
  if (type === "year") tempAddPickerYear = clamp(tempAddPickerYear + step, 2020, 2100);
  if (type === "month") tempAddPickerMonth = clamp(tempAddPickerMonth + step, 1, 12);
  if (type === "day") tempAddPickerDay = clamp(tempAddPickerDay + step, 1, daysInMonth(tempAddPickerYear, tempAddPickerMonth));
  tempAddPickerDay = clamp(tempAddPickerDay, 1, daysInMonth(tempAddPickerYear, tempAddPickerMonth));
  render();
}

function getWheelOptions(value, min, max) {
  if (value <= min) return [min, min + 1, min + 2].filter((item) => item <= max);
  if (value >= max) return [max - 2, max - 1, max].filter((item) => item >= min);
  return [value - 1, value, value + 1];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function getHomeRangeRecords(records, date, range) {
  const [start, end] = getRangeBounds(date, range);
  return records.filter((record) => {
    const recordDate = new Date(record.recordTime);
    return recordDate >= start && recordDate <= end;
  });
}

function getRangeBounds(date, range) {
  const year = date.getFullYear();
  const month = date.getMonth();
  if (range === "year") {
    return [new Date(year, 0, 1, 0, 0, 0, 0), new Date(year, 11, 31, 23, 59, 59, 999)];
  }
  if (range === "week") {
    const day = date.getDay() || 7;
    const start = new Date(date);
    start.setDate(date.getDate() - day + 1);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return [start, end];
  }
  return [new Date(year, month, 1, 0, 0, 0, 0), new Date(year, month + 1, 0, 23, 59, 59, 999)];
}

function getWeeksInMonth(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const weeks = [];
  let cursor = new Date(first);
  while (cursor <= last) {
    const [weekStart, weekEnd] = getRangeBounds(cursor, "week");
    weeks.push({
      start: new Date(Math.max(weekStart.getTime(), first.getTime())),
      end: new Date(Math.min(weekEnd.getTime(), last.getTime())),
    });
    cursor = new Date(weekEnd);
    cursor.setDate(cursor.getDate() + 1);
  }
  return weeks;
}

function toDateValue(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getRangeSummary(records) {
  const income = sum(records, "income");
  const expense = sum(records, "expense");
  return {
    income,
    expense,
    balance: roundMoney(income - expense),
    expenseBreakdown: getCategoryBreakdown(state, records, "expense"),
    incomeBreakdown: getCategoryBreakdown(state, records, "income"),
  };
}

function statsTimeTitle() {
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth() + 1;
  if (statsMode === "year") return `${year}年`;
  if (statsMode === "custom") return `${statsCustomStart.replaceAll("-", ".")} - ${statsCustomEnd.replaceAll("-", ".")}`;
  return `${year}年${month}月`;
}

function getStatsRecords() {
  if (statsMode === "year") {
    const year = selectedDate.getFullYear();
    return state.records.filter((record) => new Date(record.recordTime).getFullYear() === year);
  }
  if (statsMode === "custom") {
    const start = new Date(`${statsCustomStart}T00:00:00`);
    const end = new Date(`${statsCustomEnd}T23:59:59`);
    return state.records.filter((record) => {
      const recordDate = new Date(record.recordTime);
      return recordDate >= start && recordDate <= end;
    });
  }
  return getRecordsByMonth(state, selectedDate.getFullYear(), selectedDate.getMonth() + 1);
}

function getStatsExpenseTrend(records) {
  if (statsMode === "year") {
    return Array.from({ length: 12 }, (_, index) => aggregateTrendPoint(records, index + 1, (recordDate) => recordDate.getMonth() === index));
  }
  if (statsMode === "custom") {
    return getCustomExpenseTrend(records);
  }
  return getDailyTrend(records, selectedDate.getFullYear(), selectedDate.getMonth() + 1);
}

function getCustomExpenseTrend(records) {
  const start = new Date(`${statsCustomStart}T00:00:00`);
  const end = new Date(`${statsCustomEnd}T00:00:00`);
  const points = [];
  const cursor = new Date(start);
  while (cursor <= end && points.length < 62) {
    const day = new Date(cursor);
    points.push(aggregateTrendPoint(records, points.length + 1, (recordDate) => sameDate(recordDate, day)));
    cursor.setDate(cursor.getDate() + 1);
  }
  return points;
}

function getTopSubCategories(records, mode) {
  const map = new Map();
  for (const record of records.filter((record) => record.type === "expense")) {
    const category = state.categories.find((item) => item.id === Number(record.subCategoryId));
    if (!category) continue;
    const current = map.get(category.id) ?? { id: category.id, name: category.name, amount: 0, count: 0 };
    current.amount = roundMoney(current.amount + record.amount);
    current.count += 1;
    map.set(category.id, current);
  }
  return [...map.values()]
    .sort((a, b) => mode === "frequency" ? b.count - a.count || b.amount - a.amount : b.amount - a.amount || b.count - a.count)
    .slice(0, 5);
}

function getTopExpenseRecords(records) {
  return records
    .filter((record) => record.type === "expense")
    .map((record) => {
      const category = state.categories.find((item) => item.id === Number(record.subCategoryId));
      return {
        id: record.id,
        name: category?.name ?? "其他",
        amount: record.amount,
        count: 1,
      };
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);
}

function getHomeTrend(records, date, range) {
  if (range === "year") {
    return Array.from({ length: 12 }, (_, index) => aggregateTrendPoint(records, index + 1, (recordDate) => recordDate.getMonth() === index));
  }
  if (range === "week") {
    const [start] = getRangeBounds(date, range);
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      return aggregateTrendPoint(records, day.getDate(), (recordDate) => sameDate(recordDate, day));
    });
  }
  return getDailyTrend(records, date.getFullYear(), date.getMonth() + 1);
}

function aggregateTrendPoint(records, day, predicate) {
  const point = { day, income: 0, expense: 0 };
  for (const record of records) {
    const recordDate = new Date(record.recordTime);
    if (predicate(recordDate)) {
      point[record.type] = roundMoney(point[record.type] + record.amount);
    }
  }
  return point;
}

function sameDate(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function segmented(keys, labels, active, attr) {
  return `
    <div class="segmented">
      ${keys.map((key) => `<button class="${active === key ? "active" : ""}" ${attr}="${key}">${labels[key]}</button>`).join("")}
    </div>
  `;
}

function renderTrend(trend, mode, range = homeRange) {
  const values = mode === "expense"
    ? trend.map((item) => item.expense)
    : trend.flatMap((item) => [item.income, item.expense]);
  const domain = getChartDomain(values);
  const ticks = getYAxisTicks(domain.top);

  return `
    <div class="trend-wrap">
      ${mode === "both" ? '<div class="trend-legend"><span class="legend-expense">支出</span><span class="legend-income">收入</span></div>' : ""}
      <div class="trend-grid">${renderTrendGrid(ticks, domain)}</div>
      <div class="trend range-${range}" aria-label="每日收支趋势">
        ${trend.map((item) => renderTrendBar(item, domain, mode)).join("")}
      </div>
      <div class="y-axis">${ticks.map((tick) => `<span class="y-axis-tick" style="top:${axisPosition(tick, domain)}%">${formatAxisTick(tick)}</span>`).join("")}</div>
      <div class="axis-labels range-${range}">${trendAxisLabels(trend, range).map((label) => `<span>${label}</span>`).join("")}</div>
    </div>
  `;
}

function renderTrendGrid(ticks, domain) {
  return ticks.map((tick) => `
    <span class="trend-grid-line" style="top:${axisPosition(tick, domain)}%"></span>
  `).join("");
}

function axisPosition(tick, domain) {
  if (!domain.top) return 100;
  return Math.max(0, Math.min(100, 100 - (tick / domain.top) * 100));
}

function renderDetailMonthPicker() {
  const years = getCenteredWheelOptions(tempDetailPickerYear, 2020, 2100);
  const months = getCenteredWheelOptions(tempDetailPickerMonth, 1, 12);
  return `
    <div class="picker-backdrop strong" data-cancel-detail-month></div>
    <section class="picker-sheet month-picker-sheet">
      <div class="picker-actionbar">
        <button data-cancel-detail-month>取消</button>
        <strong>选择月份</strong>
        <button data-confirm-detail-month>确定</button>
      </div>
      <div class="picker-wheel month-confirm-picker">
        <div class="picker-column" data-detail-wheel="year" aria-label="选择年份">
          ${years.map((item) => renderWheelOption(item, tempDetailPickerYear, "data-temp-detail-year")).join("")}
        </div>
        <div class="picker-column" data-detail-wheel="month" aria-label="选择月份">
          ${months.map((item) => renderWheelOption(item, tempDetailPickerMonth, "data-temp-detail-month", "月")).join("")}
        </div>
      </div>
    </section>
  `;
}

function bindDetailWheel(wheel) {
  let touchStartY = null;
  let wheelLocked = false;

  wheel.addEventListener("wheel", (event) => {
    event.preventDefault();
    if (wheelLocked || Math.abs(event.deltaY) < 8) return;
    wheelLocked = true;
    moveDetailWheelBy(wheel, Math.sign(event.deltaY));
    window.setTimeout(() => {
      wheelLocked = false;
    }, 180);
  }, { passive: false });

  wheel.addEventListener("touchstart", (event) => {
    touchStartY = event.touches[0]?.clientY ?? null;
  }, { passive: true });

  wheel.addEventListener("touchmove", (event) => {
    event.preventDefault();
  }, { passive: false });

  wheel.addEventListener("touchend", (event) => {
    if (touchStartY === null) return;
    const touchEndY = event.changedTouches[0]?.clientY ?? touchStartY;
    const delta = touchStartY - touchEndY;
    touchStartY = null;
    if (Math.abs(delta) < 18) return;
    moveDetailWheelBy(wheel, Math.sign(delta));
  });
}

function moveDetailWheelBy(wheel, step) {
  const type = wheel.dataset.detailWheel;
  if (type === "year") tempDetailPickerYear = clamp(tempDetailPickerYear + step, 2020, 2100);
  if (type === "month") tempDetailPickerMonth = clamp(tempDetailPickerMonth + step, 1, 12);
  render();
}

function renderTrendBar(item, domain, mode) {
  const incomeHeight = barHeight(item.income, domain);
  const expenseHeight = barHeight(item.expense, domain);
  if (mode === "expense") {
    return `
      <div class="bar-pair" title="${item.day}日 支出${item.expense}">
        <span class="bar expense" style="height:${expenseHeight}%"></span>
      </div>
    `;
  }
  return `
    <div class="bar-pair" title="${item.day}日 收入${item.income} 支出${item.expense}">
      <span class="bar income" style="height:${incomeHeight}%"></span>
      <span class="bar expense" style="height:${expenseHeight}%"></span>
    </div>
  `;
}

function barHeight(value, domain) {
  if (value <= 0) return 2;
  return Math.max(6, Math.min(100, (value / domain.top) * 100));
}

function sparkline(trend) {
  const values = trend.map((item) => item.expense);
  const scale = getTrendScale(values);
  const step = 92 / Math.max(trend.length - 1, 1);
  const coords = trend.map((item, index) => {
    const scaled = scale.scale(item.expense);
    const x = 8 + index * step;
    const y = 44 - (scaled / scale.max) * 34;
    return `${x},${Number.isFinite(y) ? y : 44}`;
  }).join(" ");

  return `
    <svg class="sparkline" viewBox="0 0 108 52" aria-label="本月支出趋势">
      <polyline points="${coords}" fill="none" stroke="#c99532" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

function trendAxisLabels(trend, range) {
  if (range === "year") return trend.map((item) => `${item.day}月`);
  if (range === "week") return ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
  const days = trend.length;
  const anchors = [1, 8, 15, 22, days];
  const anchorSet = new Set(anchors.filter((day) => day <= days));
  return trend.map((item) => anchorSet.has(item.day) ? `${selectedDate.getMonth() + 1}/${item.day}` : "");
}

function getChartDomain(values) {
  const rawTop = niceCeil(Math.max(0, ...values));
  const top = rawTop > 0 ? rawTop : 100;
  return { top };
}

function getYAxisTicks(top) {
  if (top <= 0) return [100, 50, 0];
  return [top, top / 2, 0];
}

function niceCeil(value) {
  const exponent = Math.floor(Math.log10(value));
  const base = 10 ** exponent;
  const fraction = value / base;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * base;
}

function formatAxisTick(value) {
  if (value >= 10000) return `${Math.round(value / 1000)}k`;
  if (value >= 1000) return `${Number(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  return `${Math.round(value)}`;
}

function renderBreakdown(items, total) {
  const visible = normalizeBreakdownPercents(items);
  return `
    <div class="breakdown-layout">
      <div class="donut" style="background:${donutGradient(visible)}" data-total="${displayAmount(total || visible.reduce((sumValue, item) => sumValue + item.amount, 0))}"></div>
      <div class="breakdown">
        ${visible.map((item, index) => `
          <div class="breakdown-row" style="--breakdown-color:${breakdownColor(index)};--breakdown-percent:${item.rawPercent ?? item.percent}%">
            <span class="dot"></span>
            <span class="breakdown-name">${item.name}</span>
            <span class="breakdown-percent">${formatPercent(item.displayPercent ?? item.percent)}</span>
            <span class="breakdown-amount">${displayAmount(item.amount)}</span>
            <span class="breakdown-track"></span>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function normalizeBreakdownPercents(items) {
  if (!items.length) return [];
  const totalPercent = items.reduce((sumValue, item) => sumValue + (item.rawPercent ?? item.percent), 0);
  const normalized = items.map((item) => ({ ...item, rawPercent: item.rawPercent ?? item.percent }));
  const diff = 100 - totalPercent;
  normalized[normalized.length - 1].rawPercent += diff;
  return normalized;
}

function donutGradient(items) {
  if (!items.length) return "conic-gradient(#e8dfd3 0 100%)";
  let cursor = 0;
  const stops = items.map((item, index) => {
    const start = cursor;
    cursor += item.rawPercent ?? item.percent;
    return `${breakdownColor(index)} ${start}% ${cursor}%`;
  });
  if (cursor < 100) stops.push(`#e8dfd3 ${cursor}% 100%`);
  return `conic-gradient(${stops.join(", ")})`;
}

function breakdownColor(index) {
  const colors = ["#c99532", "#d8b56d", "#536675", "#7f8f93", "#c8c0b5", "#a48f72"];
  return colors[index % colors.length];
}

function formatPercent(value) {
  return `${Number(value).toFixed(Number(value) % 1 === 0 ? 0 : 1)}%`;
}

function renderGroupedRecords(records) {
  const groups = new Map();
  for (const record of records) {
    const key = formatReadableDate(new Date(record.recordTime));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  return [...groups.entries()].map(([date, items]) => {
    const dailyIncome = sumRecordItems(items, "income");
    const dailyExpense = sumRecordItems(items, "expense");
    return `
      <section class="date-group">
        <div class="date-title">
          <span>${date}</span>
          <span class="date-summary"><span>收入 ${formatSmartMoney(dailyIncome)}</span><span>支出 ${formatSmartMoney(dailyExpense)}</span></span>
        </div>
        <div class="record-list">${items.map(renderRecord).join("")}</div>
      </section>
    `;
  }).join("");
}

function sumRecordItems(items, type) {
  return roundMoney(items.filter((item) => item.type === type).reduce((sumValue, item) => sumValue + item.amount, 0));
}

function renderRecord(record) {
  const main = getCategoryName(state, record.mainCategoryId);
  const sub = getCategoryName(state, record.subCategoryId);
  const sign = record.type === "income" ? "+" : "-";
  return `
    <article class="record-row ${activeRecordMenuId === record.id ? "active-menu" : ""}" data-record-id="${record.id}">
      <span class="row-icon category-${categoryClass(main)}">${icon(categoryIcon(main, record.type))}</span>
      <div class="record-main">
        <div class="record-name">${sub || main}</div>
        <div class="record-meta">${formatTime(new Date(record.recordTime))}${record.remark ? ` · ${escapeHtml(record.remark)}` : ""}</div>
      </div>
      <div class="record-amount ${record.type}">${amountVisible ? `${sign}${formatSmartMoney(record.amount)}` : "••••"}</div>
      ${activeRecordMenuId === record.id ? renderRecordActionMenu(record.id) : ""}
    </article>
  `;
}

function renderRecordActionMenu(recordId) {
  return `
    <div class="record-action-menu">
      <button data-delete-record="${recordId}">删除</button>
      <button data-edit-record="${recordId}">修改</button>
      <button data-view-record="${recordId}">查看明细</button>
    </div>
  `;
}

function renderRecordDetailSheet(recordId) {
  const record = state.records.find((item) => item.id === Number(recordId));
  if (!record) return "";
  const main = getCategoryName(state, record.mainCategoryId);
  const sub = getCategoryName(state, record.subCategoryId);
  return `
    <div class="picker-backdrop strong" data-close-record-detail></div>
    <section class="picker-sheet record-detail-sheet">
      <div class="picker-actionbar">
        <button data-close-record-detail>关闭</button>
        <strong>查看明细</strong>
        <button data-edit-record="${record.id}">修改</button>
      </div>
      <div class="record-detail-body">
        <div class="record-detail-amount ${record.type}">${record.type === "income" ? "+" : "-"}${formatSmartMoney(record.amount)}</div>
        <div class="detail-row"><span>类型</span><strong>${record.type === "income" ? "收入" : "支出"}</strong></div>
        <div class="detail-row"><span>分类</span><strong>${main} · ${sub}</strong></div>
        <div class="detail-row"><span>时间</span><strong>${formatReadableDate(new Date(record.recordTime))} ${formatTime(new Date(record.recordTime))}</strong></div>
        <div class="detail-row"><span>备注</span><strong>${record.remark ? escapeHtml(record.remark) : "无"}</strong></div>
        <div class="record-detail-actions">
          <button class="detail-delete-action" data-detail-delete-record="${record.id}">删除这条记录</button>
        </div>
      </div>
    </section>
  `;
}

function renderDeleteConfirm(recordId) {
  return `
    <div class="picker-backdrop strong" data-cancel-delete></div>
    <section class="confirm-card">
      <strong>删除这条记录？</strong>
      <p>删除后不可恢复。</p>
      <div class="confirm-actions">
        <button data-cancel-delete>取消</button>
        <button class="danger" data-confirm-delete="${recordId}">删除</button>
      </div>
    </section>
  `;
}

function renderKeypad() {
  const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", ".", "0", "delete"];
  return `
    <div class="keypad-shell">
      <div class="keypad">
        ${keys.map((key) => `<button data-key="${key}">${key === "delete" ? "⌫" : key}</button>`).join("")}
      </div>
      <button class="finish-tall" data-save-record>完成</button>
    </div>
  `;
}

function renderTop(items) {
  return `
    <div class="top-list">
      ${items.map((item, index) => `
        <div class="rank-row">
          <span class="rank">${index + 1}</span>
          <span>${item.name}</span>
          <strong>${displayAmount(item.amount)}</strong>
        </div>
      `).join("")}
    </div>
  `;
}

function renderTopSubCategories(items, mode) {
  return `
    <div class="top-list stats-top-list">
      ${items.map((item, index) => `
        <div class="rank-row top-rank ${mode}">
          <span class="rank ${rankClass(index)}">${index + 1}</span>
          <span class="rank-name">${item.name}</span>
          ${mode === "frequency" ? `<span class="rank-count">${item.count}次</span>` : ""}
          <strong class="rank-amount">${displayAmount(item.amount)}</strong>
        </div>
      `).join("")}
    </div>
  `;
}

function rankClass(index) {
  return index === 0 ? "first" : index === 1 ? "second" : index === 2 ? "third" : "";
}

function renderStatsDonutBreakdown(items, total, type) {
  return `
    <div class="stats-donut-layout">
      <div class="stats-donut ${type}" style="background:${donutGradient(items)}">
        <span>${displayAmount(total)}</span>
      </div>
      <div class="breakdown-list compact">
        ${items.map((item, index) => `
          <div class="breakdown-row" style="--breakdown-color:${breakdownColor(index)}; --breakdown-percent:${Math.min(100, item.displayPercent)}%">
            <span class="dot"></span>
            <span>${item.name}</span>
            <strong>${formatPercent(item.displayPercent)}</strong>
            <em>${displayAmount(item.amount)}</em>
            <i class="breakdown-track"><b></b></i>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderExpenseLineChart(trend) {
  const values = trend.map((item) => item.expense);
  const domain = getChartDomain(values);
  const ticks = getYAxisTicks(domain.top);
  const linePath = smoothLinePath(trend, domain);
  const areaPath = areaLinePath(trend, domain);
  const rangeClass = statsMode === "year" ? "range-year" : "range-month";
  return `
    <div class="stats-line-chart ${rangeClass}">
      <svg viewBox="0 0 320 150" role="img" aria-label="支出趋势折线图">
        <defs>
          <linearGradient id="expenseAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#d4a13f" stop-opacity="0.24" />
            <stop offset="100%" stop-color="#d4a13f" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${ticks.map((tick) => `<line x1="26" x2="300" y1="${lineY(tick, domain)}" y2="${lineY(tick, domain)}" class="line-grid" />`).join("")}
        <path d="${areaPath}" class="expense-area" />
        <path d="${linePath}" class="expense-line" />
        ${trend.map((item, index) => renderLinePoint(item, index, trend.length, domain)).join("")}
      </svg>
      <div class="y-axis line-y-axis">${ticks.map((tick) => `<span style="top:${axisPosition(tick, domain)}%">${formatAxisTick(tick)}</span>`).join("")}</div>
      <div class="axis-labels ${rangeClass}">${statsTrendLabels(trend).map((label) => `<span>${label}</span>`).join("")}</div>
    </div>
  `;
}

function renderLinePoint(item, index, count, domain) {
  const x = lineX(index, count);
  const y = lineY(item.expense, domain);
  const label = statsPointLabel(item, index);
  const tooltipX = Math.max(66, Math.min(258, x));
  const tooltipY = Math.max(30, y - 38);
  return `
    <g class="line-point" tabindex="0" aria-label="${label} 支出 ${displayAmount(item.expense)}">
      <circle cx="${x}" cy="${y}" r="13" class="line-hit-area" />
      <circle cx="${x}" cy="${y}" r="3.2" class="expense-dot" />
      <g class="line-tooltip" transform="translate(${tooltipX - 50} ${tooltipY - 24})">
        <rect class="line-tooltip-card" width="100" height="42" rx="9" />
        <text class="line-tooltip-title" x="50" y="16" text-anchor="middle">${label}</text>
        <text class="line-tooltip-amount" x="50" y="32" text-anchor="middle">支出 ${displayAmount(item.expense)}</text>
      </g>
    </g>
  `;
}

function statsPointLabel(item, index) {
  if (statsMode === "year") return `${item.day}月`;
  if (statsMode === "custom") return `第${index + 1}天`;
  return `${selectedDate.getMonth() + 1}/${item.day}`;
}

function smoothLinePath(trend, domain) {
  const points = trend.map((item, index) => ({
    x: lineX(index, trend.length),
    y: lineY(item.expense, domain),
  }));
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index];
    const controlX = (previous.x + point.x) / 2;
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
}

function areaLinePath(trend, domain) {
  if (!trend.length) return "";
  const line = smoothLinePath(trend, domain);
  const firstX = lineX(0, trend.length);
  const lastX = lineX(trend.length - 1, trend.length);
  return `${line} L ${lastX} 132 L ${firstX} 132 Z`;
}

function lineX(index, count) {
  if (count <= 1) return 26;
  return 26 + (274 / (count - 1)) * index;
}

function lineY(value, domain) {
  if (!domain.top) return 132;
  return 132 - (Math.max(0, value) / domain.top) * 110;
}

function statsTrendLabels(trend) {
  if (statsMode === "year") return trend.map((item) => `${item.day}月`);
  const days = trend.length;
  const anchors = [1, 8, 15, 22, days];
  const anchorSet = new Set(anchors.filter((day) => day <= days));
  return trend.map((item, index) => anchorSet.has(index + 1) ? (statsMode === "custom" ? `${index + 1}` : `${selectedDate.getMonth() + 1}/${item.day}`) : "");
}

function pill(label, value, active, attr) {
  return `<button class="pill ${Number(active) === Number(value) ? "active" : ""}" ${attr}="${value}">${label}</button>`;
}

function settingRow(title, detail, iconName, attr = "") {
  return `
    <button class="setting-row" ${attr}>
      <span class="setting-icon">${icon(iconName)}</span>
      <span>${title}</span>
      <span class="subtle">${detail === "›" ? icon("chevron-right") : detail}</span>
    </button>
  `;
}

function profileSettingRow(title, detail, iconName, attr = "") {
  return `
    <button class="profile-setting-row" ${attr}>
      <span class="setting-icon">${icon(iconName)}</span>
      <span>
        <strong>${title}</strong>
        <em>${detail}</em>
      </span>
      <span class="chevron">${icon("chevron-right")}</span>
    </button>
  `;
}

function categoryIcon(mainCategory, type) {
  if (type === "income") {
    const incomeMap = {
      "工资": "briefcase",
      "奖金": "award",
      "经营": "briefcase",
      "副业": "layers",
      "投资": "trend-up",
      "礼金": "gift",
      "退款": "refund",
      "其他": "income",
    };
    return incomeMap[mainCategory] ?? "income";
  }
  const map = {
    "吃喝": "utensils",
    "购物": "shopping",
    "出行": "car",
    "居家": "home",
    "娱乐": "film",
    "学习": "book",
    "医疗": "medical",
    "家庭": "home",
    "人情": "gift",
    "其他": "tag",
  };
  return map[mainCategory] ?? "expense";
}

function categoryClass(mainCategory) {
  const map = {
    "吃喝": "food",
    "购物": "shopping",
    "出行": "travel",
    "居家": "housing",
    "娱乐": "fun",
    "学习": "education",
    "医疗": "medical",
    "家庭": "housing",
    "人情": "fun",
  };
  return map[mainCategory] ?? "other";
}

function icon(name) {
  const map = {
    home: "house",
    list: "list",
    plus: "plus",
    "bar-chart": "chart-bar",
    user: "user",
    calendar: "calendar",
    "chevron-down": "caret-down",
    "chevron-right": "caret-right",
    "chevron-left": "caret-left",
    check: "check",
    x: "x",
    search: "magnifying-glass",
    wallet: "wallet",
    tag: "tag",
    layers: "stack",
    upload: "upload-simple",
    download: "download-simple",
    lock: "lock-key",
    sliders: "sliders",
    receipt: "receipt",
    info: "info",
    income: "arrow-down",
    expense: "arrow-up",
    briefcase: "briefcase",
    award: "medal",
    "trend-up": "trend-up",
    gift: "gift",
    refund: "arrow-u-up-left",
    utensils: "fork-knife",
    shopping: "shopping-bag-open",
    car: "car",
    film: "film-slate",
    medical: "first-aid-kit",
    book: "book-open",
    eye: "eye",
    "eye-off": "eye-slash",
  };
  const phName = map[name] ?? "info";
  return `<i class="ph ph-${phName} ui-icon" aria-hidden="true"></i>`;
}

function empty(text) {
  return `<div class="empty">${text}</div>`;
}

function toast(message) {
  const existing = document.querySelector(".toast");
  existing?.remove();
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.append(node);
  setTimeout(() => node.remove(), 1200);
}

function moneyNumber(value) {
  return formatSmartMoney(value);
}

function formatSmartMoney(value) {
  return Number(value).toLocaleString("zh-CN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function displayAmount(value) {
  return amountVisible ? moneyNumber(value) : "••••";
}

function signedMoney(value) {
  const sign = value >= 0 ? "+" : "-";
  return `${sign}${moneyNumber(Math.abs(value))}`;
}

function formatReadableDate(date) {
  const today = new Date();
  const label = date.toDateString() === today.toDateString() ? "今天" : "";
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekdayName(date)} ${label}`.trim();
}

function weekdayName(date) {
  return ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"][date.getDay()];
}

function formatTime(date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function toLocalDateTime(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatStamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function sum(records, type) {
  return roundMoney(records.filter((record) => record.type === type).reduce((total, record) => total + record.amount, 0));
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}
