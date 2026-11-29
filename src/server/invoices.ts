export type ItemInput = { description: string; hsn: string; qty: number; rate: number; gstRate: number; note?: string };

export type Line = ItemInput & { taxable: number; cgst: number; sgst: number; igst: number; total: number };
export type Totals = { lines: Line[]; subtotal: number; cgst: number; sgst: number; igst: number; taxTotal: number; total: number };

/** All money is in paise (integers) so there are no rounding surprises. */
export function computeTotals(items: ItemInput[], gstEnabled: boolean, intraState: boolean): Totals {
  const lines = items.map((it) => {
    const taxable = Math.round(it.qty * it.rate);
    const tax = gstEnabled ? Math.round((taxable * it.gstRate) / 100) : 0;
    const cgst = gstEnabled && intraState ? Math.floor(tax / 2) : 0;
    const sgst = gstEnabled && intraState ? tax - cgst : 0;
    const igst = gstEnabled && !intraState ? tax : 0;
    return { ...it, taxable, cgst, sgst, igst, total: taxable + cgst + sgst + igst };
  });
  const sum = (k: keyof Line) => lines.reduce((a, l) => a + (l[k] as number), 0);
  const cgst = sum("cgst"), sgst = sum("sgst"), igst = sum("igst");
  return { lines, subtotal: sum("taxable"), cgst, sgst, igst, taxTotal: cgst + sgst + igst, total: sum("total") };
}

export const fmtINR = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(paise / 100);

export const toPaise = (rupees: number) => Math.round(rupees * 100);

/** Financial year label for an ISO date, e.g. 2026-10-20 -> "2026-27". */
export function financialYear(iso: string): string {
  const y = +iso.slice(0, 4), m = +iso.slice(5, 7);
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export const calendarYear = (iso: string) => iso.slice(0, 4);

export const todayIST = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
export const addDays = (iso: string, d: number) => new Date(new Date(iso + "T00:00:00Z").getTime() + d * 86400000).toISOString().slice(0, 10);
export const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
};

const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const below100 = (n: number) => (n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : ""));
const below1000 = (n: number) => (n >= 100 ? ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + below100(n % 100) : "") : below100(n));

export function amountInWords(paise: number): string {
  const rupees = Math.floor(paise / 100), ps = paise % 100;
  const parts: string[] = [];
  let n = rupees;
  for (const [div, label] of [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]] as const) {
    if (n >= div) { parts.push(below1000(Math.floor(n / div)) + " " + label); n %= div; }
  }
  if (n > 0) parts.push(below1000(n));
  let out = "Rupees " + (parts.join(" ") || "Zero");
  if (ps) out += " and " + below100(ps) + " Paise";
  return out + " Only";
}

export const STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];
export const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28];
