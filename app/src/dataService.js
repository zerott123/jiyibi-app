export function createInitialState() {
  return {
    records: [],
    categories: createDefaultCategories(),
    settings: {
      defaultPage: "home",
      amountFormat: "CNY",
      defaultAmountVisible: true,
      afterSaveAction: "detail",
      passwordEnabled: false,
      passwordPin: "",
    },
  };
}

export function addRecord(state, input) {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("金额必须大于0");
  }

  const mainCategory = findCategory(state, input.mainCategoryId);
  const subCategory = findCategory(state, input.subCategoryId);
  if (!mainCategory || !subCategory) {
    throw new Error("请选择分类");
  }

  if (mainCategory.type !== input.type || subCategory.parentId !== mainCategory.id) {
    throw new Error("分类与收支类型不匹配");
  }

  const now = new Date().toISOString();
  const record = {
    id: nextId(state.records),
    type: input.type,
    mainCategoryId: mainCategory.id,
    subCategoryId: subCategory.id,
    amount: roundMoney(amount),
    remark: input.remark?.trim() ?? "",
    recordTime: input.recordTime ?? now,
    createTime: now,
    updateTime: now,
  };

  return {
    ...state,
    records: [record, ...state.records],
  };
}

export function updateRecord(state, recordId, input) {
  const existing = state.records.find((record) => record.id === Number(recordId));
  if (!existing) throw new Error("记录不存在");

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("金额必须大于0");
  }

  const mainCategory = findCategory(state, input.mainCategoryId);
  const subCategory = findCategory(state, input.subCategoryId);
  if (!mainCategory || !subCategory) {
    throw new Error("请选择分类");
  }

  if (mainCategory.type !== input.type || subCategory.parentId !== mainCategory.id) {
    throw new Error("分类与收支类型不匹配");
  }

  return {
    ...state,
    records: state.records.map((record) => record.id === Number(recordId)
      ? {
        ...record,
        type: input.type,
        mainCategoryId: mainCategory.id,
        subCategoryId: subCategory.id,
        amount: roundMoney(amount),
        remark: input.remark?.trim() ?? "",
        recordTime: input.recordTime ?? record.recordTime,
        updateTime: new Date().toISOString(),
      }
      : record),
  };
}

export function deleteRecord(state, recordId) {
  return {
    ...state,
    records: state.records.filter((record) => record.id !== Number(recordId)),
  };
}

export function getMonthSummary(state, year, month) {
  const records = state.records.filter((record) => isInMonth(record.recordTime, year, month));
  const income = sumByType(records, "income");
  const expense = sumByType(records, "expense");

  return {
    income,
    expense,
    balance: roundMoney(income - expense),
    expenseBreakdown: getCategoryBreakdown(state, records, "expense"),
    incomeBreakdown: getCategoryBreakdown(state, records, "income"),
  };
}

export function searchRecords(state, keyword) {
  const query = keyword.trim().toLowerCase();
  if (!query) return state.records;

  return state.records.filter((record) => {
    const mainCategory = findCategory(state, record.mainCategoryId);
    const subCategory = findCategory(state, record.subCategoryId);
    return [mainCategory?.name, subCategory?.name, record.remark]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query));
  });
}

export function exportBackup(state, exportTime = new Date().toISOString()) {
  return {
    app: "记一笔",
    version: "1.0.0",
    export_time: exportTime,
    categories: state.categories,
    records: state.records,
    settings: state.settings,
  };
}

export function importBackup(backup) {
  if (!backup?.app || !backup.version || !backup.export_time || !Array.isArray(backup.categories) || !Array.isArray(backup.records)) {
    throw new Error("备份文件格式不正确");
  }

  return {
    categories: backup.categories,
    records: backup.records,
    settings: backup.settings ?? {},
  };
}

export function getRecordsByMonth(state, year, month) {
  return state.records
    .filter((record) => isInMonth(record.recordTime, year, month))
    .sort((a, b) => new Date(b.recordTime) - new Date(a.recordTime));
}

export function getCategoryName(state, categoryId) {
  return findCategory(state, categoryId)?.name ?? "";
}

