import React from "react";
import { LedgerSummary } from "../types/ledger";
import { formatMoney, formatNumber } from "../lib/accounting";

interface SummaryStripProps {
  summary: LedgerSummary;
  currency: string;
}

export const SummaryStrip: React.FC<SummaryStripProps> = ({ summary, currency }) => {
  const cashPct =
    summary.totalSales > 0 ? Math.round((summary.cashSales / summary.totalSales) * 100) : 0;
  const instaPct =
    summary.totalSales > 0 ? Math.round((summary.instapaySales / summary.totalSales) * 100) : 0;

  const extraDigitalParts: string[] = [];
  if (summary.walletSales > 0) {
    extraDigitalParts.push(`محافظ ${formatNumber(summary.walletSales)}`);
  }
  if (summary.visaSales > 0) {
    extraDigitalParts.push(`فيزا ${formatNumber(summary.visaSales)}`);
  }
  if (summary.creditSales > 0) {
    extraDigitalParts.push(`آجل ${formatNumber(summary.creditSales)}`);
  }

  return (
    <section
      aria-label="ملخص حسابات اليومية"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Primary Row: Sales, Cash, InstaPay, Net Total */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-x-reverse divide-slate-200">
        {/* Total Sales */}
        <div className="p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-slate-500">إجمالي المبيعات (الوسط)</span>
          <div className="font-mono tabular-nums text-xl font-semibold text-slate-900 tracking-tight">
            {formatMoney(summary.totalSales, currency)}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="tabular-nums">{summary.counts.sales} بند</span>
            {summary.counts.needsReview > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-medium tabular-nums">
                  {summary.counts.needsReview} للمراجعة
                </span>
              </>
            )}
          </div>
        </div>

        {/* Cash Sales */}
        <div className="p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-slate-500">مبيعات نقدي</span>
          <div className="font-mono tabular-nums text-xl font-semibold text-emerald-700 tracking-tight">
            {formatMoney(summary.cashSales, currency)}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="tabular-nums">{summary.counts.cash} عملية</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{cashPct}%</span>
          </div>
        </div>

        {/* InstaPay & Digital */}
        <div className="p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-slate-500">إنستاباي والتحويلات</span>
          <div className="font-mono tabular-nums text-xl font-semibold text-indigo-700 tracking-tight">
            {formatMoney(summary.instapaySales, currency)}
          </div>
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="tabular-nums">
              {summary.counts.instapay} إنستا ({instaPct}%)
            </span>
            {extraDigitalParts.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-600 tabular-nums">{extraDigitalParts.join(" · ")}</span>
              </>
            )}
          </div>
        </div>

        {/* Net Cash (Exact formula: totalSales - instapay - expenses - abdelrahman - abdallah) */}
        <div className="p-4 bg-teal-50/60 flex flex-col justify-between gap-1">
          <span className="text-xs font-semibold text-teal-900">صافي النقدي</span>
          <div
            className={`font-mono tabular-nums text-xl font-bold tracking-tight ${
              summary.netCash < 0 ? "text-rose-700" : "text-teal-800"
            }`}
          >
            {formatMoney(summary.netCash, currency)}
          </div>
          <div className="text-[11px] text-teal-900/80">
            الإجمالي − انستا − المصاريف − عبد الرحمن − عبد الله
          </div>
        </div>
      </div>

      {/* Deductions Row: Expenses, Abdelrahman, Abdallah, Total Deductions */}
      <div className="border-t border-slate-200 bg-slate-50/60 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-x-reverse divide-slate-200">
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-600">مصاريف (يسار)</div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              {summary.counts.expenses} بند
            </div>
          </div>
          <div className="font-mono tabular-nums text-sm font-semibold text-rose-700 whitespace-nowrap">
            {summary.totalExpenses > 0
              ? `− ${formatMoney(summary.totalExpenses, currency)}`
              : formatMoney(0, currency)}
          </div>
        </div>

        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-600">عبد الرحمن</div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              {summary.counts.abdelrahman} بند
            </div>
          </div>
          <div className="font-mono tabular-nums text-sm font-semibold text-amber-800 whitespace-nowrap">
            {summary.abdelrahmanTotal > 0
              ? `− ${formatMoney(summary.abdelrahmanTotal, currency)}`
              : formatMoney(0, currency)}
          </div>
        </div>

        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-600">عبد الله</div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              {summary.counts.abdallah} بند
            </div>
          </div>
          <div className="font-mono tabular-nums text-sm font-semibold text-purple-800 whitespace-nowrap">
            {summary.abdallahTotal > 0
              ? `− ${formatMoney(summary.abdallahTotal, currency)}`
              : formatMoney(0, currency)}
          </div>
        </div>

        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-700">إجمالي الخصومات</div>
            <div className="text-[11px] text-slate-400">مصاريف + عبد الرحمن + عبد الله</div>
          </div>
          <div className="font-mono tabular-nums text-sm font-bold text-slate-900 whitespace-nowrap">
            {summary.totalDeductions > 0
              ? `− ${formatMoney(summary.totalDeductions, currency)}`
              : formatMoney(0, currency)}
          </div>
        </div>
      </div>
    </section>
  );
};
