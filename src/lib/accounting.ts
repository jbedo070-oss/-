import {
  ClassificationRule,
  EntryKind,
  LedgerEntry,
  LedgerRecord,
  LedgerSummary,
  PaymentMethod,
  ShopSettings,
} from "../types/ledger";

export const SAMPLE_LEDGER_IMAGE_URL =
  "/src/assets/images/sample_arabic_ledger_1798451000429.jpg";

export const ENTRY_KIND_LABELS: Record<EntryKind, string> = {
  sale: "مبيعات",
  expense: "مصاريف",
  abdelrahman: "عبد الرحمن",
  abdallah: "عبد الله",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "نقدي (الدرج)",
  instapay: "إنستاباي",
  wallet: "محافظ إلكترونية",
  visa: "فيزا / كارت",
  credit: "آجل (على الحساب)",
};

export const PAYMENT_METHOD_SHORT: Record<PaymentMethod, string> = {
  cash: "نقدي",
  instapay: "إنستاباي",
  wallet: "فودافون / محفظة",
  visa: "فيزا",
  credit: "آجل",
};

export const PAYMENT_METHOD_TEXT_COLOR: Record<PaymentMethod, string> = {
  cash: "text-emerald-700",
  instapay: "text-indigo-700",
  wallet: "text-amber-700",
  visa: "text-sky-700",
  credit: "text-slate-600",
};

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: "محل النور للتجارة",
  currency: "ج.م",
  openingCashDefault: 0,
};

export const DEFAULT_RULES: ClassificationRule[] = [
  {
    id: "instapay",
    label: "تحويلات إنستاباي",
    type: "sale",
    targetMethod: "instapay",
    keywords: ["انستا", "إنستا", "انستاباي", "instapay", "insta", "تحويل", "بنك"],
    description: "أي رقم في عمود الوسط مكتوب بجانبه كلمة انستا يُجمع لوحده في خانة إنستاباي.",
  },
  {
    id: "wallet",
    label: "فودافون كاش والمحافظ",
    type: "sale",
    targetMethod: "wallet",
    keywords: ["فودافون", "فودافون كاش", "محفظة", "اتصالات كاش", "اورنج كاش", "كاش محفظة", "VF"],
    description: "التحويلات المستلمة على المحافظ الإلكترونية للتمييز بينها وبين النقدي.",
  },
  {
    id: "visa",
    label: "فيزا وماكينة الدفع",
    type: "sale",
    targetMethod: "visa",
    keywords: ["فيزا", "كارت", "ماكينة", "visa", "card", "POS"],
    description: "المدفوعات بالبطاقة البنكية عبر ماكينة الدفع داخل المحل.",
  },
  {
    id: "credit",
    label: "آجل / على الحساب",
    type: "sale",
    targetMethod: "credit",
    keywords: ["آجل", "اجل", "شكك", "على الحساب", "باقي", "ذمم"],
    description: "المبيعات المؤجلة التي لم تدخل الدرج النقدي بعد.",
  },
  {
    id: "cash",
    label: "نقدي (عمود الوسط بدون علامة)",
    type: "sale",
    targetMethod: "cash",
    keywords: ["نقدي", "كاش", "درج", "بدون كلمة جانبه"],
    description: "أي رقم في العمود اللي في الوسط غير مكتوب بجانبه شيء يُحسب تلقائياً كنقدي في الدرج.",
  },
  {
    id: "expense",
    label: "المصاريف (يسار الصفحة)",
    type: "expense",
    keywords: [
      "مصاريف",
      "منصرف",
      "خارج",
      "فطار",
      "شاي",
      "أكل",
      "كهرباء",
      "نقل",
      "مواصلات",
      "تغليف",
      "بضاعة",
      "إيجار",
      "يومية",
      "سحب",
    ],
    description: "الأرقام المكتوبة في يسار الصفحة تُخصم من الإجمالي ومن الدرج النقدي.",
  },
  {
    id: "abdelrahman",
    label: "عبد الرحمن (بند مستقل يُخصم)",
    type: "abdelrahman",
    keywords: ["عبد الرحمن", "عبدالرحمن", "ع.الرحمن", "رحمن"],
    description: "يُجمع في بند عبد الرحمن لوحده ويُخصم من الإجمالي ومن صافي النقدي بالدرج.",
  },
  {
    id: "abdallah",
    label: "عبد الله (بند مستقل يُخصم)",
    type: "abdallah",
    keywords: ["عبد الله", "عبدالله", "ع.الله"],
    description: "يُجمع في بند عبد الله لوحده ويُخصم من الإجمالي ومن صافي النقدي بالدرج.",
  },
];

