export const STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Delhi","Goa","Gujarat",
  "Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra",
  "Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu",
  "Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Jammu & Kashmir","Ladakh",
  "Chandigarh","Puducherry"
];

export const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28];
export const UNITS = ["Nos", "Pcs", "Set", "Lot", "Kg", "Gm", "Ltr", "Box", "Hrs", "Mtr"];

export const K = {
  company: "gst_v3_company",
  vendor: "gst_v3_vendor",
  products: "gst_v3_products",
  bills: "gst_v3_bills",
  meta: "gst_v3_meta",
};

export const SEED_BUYER = {
  name: "RASAN AGRO PRIVATE LIMITED",
  addr: "Barkagaon, Muzaffarpur – 843109, Bihar, India",
  gstin: "10AAJCR6026M1ZC",
  pan: "AAJCR6026M",
  state: "Bihar",
  stateCode: "10",
  phone: "+91 70042 49489 / +91 95259 67504",
  email: "commercial@rasanagro.com",
  logo: "/rasan-logo.jpg",
  theme: "#006837",
  accent: "#f37021",
};

export const SEED_VENDOR = {
  name: "GLAM SUGGA ENTERPRISES",
  sub: "(Fujitsu General VRF – Patna Branch)",
  addr: "Boring Canal Road, Beside S.K. Puri Park, Patna, Bihar",
  gstin: "10CCSPK6392R2ZP",
  pan: "CCSPK6392R",
  state: "Bihar",
  stateCode: "10",
  phone: "+91 82956220112 / +91 7274044919",
  email: "sales@glamsugga.com",
  bankBeneficiary: "GLAM SUGGA ENTERPRISES",
  bankName: "ICICI Bank",
  bankAccount: "634905500601",
  bankIfsc: "ICIC0006349",
};

export const SEED_CONSIGNEE = {
  name: "Rasan Agro Private Limited – Poultry Farm",
  addr: "Barka Gaon Dhala, Muzaffarpur, Bihar – 843123",
  contact: "Mr. Sanjay, +91 94718 11001",
};

export const SEED_PO_META = {
  poNumber: "RAPL/PO/GSE/2026-27/002",
  poDate: "2026-10-26",
  poType: "Capital Goods (Supply + Installation)",
  revisionNo: "R0 (Original)",
  project: "VRF Hot & Cold System – 216 HP (Full Duty Series)",
  make: "Fujitsu General",
  priceBasis: "F.O.R. Project Site, Muzaffarpur",
  currency: "Indian Rupees (INR)",
  supplyType: "Intra-State – CGST + SGST",
  placeOfSupply: "Bihar (State Code: 10)",
  offerRef: "FGIPL/BH/SA/SEP/26-27/0111",
  offerDate: "2026-09-24",
  annexure: "Annexure 1",
  includePartB: true,
  partBDesc: "Installation of the above VRF system complete with copper piping, fittings, duct work, aluminium-coated grilles, diffusers and canvassing, along with ancillary work, testing & commissioning.",
  partBExcludes: "Excludes: incoming power supply to IDUs & ODUs, any type of civil work, electrical work and ODU structure.",
  partBAmount: 2686644, // Lump sum inclusive of all taxes
  partBHsn: "9954",
};

const P = (category, code, name, rate, demoQty, hsn = "8415", unit = "Nos", gst = 18) => ({
  id: "p_" + code.replace(/\W/g, "").toLowerCase(),
  category, code, name, hsn, unit, rate, gst, taxIncl: false, demoQty,
});

export const SEED_PRODUCTS = [
  P("A. Outdoor Units", "AJHG180LELBH", "Outdoor Unit – 18 HP, Hot & Cold (J4L series)", 395000, 12),
  P("B. Indoor Units", "ARXC90GATH", "Indoor Unit – 7.5 TR High Static Pressure Duct Type", 99500, 24),
  P("C. Accessories", "UTP-AX0G0A", "Indoor separation tubes", 4500, 4),
  P("C. Accessories", "UTP-AX180A", "Indoor separation tubes", 4500, 8),
  P("C. Accessories", "UTY-LNHGZ1", "Cordless remote", 1700, 5),
  P("C. Accessories", "UTY-LNHGZ1-CTRL", "Controller remote (central controller)", 88000, 1),
  P("C. Accessories", "UTB-YWC", "IR receiver kit", 3600, 24),
];

