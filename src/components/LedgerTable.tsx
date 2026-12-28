import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { EntryKind, LedgerEntry, LedgerSummary, PaymentMethod } from "../types/ledger";
import {
  ENTRY_KIND_LABELS,
  formatMoney,
  formatNumber,
  PAYMENT_METHOD_TEXT_COLOR,
} from "../lib/accounting";

interface LedgerTableProps {
  entries: LedgerEntry[];
  summary: LedgerSummary;
  currency: string;
  isParsing: boolean;
  pageCount: number;
  openingCash: number;
  actualDrawerCash: number | null;
  notes: string;
  onUpdateEntry: (id: string, patch: Partial<LedgerEntry>) => void;
  onDeleteEntry: (id: string) => void;
  onAddEntry: (entry: Omit<LedgerEntry, "id">) => void;
  onOpeningCashChange: (val: number) => void;
  onActualDrawerCashChange: (val: number | null) => void;
  onNotesChange: (val: string) => void;
  onTriggerUpload: () => void;
}

type FilterMode =
  | "all"
  | "cash"
  | "instapay"
  | "digital_other"
  | "expense"
  | "abdelrahman"
  | "abdallah"
  | "review";

const KIND_SELECT_STYLES: Record<EntryKind, string> = {
  sale: "text-emerald-800 bg-emerald-50/70 border-emerald-200",
  expense: "text-rose-700 bg-rose-50 border-rose-200",
  abdelrahman: "text-amber-800 bg-amber-50 border-amber-200",
  abdallah: "text-purple-800 bg-purple-50 border-purple-200",
};

