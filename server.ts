import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "25mb" }));

let cachedClient: GoogleGenAI | null = null;
let cachedKey = "";

function getCleanApiKey(): string {
  const raw = process.env.GEMINI_API_KEY ?? "";
  return raw.trim().replace(/^["']|["']$/g, "");
}

function getGeminiClient(): GoogleGenAI | null {
  const key = getCleanApiKey();
  if (!key || key === "MY_GEMINI_API_KEY") {
    return null;
  }
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
    cachedKey = key;
  }
  return cachedClient;
}

interface ClassificationRuleInput {
  id: string;
  label: string;
  type: "sale" | "expense" | "abdelrahman" | "abdallah";
  keywords: string[];
}

const LEDGER_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    ledgerTitle: {
      type: "string",
      description:
        "Title or day name written at the top of the notebook page (e.g., يومية السبت). Empty string if none.",
    },
    detectedDate: {
      type: "string",
      description:
        "ISO date YYYY-MM-DD if a full date is written on the page, otherwise empty string.",
    },
    entries: {
      type: "array",
      description:
        "Every individual sale (middle column ONLY), expense (left side of page), abdelrahman entry, or abdallah entry.",
      items: {
        type: "object",
        properties: {
          amount: {
            type: "number",
            description:
              "Numeric positive amount (convert Eastern Arabic digits ٠١٢٣٤٥٦٧٨٩ to standard numbers).",
          },
          kind: {
            type: "string",
            enum: ["sale", "expense", "abdelrahman", "abdallah"],
            description:
              "'sale' for sales amounts in the middle column ONLY; 'expense' for expenses written on the left side of the page; 'abdelrahman' for any amount labeled عبد الرحمن/عبدالرحمن/رحمن; 'abdallah' for any amount labeled عبد الله/عبدالله.",
          },
          paymentMethod: {
            type: "string",
            enum: ["cash", "instapay", "wallet", "visa", "credit"],
            description:
              "Payment method: 'instapay' if labeled انستا/إنستا/انستاباي/تحويل; 'wallet' for فودافون كاش/محفظة/اتصالات كاش; 'visa' for فيزا/كارت/ماكينة; 'credit' for آجل/شكك/على الحساب; 'cash' when no payment label is written next to a number or for cash expenses/withdrawals.",
          },
          description: {
            type: "string",
            description:
              "Leave empty string '' unless a short clarifying note is truly essential (the shopkeeper prefers no description text).",
          },
          rawText: {
            type: "string",
            description:
              "Exact short text read from the notebook line (e.g., '١٢٠٠ إنستا', '٤٥٠', '٣٥٠ عبد الرحمن').",
          },
          needsReview: {
            type: "boolean",
            description:
              "True if the handwriting was blurry, crossed-out, ambiguous, or hard to read with certainty.",
          },
          reviewReason: {
            type: "string",
            description:
              "Short Arabic reason if needsReview is true (e.g., 'الرقم غير واضح بالكامل'), otherwise empty string.",
          },
        },
        required: [
          "amount",
          "kind",
          "paymentMethod",
          "description",
          "rawText",
          "needsReview",
          "reviewReason",
        ],
      },
    },
    notes: {
      type: "string",
      description:
        "Brief Arabic note if anything special was noticed (e.g., skipped margin notes or unclear lines). Keep concise or empty.",
    },
  },
  required: ["ledgerTitle", "detectedDate", "entries", "notes"],
};

