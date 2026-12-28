import { ClassificationRule, EntryKind, LedgerEntry, PaymentMethod } from "../types/ledger";

export interface ParsedLedgerResponse {
  ledgerTitle: string;
  detectedDate: string;
  entries: LedgerEntry[];
  notes: string;
}

interface RawParsedEntry {
  amount?: number;
  kind?: string;
  paymentMethod?: string;
  description?: string;
  rawText?: string;
  needsReview?: boolean;
  reviewReason?: string;
}

const VALID_METHODS: PaymentMethod[] = ["cash", "instapay", "wallet", "visa", "credit"];
const VALID_KINDS: EntryKind[] = ["sale", "expense", "abdelrahman", "abdallah"];

function detectKindFallback(raw: RawParsedEntry): EntryKind {
  const combined = `${raw.rawText || ""} ${raw.description || ""}`.replace(/\s+/g, " ").trim();
  if (/عبد\s*الرحمن|عبدالرحمن/.test(combined)) return "abdelrahman";
  if (/عبد\s*الله|عبدالله/.test(combined)) return "abdallah";
  if (VALID_KINDS.includes(raw.kind as EntryKind)) {
    return raw.kind as EntryKind;
  }
  return "sale";
}

function normalizeEntries(rawEntries: RawParsedEntry[], pageNumber = 1): LedgerEntry[] {
  return (rawEntries || [])
    .filter((item) => typeof item.amount === "number" && !Number.isNaN(item.amount) && item.amount > 0)
    .map((item, idx) => {
      const kind = detectKindFallback(item);
      const method: PaymentMethod = VALID_METHODS.includes(item.paymentMethod as PaymentMethod)
        ? (item.paymentMethod as PaymentMethod)
        : "cash";

      return {
        id: `entry-p${pageNumber}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        amount: Math.round((Math.abs(item.amount || 0) + Number.EPSILON) * 100) / 100,
        kind,
        paymentMethod: method,
        description: (item.description || "").trim(),
        rawText: (item.rawText || "").trim(),
        pageNumber,
        needsReview: Boolean(item.needsReview),
        reviewReason: (item.reviewReason || "").trim(),
      };
    });
}

export async function compressImageToDataUrl(blob: Blob, maxWidth = 1600): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذر قراءة ملف الصورة."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("الملف المختار ليس صورة صالحة."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ dataUrl: String(reader.result), mimeType: blob.type || "image/jpeg" });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
        resolve({ dataUrl, mimeType: "image/jpeg" });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(blob);
  });
}

export async function parseLedgerImage(params: {
  imageBase64: string;
  mimeType: string;
  rules: ClassificationRule[];
  additionalNotes?: string;
  pageNumber?: number;
}): Promise<ParsedLedgerResponse> {
  const response = await fetch("/api/ledger/parse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || "تعذر تحليل صورة الدفتر. حاول مرة أخرى.");
  }

  return {
    ledgerTitle: typeof payload.ledgerTitle === "string" ? payload.ledgerTitle : "",
    detectedDate: typeof payload.detectedDate === "string" ? payload.detectedDate : "",
    entries: normalizeEntries(
      Array.isArray(payload.entries) ? payload.entries : [],
      params.pageNumber ?? 1
    ),
    notes: typeof payload.notes === "string" ? payload.notes : "",
  };
}

export async function parseLedgerText(params: {
  text: string;
  rules: ClassificationRule[];
}): Promise<ParsedLedgerResponse> {
  const response = await fetch("/api/ledger/parse-text", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || "تعذر تحليل النص المدخل.");
  }

  return {
    ledgerTitle: typeof payload.ledgerTitle === "string" ? payload.ledgerTitle : "",
    detectedDate: typeof payload.detectedDate === "string" ? payload.detectedDate : "",
    entries: normalizeEntries(Array.isArray(payload.entries) ? payload.entries : [], 1),
    notes: typeof payload.notes === "string" ? payload.notes : "",
  };
}