export function getCategoryBreakdown(state, records, type) {
  const totals = new Map();
  for (const record of records.filter((item) => item.type === type)) {
    totals.set(record.mainCategoryId, (totals.get(record.mainCategoryId) ?? 0) + record.amount);
  }

  const totalAmount = [...totals.values()].reduce((sum, amount) => sum + amount, 0);
  return [...totals.entries()]
    .map(([categoryId, amount]) => {
      const rawPercent = totalAmount > 0 ? (amount / totalAmount) * 100 : 0;
      return {
        categoryId,
        name: getCategoryName(state, categoryId),
        amount: roundMoney(amount),
        percent: roundPercent(rawPercent),
        rawPercent,
        displayPercent: formatBreakdownPercent(rawPercent, amount),
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

function roundPercent(value) {
  return Math.round(value * 10) / 10;
}

function formatBreakdownPercent(value, amount) {
  if (amount > 0 && value > 0) return Math.max(0.1, roundPercent(value));
  return 0;
}

export function getDailyTrend(records, year, month) {
  const days = new Date(year, month, 0).getDate();
  const trend = Array.from({ length: days }, (_, index) => ({
    day: index + 1,
    income: 0,
    expense: 0,
  }));

  for (const record of records.filter((item) => isInMonth(item.recordTime, year, month))) {
    const day = new Date(record.recordTime).getDate();
    trend[day - 1][record.type] = roundMoney(trend[day - 1][record.type] + record.amount);
  }

  return trend;
}

export function getTrendScale(values) {
  const positiveValues = values.filter((value) => value > 0);
  if (!positiveValues.length) {
    return { compressed: false, max: 1, scale: (value) => value };
  }

  const min = Math.min(...positiveValues);
  const max = Math.max(...positiveValues);
  const compressed = max / min > 100;

  if (!compressed) {
    return { compressed, max, scale: (value) => value };
  }

  const logMax = Math.log10(max + 1);
  return {
    compressed,
    max: logMax,
    scale: (value) => (value > 0 ? Math.log10(value + 1) : 0),
  };
}

function createDefaultCategories() {
  const definitions = [
    ["expense", "吃喝", ["早餐", "午餐", "晚餐", "外卖", "咖啡茶饮", "聚餐", "零食水果"]],
    ["expense", "购物", ["日用品", "服饰鞋包", "数码家电", "美妆个护", "其他购物"]],
    ["expense", "出行", ["公共交通", "打车", "自驾", "长途出行"]],
    ["expense", "居家", ["房租房贷", "水电燃气", "宽带物业", "家具家居"]],
    ["expense", "娱乐", ["游戏", "影视", "运动", "旅游", "会员订阅", "其他娱乐"]],
    ["expense", "学习", ["书籍", "课程培训", "软件工具"]],
    ["expense", "医疗", ["买药", "门诊体检", "保险"]],
    ["expense", "家庭", ["孩子", "老人", "宠物", "家庭采购"]],
    ["expense", "人情", ["红包礼金", "请客送礼"]],
    ["expense", "其他", ["手续费", "意外支出", "其他"]],
    ["income", "工资", ["工资", "奖金", "补贴"]],
    ["income", "经营", ["业务收入", "项目收入"]],
    ["income", "副业", ["兼职", "自媒体", "咨询服务"]],
    ["income", "投资", ["利息", "理财收益", "分红"]],
    ["income", "礼金", ["红包", "礼金"]],
    ["income", "退款", ["商品退款", "退费"]],
    ["income", "其他", ["其他收入"]],
  ];

  let id = 1;
  return definitions.flatMap(([type, name, children], sort) => {
    const parentId = id++;
    const parent = { id: parentId, type, name, parentId: null, icon: "", sort };
    const subs = children.map((childName, childSort) => ({
      id: id++,
      type,
      name: childName,
      parentId,
      icon: "",
      sort: childSort,
    }));
    return [parent, ...subs];
  });
}

function sumByType(records, type) {
  return roundMoney(records.filter((record) => record.type === type).reduce((sum, record) => sum + record.amount, 0));
}

function isInMonth(dateValue, year, month) {
  const date = new Date(dateValue);
  return date.getFullYear() === year && date.getMonth() + 1 === month;
}

function findCategory(state, id) {
  return state.categories.find((category) => category.id === Number(id));
}

function nextId(records) {
  return records.length ? Math.max(...records.map((record) => record.id)) + 1 : 1;
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}
