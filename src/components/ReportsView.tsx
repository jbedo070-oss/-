import React, { useMemo, useState } from "react";
import { LedgerRecord, ShopSettings } from "../types/ledger";
import { calculateSummary, formatMoney, formatNumber } from "../lib/accounting";

interface ReportsViewProps {
  records: LedgerRecord[];
  settings: ShopSettings;
  onStartNewDay: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  records,
  settings,
  onStartNewDay,
}) => {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const reportData = useMemo(() => {
    const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
    const daily = sorted.map((rec) => ({
      rec,
      summary: calculateSummary(rec.entries, rec.openingCash, rec.actualDrawerCash),
    }));

    let totalSales = 0;
    let cashSales = 0;
    let instapaySales = 0;
    let walletSales = 0;
    let visaSales = 0;
    let creditSales = 0;
    let totalExpenses = 0;
    let abdelrahmanTotal = 0;
    let abdallahTotal = 0;
    let totalDeductions = 0;
    let netTotal = 0;

    for (const { summary } of daily) {
      totalSales += summary.totalSales;
      cashSales += summary.cashSales;
      instapaySales += summary.instapaySales;
      walletSales += summary.walletSales;
      visaSales += summary.visaSales;
      creditSales += summary.creditSales;
      totalExpenses += summary.totalExpenses;
      abdelrahmanTotal += summary.abdelrahmanTotal;
      abdallahTotal += summary.abdallahTotal;
      totalDeductions += summary.totalDeductions;
      netTotal += summary.netTotal;
    }

    const maxDailySales = Math.max(
      100,
      ...daily.map((d) => Math.max(d.summary.totalSales, d.summary.totalDeductions))
    );

    const avgDailyNet = daily.length > 0 ? netTotal / daily.length : 0;

    return {
      daily,
      totalSales,
      cashSales,
      instapaySales,
      walletSales,
      visaSales,
      creditSales,
      totalExpenses,
      abdelrahmanTotal,
      abdallahTotal,
      totalDeductions,
      netTotal,
      avgDailyNet,
      maxDailySales,
    };
  }, [records]);

  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center">
        <h2 className="text-base font-bold text-slate-900 mb-1">لا توجد بيانات كافية للتقارير</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto mb-5">
          احفظ يومية واحدة على الأقل لتظهر لك رسوم مقارنة المبيعات النقدية وإنستاباي والمصاريف تلقائياً.
        </p>
        <button
          type="button"
          onClick={onStartNewDay}
          className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
        >
          تسجيل يومية جديدة
        </button>
      </div>
    );
  }

  const c = settings.currency;
  const paymentBreakdown = [
    {
      label: "نقدي (الدرج)",
      amount: reportData.cashSales,
      barColor: "bg-emerald-600",
      textColor: "text-emerald-700",
    },
    {
      label: "إنستاباي",
      amount: reportData.instapaySales,
      barColor: "bg-indigo-600",
      textColor: "text-indigo-700",
    },
    {
      label: "فودافون كاش والمحافظ",
      amount: reportData.walletSales,
      barColor: "bg-amber-600",
      textColor: "text-amber-700",
    },
    {
      label: "فيزا / كارت",
      amount: reportData.visaSales,
      barColor: "bg-sky-600",
      textColor: "text-sky-700",
    },
    {
      label: "آجل (على الحساب)",
      amount: reportData.creditSales,
      barColor: "bg-slate-400",
      textColor: "text-slate-600",
    },
  ];

  const activeDay =
    reportData.daily.find((d) => d.rec.date === hoveredDate) ||
    reportData.daily[reportData.daily.length - 1];

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200">
          <div className="p-5">
            <span className="text-xs text-slate-500 block mb-1">إجمالي مبيعات الفترة</span>
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900">
              {formatMoney(reportData.totalSales, c)}
            </div>
            <span className="text-xs text-slate-500 mt-1 block">
              عبر {reportData.daily.length} أيام محفوظة
            </span>
          </div>

          <div className="p-5">
            <span className="text-xs text-slate-500 block mb-1">نسبة التحصيل الإلكتروني (إنستا + محافظ)</span>
            <div className="font-mono tabular-nums text-2xl font-bold text-indigo-700">
              {reportData.totalSales > 0
                ? `${Math.round(
                    ((reportData.instapaySales + reportData.walletSales + reportData.visaSales) /
                      reportData.totalSales) *
                      100
                  )}%`
                : "0%"}
            </div>
            <span className="text-xs text-slate-500 mt-1 block font-mono tabular-nums">
              {formatMoney(
                reportData.instapaySales + reportData.walletSales + reportData.visaSales,
                c
              )}
            </span>
          </div>

          <div className="p-5">
            <span className="text-xs text-slate-500 block mb-1">
              إجمالي الخصومات (مصاريف + عبد الرحمن + عبد الله)
            </span>
            <div className="font-mono tabular-nums text-2xl font-bold text-rose-700">
              {formatMoney(reportData.totalDeductions, c)}
            </div>
            <span className="text-xs text-slate-500 mt-1 block tabular-nums">
              {reportData.totalSales > 0
                ? `${Math.round((reportData.totalDeductions / reportData.totalSales) * 100)}% من المبيعات`
                : "—"}
            </span>
          </div>

          <div className="p-5 bg-teal-50/60">
            <span className="text-xs font-semibold text-teal-900 block mb-1">
              صافي الفترة (متوسط يومي)
            </span>
            <div className="font-mono tabular-nums text-2xl font-bold text-teal-800">
              {formatMoney(reportData.netTotal, c)}
            </div>
            <span className="text-xs text-teal-900/80 mt-1 block font-mono tabular-nums">
              متوسط {formatMoney(reportData.avgDailyNet, c)} / يوم
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Daily Sales vs Deductions Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">حركة المبيعات والخصومات اليومية</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                مرّر المؤشر على أي يوم لمراجعة تفصيل النقدي وإنستاباي والخصومات
              </p>
            </div>

            {activeDay && (
              <div className="text-xs text-left bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <div className="font-semibold text-slate-900">
                  {activeDay.rec.title} ·{" "}
                  <span className="font-mono tabular-nums text-slate-500">{activeDay.rec.date}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-1 font-mono tabular-nums">
                  <span className="text-emerald-700">
                    نقدي {formatNumber(activeDay.summary.cashSales)}
                  </span>
                  <span className="text-indigo-700">
                    إنستا {formatNumber(activeDay.summary.instapaySales)}
                  </span>
                  <span className="text-rose-700">
                    خصومات {formatNumber(activeDay.summary.totalDeductions)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="h-60 flex items-end gap-3 pt-4 pb-2 border-b border-slate-200 overflow-x-auto">
            {reportData.daily.map(({ rec, summary }) => {
              const cashH = Math.round((summary.cashSales / reportData.maxDailySales) * 180);
              const digitalH = Math.round(
                ((summary.instapaySales + summary.walletSales + summary.visaSales + summary.creditSales) /
                  reportData.maxDailySales) *
                  180
              );
              const dedH = Math.round((summary.totalDeductions / reportData.maxDailySales) * 180);
              const isSelected = activeDay?.rec.date === rec.date;

              return (
                <button
                  key={rec.id}
                  type="button"
                  onMouseEnter={() => setHoveredDate(rec.date)}
                  onFocus={() => setHoveredDate(rec.date)}
                  onClick={() => setHoveredDate(rec.date)}
                  className={`flex-1 min-w-[68px] flex flex-col items-center justify-end gap-2 px-2 py-2 rounded-lg transition-colors ${
                    isSelected ? "bg-slate-50" : "hover:bg-slate-50/70"
                  }`}
                >
                  <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-700">
                    {formatNumber(summary.netTotal)}
                  </span>
                  <div className="w-full flex items-end justify-center gap-1.5 h-[185px]">
                    <div className="w-6 flex flex-col justify-end rounded-t overflow-hidden bg-slate-100">
                      <div
                        style={{ height: `${Math.max(digitalH, summary.totalDigitalSales > 0 ? 4 : 0)}px` }}
                        className="w-full bg-indigo-600 transition-all"
                      />
                      <div
                        style={{ height: `${Math.max(cashH, summary.cashSales > 0 ? 4 : 0)}px` }}
                        className="w-full bg-emerald-600 transition-all"
                      />
                    </div>
                    <div
                      style={{ height: `${Math.max(dedH, summary.totalDeductions > 0 ? 4 : 0)}px` }}
                      className="w-3 bg-rose-500 rounded-t transition-all"
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-medium text-slate-800 truncate max-w-[80px]">
                      {rec.title.replace("يومية ", "")}
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-400">
                      {rec.date.slice(5)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-3 text-xs text-slate-600">
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-emerald-600 inline-block" />
              <span>مبيعات نقدي</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-indigo-600 inline-block" />
              <span>إنستاباي وتحويلات</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-rose-500 inline-block" />
              <span>المصاريف وعبد الرحمن وعبد الله</span>
            </span>
          </div>
        </div>

        {/* Right Side: Payment Split & Deductions Breakdown */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 flex flex-col">
          <div className="p-5 space-y-3.5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">توزيع المبيعات حسب طريقة الدفع</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                إجمالي التحصيل النقدي مقابل التحويلات الإلكترونية
              </p>
            </div>

            <div className="space-y-3">
              {paymentBreakdown.map((item) => {
                const pct =
                  reportData.totalSales > 0
                    ? Math.round((item.amount / reportData.totalSales) * 100)
                    : 0;
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{item.label}</span>
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        <span className={`font-semibold ${item.textColor}`}>
                          {formatMoney(item.amount, c)}
                        </span>
                        <span className="text-slate-400 w-9 text-left">{pct}%</span>
                      </div>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-xs overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full ${item.barColor} transition-all`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Deductions Breakdown: Expenses / Abdelrahman / Abdallah */}
          <div className="p-5 flex-1 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">تفصيل الخصومات خلال الفترة</h3>
            <div className="divide-y divide-slate-100">
              <div className="py-2.5 flex items-center justify-between text-xs gap-3">
                <span className="text-slate-700 font-medium">مصاريف المحل (يسار الصفحة)</span>
                <span className="font-mono tabular-nums font-semibold text-rose-700 shrink-0">
                  {formatMoney(reportData.totalExpenses, c)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-xs gap-3">
                <span className="text-slate-700 font-medium">عبد الرحمن</span>
                <span className="font-mono tabular-nums font-semibold text-amber-800 shrink-0">
                  {formatMoney(reportData.abdelrahmanTotal, c)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-xs gap-3">
                <span className="text-slate-700 font-medium">عبد الله</span>
                <span className="font-mono tabular-nums font-semibold text-purple-800 shrink-0">
                  {formatMoney(reportData.abdallahTotal, c)}
                </span>
              </div>
              <div className="pt-3 flex items-center justify-between text-xs font-bold gap-3">
                <span className="text-slate-900">إجمالي الخصومات</span>
                <span className="font-mono tabular-nums text-slate-900 shrink-0">
                  {formatMoney(reportData.totalDeductions, c)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
