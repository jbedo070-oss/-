import React, { useState } from "react";
import { Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-full px-3.5 py-2 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>تثبيت على الموبايل</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تثبيت برنامج يومية على الهاتف"
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 no-print"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  تشغيل «يومية» كتطبيق على موبايلك
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  يُثبّت بأيقونة مستقلة ويفتح بملء الشاشة بدون متصفح
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs text-slate-700 leading-relaxed list-decimal pr-4">
                <li>افتح البرنامج في متصفح Safari على الآيفون.</li>
                <li>اضغط على زر المشاركة (Share) أسفل الشاشة.</li>
                <li>اختر <strong>إضافة إلى الشاشة الرئيسية</strong> ثم اضغط إضافة.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs text-slate-700 leading-relaxed list-decimal pr-4">
                <li>
                  افتح رابط البرنامج المباشر في متصفح <strong>Chrome</strong> على {isAndroid ? "جهازك" : "موبايل الأندرويد"}.
                </li>
                <li>اضغط على القائمة (⋮) في أعلى المتصفح.</li>
                <li>
                  اختر <strong>تثبيت التطبيق</strong> أو <strong>الإضافة إلى الشاشة الرئيسية</strong>.
                </li>
                <li>سيظهر البرنامج بأيقونته بين تطبيقاتك ويفتح كأي برنامج APK مع الكاميرا والمعرض.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};
