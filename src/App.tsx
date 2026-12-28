import React, { useEffect, useMemo, useState } from "react";
import {
  Archive,
  BarChart3,
  BookOpen,
  Check,
  Copy,
  Download,
  FilePlus2,
  Menu,
  Printer,
  Save,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  ActiveTab,
  ClassificationRule,
  LedgerEntry,
  LedgerPageImage,
  LedgerRecord,
  ShopSettings,
} from "./types/ledger";
import {
  buildWhatsAppReport,
  calculateSummary,
  DEFAULT_RULES,
  DEFAULT_SETTINGS,
  exportSingleLedgerCsv,
  INITIAL_ARCHIVE_RECORDS,
  SAMPLE_LEDGER_IMAGE_URL,
  todayIsoDate,
} from "./lib/accounting";
import {
  compressImageToDataUrl,
  parseLedgerImage,
  parseLedgerText,
} from "./lib/api";
import { SummaryStrip } from "./components/SummaryStrip";
import { LedgerPhotoViewer } from "./components/LedgerPhotoViewer";
import { LedgerTable } from "./components/LedgerTable";
import { ArchiveView } from "./components/ArchiveView";
import { ReportsView } from "./components/ReportsView";
import { RulesSettingsView } from "./components/RulesSettingsView";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { OfflineBanner } from "./components/OfflineBanner";

