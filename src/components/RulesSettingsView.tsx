import React, { useState } from "react";
import { Plus, RotateCcw, X } from "lucide-react";
import { ClassificationRule, ShopSettings } from "../types/ledger";
import { DEFAULT_RULES } from "../lib/accounting";

interface RulesSettingsViewProps {
  rules: ClassificationRule[];
  settings: ShopSettings;
  onUpdateRules: (rules: ClassificationRule[]) => void;
  onUpdateSettings: (settings: ShopSettings) => void;
  onNotify: (msg: string) => void;
}

export const RulesSettingsView: React.FC<RulesSettingsViewProps> = ({
  rules,
  settings,
  onUpdateRules,
  onUpdateSettings,
  onNotify,
}) => {
  const [keywordInputs, setKeywordInputs] = useState<Record<string, string>>({});

  const handleAddKeyword = (ruleId: string) => {
    const raw = (keywordInputs[ruleId] || "").trim();
    if (!raw) return;

    const updated = rules.map((rule) => {
      if (rule.id !== ruleId) return rule;
      if (rule.keywords.includes(raw)) return rule;
      return { ...rule, keywords: [...rule.keywords, raw] };
    });

    onUpdateRules(updated);
    setKeywordInputs((prev) => ({ ...prev, [ruleId]: "" }));
    onNotify(`تمت إضافة الاختصار "${raw}" لقواعد قراءة الدفتر`);
  };

  const handleRemoveKeyword = (ruleId: string, keyword: string) => {
    const updated = rules.map((rule) => {
      if (rule.id !== ruleId) return rule;
      return { ...rule, keywords: rule.keywords.filter((k) => k !== keyword) };
    });
    onUpdateRules(updated);
  };

  const handleResetRules = () => {
    onUpdateRules(DEFAULT_RULES);
    onNotify("تمت استعادة قواعد التصنيف الافتراضية");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Shop Info Settings */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">إعدادات المحل والدرج الافتراضي</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تظهر هذه البيانات في ملخص واتساب وتقارير التصدير والطباعة
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">اسم المحل</label>
            <input
              type="text"
              value={settings.shopName}
              onChange={(e) => onUpdateSettings({ ...settings, shopName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">العملة</label>
            <select
              value={settings.currency}
              onChange={(e) => onUpdateSettings({ ...settings, currency: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            >
              <option value="ج.م">جنيه مصري (ج.م)</option>
              <option value="ر.س">ريال سعودي (ر.س)</option>
              <option value="د.إ">درهم إماراتي (د.إ)</option>
              <option value="د.ك">دينار كويتي (د.ك)</option>
              <option value="$">دولار ($)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              فكة بداية الدرج الافتراضية ({settings.currency})
            </label>
            <input
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={settings.openingCashDefault}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onUpdateSettings({
                  ...settings,
                  openingCashDefault: Number.isFinite(v) && v >= 0 ? v : 0,
                });
              }}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums text-left bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            />
          </div>
        </div>
      </section>

      {/* Classification Rules */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              قواعد فرز الكلمات والاختصارات في دفتر اليومية
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              أضف أي اختصارات تكتبها بخط يدك في الدفتر (مثل حرف "ا" لإنستاباي أو "ف" لفودافون) وسيلتزم بها البرنامج عند قراءة الصور.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetRules}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الافتراضي</span>
          </button>
        </div>

        <div className="divide-y divide-slate-200">
          {rules.map((rule) => (
            <div key={rule.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{rule.label}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{rule.description}</p>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {rule.type === "expense"
                    ? "يُخصم كمصروف"
                    : rule.type === "abdelrahman"
                      ? "بند عبد الرحمن (يُخصم)"
                      : rule.type === "abdallah"
                        ? "بند عبد الله (يُخصم)"
                        : "يُجمع ضمن المبيعات"}
                </span>
              </div>

              {/* Active Keywords List (clean inline items, not garish pills) */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {rule.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-100 rounded-md"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveKeyword(rule.id, kw)}
                      className="text-slate-400 hover:text-rose-700 transition-colors"
                      aria-label={`حذف ${kw}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              {/* Add Keyword Inline Form */}
              <div className="flex items-center gap-2 max-w-sm pt-1">
                <input
                  type="text"
                  value={keywordInputs[rule.id] || ""}
                  onChange={(e) =>
                    setKeywordInputs((prev) => ({ ...prev, [rule.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddKeyword(rule.id);
                    }
                  }}
                  placeholder="أضف كلمة أو اختصار تكتبه في الدفتر..."
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
                />
                <button
                  type="button"
                  onClick={() => handleAddKeyword(rule.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