export const COMMERCIAL_TERMS = [
  { term: "3.1 Price", desc: "Firm and fixed until completion of the order, F.O.R. project site, inclusive of packing, freight, transit insurance, loading and unloading at site. No escalation shall be payable on any account." },
  { term: "3.2 Taxes", desc: "Part A: CGST @ 9% + SGST @ 9% as shown. Part B: lump sum inclusive of all taxes. Any statutory change in GST rates within the contractual completion period shall be to the Buyer's account against documentary evidence. The Vendor shall file its GST returns on time; any input tax credit lost due to the Vendor's default shall be recoverable from the Vendor. TDS, if applicable, shall be deducted as per law." },
  { term: "3.3 Delivery", desc: "Complete Part A equipment to be delivered at site within 4 weeks of receipt of the advance. The Vendor shall submit a delivery schedule within 7 days of PO acceptance. Time is the essence of this order." },
  { term: "3.4 Installation & Commissioning", desc: "Part B work to begin within 7 days of site readiness and be completed, including testing and commissioning, within 6 weeks of equipment delivery." },
  { term: "3.5 Payment Terms", desc: "As per the milestone schedule in Clause 3.9, by RTGS/NEFT to the Vendor's bank account stated in Clause 6, against the documents listed in Clause 5." },
  { term: "3.6 Warranty", desc: "Complete system: 12 months from the date of commissioning or 18 months from the date of supply, whichever is earlier, against defects in design, material and workmanship. Compressor warranty as per Fujitsu General's standard policy; warranty cards to be registered in the Buyer's name. Installation work (piping, brazing, insulation, ducting) warranted against leakage and workmanship defects for 12 months from commissioning." },
  { term: "3.7 After-Sales Service", desc: "Free service during the warranty period, including periodic preventive maintenance at least once every quarter. Breakdown response within 24 hours of complaint." },
  { term: "3.8 Contact for this PO", desc: "Commercial: Rasan Agro Pvt Ltd, +91 70042 49489 | Site: Mr. Sanjay, +91 94718 11001" },
];

export const SCOPE_MATRIX = [
  { id: 1, activity: "Supply of outdoor units, indoor units and accessories as per BOQ", vendor: "Yes", buyer: "—" },
  { id: 2, activity: "Transportation, transit insurance and unloading at site", vendor: "Yes", buyer: "—" },
  { id: 3, activity: "Safe storage space at site", vendor: "—", buyer: "Yes" },
  { id: 4, activity: "Copper piping, fittings, insulation and brazing", vendor: "Yes", buyer: "—" },
  { id: 5, activity: "Duct work, aluminium-coated grilles, diffusers and canvassing", vendor: "Yes", buyer: "—" },
  { id: 6, activity: "Ancillary work for installation", vendor: "Yes", buyer: "—" },
  { id: 7, activity: "Pressure test, vacuuming, leak test and refrigerant top-up", vendor: "Yes", buyer: "—" },
  { id: 8, activity: "ODU structure / mounting platform", vendor: "—", buyer: "Yes" },
  { id: 9, activity: "Civil work (core cutting, chasing, masonry, making good)", vendor: "—", buyer: "Yes" },
  { id: 10, activity: "Incoming power supply up to IDUs and ODUs, and electrical work", vendor: "—", buyer: "Yes" },
  { id: 11, activity: "Testing & commissioning of the complete system", vendor: "Yes", buyer: "—" },
  { id: 12, activity: "Training of Buyer's staff on operation and routine maintenance", vendor: "Yes", buyer: "—" },
  { id: 13, activity: "As-built drawings, O&M manuals and warranty cards", vendor: "Yes", buyer: "—" },
  { id: 14, activity: "Free service and preventive maintenance during warranty", vendor: "Yes", buyer: "—" },
];

export const DISPATCH_DOCS = [
  "Tax invoice quoting this PO number, HSN/SAC code and GST rate, in the name of Rasan Agro Private Limited, GSTIN 10AAJCR6026M1ZC",
  "E-way bill, delivery challan and Lorry Receipt (LR) with vehicle number",
  "Packing list with model numbers and serial numbers of all ODUs and IDUs",
  "Manufacturer's (Fujitsu General) warranty cards and test certificates",
  "Testing & commissioning report, pressure/leak test records and as-built drawings (with the Part B commissioning invoice)",
  "O&M manuals and a list of recommended spares",
];