const STORAGE_KEYS = {
  records: "yawmiya_records_v2",
  rules: "yawmiya_rules_v2",
  settings: "yawmiya_settings_v2",
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("workspace");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Persisted State
  const [records, setRecords] = useState<LedgerRecord[]>(() =>
    loadFromStorage<LedgerRecord[]>(STORAGE_KEYS.records, INITIAL_ARCHIVE_RECORDS)
  );
  const [rules, setRules] = useState<ClassificationRule[]>(() =>
    loadFromStorage<ClassificationRule[]>(STORAGE_KEYS.rules, DEFAULT_RULES)
  );
  const [settings, setSettings] = useState<ShopSettings>(() =>
    loadFromStorage<ShopSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );

  // Active Draft Ledger Workspace State
  const [draftId, setDraftId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("يومية اليوم");
  const [date, setDate] = useState<string>(() => todayIsoDate());
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [openingCash, setOpeningCash] = useState<number>(() => settings.openingCashDefault);
  const [actualDrawerCash, setActualDrawerCash] = useState<number | null>(null);
  const [notes, setNotes] = useState<string>("");

  // Multi-Page Image & OCR State
  const [pages, setPages] = useState<LedgerPageImage[]>([]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [additionalNotes, setAdditionalNotes] = useState<string>("");
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parsingProgress, setParsingProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  // Toast Notification
  const [toast, setToast] = useState<string | null>(null);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records));
    } catch {
      // Ignore quota errors
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.rules, JSON.stringify(rules));
    } catch {
      // Ignore
    }
  }, [rules]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }, [settings]);

  const summary = useMemo(
    () => calculateSummary(entries, openingCash, actualDrawerCash),
    [entries, openingCash, actualDrawerCash]
  );

  // Check if another saved ledger exists for the currently chosen date
  const matchingRecordForDate = useMemo(() => {
    return records.find((r) => r.date === date && r.id !== draftId) || null;
  }, [records, date, draftId]);

  const handleSelectFiles = async (files: File[], append: boolean) => {
    setParseError(null);
    setIsParsing(true);

    const startNumber = append ? pages.length + 1 : 1;
    const newPages: LedgerPageImage[] = [];

    try {
      // Compress all images first so previews appear immediately
      for (let i = 0; i < files.length; i++) {
        const compressed = await compressImageToDataUrl(files[i]);
        newPages.push({
          id: `page-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: files[i].name || `صفحة ${startNumber + i}`,
          previewUrl: compressed.dataUrl,
          dataUrl: compressed.dataUrl,
          mimeType: compressed.mimeType,
        });
      }

      if (append) {
        setPages((prev) => [...prev, ...newPages]);
        setActivePageIndex(pages.length);
      } else {
        setPages(newPages);
        setActivePageIndex(0);
        setEntries([]);
      }

      // Sequentially parse each uploaded page so progress is clear and rate limits stay safe
      let totalAdded = 0;
      const errors: string[] = [];

      for (let i = 0; i < newPages.length; i++) {
        const pageNumber = startNumber + i;
        setParsingProgress({ current: i + 1, total: newPages.length });
        setActivePageIndex(append ? pages.length + i : i);

        try {
          const result = await parseLedgerImage({
            imageBase64: newPages[i].dataUrl || newPages[i].previewUrl,
            mimeType: newPages[i].mimeType,
            rules,
            additionalNotes,
            pageNumber,
          });

          if (!append && i === 0) {
            if (result.ledgerTitle) setTitle(result.ledgerTitle);
            if (result.detectedDate) setDate(result.detectedDate);
          }

          setEntries((prev) => [...prev, ...result.entries]);
          totalAdded += result.entries.length;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "تعذر قراءة الصفحة";
          errors.push(`صفحة ${pageNumber}: ${msg}`);
        }
      }

      if (errors.length > 0) {
        setParseError(errors.join(" | "));
      }
      if (totalAdded > 0) {
        notify(
          newPages.length > 1
            ? `تمت قراءة ${newPages.length} صفحات واستخراج ${totalAdded} بند بنجاح`
            : `تمت قراءة ${totalAdded} بند من الصفحة بنجاح`
        );
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "تعذر تجهيز الصور المختارة.");
    } finally {
      setIsParsing(false);
      setParsingProgress(null);
    }
  };

  const handleUseSampleImage = async () => {
    setParseError(null);
    setIsParsing(true);
    setParsingProgress({ current: 1, total: 1 });
    try {
      const res = await fetch(SAMPLE_LEDGER_IMAGE_URL);
      if (!res.ok) {
        throw new Error("تعذر تحميل صورة الدفتر النموذجية.");
      }
      const blob = await res.blob();
      const compressed = await compressImageToDataUrl(blob);
      const samplePage: LedgerPageImage = {
        id: `sample-${Date.now()}`,
        name: "دفتر نموذجي",
        previewUrl: SAMPLE_LEDGER_IMAGE_URL,
        dataUrl: compressed.dataUrl,
        mimeType: compressed.mimeType,
      };
      setPages([samplePage]);
      setActivePageIndex(0);

      const result = await parseLedgerImage({
        imageBase64: compressed.dataUrl,
        mimeType: compressed.mimeType,
        rules,
        additionalNotes,
        pageNumber: 1,
      });

      if (result.ledgerTitle) setTitle(result.ledgerTitle);
      if (result.detectedDate) setDate(result.detectedDate);
      setEntries(result.entries);
      notify(`تمت قراءة ${result.entries.length} بند من الدفتر النموذجي بنجاح`);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "تعذر تحميل الصورة النموذجية.");
    } finally {
      setIsParsing(false);
      setParsingProgress(null);
    }
  };

  const handleReparseActivePage = async () => {
    const targetPage = pages[activePageIndex];
    if (!targetPage) return;

    const targetPageNumber = activePageIndex + 1;
    setIsParsing(true);
    setParsingProgress({ current: 1, total: 1 });
    setParseError(null);

    try {
      let dataUrl = targetPage.dataUrl;
      let mimeType = targetPage.mimeType;

      if (!dataUrl && targetPage.previewUrl === SAMPLE_LEDGER_IMAGE_URL) {
        const res = await fetch(SAMPLE_LEDGER_IMAGE_URL);
        const blob = await res.blob();
        const compressed = await compressImageToDataUrl(blob);
        dataUrl = compressed.dataUrl;
        mimeType = compressed.mimeType;
      }

      if (!dataUrl) {
        throw new Error("يرجى إعادة رفع هذه الصفحة لقراءتها مرة أخرى.");
      }

      const result = await parseLedgerImage({
        imageBase64: dataUrl,
        mimeType,
        rules,
        additionalNotes,
        pageNumber: targetPageNumber,
      });

      setEntries((prev) => [
        ...prev.filter((e) => (e.pageNumber || 1) !== targetPageNumber),
        ...result.entries,
      ]);
      notify(`تمت إعادة قراءة صفحة ${targetPageNumber} (${result.entries.length} بند)`);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "تعذر إعادة قراءة الصفحة.");
    } finally {
      setIsParsing(false);
      setParsingProgress(null);
    }
  };

  const handleRemovePage = (pageIndex: number) => {
    const removedNumber = pageIndex + 1;
    setPages((prev) => prev.filter((_, i) => i !== pageIndex));
    setEntries((prev) =>
      prev
        .filter((e) => (e.pageNumber || 1) !== removedNumber)
        .map((e) => {
          const p = e.pageNumber || 1;
          return p > removedNumber ? { ...e, pageNumber: p - 1 } : e;
        })
    );
    setActivePageIndex((prev) => Math.max(0, prev >= pageIndex ? prev - 1 : prev));
  };

  const handleClearAllPages = () => {
    setPages([]);
    setActivePageIndex(0);
    setParseError(null);
  };

  const handleParseQuickText = async (text: string) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const result = await parseLedgerText({ text, rules });
      if (result.ledgerTitle) setTitle(result.ledgerTitle);
      setEntries((prev) => [...prev, ...result.entries]);
      notify(`تم تفريغ ${result.entries.length} بند من النص`);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "تعذر تحليل النص.");
    } finally {
      setIsParsing(false);
    }
  };

  // Entry CRUD
  const handleUpdateEntry = (id: string, patch: Partial<LedgerEntry>) => {
    setEntries((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddEntry = (entry: Omit<LedgerEntry, "id">) => {
    const newItem: LedgerEntry = {
      ...entry,
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setEntries((prev) => [...prev, newItem]);
  };

  // Save current workspace ledger to archive
  const handleSaveLedger = () => {
    if (entries.length === 0) {
      notify("أضف رقماً واحداً على الأقل قبل حفظ اليومية");
      return;
    }

    const recordId = draftId || `ledger-${Date.now()}`;
    const pageCount = Math.max(
      pages.length,
      ...entries.map((e) => e.pageNumber || 1),
      1
    );

    const newRecord: LedgerRecord = {
      id: recordId,
      title: title.trim() || `يومية ${date}`,
      date: date || todayIsoDate(),
      createdAt: new Date().toISOString(),
      entries,
      notes,
      openingCash,
      actualDrawerCash,
      pageCount,
      imagePreviewUrl: pages.some((p) => p.previewUrl === SAMPLE_LEDGER_IMAGE_URL)
        ? SAMPLE_LEDGER_IMAGE_URL
        : undefined,
    };

    setRecords((prev) => {
      const exists = prev.some((r) => r.id === recordId);
      if (exists) {
        return prev.map((r) => (r.id === recordId ? newRecord : r));
      }
      return [newRecord, ...prev];
    });
    setDraftId(recordId);
    notify("تم حفظ اليومية في سجل المحل بنجاح");
  };

  const handleStartNewDay = () => {
    setDraftId(null);
    setTitle("يومية جديدة");
    setDate(todayIsoDate());
    setEntries([]);
    setOpeningCash(settings.openingCashDefault);
    setActualDrawerCash(null);
    setNotes("");
    setPages([]);
    setActivePageIndex(0);
    setParseError(null);
    setActiveTab("workspace");
    setMobileNavOpen(false);
  };

  const handleOpenArchivedRecord = (record: LedgerRecord) => {
    setDraftId(record.id);
    setTitle(record.title);
    setDate(record.date);
    setEntries(record.entries);
    setOpeningCash(record.openingCash);
    setActualDrawerCash(record.actualDrawerCash);
    setNotes(record.notes);
    setPages(
      record.imagePreviewUrl
        ? [
            {
              id: `arch-img-${record.id}`,
              name: "صفحة 1",
              previewUrl: record.imagePreviewUrl,
              mimeType: "image/jpeg",
            },
          ]
        : []
    );
    setActivePageIndex(0);
    setParseError(null);
    setActiveTab("workspace");
    notify(`تم فتح "${record.title}" (${record.date})`);
  };

  const handleDeleteArchivedRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (draftId === id) {
      setDraftId(null);
    }
    notify("تم حذف اليومية من السجل");
  };

  const handleCopyWhatsApp = async () => {
    const report = buildWhatsAppReport(
      { title, date, openingCash, actualDrawerCash, entries, notes },
      summary,
      settings
    );
    try {
      await navigator.clipboard.writeText(report);
      setCopiedWhatsApp(true);
      notify("تم نسخ ملخص تصفية اليومية جاهز لواتساب");
      setTimeout(() => setCopiedWhatsApp(false), 2000);
    } catch {
      notify("تعذر الوصول للحافظة تلقائياً");
    }
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    count?: number;
  }> = [
    { id: "workspace", label: "يومية المبيعات", icon: BookOpen },
    { id: "archive", label: "سجل اليوميات", icon: Archive, count: records.length },
    { id: "reports", label: "التقارير والملخص", icon: BarChart3 },
    { id: "rules", label: "قواعد التصنيف", icon: SlidersHorizontal },
  ];

  const pageMeta: Record<ActiveTab, string> = {
    workspace: "يومية المبيعات",
    archive: "سجل اليوميات",
    reports: "التقارير والملخص",
    rules: "قواعد التصنيف والإعدادات",
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden no-print"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Right Sidebar Navigation (RTL Start) */}
      <aside
        className={`fixed lg:sticky top-0 right-0 z-40 h-screen w-64 bg-white border-l border-slate-200 flex flex-col shrink-0 transition-transform duration-200 no-print ${
          mobileNavOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setActiveTab("workspace");
              setMobileNavOpen(false);
            }}
            className="text-xl font-extrabold font-display tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            يومية
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="p-1.5 text-slate-500 hover:text-slate-900 lg:hidden"
            aria-label="إغلاق القائمة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="التنقل الرئيسي">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between transition-colors whitespace-nowrap ${
                  active
                    ? "bg-teal-50 text-teal-900 font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? "text-teal-700" : "text-slate-400"}`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === "number" && (
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <div className="font-semibold text-slate-800 truncate">{settings.shopName}</div>
            <div className="text-slate-500 mt-0.5">
              العملة: {settings.currency} · حفظ محلي تلقائي
            </div>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleStartNewDay}
              className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>بدء يومية جديدة</span>
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="p-2 -mr-2 text-slate-600 hover:text-slate-900 lg:hidden"
              aria-label="فتح القائمة"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline truncate">{settings.shopName}</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-bold text-slate-900 truncate">
                {pageMeta[activeTab]}
              </h1>
            </div>
          </div>

          {activeTab === "workspace" && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={entries.length === 0}
                onClick={handleCopyWhatsApp}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-40"
              >
                {copiedWhatsApp ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">ملخص واتساب</span>
              </button>

              <button
                type="button"
                disabled={entries.length === 0}
                onClick={handleSaveLedger}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-40"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{draftId ? "تحديث اليومية" : "حفظ اليومية"}</span>
              </button>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto space-y-5">
          {activeTab === "workspace" && (
            <>
              {/* Workspace Identity Bar: Editable Day Title, Date Picker + Jump to Existing Day */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    aria-label="عنوان اليومية"
                    className="font-display text-lg font-bold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:bg-white focus:border-teal-700 rounded-lg px-2.5 py-1 focus:outline-none w-48 sm:w-56"
                  />
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    aria-label="تاريخ اليومية"
                    dir="ltr"
                    className="text-xs font-mono tabular-nums text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-teal-700"
                  />
                  {draftId && (
                    <span className="text-xs text-slate-500">محفوظة</span>
                  )}
                  {matchingRecordForDate && (
                    <button
                      type="button"
                      onClick={() => handleOpenArchivedRecord(matchingRecordForDate)}
                      className="text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg px-2.5 py-1 transition-colors whitespace-nowrap"
                    >
                      فتح يومية {matchingRecordForDate.date} المحفوظة
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 no-print">
                  <button
                    type="button"
                    disabled={entries.length === 0}
                    onClick={() => {
                      exportSingleLedgerCsv({ title, date, openingCash, entries }, summary, settings);
                      notify("تم تحميل ملف Excel (CSV) لليومية");
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تصدير CSV</span>
                  </button>
                  <button
                    type="button"
                    disabled={entries.length === 0}
                    onClick={() => window.print()}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة</span>
                  </button>
                </div>
              </div>

              {/* Top Accounting Settlement Strip */}
              <SummaryStrip summary={summary} currency={settings.currency} />

              {/* Main 2-Column Split: Clean Table + Multi-Page Photo Viewer */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-7 2xl:col-span-8 min-w-0 order-2 xl:order-1">
                  <LedgerTable
                    entries={entries}
                    summary={summary}
                    currency={settings.currency}
                    isParsing={isParsing}
                    pageCount={pages.length}
                    openingCash={openingCash}
                    actualDrawerCash={actualDrawerCash}
                    notes={notes}
                    onUpdateEntry={handleUpdateEntry}
                    onDeleteEntry={handleDeleteEntry}
                    onAddEntry={handleAddEntry}
                    onOpeningCashChange={setOpeningCash}
                    onActualDrawerCashChange={setActualDrawerCash}
                    onNotesChange={setNotes}
                    onTriggerUpload={handleUseSampleImage}
                  />
                </div>

                <div className="xl:col-span-5 2xl:col-span-4 min-w-0 order-1 xl:order-2 xl:sticky xl:top-20 no-print">
                  <LedgerPhotoViewer
                    pages={pages}
                    activePageIndex={activePageIndex}
                    onSelectPageIndex={setActivePageIndex}
                    isParsing={isParsing}
                    parsingProgress={parsingProgress}
                    parseError={parseError}
                    additionalNotes={additionalNotes}
                    onAdditionalNotesChange={setAdditionalNotes}
                    onSelectFiles={handleSelectFiles}
                    onUseSampleImage={handleUseSampleImage}
                    onReparseActivePage={handleReparseActivePage}
                    onRemovePage={handleRemovePage}
                    onClearAllPages={handleClearAllPages}
                    onParseQuickText={handleParseQuickText}
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === "archive" && (
            <ArchiveView
              records={records}
              settings={settings}
              onOpenRecord={handleOpenArchivedRecord}
              onDeleteRecord={handleDeleteArchivedRecord}
              onStartNewDay={handleStartNewDay}
              onNotify={notify}
            />
          )}

          {activeTab === "reports" && (
            <ReportsView
              records={records}
              settings={settings}
              onStartNewDay={handleStartNewDay}
            />
          )}

          {activeTab === "rules" && (
            <RulesSettingsView
              rules={rules}
              settings={settings}
              onUpdateRules={setRules}
              onUpdateSettings={setSettings}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <OfflineBanner />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg flex items-center gap-2 no-print"
        >
          <Check className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
