import React, { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  Download,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { LedgerRecord, ShopSettings } from "../types/ledger";
import {
  buildWhatsAppReport,
  calculateSummary,
  exportArchiveCsv,
  formatArabicDate,
  formatMoney,
  todayIsoDate,
} from "../lib/accounting";

interface ArchiveViewProps {
  records: LedgerRecord[];
  settings: ShopSettings;
  onOpenRecord: (record: LedgerRecord) => void;
  onDeleteRecord: (id: string) => void;
  onStartNewDay: () => void;
  onNotify: (msg: string) => void;
}

function shiftIsoDate(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
    dt.getDate()
  ).padStart(2, "0")}`;
}

type DateQuickFilter = "all" | "today" | "yesterday" | "week" | "custom";

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  records,
  settings,
  onOpenRecord,
  onDeleteRecord,
  onStartNewDay,
  onNotify,
}) => {
  const [search, setSearch] = useState("");
  const [dateFilterMode, setDateFilterMode] = useState<DateQuickFilter>("all");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const today = todayIsoDate();
  const yesterday = shiftIsoDate(today, -1);
  const weekAgo = shiftIsoDate(today, -6);

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...records]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((record) => ({
        record,
        summary: calculateSummary(record.entries, record.openingCash, record.actualDrawerCash),
      }))
      .filter(({ record }) => {
        if (dateFilterMode === "today" && record.date !== today) return false;
        if (dateFilterMode === "yesterday" && record.date !== yesterday) return false;
        if (dateFilterMode === "week" && record.date < weekAgo) return false;
        if (dateFilterMode === "custom" && selectedDate && record.date !== selectedDate) {
          return false;
        }
        if (q) {
          return (
            record.title.toLowerCase().includes(q) ||
            record.date.toLowerCase().includes(q) ||
            record.notes.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [records, search, dateFilterMode, selectedDate, today, yesterday, weekAgo]);

  const totals = useMemo(() => {
    return enriched.reduce(
      (acc, { summary }) => {
        acc.sales += summary.totalSales;
        acc.cash += summary.cashSales;
        acc.instapay += summary.instapaySales;
        acc.expenses += summary.totalExpenses;
        acc.abdelrahman += summary.abdelrahmanTotal;
        acc.abdallah += summary.abdallahTotal;
        acc.net += summary.netCash;
        return acc;
      },
      { sales: 0, cash: 0, instapay: 0, expenses: 0, abdelrahman: 0, abdallah: 0, net: 0 }
    );
  }, [enriched]);

  const handleCopyWhatsApp = async (record: LedgerRecord) => {
    const summary = calculateSummary(record.entries, record.openingCash, record.actualDrawerCash);
    const text = buildWhatsAppReport(record, summary, settings);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(record.id);
      onNotify("تم نسخ ملخص اليومية جاهز للإرسال على واتساب");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      onNotify("تعذر النسخ التلقائي إلى الحافظة");
    }
  };

  const clearDateFilter = () => {
    setDateFilterMode("all");
    setSelectedDate("");
  };

  return (
    <div className="space-y-5">
      {/* Totals Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y lg:divide-y-0 divide-x divide-x-reverse divide-slate-200">
          <div className="p-4">
            <span className="text-xs text-slate-500 block mb-1">الأيام المعروضة</span>
            <span className="font-mono tabular-nums text-lg font-bold text-slate-900">
              {enriched.length} يوم
            </span>
          </div>
          <div className="p-4">
            <span className="text-xs text-slate-500 block mb-1">نقدي</span>
            <span className="font-mono tabular-nums text-lg font-bold text-emerald-700">
              {formatMoney(totals.cash, settings.currency)}
            </span>
          </div>
          <div className="p-4">
            <span className="text-xs text-slate-500 block mb-1">إنستاباي</span>
            <span className="font-mono tabular-nums text-lg font-bold text-indigo-700">
              {formatMoney(totals.instapay, settings.currency)}
            </span>
          </div>
          <div className="p-4">
            <span className="text-xs text-slate-500 block mb-1">عبد الرحمن</span>
            <span className="font-mono tabular-nums text-lg font-bold text-amber-800">
              {formatMoney(totals.abdelrahman, settings.currency)}
            </span>
          </div>
          <div className="p-4">
            <span className="text-xs text-slate-500 block mb-1">عبد الله</span>
            <span className="font-mono tabular-nums text-lg font-bold text-purple-800">
              {formatMoney(totals.abdallah, settings.currency)}
            </span>
          </div>
          <div className="p-4 bg-teal-50/60">
            <span className="text-xs font-semibold text-teal-900 block mb-1">صافي النقدي</span>
            <span className="font-mono tabular-nums text-lg font-bold text-teal-800">
              {formatMoney(totals.net, settings.currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Archive Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Toolbar: Date Filter + Search + Actions */}
        <div className="px-4 py-3 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Date Picker Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setDateFilterMode("all");
                    setSelectedDate("");
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    dateFilterMode === "all"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  الكل
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFilterMode("today");
                    setSelectedDate(today);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    dateFilterMode === "today"
                      ? "bg-white text-teal-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  اليوم
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFilterMode("yesterday");
                    setSelectedDate(yesterday);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    dateFilterMode === "yesterday"
                      ? "bg-white text-teal-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  أمس
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFilterMode("week");
                    setSelectedDate("");
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    dateFilterMode === "week"
                      ? "bg-white text-teal-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  آخر 7 أيام
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="relative flex items-center">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedDate(val);
                      setDateFilterMode(val ? "custom" : "all");
                    }}
                    aria-label="اختيار تاريخ يوم معين"
                    dir="ltr"
                    className="pr-8 pl-2.5 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
                  />
                </div>
                {dateFilterMode !== "all" && (
                  <button
                    type="button"
                    onClick={clearDateFilter}
                    className="p-1.5 text-slate-400 hover:text-slate-800 rounded-md"
                    title="إلغاء فلتر التاريخ"
                    aria-label="إلغاء فلتر التاريخ"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {records.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    exportArchiveCsv(enriched.map((e) => e.record), settings);
                    onNotify("تم تصدير سجل اليوميات بصيغة Excel (CSV)");
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تصدير CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={onStartNewDay}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>يومية جديدة</span>
              </button>
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم اليومية أو الملاحظات..."
              className="w-full pr-8 pl-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            />
          </div>
        </div>

        {enriched.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-bold text-slate-900 mb-1">
              {dateFilterMode !== "all"
                ? "لا توجد يومية مسجلة في هذا التاريخ"
                : "لا توجد يوميات محفوظة"}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              {dateFilterMode !== "all"
                ? "جرّب اختيار تاريخ آخر أو اعرض كل الأيام المحفوظة."
                : search
                  ? "جرّب كلمة بحث أخرى أو امسح مربع البحث."
                  : "ابدأ بتسجيل أول يومية للمحل واحفظها لتظهر هنا."}
            </p>
            {dateFilterMode !== "all" ? (
              <button
                type="button"
                onClick={clearDateFilter}
                className="px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
              >
                عرض كل الأيام
              </button>
            ) : (
              !search && (
                <button
                  type="button"
                  onClick={onStartNewDay}
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                >
                  تسجيل أول يومية
                </button>
              )
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 pr-4 pl-3">اليومية والتاريخ</th>
                  <th className="py-2.5 px-2 text-left">نقدي</th>
                  <th className="py-2.5 px-2 text-left">إنستاباي</th>
                  <th className="py-2.5 px-2 text-left">مصاريف</th>
                  <th className="py-2.5 px-2 text-left">عبد الرحمن</th>
                  <th className="py-2.5 px-2 text-left">عبد الله</th>
                  <th className="py-2.5 px-2 text-left">صافي النقدي</th>
                  <th className="py-2.5 pl-4 pr-2 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {enriched.map(({ record, summary }) => {
                  const pageCount =
                    record.pageCount ||
                    new Set(record.entries.map((e) => e.pageNumber || 1)).size;
                  return (
                    <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pr-4 pl-3">
                        <div className="font-semibold text-slate-900">{record.title}</div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span className="font-mono tabular-nums">{record.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatArabicDate(record.date)}</span>
                          {pageCount > 1 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{pageCount} صفحات</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-left font-mono tabular-nums font-medium text-emerald-700 whitespace-nowrap">
                        {formatMoney(summary.cashSales, settings.currency)}
                      </td>
                      <td className="py-3 px-2 text-left font-mono tabular-nums font-medium text-indigo-700 whitespace-nowrap">
                        {formatMoney(summary.instapaySales, settings.currency)}
                      </td>
                      <td className="py-3 px-2 text-left font-mono tabular-nums font-medium text-rose-700 whitespace-nowrap">
                        {summary.totalExpenses > 0
                          ? `− ${formatMoney(summary.totalExpenses, settings.currency)}`
                          : "—"}
                      </td>
                      <td className="py-3 px-2 text-left font-mono tabular-nums font-medium text-amber-800 whitespace-nowrap">
                        {summary.abdelrahmanTotal > 0
                          ? `− ${formatMoney(summary.abdelrahmanTotal, settings.currency)}`
                          : "—"}
                      </td>
                      <td className="py-3 px-2 text-left font-mono tabular-nums font-medium text-purple-800 whitespace-nowrap">
                        {summary.abdallahTotal > 0
                          ? `− ${formatMoney(summary.abdallahTotal, settings.currency)}`
                          : "—"}
                      </td>
                      <td className="py-3 px-2 text-left font-mono tabular-nums font-bold text-teal-800 whitespace-nowrap">
                        {formatMoney(summary.netCash, settings.currency)}
                      </td>
                      <td className="py-3 pl-4 pr-2">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenRecord(record)}
                            className="px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors flex items-center gap-1 whitespace-nowrap"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>فتح</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyWhatsApp(record)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            title="نسخ ملخص واتساب"
                            aria-label="نسخ ملخص واتساب"
                          >
                            {copiedId === record.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {confirmDeleteId === record.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteRecord(record.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 text-[11px] text-slate-600 hover:text-slate-900"
                              >
                                لا
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(record.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                              title="حذف اليومية"
                              aria-label="حذف اليومية"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