export const INITIAL_ARCHIVE_RECORDS: LedgerRecord[] = [
  {
    id: "arch-2026-12-27",
    title: "يومية الأحد",
    date: "2026-12-27",
    createdAt: "2026-12-27T21:15:00.000Z",
    openingCash: 0,
    actualDrawerCash: 2190,
    notes: "تمت مراجعة تحويلات إنستاباي ومطابقة الدرج بالكامل.",
    pageCount: 1,
    entries: [
      { id: "a1", amount: 650, kind: "sale", paymentMethod: "cash", description: "", rawText: "٦٥٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a2", amount: 1450, kind: "sale", paymentMethod: "instapay", description: "", rawText: "١٤٥٠ إنستا", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a3", amount: 890, kind: "sale", paymentMethod: "cash", description: "", rawText: "٨٩٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a4", amount: 420, kind: "sale", paymentMethod: "wallet", description: "", rawText: "٤٢٠ فودافون كاش", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a5", amount: 1120, kind: "sale", paymentMethod: "cash", description: "", rawText: "١١٢٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a6", amount: 980, kind: "sale", paymentMethod: "instapay", description: "", rawText: "٩٨٠ إنستا", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a7", amount: 150, kind: "expense", paymentMethod: "cash", description: "", rawText: "١٥٠ فطار وشاي", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a8", amount: 140, kind: "expense", paymentMethod: "cash", description: "", rawText: "١٤٠ تغليف", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a9", amount: 350, kind: "abdelrahman", paymentMethod: "cash", description: "", rawText: "٣٥٠ عبد الرحمن", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "a10", amount: 250, kind: "abdallah", paymentMethod: "cash", description: "", rawText: "٢٥٠ عبد الله", pageNumber: 1, needsReview: false, reviewReason: "" },
    ],
  },
  {
    id: "arch-2026-12-26",
    title: "يومية السبت",
    date: "2026-12-26",
    createdAt: "2026-12-26T21:40:00.000Z",
    openingCash: 0,
    actualDrawerCash: 1375,
    notes: "حركة مبيعات قوية عبر إنستاباي نهاية الأسبوع.",
    pageCount: 1,
    entries: [
      { id: "b1", amount: 450, kind: "sale", paymentMethod: "cash", description: "", rawText: "٤٥٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b2", amount: 1200, kind: "sale", paymentMethod: "instapay", description: "", rawText: "١٢٠٠ إنستا", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b3", amount: 320, kind: "sale", paymentMethod: "cash", description: "", rawText: "٣٢٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b4", amount: 850, kind: "sale", paymentMethod: "instapay", description: "", rawText: "٨٥٠ إنستا", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b5", amount: 180, kind: "sale", paymentMethod: "wallet", description: "", rawText: "١٨٠ فودافون كاش", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b6", amount: 600, kind: "sale", paymentMethod: "cash", description: "", rawText: "٦٠٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b7", amount: 275, kind: "sale", paymentMethod: "cash", description: "", rawText: "٢٧٥", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b8", amount: 950, kind: "sale", paymentMethod: "instapay", description: "", rawText: "٩٥٠ إنستا", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b9", amount: 120, kind: "expense", paymentMethod: "cash", description: "", rawText: "١٢٠ فطار وشاي", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b10", amount: 250, kind: "expense", paymentMethod: "cash", description: "", rawText: "٢٥٠ كهرباء ونقل", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "b11", amount: 80, kind: "expense", paymentMethod: "cash", description: "", rawText: "٨٠ تغليف", pageNumber: 1, needsReview: false, reviewReason: "" },
    ],
  },
  {
    id: "arch-2026-12-25",
    title: "يومية الجمعة",
    date: "2026-12-25",
    createdAt: "2026-12-25T22:00:00.000Z",
    openingCash: 0,
    actualDrawerCash: 1930,
    notes: "شراء بضاعة عاجلة من المورد نقداً.",
    pageCount: 2,
    entries: [
      { id: "c1", amount: 1100, kind: "sale", paymentMethod: "cash", description: "", rawText: "١١٠٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "c2", amount: 740, kind: "sale", paymentMethod: "instapay", description: "", rawText: "٧٤٠ انستا", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "c3", amount: 1380, kind: "sale", paymentMethod: "cash", description: "", rawText: "١٣٨٠", pageNumber: 2, needsReview: false, reviewReason: "" },
      { id: "c4", amount: 520, kind: "sale", paymentMethod: "visa", description: "", rawText: "٥٢٠ فيزا", pageNumber: 2, needsReview: false, reviewReason: "" },
      { id: "c5", amount: 650, kind: "expense", paymentMethod: "cash", description: "", rawText: "٦٥٠ بضاعة", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "c6", amount: 120, kind: "expense", paymentMethod: "cash", description: "", rawText: "١٢٠ نقل", pageNumber: 2, needsReview: false, reviewReason: "" },
      { id: "c7", amount: 300, kind: "abdelrahman", paymentMethod: "cash", description: "", rawText: "٣٠٠ عبد الرحمن", pageNumber: 2, needsReview: false, reviewReason: "" },
    ],
  },
  {
    id: "arch-2026-12-24",
    title: "يومية الخميس",
    date: "2026-12-24",
    createdAt: "2026-12-24T21:10:00.000Z",
    openingCash: 0,
    actualDrawerCash: 2210,
    notes: "يوم هادئ بدون فروقات في الدرج.",
    pageCount: 1,
    entries: [
      { id: "d1", amount: 940, kind: "sale", paymentMethod: "cash", description: "", rawText: "٩٤٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "d2", amount: 1650, kind: "sale", paymentMethod: "instapay", description: "", rawText: "١٦٥٠ إنستا", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "d3", amount: 1420, kind: "sale", paymentMethod: "cash", description: "", rawText: "١٤٢٠", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "d4", amount: 350, kind: "sale", paymentMethod: "credit", description: "", rawText: "٣٥٠ آجل", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "d5", amount: 300, kind: "expense", paymentMethod: "cash", description: "", rawText: "٣٠٠ يومية", pageNumber: 1, needsReview: false, reviewReason: "" },
      { id: "d6", amount: 200, kind: "abdallah", paymentMethod: "cash", description: "", rawText: "٢٠٠ عبد الله", pageNumber: 1, needsReview: false, reviewReason: "" },
    ],
  },
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateSummary(
  entries: LedgerEntry[],
  openingCash: number,
  actualDrawerCash: number | null
): LedgerSummary {
  let cashSales = 0;
  let instapaySales = 0;
  let walletSales = 0;
  let visaSales = 0;
  let creditSales = 0;

  let cashExpenses = 0;
  let digitalExpenses = 0;

  let abdelrahmanTotal = 0;
  let abdelrahmanCash = 0;

  let abdallahTotal = 0;
  let abdallahCash = 0;

  const counts = {
    sales: 0,
    expenses: 0,
    abdelrahman: 0,
    abdallah: 0,
    cash: 0,
    instapay: 0,
    wallet: 0,
    visa: 0,
    credit: 0,
    needsReview: 0,
  };

  for (const item of entries) {
    const val = Number.isFinite(item.amount) ? Math.max(0, item.amount) : 0;
    if (item.needsReview) counts.needsReview += 1;

    if (item.kind === "sale") {
      counts.sales += 1;
      switch (item.paymentMethod) {
        case "cash":
          cashSales += val;
          counts.cash += 1;
          break;
        case "instapay":
          instapaySales += val;
          counts.instapay += 1;
          break;
        case "wallet":
          walletSales += val;
          counts.wallet += 1;
          break;
        case "visa":
          visaSales += val;
          counts.visa += 1;
          break;
        case "credit":
          creditSales += val;
          counts.credit += 1;
          break;
      }
    } else if (item.kind === "abdelrahman") {
      counts.abdelrahman += 1;
      abdelrahmanTotal += val;
      if (item.paymentMethod === "cash") {
        abdelrahmanCash += val;
      }
    } else if (item.kind === "abdallah") {
      counts.abdallah += 1;
      abdallahTotal += val;
      if (item.paymentMethod === "cash") {
        abdallahCash += val;
      }
    } else {
      counts.expenses += 1;
      if (item.paymentMethod === "cash") {
        cashExpenses += val;
      } else {
        digitalExpenses += val;
      }
    }
  }

  const totalSales = round2(cashSales + instapaySales + walletSales + visaSales + creditSales);
  const totalDigitalSales = round2(instapaySales + walletSales + visaSales);
  const totalExpenses = round2(cashExpenses + digitalExpenses);
  const totalDeductions = round2(totalExpenses + abdelrahmanTotal + abdallahTotal);
  const netTotal = round2(totalSales - totalDeductions);
  // Exact requested formula: صافي النقدي = إجمالي المبيعات - انستا - المصاريف - عبد الرحمن - عبد الله
  const netCash = round2(
    totalSales - instapaySales - totalExpenses - abdelrahmanTotal - abdallahTotal
  );
  const netCollected = round2(totalSales - creditSales - totalDeductions);
  const safeOpening = Number.isFinite(openingCash) ? openingCash : 0;
  const expectedDrawerCash = round2(safeOpening + netCash);
  const drawerVariance =
    actualDrawerCash !== null && Number.isFinite(actualDrawerCash)
      ? round2(actualDrawerCash - expectedDrawerCash)
      : null;

  return {
    totalSales,
    cashSales: round2(cashSales),
    instapaySales: round2(instapaySales),
    walletSales: round2(walletSales),
    visaSales: round2(visaSales),
    creditSales: round2(creditSales),
    totalDigitalSales,
    totalExpenses,
    cashExpenses: round2(cashExpenses),
    digitalExpenses: round2(digitalExpenses),
    abdelrahmanTotal: round2(abdelrahmanTotal),
    abdelrahmanCash: round2(abdelrahmanCash),
    abdallahTotal: round2(abdallahTotal),
    abdallahCash: round2(abdallahCash),
    totalDeductions,
    netTotal,
    netCash,
    netCollected,
    expectedDrawerCash,
    drawerVariance,
    counts,
  };
}

export function formatNumber(amount: number): string {
  const hasDecimals = Math.abs(amount % 1) > 0.001;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatMoney(amount: number, currency: string): string {
  return `${formatNumber(amount)} ${currency}`;
}

export function formatArabicDate(isoDate: string): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  return new Intl.DateTimeFormat("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateObj);
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildWhatsAppReport(
  record: {
    title: string;
    date: string;
    openingCash: number;
    actualDrawerCash: number | null;
    entries: LedgerEntry[];
    notes: string;
  },
  summary: LedgerSummary,
  settings: ShopSettings
): string {
  const c = settings.currency;
  const lines: string[] = [
    `*تصفية ${record.title || "اليومية"} — ${settings.shopName}*`,
    `التاريخ: ${formatArabicDate(record.date)} (${record.date})`,
    `────────────────────`,
    `إجمالي المبيعات: *${formatMoney(summary.totalSales, c)}* (${summary.counts.sales} بند)`,
    `• نقدي (الدرج): ${formatMoney(summary.cashSales, c)}`,
    `• إنستاباي: ${formatMoney(summary.instapaySales, c)}`,
  ];

  if (summary.walletSales > 0) {
    lines.push(`• محافظ إلكترونية: ${formatMoney(summary.walletSales, c)}`);
  }
  if (summary.visaSales > 0) {
    lines.push(`• فيزا / كارت: ${formatMoney(summary.visaSales, c)}`);
  }
  if (summary.creditSales > 0) {
    lines.push(`• آجل (على الحساب): ${formatMoney(summary.creditSales, c)}`);
  }

  lines.push(`────────────────────`);
  lines.push(`المصاريف: *${formatMoney(summary.totalExpenses, c)}* (${summary.counts.expenses} بند)`);
  if (summary.abdelrahmanTotal > 0) {
    lines.push(
      `عبد الرحمن: *${formatMoney(summary.abdelrahmanTotal, c)}* (${summary.counts.abdelrahman} بند)`
    );
  }
  if (summary.abdallahTotal > 0) {
    lines.push(
      `عبد الله: *${formatMoney(summary.abdallahTotal, c)}* (${summary.counts.abdallah} بند)`
    );
  }
  lines.push(`إجمالي الخصومات: *${formatMoney(summary.totalDeductions, c)}*`);

  lines.push(`────────────────────`);
  lines.push(`*صافي النقدي (الإجمالي − انستا − المصاريف − عبد الرحمن − عبد الله): ${formatMoney(summary.netCash, c)}*`);
  if (record.openingCash > 0) {
    lines.push(`المفروض بالدرج (مع رصيد بداية ${formatNumber(record.openingCash)}): *${formatMoney(summary.expectedDrawerCash, c)}*`);
  }

  if (record.actualDrawerCash !== null && summary.drawerVariance !== null) {
    const status =
      summary.drawerVariance === 0
        ? "مطابق تماماً"
        : summary.drawerVariance > 0
          ? `زيادة +${formatMoney(summary.drawerVariance, c)}`
          : `عجز ${formatMoney(summary.drawerVariance, c)}`;
    lines.push(`الفعلي بالدرج: ${formatMoney(record.actualDrawerCash, c)} (${status})`);
  }

  if (record.notes.trim()) {
    lines.push(`ملاحظات: ${record.notes.trim()}`);
  }

  return lines.join("\n");
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsvFile(filename: string, rows: Array<Array<string | number>>): void {
  const csvBody = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csvBody], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportSingleLedgerCsv(
  record: { title: string; date: string; openingCash: number; entries: LedgerEntry[] },
  summary: LedgerSummary,
  settings: ShopSettings
): void {
  const rows: Array<Array<string | number>> = [
    ["المحل", settings.shopName, "اليومية", record.title, "التاريخ", record.date],
    [],
    ["#", "الصفحة", "النوع", "طريقة الدفع", `المبلغ (${settings.currency})`],
    ...record.entries.map((entry, idx) => [
      idx + 1,
      entry.pageNumber || 1,
      ENTRY_KIND_LABELS[entry.kind],
      PAYMENT_METHOD_SHORT[entry.paymentMethod],
      entry.kind === "sale" ? entry.amount : -entry.amount,
    ]),
    [],
    ["الملخص", "", "", "", ""],
    ["إجمالي المبيعات", summary.totalSales],
    ["مبيعات نقدي", summary.cashSales],
    ["مبيعات إنستاباي", summary.instapaySales],
    ["مبيعات محافظ إلكترونية", summary.walletSales],
    ["مبيعات فيزا", summary.visaSales],
    ["مبيعات آجل", summary.creditSales],
    ["إجمالي المصاريف", summary.totalExpenses],
    ["عبد الرحمن", summary.abdelrahmanTotal],
    ["عبد الله", summary.abdallahTotal],
    ["إجمالي الخصومات", summary.totalDeductions],
    ["صافي النقدي (الإجمالي - انستا - المصاريف - عبد الرحمن - عبد الله)", summary.netCash],
    ["رصيد بداية الدرج", record.openingCash],
    ["المفروض بالدرج (مع الفكة)", summary.expectedDrawerCash],
  ];

  downloadCsvFile(`yawmiya-${record.date || "ledger"}.csv`, rows);
}

export function exportArchiveCsv(records: LedgerRecord[], settings: ShopSettings): void {
  const rows: Array<Array<string | number>> = [
    [
      "التاريخ",
      "عنوان اليومية",
      `إجمالي المبيعات (${settings.currency})`,
      "نقدي",
      "إنستاباي",
      "محافظ",
      "فيزا",
      "آجل",
      "المصاريف",
      "عبد الرحمن",
      "عبد الله",
      "صافي النقدي",
      "المفروض بالدرج",
    ],
    ...records.map((rec) => {
      const s = calculateSummary(rec.entries, rec.openingCash, rec.actualDrawerCash);
      return [
        rec.date,
        rec.title,
        s.totalSales,
        s.cashSales,
        s.instapaySales,
        s.walletSales,
        s.visaSales,
        s.creditSales,
        s.totalExpenses,
        s.abdelrahmanTotal,
        s.abdallahTotal,
        s.netCash,
        s.expectedDrawerCash,
      ];
    }),
  ];

  downloadCsvFile(`yawmiya-archive-${todayIsoDate()}.csv`, rows);
}