export const GENERAL_TERMS = [
  { num: "7.1", title: "Acceptance", text: "The Vendor shall return the duplicate copy of this Purchase Order, signed and stamped on every page, within 7 days of receipt. Commencement of supply or work shall constitute acceptance of this order in full." },
  { num: "7.2", title: "Order of Precedence", text: "This Purchase Order (including these General Terms and Conditions) and the enclosed offer constitute the entire agreement. In the event of any conflict, this Purchase Order shall prevail." },
  { num: "7.3", title: "Quality & Genuineness", text: "All equipment shall be brand new, genuine Fujitsu General make, of the model numbers stated in the BOQ, procured through authorised channels, with valid manufacturer's warranty. No substitution is permitted without the Buyer's prior written approval." },
  { num: "7.4", title: "Materials & Workmanship", text: "Copper piping shall be of refrigeration grade with wall thickness as per the manufacturer's VRF installation guidelines, with closed-cell insulation of appropriate thickness. All work shall be carried out by trained technicians as per the manufacturer's installation manual." },
  { num: "7.5", title: "Inspection & Testing", text: "The Buyer or its nominee may inspect materials on receipt and during installation. Pressure testing, vacuuming and commissioning shall be carried out in the presence of the Buyer's representative." },
  { num: "7.6", title: "Rejection & Replacement", text: "Any equipment or material found damaged, defective, short-supplied or not conforming to the specification shall be replaced by the Vendor free of cost within 15 days of intimation." },
  { num: "7.7", title: "Title & Risk", text: "Risk in the equipment shall remain with the Vendor until delivery and acceptance at site. Title shall pass to the Buyer on delivery and payment, whichever is later." },
  { num: "7.8", title: "Liquidated Damages", text: "For delay in delivery or commissioning attributable to the Vendor, liquidated damages at 0.5% of the value of the delayed portion per completed week of delay, subject to a maximum of 5% of the order value, may be deducted from amounts payable." },
  { num: "7.9", title: "Performance Guarantee", text: "The Buyer reserves the right to call for a Performance Bank Guarantee of 5% of the order value, valid for the warranty period plus 3 months, in lieu of the retention amount." },
  { num: "7.10", title: "Site Safety & Compliance", text: "The Vendor shall ensure that its personnel comply with all applicable labour, PF/ESI and safety laws and with the Buyer's site safety and bio-security rules, and use appropriate PPE, including for work at height. The Vendor shall be solely responsible for its personnel and sub-contractors." },
  { num: "7.11", title: "Force Majeure", text: "Neither party shall be liable for delay caused by events beyond its reasonable control, provided written notice is given within 7 days of occurrence. If such an event continues beyond 60 days, either party may terminate the unexecuted portion of the order." },
  { num: "7.12", title: "Termination", text: "The Buyer may terminate this order, wholly or in part, for material breach not remedied within 15 days of written notice. On termination, the Vendor shall refund advances received against the undelivered portion within 30 days." },
  { num: "7.13", title: "Indemnity", text: "The Vendor shall indemnify the Buyer against all claims, losses and damages arising from defective equipment, negligence of the Vendor's personnel, or damage to the Buyer's property during installation." },
  { num: "7.14", title: "Assignment & Sub-contracting", text: "The Vendor shall not assign or sub-contract this order, wholly or in part, without the Buyer's prior written consent." },
  { num: "7.15", title: "Amendments", text: "Any change to this order shall be valid only if issued as a written amendment to this Purchase Order and signed by the Buyer's authorised signatory." },
  { num: "7.16", title: "Governing Law & Disputes", text: "This order shall be governed by the laws of India. Disputes not resolved amicably within 30 days shall be referred to a sole arbitrator under the Arbitration and Conciliation Act, 1996. The seat and venue of arbitration shall be Muzaffarpur, Bihar, and the courts at Muzaffarpur shall have exclusive jurisdiction." },
];

export const SEED_SIGNATORIES = [
  { id: "sig-1", role: "Prepared by", dept: "Purchase", name: "Shubham Priyadarshi", date: "26/10/2026", sigImg: "/po2.jpg" },
  { id: "sig-2", role: "Checked by", dept: "Accounts & Finance", name: "Shivam Singh", date: "26/10/2026", sigImg: "/po1.jpg" },
  { id: "sig-3", role: "Approved by", dept: "Director / Authorised Signatory", name: "Sanjay Kumar Samdarshi", date: "26/10/2026", sigImg: "/po3.jpg" },
];

export const SIGNATORIES = SEED_SIGNATORIES;
