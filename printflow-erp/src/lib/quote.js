export const IVA_DEFAULT = 19;

export const CLIENT_STATUS = ["Existente", "Nuevo"];

export const formatCLP = (n) =>
  "$ " +
  new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 }).format(
    Math.round(Number(n) || 0)
  );

export const newItem = () => ({
  id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  description: "",
  qty: 1,
  unit: "Unid",
  price: 0,
});

export const lineTotal = (item) =>
  (Number(item.qty) || 0) * (Number(item.price) || 0);

export function calcTotals(items = [], ivaRate = IVA_DEFAULT) {
  const subtotal = items.reduce((acc, it) => acc + lineTotal(it), 0);
  const iva = Math.round((subtotal * (Number(ivaRate) || 0)) / 100);
  return { subtotal, iva, total: subtotal + iva };
}

const pad4 = (n) => String(n).padStart(4, "0");

// Número de cotización de un trabajo (también para registros antiguos "COT-0333")
export function quoteNumberOf(job) {
  if (job.quoteNumber) return String(job.quoteNumber);
  const m = /^COT-(.+)$/.exec(job.code || "");
  return m ? m[1] : "";
}

function maxDigits(values) {
  let max = 0;
  for (const v of values) {
    if (/^\d+$/.test(v || "")) max = Math.max(max, parseInt(v, 10));
  }
  return max;
}

export function suggestQuoteNumber(jobs) {
  return pad4(maxDigits(jobs.map(quoteNumberOf)) + 1);
}

export function normalizeQuoteNumber(input) {
  const v = String(input || "").trim();
  return /^\d+$/.test(v) ? pad4(parseInt(v, 10)) : v;
}

export function isQuoteNumberTaken(jobs, number, excludeJobId) {
  return jobs.some(
    (j) => j.id !== excludeJobId && quoteNumberOf(j) === number
  );
}

const otNumberOf = (job) => {
  const m = /^OT-(\d+)$/.exec(job.code || "");
  return m ? m[1] : "";
};

export function suggestOtCode(jobs) {
  return `OT-${pad4(maxDigits(jobs.map(otNumberOf)) + 1)}`;
}

export function normalizeOtCode(input) {
  const v = String(input || "").trim().toUpperCase();
  if (/^\d+$/.test(v)) return `OT-${pad4(parseInt(v, 10))}`;
  return v;
}

export function isOtCodeTaken(jobs, code, excludeJobId) {
  return jobs.some((j) => j.id !== excludeJobId && j.code === code);
}

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const formatDateEs = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};