function buildSystemInstruction(rules?: ClassificationRuleInput[]): string {
  const customRulesBlock =
    rules && rules.length > 0
      ? rules
          .map((r) => {
            const typeName =
              r.type === "expense"
                ? "مصاريف"
                : r.type === "abdelrahman"
                  ? "عبد الرحمن"
                  : r.type === "abdallah"
                    ? "عبد الله"
                    : "مبيعات";
            return `- [${r.id}] (${r.label} - ${typeName}): كلمات مفتاحية: ${r.keywords.join("، ")}`;
          })
          .join("\n")
      : [
          "- [instapay] إنستاباي: انستا، إنستا، انستاباي، instapay، insta، تحويل، بنك",
          "- [wallet] محافظ إلكترونية: فودافون، فودافون كاش، كاش محفظة، اتصالات كاش، اورنج كاش، محفظة، VF",
          "- [visa] فيزا / كارت: فيزا، كارت، ماكينة، visa، card، POS",
          "- [credit] آجل / على الحساب: آجل، اجل، شكك، على الحساب، باقي، ذمم",
          "- [cash] نقدي (الافتراضي): أي رقم مبيعات في عمود الوسط بدون كلمة جانبه",
          "- [expense] مصاريف: الأرقام المكتوبة في يسار الصفحة",
          "- [abdelrahman] عبد الرحمن: أي مبلغ مكتوب بجانبه عبد الرحمن أو عبدالرحمن أو رحمن",
          "- [abdallah] عبد الله: أي مبلغ مكتوب بجانبه عبد الله أو عبدالله",
        ].join("\n");

  return `أنت محاسب مصري خبير في قراءة دفاتر اليومية المكتوبة بخط اليد للمحلات التجارية.
مهمتك استخراج الأرقام بدقة شديدة من صورة الدفتر (أو النص) وإرجاع JSON منظم.

تخطيط الصفحة الإلزامي — التزم به بدقة:
1. **المبيعات (kind: "sale")**:
   - تُجمع من **العمود اللي في الوسط فقط** من الصفحة.
   - تجاهل أي أرقام في الهامش الأيمن أو أسفل المجاميع (مثل الأكواد أو الأعداد أو أسماء الأصناف أو الإجمالي المكتوب يدوياً).
   - القاعدة الذهبية لطريقة الدفع في عمود الوسط:
     * رقم بدون كلمة دفع جانبه → paymentMethod: "cash" (نقدي).
     * مكتوب جانبه "انستا" / "إنستا" / "تحويل" → paymentMethod: "instapay".
     * مكتوب جانبه "فودافون كاش" / "محفظة" → paymentMethod: "wallet".
     * مكتوب جانبه "فيزا" / "كارت" → paymentMethod: "visa".
     * مكتوب جانبه "آجل" / "على الحساب" → paymentMethod: "credit".
2. **المصاريف (kind: "expense")**:
   - تكون مكتوبة في **يسار الصفحة** (الجانب الأيسر).
   - استخرج كل مبلغ مصروف في الجانب الأيسر كـ kind: "expense" و paymentMethod: "cash" إلا إذا كُتب بجانبه صراحة انستا أو محفظة أو فيزا.
3. **عبد الرحمن وعبد الله (بنود منفردة تُخصم مثل المصاريف)**:
   - أي بند أو مبلغ مكتوب بجانبه **"عبد الرحمن"** أو **"عبدالرحمن"** أو **"رحمن"** (سواء في يسار الصفحة أو في أي مكان) ضعه كـ kind: "abdelrahman" (وليس expense) و paymentMethod: "cash" إلا إذا كُتب صراحة انستا/محفظة.
   - أي بند أو مبلغ مكتوب بجانبه **"عبد الله"** أو **"عبدالله"** (سواء في يسار الصفحة أو في أي مكان) ضعه كـ kind: "abdallah" (وليس expense) و paymentMethod: "cash" إلا إذا كُتب صراحة انستا/محفظة.
4. **البيان (description)**:
   - غير مطلوب؛ اترك description فارغاً "" حتى يبقى الجدول نظيفاً وسريع القراءة.
   - احتفظ بالنص الأصلي المقروء بإيجاز في rawText.
5. **الدقة ومنع التكرار**:
   - حوّل جميع الأرقام الهندية/العربية (٠١٢٣٤٥٦٧٨٩) والإنجليزية إلى أرقام موجبة دقيقة (number).
   - لا تُدرج سطور "الإجمالي" أو "المجموع" أو "الصافي" المكتوبة باليد.
   - تجاهل الأرقام المشطوب عليها بالكامل. إذا كان رقم غير واضح، ضع needsReview: true واكتب سبباً مختصراً في reviewReason.

قواعد التصنيف المخصصة لهذا المحل:
${customRulesBlock}`;
}

