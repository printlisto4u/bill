import { useEffect, useState } from "react";

export const num = (v) => parseFloat(v) || 0;

export const inr = (n) =>
  "₹ " + Math.round(num(n)).toLocaleString("en-IN");

export const inrPlain = (n) =>
  Math.round(num(n)).toLocaleString("en-IN");

export const inrDec = (n) =>
  num(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const uid = () => Math.random().toString(36).slice(2, 10);

export function useLS(key, init) {
  const [v, setV] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) return JSON.parse(raw);
    } catch {}
    return typeof init === "function" ? init() : init;
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch (e) {
      console.warn("storage full", e);
    }
  }, [key, v]);
  return [v, setV];
}

/* line: {qty, rate, disc, gst, taxIncl} */
export function calcLine(l) {
  const gross = num(l.qty) * num(l.rate);
  const afterDisc = gross - (gross * num(l.disc)) / 100;
  const g = num(l.gst) / 100;
  const taxable = l.taxIncl ? afterDisc / (1 + g) : afterDisc;
  const tax = taxable * g;
  return { gross, taxable, tax, total: taxable + tax };
}

export function compute(buyer, vendor, lines, poMeta) {
  const intra = (buyer.state || "").trim().toLowerCase() === (vendor.state || "").trim().toLowerCase();
  let partATaxable = 0;
  let partATax = 0;
  const slabs = {};

  const rows = lines
    .filter((l) => (l.name || "").trim() || num(l.rate))
    .map((l) => {
      const c = calcLine(l);
      partATaxable += c.taxable;
      partATax += c.tax;
      const s = (slabs[num(l.gst)] ||= { taxable: 0, tax: 0 });
      s.taxable += c.taxable;
      s.tax += c.tax;
      return { ...l, ...c };
    });

  const partATotal = Math.round(partATaxable + partATax);
  const partBAmount = poMeta.includePartB ? num(poMeta.partBAmount) : 0;
  const grandTotal = Math.round(partATotal + partBAmount);

  return {
    intra,
    rows,
    partATaxable: Math.round(partATaxable),
    partATax: Math.round(partATax),
    cgst: intra ? Math.round(partATax / 2) : 0,
    sgst: intra ? Math.round(partATax / 2) : 0,
    igst: intra ? 0 : Math.round(partATax),
    partATotal,
    partBAmount: Math.round(partBAmount),
    grandTotal,
    slabs,
  };
}

export function toWords(n) {
  n = Math.round(num(n));
  if (!n) return "Zero Rupees Only";
  const a = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x) => (x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? "-" + a[x % 10] : ""));
  const three = (x) =>
    (x >= 100 ? a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " : "") : "") +
    (x % 100 ? two(x % 100) : "");

  let out = "";
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const rem = n;

  if (crore) out += three(crore) + " Crore ";
  if (lakh) out += three(lakh) + " Lakh ";
  if (thousand) out += three(thousand) + " Thousand ";
  if (rem) out += three(rem) + " ";

  return ("Rupees " + out).trim() + " Only";
}

export const fmtDate = (d) => {
  if (!d) return "-";
  const parts = String(d).split("-");
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return d;
};

/* CSV utilities */
export function parseCSV(text) {
  const rows = [];
  let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === "," || c === "\t") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = ""; if (row.some((x) => x.trim())) rows.push(row); row = [];
    } else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

export const CSV_HEADERS = ["name", "code", "category", "hsn", "unit", "rate", "gst", "taxIncl"];
export const CSV_TEMPLATE =
  CSV_HEADERS.join(",") +
  '\n"Outdoor Unit – 18 HP, Hot & Cold (J4L series)","AJHG180LELBH","A. Outdoor Units","8415","Nos",395000,18,no\n"Indoor Unit – 7.5 TR High Static Pressure Duct Type","ARXC90GATH","B. Indoor Units","8415","Nos",99500,18,no\n"IR receiver kit","UTB-YWC","C. Accessories","8415","Nos",3600,18,no\n';

export function productsFromCSV(text) {
  const rows = parseCSV(text);
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z]/g, ""));
  const hasHead = head.includes("name") || head.includes("rate");
  const idx = (k, fallback) => (hasHead ? head.indexOf(k.toLowerCase()) : fallback);
  const cols = {
    name: idx("name", 0), code: idx("code", 1), category: idx("category", 2), hsn: idx("hsn", 3),
    unit: idx("unit", 4), rate: idx("rate", 5), gst: idx("gst", 6), taxIncl: idx("taxincl", 7),
  };
  const get = (r, k) => (cols[k] >= 0 && r[cols[k]] != null ? r[cols[k]].trim() : "");
  return rows.slice(hasHead ? 1 : 0).map((r) => ({
    id: uid(),
    name: get(r, "name"), code: get(r, "code"), category: get(r, "category"), hsn: get(r, "hsn") || "8415",
    unit: get(r, "unit") || "Nos",
    rate: num(get(r, "rate").replace(/,/g, "")),
    gst: get(r, "gst") === "" ? 18 : num(get(r, "gst").replace("%", "")),
    taxIncl: /^(y|yes|true|1)$/i.test(get(r, "taxIncl")),
  })).filter((p) => p.name);
}
