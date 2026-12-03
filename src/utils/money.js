/**
 * Integer-paise money & Indian formatting helpers for frontend.
 */

export function toPaise(rupees) {
  if (typeof rupees === "number" && Number.isFinite(rupees)) {
    return Math.round(rupees * 100);
  }
  const str = String(rupees ?? "0").replace(/,/g, "").trim();
  if (!str) return 0;
  const neg = str.startsWith("-");
  const clean = neg ? str.slice(1) : str;
  const [whole = "0", frac = ""] = clean.split(".");
  const wholeInt = parseInt(whole.replace(/\D/g, "") || "0", 10);
  const fracPadded = (frac.replace(/\D/g, "") + "00").slice(0, 2);
  const fracInt = parseInt(fracPadded, 10);
  const total = wholeInt * 100 + fracInt;
  return neg ? -total : total;
}

export function fromPaise(paise) {
  return Math.trunc(Number(paise) || 0) / 100;
}

export function formatINR(paise, { showDecimals = false } = {}) {
  const n = Math.trunc(Number(paise) || 0);
  const neg = n < 0;
  const abs = Math.abs(n);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const formatted = rupees.toLocaleString("en-IN");
  const prefix = neg ? "-₹" : "₹";
  if (showDecimals || rem !== 0) {
    return `${prefix}${formatted}.${String(rem).padStart(2, "0")}`;
  }
  return `${prefix}${formatted}`;
}

export function fmtDateIN(d) {
  if (!d) return "-";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return String(d);
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const yyyy = dt.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function calcLinePaise(item, gstEnabled = true) {
  const qtyMilli = Math.round((Number(item.qty) || 0) * 1000);
  const ratePaise = Math.trunc(Number(item.rate) || 0);
  const discBps = Math.round((Number(item.discPercent) || 0) * 100);
  const gstRate = gstEnabled ? Math.round(Number(item.gstPercent) || 0) : 0;

  const gross = Math.round((qtyMilli * ratePaise) / 1000);
  const discount = Math.round((gross * discBps) / 10000);
  const afterDisc = gross - discount;

  let taxable = afterDisc;
  let taxAmount = 0;

  if (gstRate > 0) {
    if (item.taxIncl) {
      taxable = Math.round((afterDisc * 100) / (100 + gstRate));
      taxAmount = afterDisc - taxable;
    } else {
      taxAmount = Math.round((taxable * gstRate) / 100);
    }
  }
  return { gross, discount, taxable, taxAmount, total: taxable + taxAmount };
}

export function computeInvoicePaise({
  items = [],
  shopState = "",
  customerState = "",
  shopStateCode = "",
  customerStateCode = "",
  taxMode = "auto",
  gstEnabled = true,
  billDiscountPaise = 0,
}) {
  let intra = true;
  if (taxMode === "cgst_sgst") {
    intra = true;
  } else if (taxMode === "igst") {
    intra = false;
  } else {
    const c1 = String(shopStateCode || "").trim().replace(/^0+/, "");
    const c2 = String(customerStateCode || "").trim().replace(/^0+/, "");
    if (c1 && c2) {
      intra = c1 === c2;
    } else {
      const s1 = String(shopState || "").trim().toLowerCase();
      const s2 = String(customerState || "").trim().toLowerCase();
      intra = !s1 || !s2 || s1 === s2;
    }
  }

  let subtotal = 0;
  let discountTotal = Math.trunc(Number(billDiscountPaise) || 0);
  let totalTax = 0;

  const computedItems = items.map((it) => {
    const c = calcLinePaise(it, gstEnabled);
    subtotal += c.taxable;
    discountTotal += c.discount;
    totalTax += c.taxAmount;
    return { ...it, ...c };
  });

  const cgst = intra ? Math.floor(totalTax / 2) : 0;
  const sgst = intra ? totalTax - cgst : 0;
  const igst = intra ? 0 : totalTax;
  const total = Math.max(0, subtotal - Math.trunc(Number(billDiscountPaise) || 0) + totalTax);

  return {
    intra,
    items: computedItems,
    subtotal,
    discountTotal,
    taxBreakdown: { cgst, sgst, igst, totalTax },
    total,
  };
}

export function toWordsEnglish(paise) {
  let n = Math.round(Math.abs(Number(paise) || 0) / 100);
  if (!n) return "Zero Rupees Only";
  const a = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x) => (x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : ""));
  const three = (x) =>
    (x >= 100 ? a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " : "") : "") +
    (x % 100 ? two(x % 100) : "");

  let out = "";
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh = Math.floor(n / 100000); n %= 100000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) out += three(crore) + " Crore ";
  if (lakh) out += three(lakh) + " Lakh ";
  if (thousand) out += three(thousand) + " Thousand ";
  if (n) out += three(n) + " ";
  return ("Rupees " + out).trim() + " Only";
}

const HI_NUMS = [
  "शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ",
  "दस", "ग्यारह", "बारह", "तेरह", "चौदह", "पंद्रह", "सोलह", "सत्रह", "अठारह", "उन्नीस",
  "बीस", "इक्कीस", "बाईस", "तेईस", "चौबीस", "पच्चीस", "छब्बीस", "सत्ताईस", "अट्ठाईस", "उनतीस",
  "तीस", "इकतीस", "बत्तीस", "तैंतीस", "चौंतीस", "पैंतीस", "छत्तीस", "सैंतीस", "अड़तीस", "उनतालीस",
  "चालीस", "इकतालीस", "बयालीस", "तैंतालीस", "चौवालीस", "पैंतालीस", "छियालीस", "सैंतालीस", "अड़तालीस", "उनचास",
  "पचास", "इक्यावन", "बावन", "तिरपन", "चौवन", "पचपन", "छप्पन", "सत्तावन", "अट्ठावन", "उनसठ",
  "साठ", "इकसठ", "बासठ", "तिरसठ", "चौंसठ", "पैंसठ", "छियासठ", "सड़सठ", "अड़सठ", "उनहत्तर",
  "सत्तर", "इकहत्तर", "बहत्तर", "तिहत्तर", "चौहत्तर", "पचहत्तर", "छहत्तर", "सतहत्तर", "अठहत्तर", "उनासी",
  "अस्सी", "इक्यासी", "बयासी", "तिरासी", "चौरासी", "पचासी", "छियासी", "सत्तासी", "अट्ठासी", "नवासी",
  "नब्बे", "इक्यानवे", "बानवे", "तिरानवे", "चौरानवे", "पचानवे", "छियानवे", "सत्तानवे", "अट्ठानवे", "निन्यानवे",
];

export function toWordsHindi(paise) {
  let n = Math.round(Math.abs(Number(paise) || 0) / 100);
  if (!n) return "शून्य रुपये मात्र";
  const two = (x) => (x > 0 && x < 100 ? HI_NUMS[x] : "");
  const three = (x) => {
    const h = Math.floor(x / 100);
    const rem = x % 100;
    return `${h ? HI_NUMS[h] + " सौ " : ""}${rem ? two(rem) : ""}`.trim();
  };
  let out = "";
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh = Math.floor(n / 100000); n %= 100000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) out += three(crore) + " करोड़ ";
  if (lakh) out += three(lakh) + " लाख ";
  if (thousand) out += three(thousand) + " हज़ार ";
  if (n) out += three(n) + " ";
  return (out.trim() + " रुपये मात्र").trim();
}