async function runWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status)
          : undefined;
      const isRetryable = status === 429 || (status !== undefined && status >= 500);
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: number }).status)
      : 500;

  if (!getCleanApiKey() || getCleanApiKey() === "MY_GEMINI_API_KEY") {
    return {
      status: 503,
      message:
        "خدمة قراءة الصور غير مفعلة حالياً لأن مفتاح GEMINI_API_KEY غير مضبوط في بيئة الخادم. افتح Settings > Secrets وتأكد من إضافة المفتاح ثم أعد تحميل التطبيق.",
    };
  }
  if (status === 401 || status === 403 || rawMessage.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message: "تعذر المصادقة مع خدمة قراءة الدفتر. يرجى التحقق من صحة المفتاح في Settings > Secrets.",
    };
  }
  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "تم تجاوز الحد المسموح مؤقتاً. انتظر قليلاً ثم أعد المحاولة.",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: `حدث خطأ أثناء قراءة اليومية: ${rawMessage}`,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, ocrConfigured: Boolean(getGeminiClient()) });
});

app.post("/api/ledger/parse", async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "خدمة قراءة الصور غير مفعلة حالياً لأن مفتاح GEMINI_API_KEY غير مضبوط في بيئة الخادم. افتح Settings > Secrets وتأكد من إضافة المفتاح ثم أعد تحميل التطبيق.",
      });
      return;
    }

    const { imageBase64, mimeType, rules, additionalNotes } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      rules?: ClassificationRuleInput[];
      additionalNotes?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== "string") {
      res.status(400).json({ error: "يرجى إرسال صورة دفتر اليومية أولاً." });
      return;
    }

    const cleanBase64 = imageBase64.includes(",")
      ? imageBase64.split(",")[1]
      : imageBase64;
    const safeMime =
      typeof mimeType === "string" && mimeType.startsWith("image/")
        ? mimeType
        : "image/jpeg";

    const userPrompt = additionalNotes?.trim()
      ? `اقرأ جميع أرقام وبنود المبيعات والمصاريف من صورة دفتر اليومية المرفقة بدقة. ملاحظة إضافية من صاحب المحل: ${additionalNotes.trim()}`
      : "اقرأ جميع أرقام وبنود المبيعات والمصاريف من صورة دفتر اليومية المرفقة بدقة، وطبّق قواعد التصنيف المحددة.";

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: "gemini-helium",
        system_instruction: buildSystemInstruction(rules),
        input: [
          {
            type: "image",
            mime_type: safeMime,
            data: cleanBase64,
          },
          {
            type: "text",
            text: userPrompt,
          },
        ],
        generation_config: {
          thinking_level: "medium",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: LEDGER_RESPONSE_SCHEMA,
        },
        store: false,
      })
    );

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      res.status(502).json({ error: "لم يتمكن النظام من استخراج بيانات من الصورة. جرّب صورة أوضح." });
      return;
    }

    const parsed = JSON.parse(jsonText);
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post("/api/ledger/parse-text", async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "خدمة تحليل النص غير مفعلة حالياً لأن مفتاح GEMINI_API_KEY غير مضبوط في بيئة الخادم. افتح Settings > Secrets وتأكد من إضافة المفتاح ثم أعد تحميل التطبيق.",
      });
      return;
    }

    const { text, rules } = req.body as {
      text?: string;
      rules?: ClassificationRuleInput[];
    };

    if (!text || typeof text !== "string" || !text.trim()) {
      res.status(400).json({ error: "يرجى إدخال نص اليومية أولاً." });
      return;
    }

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: "gemini-helium",
        system_instruction: buildSystemInstruction(rules),
        input: `استخرج بنود المبيعات والمصاريف من النص التالي وحوّلها لجدول اليومية:\n\n${text.trim()}`,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: LEDGER_RESPONSE_SCHEMA,
        },
        store: false,
      })
    );

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      res.status(502).json({ error: "تعذر تحليل النص المدخل." });
      return;
    }

    const parsed = JSON.parse(jsonText);
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".webmanifest")) {
            res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
          } else if (filePath.endsWith("sw.js")) {
            res.setHeader("Cache-Control", "no-cache");
          }
        },
      })
    );
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Yawmiya server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
