import React, { useRef, useState } from "react";
import {
  Camera,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  RotateCw,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
  X,
} from "lucide-react";
import { LedgerPageImage } from "../types/ledger";
import { SAMPLE_LEDGER_IMAGE_URL } from "../lib/accounting";

interface LedgerPhotoViewerProps {
  pages: LedgerPageImage[];
  activePageIndex: number;
  onSelectPageIndex: (idx: number) => void;
  isParsing: boolean;
  parsingProgress: { current: number; total: number } | null;
  parseError: string | null;
  additionalNotes: string;
  onAdditionalNotesChange: (val: string) => void;
  onSelectFiles: (files: File[], append: boolean) => void;
  onUseSampleImage: () => void;
  onReparseActivePage: () => void;
  onRemovePage: (pageIndex: number) => void;
  onClearAllPages: () => void;
  onParseQuickText: (text: string) => Promise<void>;
}

export const LedgerPhotoViewer: React.FC<LedgerPhotoViewerProps> = ({
  pages,
  activePageIndex,
  onSelectPageIndex,
  isParsing,
  parsingProgress,
  parseError,
  additionalNotes,
  onAdditionalNotesChange,
  onSelectFiles,
  onUseSampleImage,
  onReparseActivePage,
  onRemovePage,
  onClearAllPages,
  onParseQuickText,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const addMoreInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [showTextModal, setShowTextModal] = useState(false);
  const [quickText, setQuickText] = useState("");

  const activePage = pages[activePageIndex] || pages[0] || null;

  const handleFilesSelected = (
    e: React.ChangeEvent<HTMLInputElement>,
    append: boolean
  ) => {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    const images = fileList.filter((f) => f.type.startsWith("image/"));
    if (images.length > 0) {
      setImageFailed(false);
      setZoom(1);
      setRotation(0);
      onSelectFiles(images, append);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const images = Array.from(e.dataTransfer.files || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (images.length > 0) {
      setImageFailed(false);
      setZoom(1);
      setRotation(0);
      onSelectFiles(images, pages.length > 0);
    }
  };

  const handleSubmitQuickText = async () => {
    if (!quickText.trim()) return;
    await onParseQuickText(quickText);
    setQuickText("");
    setShowTextModal(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
      {/* Panel Header */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 truncate">
            {pages.length > 1
              ? `صفحات دفتر اليومية (${pages.length} صفحات)`
              : "صورة دفتر اليومية"}
          </h2>
          <p className="text-xs text-slate-500 truncate">
            المبيعات من العمود الأوسط فقط · المصاريف من يسار الصفحة
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowTextModal((prev) => !prev)}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            title="لصق يومية مكتوبة كنص"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>لصق نص</span>
          </button>

          {activePage && (
            <button
              type="button"
              onClick={() => addMoreInputRef.current?.click()}
              disabled={isParsing}
              className="px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة صفحة</span>
            </button>
          )}
        </div>
      </div>

      {/* Hidden Inputs (multi-file enabled) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFilesSelected(e, false)}
        className="hidden"
      />
      <input
        ref={addMoreInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFilesSelected(e, true)}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => handleFilesSelected(e, pages.length > 0)}
        className="hidden"
      />

      {/* Quick Text Paste Drawer */}
      {showTextModal && (
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              لصق نص اليومية (مثال: 450، 1200 انستا، 300 عبد الرحمن، 200 عبد الله)
            </span>
            <button
              type="button"
              onClick={() => setShowTextModal(false)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            rows={4}
            placeholder={"450\n1200 انستا\n320\nمصاريف:\n120 فطار\n350 عبد الرحمن\n250 عبد الله"}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowTextModal(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={isParsing || !quickText.trim()}
              onClick={handleSubmitQuickText}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
            >
              {isParsing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>تحليل النص وتفريغه</span>
            </button>
          </div>
        </div>
      )}

      {/* Error Notice */}
      {parseError && (
        <div
          role="alert"
          className="mx-4 mt-3 px-3.5 py-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 leading-relaxed flex flex-wrap items-center justify-between gap-2"
        >
          <div className="min-w-0 flex-1">
            <span className="font-semibold">تعذر إتمام القراءة: </span>
            {parseError}
          </div>
          {activePage && (
            <button
              type="button"
              disabled={isParsing}
              onClick={onReparseActivePage}
              className="px-2.5 py-1 text-[11px] font-semibold text-rose-800 bg-white border border-rose-200 hover:bg-rose-100 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              إعادة المحاولة
            </button>
          )}
        </div>
      )}

      {/* Main Content Area: Empty Dropzone OR Multi-Page Image Preview */}
      {!activePage ? (
        <div className="p-5 flex-1 flex flex-col justify-center">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border border-dashed rounded-xl p-6 text-center transition-colors ${
              isDragging
                ? "border-teal-600 bg-teal-50/50"
                : "border-slate-300 bg-slate-50/70 hover:border-slate-400"
            }`}
          >
            <div className="w-11 h-11 mx-auto mb-3 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-teal-700">
              <Upload className="w-5 h-5" />
            </div>

            <h3 className="text-sm font-bold text-slate-900 mb-1">
              ارفع صورة أو عدة صفحات من الدفتر دفعة واحدة
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed mb-5">
              يقرأ المبيعات من العمود الأوسط فقط، والمصاريف من يسار الصفحة، ويفصل عبد الرحمن وعبد الله تلقائياً.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={isParsing}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <ImageIcon className="w-4 h-4" />
                <span>اختيار صور (صفحة أو أكثر)</span>
              </button>

              <button
                type="button"
                disabled={isParsing}
                onClick={() => cameraInputRef.current?.click()}
                className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
                <span>تصوير بالكاميرا</span>
              </button>
            </div>
          </div>

          {/* Try Sample Notebook Button */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-14 rounded-md overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                <img
                  src={SAMPLE_LEDGER_IMAGE_URL}
                  alt="نموذج دفتر يومية مبيعات بخط اليد"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-xs text-slate-600 min-w-0">
                <div className="font-semibold text-slate-800">جرّب على دفتر حقيقي بخط اليد</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  لاختبار القراءة والفرز فوراً
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={isParsing}
              onClick={onUseSampleImage}
              className="px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 disabled:opacity-50"
            >
              {isParsing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>تجربة الآن</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col flex-1">
          {/* Page Switcher Strip (shown when 1+ pages exist) */}
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
            {pages.map((page, idx) => {
              const isSelected = idx === activePageIndex;
              return (
                <div
                  key={page.id}
                  className={`flex items-center gap-1.5 pr-1.5 pl-1 py-1 rounded-lg border text-xs shrink-0 transition-colors ${
                    isSelected
                      ? "bg-white border-teal-700 text-teal-900 font-semibold"
                      : "bg-slate-100 border-transparent text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setImageFailed(false);
                      setZoom(1);
                      setRotation(0);
                      onSelectPageIndex(idx);
                    }}
                    className="flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <img
                      src={page.previewUrl}
                      alt={`صفحة ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-6 h-7 object-cover rounded-xs border border-slate-200"
                    />
                    <span className="tabular-nums">صفحة {idx + 1}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isParsing}
                    onClick={() => onRemovePage(idx)}
                    className="p-0.5 text-slate-400 hover:text-rose-700 rounded disabled:opacity-40"
                    title={`حذف صفحة ${idx + 1}`}
                    aria-label={`حذف صفحة ${idx + 1}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              disabled={isParsing}
              onClick={() => addMoreInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 hover:border-teal-600 text-xs font-medium text-slate-600 hover:text-teal-800 bg-white flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>صفحة أخرى</span>
            </button>
          </div>

          {/* Image Controls Bar */}
          <div className="px-3 py-2 bg-white border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.25).toFixed(2))))}
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                title="تكبير"
                aria-label="تكبير الصورة"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono tabular-nums text-slate-600 min-w-[3rem] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                title="تصغير"
                aria-label="تصغير الصورة"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                title="تدوير 90 درجة"
                aria-label="تدوير الصورة"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isParsing}
                onClick={onReparseActivePage}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isParsing ? "animate-spin" : ""}`} />
                <span>إعادة قراءة صفحة {activePageIndex + 1}</span>
              </button>
              {pages.length > 1 && (
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={onClearAllPages}
                  className="p-1.5 text-slate-400 hover:text-rose-700 rounded-md transition-colors"
                  title="إزالة كل الصفحات"
                  aria-label="إزالة كل الصفحات"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Image Viewport */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className="relative bg-slate-100/80 overflow-auto max-h-[500px] min-h-[320px] flex items-center justify-center p-4"
          >
            {imageFailed ? (
              <div className="w-full py-12 px-6 text-center bg-slate-50 border border-slate-200 rounded-lg">
                <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-medium text-slate-700">تعذر عرض معاينة الصورة</p>
                <button
                  type="button"
                  onClick={() => addMoreInputRef.current?.click()}
                  className="mt-3 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 rounded-md"
                >
                  اختر صورة أخرى
                </button>
              </div>
            ) : (
              <img
                src={activePage.previewUrl}
                alt={`صفحة ${activePageIndex + 1} من دفتر اليومية`}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transformOrigin: "center center",
                }}
                className="max-w-full max-h-[460px] object-contain rounded-lg border border-slate-200 bg-white transition-transform duration-200"
              />
            )}

            {/* Loading Overlay during Gemini OCR */}
            {isParsing && (
              <div className="absolute inset-0 bg-white/85 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center z-10">
                <Loader2 className="w-8 h-8 text-teal-700 animate-spin mb-3" />
                <p className="text-sm font-bold text-slate-900">
                  {parsingProgress && parsingProgress.total > 1
                    ? `جاري قراءة صفحة ${parsingProgress.current} من ${parsingProgress.total}...`
                    : "جاري قراءة الصفحة وفرز الأرقام..."}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  المبيعات من وسط الصفحة · المصاريف من اليسار · عبد الرحمن وعبد الله منفصلين
                </p>
              </div>
            )}
          </div>

          {/* Optional Hint for Re-reading */}
          <div className="p-3 border-t border-slate-200 bg-slate-50/70">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              ملاحظة اختيارية قبل إعادة قراءة الصفحة الحالية
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={additionalNotes}
                onChange={(e) => onAdditionalNotesChange(e.target.value)}
                placeholder='مثال: تجاهل أول سطرين أو "ع.ر" يعني عبد الرحمن...'
                className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
              />
              <button
                type="button"
                disabled={isParsing}
                onClick={onReparseActivePage}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                تطبيق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
