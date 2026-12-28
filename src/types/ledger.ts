export type PaymentMethod = "cash" | "instapay" | "wallet" | "visa" | "credit";

export type EntryKind = "sale" | "expense" | "abdelrahman" | "abdallah";

export interface LedgerPageImage {
  id: string;
  name: string;
  previewUrl: string;
  mimeType: string;
  dataUrl?: string;
}

export interface LedgerEntry {
  id: string;
  amount: number;
  kind: EntryKind;
  paymentMethod: PaymentMethod;
  description: string;
  rawText: string;
  pageNumber?: number;
  needsReview: boolean;
  reviewReason: string;
}

export interface LedgerRecord {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  entries: LedgerEntry[];
  notes: string;
  openingCash: number;
  actualDrawerCash: number | null;
  imagePreviewUrl?: string;
  pageCount?: number;
}

export interface ClassificationRule {
  id: string;
  label: string;
  type: EntryKind;
  targetMethod?: PaymentMethod;
  keywords: string[];
  description: string;
}

export interface ShopSettings {
  shopName: string;
  currency: string;
  openingCashDefault: number;
}

export interface LedgerSummary {
  totalSales: number;
  cashSales: number;
  instapaySales: number;
  walletSales: number;
  visaSales: number;
  creditSales: number;
  totalDigitalSales: number;
  totalExpenses: number;
  cashExpenses: number;
  digitalExpenses: number;
  abdelrahmanTotal: number;
  abdelrahmanCash: number;
  abdallahTotal: number;
  abdallahCash: number;
  totalDeductions: number; // expenses + abdelrahman + abdallah
  netTotal: number; // totalSales - totalDeductions
  netCash: number; // totalSales - instapaySales - totalExpenses - abdelrahmanTotal - abdallahTotal
  netCollected: number; // totalSales - creditSales - totalDeductions
  expectedDrawerCash: number; // openingCash + netCash
  drawerVariance: number | null;
  counts: {
    sales: number;
    expenses: number;
    abdelrahman: number;
    abdallah: number;
    cash: number;
    instapay: number;
    wallet: number;
    visa: number;
    credit: number;
    needsReview: number;
  };
}

export type ActiveTab = "workspace" | "archive" | "reports" | "rules";