export const LedgerTable: React.FC<LedgerTableProps> = ({
  entries,
  summary,
  currency,
  isParsing,
  pageCount,
  openingCash,
  actualDrawerCash,
  notes,
  onUpdateEntry,
  onDeleteEntry,
  onAddEntry,
  onOpeningCashChange,
  onActualDrawerCashChange,
  onNotesChange,
  onTriggerUpload,
}) => {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageFilter, setPageFilter] = useState<number | "all">("all");

  // Quick manual entry state (no description required)
  const [newAmount, setNewAmount] = useState("");
  const [newKind, setNewKind] = useState<EntryKind>("sale");
  const [newMethod, setNewMethod] = useState<PaymentMethod>("cash");

  const distinctPages = useMemo(() => {
    const set = new Set<number>();
    entries.forEach((e) => set.add(e.pageNumber || 1));
    return Array.from(set).sort((a, b) => a - b);
  }, [entries]);

  const showPageColumn = pageCount > 1 || distinctPages.length > 1;

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (pageFilter !== "all" && (item.pageNumber || 1) !== pageFilter) {
        return false;
      }
      if (filter === "cash" && !(item.kind === "sale" && item.paymentMethod === "cash")) {
        return false;
      }
      if (filter === "instapay" && !(item.kind === "sale" && item.paymentMethod === "instapay")) {
        return false;
      }
      if (
        filter === "digital_other" &&
        !(
          item.kind === "sale" &&
          (item.paymentMethod === "wallet" ||
            item.paymentMethod === "visa" ||
            item.paymentMethod === "credit")
        )
      ) {
        return false;
      }
      if (filter === "expense" && item.kind !== "expense") {
        return false;
      }
      if (filter === "abdelrahman" && item.kind !== "abdelrahman") {
        return false;
      }
      if (filter === "abdallah" && item.kind !== "abdallah") {
        return false;
      }
      if (filter === "review" && !item.needsReview) {
        return false;
      }
      if (q) {
        const hay = `${ENTRY_KIND_LABELS[item.kind]} ${item.rawText} ${item.amount}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, filter, pageFilter, searchQuery]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(newAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    onAddEntry({
      amount: Math.round((numeric + Number.EPSILON) * 100) / 100,
      kind: newKind,
      paymentMethod: newMethod,
      description: "",
      rawText: "",
      pageNumber: pageFilter === "all" ? Math.max(1, pageCount) : pageFilter,
      needsReview: false,
      reviewReason: "",
    });

    setNewAmount("");
  };

  return (
    <div className="space-y-4">
      {/* Main Ledger Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Table Toolbar: Filters + Search */}
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === "all"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              الكل ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("cash")}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === "cash"
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              نقدي ({summary.counts.cash})
            </button>
            <button
              type="button"
              onClick={() => setFilter("instapay")}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === "instapay"
                  ? "bg-white text-indigo-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              إنستاباي ({summary.counts.instapay})
            </button>
            {summary.counts.wallet + summary.counts.visa + summary.counts.credit > 0 && (
              <button
                type="button"
                onClick={() => setFilter("digital_other")}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === "digital_other"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                أخرى ({summary.counts.wallet + summary.counts.visa + summary.counts.credit})
              </button>
            )}
            <button
              type="button"
              onClick={() => setFilter("expense")}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === "expense"
                  ? "bg-white text-rose-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              مصاريف ({summary.counts.expenses})
            </button>
            <button
              type="button"
              onClick={() => setFilter("abdelrahman")}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === "abdelrahman"
                  ? "bg-white text-amber-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              عبد الرحمن ({summary.counts.abdelrahman})
            </button>
            <button
              type="button"
              onClick={() => setFilter("abdallah")}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === "abdallah"
                  ? "bg-white text-purple-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              عبد الله ({summary.counts.abdallah})
            </button>
            {summary.counts.needsReview > 0 && (
              <button
                type="button"
                onClick={() => setFilter("review")}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === "review"
                    ? "bg-white text-amber-800 shadow-xs"
                    : "text-amber-700 hover:text-amber-900"
                }`}
              >
                للمراجعة ({summary.counts.needsReview})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {showPageColumn && (
              <select
                value={pageFilter}
                onChange={(e) =>
                  setPageFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                aria-label="فلترة حسب الصفحة"
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              >
                <option value="all">كل الصفحات</option>
                {distinctPages.map((p) => (
                  <option key={p} value={p}>
                    صفحة {p}
                  </option>
                ))}
              </select>
            )}

            <div className="relative flex-1 sm:w-40">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث برقم..."
                className="w-full pr-8 pl-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>
        </div>

        {/* Clean High-Density Table (No Description Column Clutter) */}
        <div className="overflow-x-auto">
          {isParsing && entries.length === 0 ? (
            <div className="divide-y divide-slate-100">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="px-4 py-3.5 flex items-center gap-4 animate-pulse">
                  <div className="w-6 h-4 bg-slate-200 rounded" />
                  <div className="w-24 h-6 bg-slate-200 rounded" />
                  <div className="w-28 h-6 bg-slate-200 rounded" />
                  <div className="flex-1 h-4 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <p className="text-sm font-bold text-slate-900 mb-1">
                لا توجد أرقام مسجلة في هذه اليومية بعد
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed mb-5">
                ارفع صفحة أو أكثر من الدفتر لقراءة المبيعات من عمود الوسط والمصاريف من اليسار، أو أضف الأرقام يدوياً من الأسفل.
              </p>
              <button
                type="button"
                onClick={onTriggerUpload}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
              >
                تجربة دفتر جاهز
              </button>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="py-10 px-6 text-center text-xs text-slate-500">
              لا توجد بنود مطابقة لخيار الفلترة الحالي.
            </div>
          ) : (
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 pr-3 pl-1.5 w-9">#</th>
                  <th className="py-2.5 px-1.5 w-28">البند</th>
                  <th className="py-2.5 px-1.5 w-28">طريقة الدفع</th>
                  {showPageColumn && <th className="py-2.5 px-1 w-14 text-center">الصفحة</th>}
                  <th className="py-2.5 px-2 text-left">المبلغ ({currency})</th>
                  <th className="py-2.5 pl-3 pr-1.5 w-10 text-center">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredEntries.map((entry, idx) => {
                  const isDeduction = entry.kind !== "sale";
                  return (
                    <tr
                      key={entry.id}
                      className={`transition-colors ${
                        entry.needsReview
                          ? "bg-amber-50/70 hover:bg-amber-50"
                          : entry.kind === "expense"
                            ? "bg-rose-50/20 hover:bg-rose-50/40"
                            : entry.kind === "abdelrahman"
                              ? "bg-amber-50/25 hover:bg-amber-50/50"
                              : entry.kind === "abdallah"
                                ? "bg-purple-50/25 hover:bg-purple-50/50"
                                : "hover:bg-slate-50/80"
                      }`}
                    >
                      <td className="py-2 pr-3 pl-1.5 text-xs font-mono tabular-nums text-slate-400">
                        {idx + 1}
                      </td>

                      {/* Kind Select (Sale / Expense / Abdelrahman / Abdallah) */}
                      <td className="py-2 px-1.5">
                        <select
                          value={entry.kind}
                          onChange={(e) =>
                            onUpdateEntry(entry.id, {
                              kind: e.target.value as EntryKind,
                            })
                          }
                          aria-label="نوع البند"
                          className={`w-full py-1 px-1.5 text-xs font-semibold rounded-md border focus:outline-none focus:ring-2 focus:ring-teal-600/20 ${KIND_SELECT_STYLES[entry.kind]}`}
                        >
                          <option value="sale">مبيعات</option>
                          <option value="expense">مصاريف</option>
                          <option value="abdelrahman">عبد الرحمن</option>
                          <option value="abdallah">عبد الله</option>
                        </select>
                      </td>

                      {/* Payment Method Select */}
                      <td className="py-2 px-1.5">
                        <select
                          value={entry.paymentMethod}
                          onChange={(e) =>
                            onUpdateEntry(entry.id, {
                              paymentMethod: e.target.value as PaymentMethod,
                            })
                          }
                          aria-label="طريقة الدفع"
                          className={`w-full py-1 px-1.5 text-xs font-medium bg-transparent hover:bg-white border border-transparent hover:border-slate-200 focus:bg-white focus:border-teal-700 rounded-md focus:outline-none ${
                            PAYMENT_METHOD_TEXT_COLOR[entry.paymentMethod]
                          }`}
                        >
                          <option value="cash">نقدي</option>
                          <option value="instapay">انستا</option>
                          <option value="wallet">محفظة</option>
                          <option value="visa">فيزا</option>
                          <option value="credit">آجل</option>
                        </select>
                      </td>

                      {showPageColumn && (
                        <td className="py-2 px-1 text-center text-xs font-mono tabular-nums text-slate-500">
                          {entry.pageNumber || 1}
                        </td>
                      )}

                      {/* Amount Input + Inline Payment Tag ('إنستا' right next to the amount) */}
                      <td className="py-2 px-2">
                        <div className="flex items-center justify-end gap-2">
                          {entry.needsReview && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 font-medium whitespace-nowrap">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span className="hidden sm:inline">
                                {entry.reviewReason || "راجع الرقم"}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateEntry(entry.id, {
                                    needsReview: false,
                                    reviewReason: "",
                                  })
                                }
                                className="text-teal-800 underline font-semibold"
                              >
                                تأكيد
                              </button>
                            </span>
                          )}

                          <div className="flex items-center gap-1.5 min-w-[140px] justify-end">
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={entry.amount === 0 ? "" : entry.amount}
                              placeholder="0"
                              onChange={(e) => {
                                const parsed = parseFloat(e.target.value);
                                onUpdateEntry(entry.id, {
                                  amount: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                                });
                              }}
                              aria-label="المبلغ"
                              dir="ltr"
                              className={`w-28 px-2.5 py-1 text-left font-mono tabular-nums text-[15px] font-bold bg-transparent hover:bg-white border border-transparent hover:border-slate-200 focus:bg-white focus:border-teal-700 rounded-md focus:outline-none ${
                                entry.kind === "expense"
                                  ? "text-rose-700"
                                  : entry.kind === "abdelrahman"
                                    ? "text-amber-800"
                                    : entry.kind === "abdallah"
                                      ? "text-purple-800"
                                      : entry.paymentMethod === "instapay"
                                        ? "text-indigo-700"
                                        : entry.paymentMethod === "wallet"
                                          ? "text-amber-700"
                                          : entry.paymentMethod === "visa"
                                            ? "text-sky-700"
                                            : "text-slate-900"
                              }`}
                            />

                            {isDeduction && (
                              <span
                                className="text-xs font-mono font-bold text-slate-400"
                                aria-hidden="true"
                              >
                                −
                              </span>
                            )}

                            {entry.paymentMethod === "instapay" && (
                              <span className="text-xs font-bold text-indigo-700 whitespace-nowrap min-w-[2.5rem] text-right">
                                انستا
                              </span>
                            )}
                            {entry.paymentMethod === "wallet" && (
                              <span className="text-xs font-semibold text-amber-700 whitespace-nowrap min-w-[2.5rem] text-right">
                                محفظة
                              </span>
                            )}
                            {entry.paymentMethod === "visa" && (
                              <span className="text-xs font-semibold text-sky-700 whitespace-nowrap min-w-[2.5rem] text-right">
                                فيزا
                              </span>
                            )}
                            {entry.paymentMethod === "credit" && (
                              <span className="text-xs font-semibold text-slate-500 whitespace-nowrap min-w-[2.5rem] text-right">
                                آجل
                              </span>
                            )}
                            {entry.paymentMethod === "cash" && (
                              <span className="min-w-[2.5rem]" aria-hidden="true" />
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Delete Row */}
                      <td className="py-2 pl-4 pr-2 text-center">
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                          title="حذف البند"
                          aria-label="حذف البند"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50/90 border-t-2 border-slate-200 text-xs">
                <tr>
                  <td
                    colSpan={showPageColumn ? 4 : 3}
                    className="py-2.5 pr-4 pl-2 font-semibold text-emerald-800"
                  >
                    مجموع النقدي ({summary.counts.cash} عملية)
                  </td>
                  <td className="py-2.5 px-2 text-left font-mono tabular-nums font-bold text-emerald-800 whitespace-nowrap">
                    {formatMoney(summary.cashSales, currency)}
                  </td>
                  <td />
                </tr>
                <tr>
                  <td
                    colSpan={showPageColumn ? 4 : 3}
                    className="py-2.5 pr-4 pl-2 font-semibold text-indigo-800 border-t border-slate-200/70"
                  >
                    مجموع انستا ({summary.counts.instapay} عملية)
                  </td>
                  <td className="py-2.5 px-2 text-left font-mono tabular-nums font-bold text-indigo-800 whitespace-nowrap border-t border-slate-200/70">
                    {formatMoney(summary.instapaySales, currency)}
                  </td>
                  <td className="border-t border-slate-200/70" />
                </tr>
                {summary.walletSales > 0 && (
                  <tr>
                    <td
                      colSpan={showPageColumn ? 4 : 3}
                      className="py-2 pr-4 pl-2 font-medium text-amber-800 border-t border-slate-200/70"
                    >
                      مجموع محافظ ({summary.counts.wallet})
                    </td>
                    <td className="py-2 px-2 text-left font-mono tabular-nums font-semibold text-amber-800 whitespace-nowrap border-t border-slate-200/70">
                      {formatMoney(summary.walletSales, currency)}
                    </td>
                    <td className="border-t border-slate-200/70" />
                  </tr>
                )}
                {summary.visaSales > 0 && (
                  <tr>
                    <td
                      colSpan={showPageColumn ? 4 : 3}
                      className="py-2 pr-4 pl-2 font-medium text-sky-800 border-t border-slate-200/70"
                    >
                      مجموع فيزا ({summary.counts.visa})
                    </td>
                    <td className="py-2 px-2 text-left font-mono tabular-nums font-semibold text-sky-800 whitespace-nowrap border-t border-slate-200/70">
                      {formatMoney(summary.visaSales, currency)}
                    </td>
                    <td className="border-t border-slate-200/70" />
                  </tr>
                )}
                {summary.totalExpenses > 0 && (
                  <tr>
                    <td
                      colSpan={showPageColumn ? 4 : 3}
                      className="py-2 pr-4 pl-2 font-medium text-rose-700 border-t border-slate-200/70"
                    >
                      مصاريف ({summary.counts.expenses})
                    </td>
                    <td className="py-2 px-2 text-left font-mono tabular-nums font-semibold text-rose-700 whitespace-nowrap border-t border-slate-200/70">
                      − {formatMoney(summary.totalExpenses, currency)}
                    </td>
                    <td className="border-t border-slate-200/70" />
                  </tr>
                )}
                {summary.abdelrahmanTotal > 0 && (
                  <tr>
                    <td
                      colSpan={showPageColumn ? 4 : 3}
                      className="py-2 pr-4 pl-2 font-medium text-amber-800 border-t border-slate-200/70"
                    >
                      عبد الرحمن ({summary.counts.abdelrahman})
                    </td>
                    <td className="py-2 px-2 text-left font-mono tabular-nums font-semibold text-amber-800 whitespace-nowrap border-t border-slate-200/70">
                      − {formatMoney(summary.abdelrahmanTotal, currency)}
                    </td>
                    <td className="border-t border-slate-200/70" />
                  </tr>
                )}
                {summary.abdallahTotal > 0 && (
                  <tr>
                    <td
                      colSpan={showPageColumn ? 4 : 3}
                      className="py-2 pr-4 pl-2 font-medium text-purple-800 border-t border-slate-200/70"
                    >
                      عبد الله ({summary.counts.abdallah})
                    </td>
                    <td className="py-2 px-2 text-left font-mono tabular-nums font-semibold text-purple-800 whitespace-nowrap border-t border-slate-200/70">
                      − {formatMoney(summary.abdallahTotal, currency)}
                    </td>
                    <td className="border-t border-slate-200/70" />
                  </tr>
                )}
                <tr className="bg-teal-50/70">
                  <td
                    colSpan={showPageColumn ? 4 : 3}
                    className="py-3 pr-4 pl-2 font-bold text-teal-900 border-t border-teal-200"
                  >
                    صافي النقدي (إجمالي المبيعات − انستا − المصاريف − عبد الرحمن − عبد الله)
                  </td>
                  <td className="py-3 px-2 text-left font-mono tabular-nums text-sm font-bold text-teal-900 whitespace-nowrap border-t border-teal-200">
                    {formatMoney(summary.netCash, currency)}
                  </td>
                  <td className="border-t border-teal-200" />
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        {/* Quick Manual Entry Footer Form (No Description Field) */}
        <form
          onSubmit={handleQuickAdd}
          className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2 no-print"
        >
          <span className="text-xs font-semibold text-slate-700 whitespace-nowrap ml-1">
            إضافة سريعة:
          </span>

          <select
            value={newKind}
            onChange={(e) => setNewKind(e.target.value as EntryKind)}
            aria-label="نوع البند الجديد"
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          >
            <option value="sale">مبيعات</option>
            <option value="expense">مصاريف</option>
            <option value="abdelrahman">عبد الرحمن</option>
            <option value="abdallah">عبد الله</option>
          </select>

          <select
            value={newMethod}
            onChange={(e) => setNewMethod(e.target.value as PaymentMethod)}
            aria-label="طريقة دفع البند الجديد"
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          >
            <option value="cash">نقدي (الدرج)</option>
            <option value="instapay">إنستاباي</option>
            <option value="wallet">فودافون / محفظة</option>
            <option value="visa">فيزا / كارت</option>
            <option value="credit">آجل</option>
          </select>

          <input
            type="number"
            step="any"
            min="0"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder={`المبلغ (${currency})`}
            dir="ltr"
            required
            className="flex-1 min-w-[120px] max-w-[180px] px-3 py-1.5 text-xs font-mono tabular-nums text-left bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />

          <button
            type="submit"
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة</span>
          </button>
        </form>
      </div>

      {/* Cash Drawer Reconciliation & Notes Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 lg:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">صافي النقدي ومطابقة الدرج</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              إجمالي المبيعات ({formatNumber(summary.totalSales)}) − انستا (
              {formatNumber(summary.instapaySales)}) − المصاريف (
              {formatNumber(summary.totalExpenses)}) − عبد الرحمن (
              {formatNumber(summary.abdelrahmanTotal)}) − عبد الله (
              {formatNumber(summary.abdallahTotal)})
              {openingCash > 0 ? ` + بداية الدرج (${formatNumber(openingCash)})` : ""}
            </p>
          </div>
          <div className="text-left">
            <span className="text-[11px] text-slate-500 block">
              {openingCash > 0 ? "المفروض بالدرج (مع الفكة)" : "صافي النقدي"}
            </span>
            <span className="font-mono tabular-nums text-lg font-bold text-teal-800">
              {formatMoney(summary.expectedDrawerCash, currency)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              رصيد بداية الدرج (فكة الصبح)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              dir="ltr"
              value={openingCash}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onOpeningCashChange(Number.isFinite(v) && v >= 0 ? v : 0);
              }}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums text-left bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              النقدية الفعلية بالدرج (اختياري)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              dir="ltr"
              placeholder="اكتب ما عددته..."
              value={actualDrawerCash === null ? "" : actualDrawerCash}
              onChange={(e) => {
                if (e.target.value === "") {
                  onActualDrawerCashChange(null);
                  return;
                }
                const v = parseFloat(e.target.value);
                onActualDrawerCashChange(Number.isFinite(v) && v >= 0 ? v : null);
              }}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums text-left bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            />
          </div>

          <div className="flex flex-col justify-end">
            <span className="block text-xs font-medium text-slate-600 mb-1">نتيجة المطابقة</span>
            <div className="h-[38px] px-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between text-xs font-semibold">
              {summary.drawerVariance === null ? (
                <span className="text-slate-500 font-normal">أدخل العدّ الفعلي للمطابقة</span>
              ) : summary.drawerVariance === 0 ? (
                <span className="text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>مطابق تماماً</span>
                </span>
              ) : summary.drawerVariance > 0 ? (
                <span className="text-teal-800 flex items-center gap-1.5 font-mono tabular-nums">
                  <Check className="w-4 h-4" />
                  <span>زيادة +{formatMoney(summary.drawerVariance, currency)}</span>
                </span>
              ) : (
                <span className="text-rose-700 flex items-center gap-1.5 font-mono tabular-nums">
                  <AlertTriangle className="w-4 h-4" />
                  <span>عجز {formatMoney(summary.drawerVariance, currency)}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="pt-1">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            ملاحظات اليومية (اختياري)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="ملاحظة اختيارية..."
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
          />
        </div>
      </div>
    </div>
  );
};
