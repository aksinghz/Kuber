import {
  db,
  usersTable,
  companiesTable,
  contactsTable,
  productsTable,
  salesTable,
  purchasesTable,
  expensesTable,
  employeesTable,
  leadsTable,
  leadActivitiesTable,
  stockMovementsTable,
  incomeTable,
  activityLogsTable,
  projectsTable,
  tasksTable,
  purchaseReturnsTable,
} from "@workspace/db";
import { eq, sql } from "drizzle-orm";

// ─── Helpers ─────────────────────────────────────────────────────────────────
function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pick<T>(arr: T[]): T {
  return arr[rand(0, arr.length - 1)];
}
function randDate(daysBack: number = 365): Date {
  const d = new Date();
  d.setDate(d.getDate() - rand(0, daysBack));
  return d;
}
function phone() {
  return `9${rand(100000000, 999999999)}`;
}
function currency(min: number, max: number) {
  return (rand(min * 100, max * 100) / 100).toFixed(2);
}

// ─── Static lookup tables ─────────────────────────────────────────────────────
const FIRST_NAMES = [
  "Aarav","Vivaan","Aditya","Vihaan","Arjun","Sai","Reyansh","Ayaan","Atharv","Dhruv",
  "Kabir","Ishaan","Rohan","Shaurya","Ansh","Arnav","Karan","Pranav","Krish","Lakshay",
  "Priya","Ananya","Diya","Aisha","Kavya","Nisha","Pooja","Riya","Sneha","Tanvi",
  "Meera","Shruti","Aarti","Divya","Geeta","Heena","Ira","Jyoti","Komal","Lata",
  "Mansi","Neha","Puja","Radha","Seema","Tara","Uma","Vandana","Preeti","Sunita",
];
const LAST_NAMES = [
  "Sharma","Verma","Patel","Gupta","Singh","Kumar","Joshi","Mehta","Shah","Nair",
  "Iyer","Pillai","Rao","Reddy","Naidu","Menon","Desai","Bose","Das","Chatterjee",
  "Banerjee","Mukherjee","Ghosh","Chakraborty","Sen","Roy","Dutta","Bhatnagar","Mishra","Tiwari",
  "Pandey","Dubey","Srivastava","Chaudhary","Aggarwal","Garg","Mittal","Agarwal","Kapoor","Malhotra",
];
const CITIES = [
  { city: "Mumbai", state: "Maharashtra" },
  { city: "Delhi", state: "Delhi" },
  { city: "Bangalore", state: "Karnataka" },
  { city: "Chennai", state: "Tamil Nadu" },
  { city: "Hyderabad", state: "Telangana" },
  { city: "Pune", state: "Maharashtra" },
  { city: "Ahmedabad", state: "Gujarat" },
  { city: "Kolkata", state: "West Bengal" },
  { city: "Jaipur", state: "Rajasthan" },
  { city: "Surat", state: "Gujarat" },
  { city: "Lucknow", state: "Uttar Pradesh" },
  { city: "Kochi", state: "Kerala" },
  { city: "Chandigarh", state: "Punjab" },
  { city: "Bhopal", state: "Madhya Pradesh" },
  { city: "Nagpur", state: "Maharashtra" },
];
const DESIGNATIONS = [
  "Sales Executive","Account Manager","Operations Head","HR Executive","Finance Analyst",
  "Marketing Manager","Business Analyst","IT Support","Logistics Coordinator","Store Manager",
  "Procurement Officer","Quality Analyst","Customer Support","Admin Assistant","Project Lead",
  "Senior Developer","UX Designer","DevOps Engineer","Data Analyst","Legal Officer",
];
const DEPARTMENTS = ["Sales","Finance","HR","Operations","IT","Marketing","Logistics","Quality","Admin","Engineering"];
const EXPENSE_CATEGORIES = ["Rent","Utilities","Office Supplies","Travel","Marketing","Maintenance","Insurance","Salaries","Miscellaneous","Fuel","Food & Beverages","Courier","Software","Equipment","Printing"];
const INCOME_CATEGORIES = ["Sales","Service","Commission","Rental","Interest","Consulting","Franchise","Other"];
const PRODUCT_NAMES = [
  "Samsung Galaxy A54","iPhone 14","Redmi Note 13","Realme 11 Pro","OnePlus Nord 3",
  "Dell Laptop 15","HP Pavilion","Lenovo IdeaPad","Asus VivoBook","Acer Aspire",
  "Sony WH-1000XM5 Headphones","JBL Flip 6 Speaker","Boat Rockerz 550","Mi Smart TV 43","TCL LED TV 32",
  "Wireless Mouse","Mechanical Keyboard","USB-C Docking Station","HDMI Cable 2m","Power Bank 20000mAh",
  "Printer Ink Cartridge","A4 Paper Ream","Pen Drive 64GB","External SSD 1TB","Webcam HD 1080p",
  "LED Desk Lamp","Office Chair","Ergonomic Keyboard","Noise-Cancelling Earbuds","Smartwatch Series 8",
  "Tablet 10 inch","iPad Air Case","Screen Protector Pack","Phone Stand","Cable Organizer",
  "Router WiFi 6","Network Switch 8-Port","CCTV Camera","Ring Light 18 inch","Tripod Stand",
  "Bluetooth Speaker Mini","Gaming Headset","Graphic Card 6GB","RAM 16GB DDR5","SSD 512GB NVMe",
  "Motherboard B550","CPU Cooler","ATX Cabinet","SMPS 650W","Monitor 27 inch 4K",
];
const PRODUCT_CATEGORIES = ["Electronics","Accessories","Computers","Networking","Stationery","Furniture","Peripherals","Storage","Audio","Display"];
const PRODUCT_BRANDS = ["Samsung","Apple","OnePlus","Dell","HP","Lenovo","Asus","Sony","JBL","Boat","Xiaomi","Realme","LG","TCL","Generic","Anker","Seagate","Western Digital","TP-Link","Logitech"];
const LEAD_TITLES = [
  "Bulk Purchase Inquiry","Annual Contract Discussion","Product Demo Request","Reseller Partnership",
  "Office Setup Quote","Fleet Device Order","Service Contract Renewal","Wholesale Order",
  "Subscription Inquiry","IT Infrastructure Setup","Maintenance Contract","Hardware Upgrade Project",
  "New Branch Equipment","Year-end Purchase","Corporate Gift Order","E-commerce Integration",
];
const LEAD_SOURCES = ["website","referral","cold_call","email_campaign","social_media","trade_show","advertisement","walk_in","other"];
const LEAD_STATUSES = ["new","contacted","followup_scheduled","qualified","quotation_sent","negotiation","won","lost"];
const LEAD_PRIORITIES = ["low","medium","high"];
const COMPANY_NAMES = [
  "Tech Ventures Pvt Ltd","Green Solutions LLP","Sunrise Enterprises","Star Trading Co","Alpha Systems",
  "Bharat Electricals","Prime Tech India","Victory Exports","Excel Distributors","Future Corp",
  "National Traders","United Industries","Global Commerce","Bright Star Holdings","Pioneer Goods",
  "Reliance Retail","Fortune Supplies","Diamond Merchants","Golden Exports","Iron Gate Systems",
];
const ACTIVITY_TYPES = ["call","email","meeting","note","followup","demo","proposal","negotiation","closing"];
const ACTIVITY_TITLES = [
  "Initial call made","Follow-up email sent","Meeting scheduled","Demo presented","Proposal discussed",
  "Price negotiation","Contract terms discussed","Technical requirements shared","Site visit completed","Closing call done",
  "WhatsApp follow-up","Left voicemail","Sent product catalogue","Shared pricing sheet","Discussed payment terms",
];
const SALE_STATUSES = ["paid","partial","unpaid","draft","cancelled"];
const PURCHASE_STATUSES = ["received","partial","pending","draft","cancelled"];
const PURCHASE_RETURN_REASONS = ["Defective items","Wrong product delivered","Quality not as expected","Excess quantity ordered","Customer cancellation","Damaged in transit"];
const PAYMENT_MODES = ["cash","bank","upi","cheque","card","online"];
const PROJECT_NAMES = [
  "ERP Implementation","Website Revamp","Mobile App Development","Digital Marketing Campaign",
  "Warehouse Automation","HR System Upgrade","Accounting Software Migration","Customer Portal",
  "Supply Chain Optimization","Product Catalog Update","Sales Dashboard","CRM Integration",
  "Security Audit","Cloud Migration","Data Analytics Setup","E-commerce Platform",
  "Inventory Recount","Brand Identity Project","Logistics Optimization","Staff Training Program",
];
const TASK_TITLES = [
  "Research and analysis","Design mockups","Backend development","Frontend integration","Testing & QA",
  "Documentation","Deployment setup","Client review","Stakeholder meeting","Budget approval",
  "Requirements gathering","Prototype creation","API development","Database optimization","Security review",
  "User acceptance testing","Performance testing","Code review","Bug fixing","Go-live preparation",
];
const TASK_STATUSES = ["todo","in_progress","done","blocked"];
const TASK_PRIORITIES = ["low","medium","high","urgent"];
const LOG_ACTIONS = ["create","update","delete","view","login","logout","export","import","approve","reject"];
const LOG_MODULES = ["contacts","leads","sales","purchases","expenses","inventory","products","employees","projects","hr","accounts"];

function fullName() {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}
function email(name: string, idx: number) {
  return `${name.toLowerCase().replace(/\s+/g, ".")}.${idx}@example.com`;
}

async function bulkSeed() {
  console.log("🌱 Starting bulk seed (100–200 per module)...\n");

  // ─── Get company IDs ───────────────────────────────────────────────────────
  const companies = await db.select().from(companiesTable).limit(2);
  if (companies.length === 0) {
    console.error("❌ No companies found. Run the base seed first: pnpm --filter @workspace/scripts run seed");
    process.exit(1);
  }
  const company1Id = companies[0].id;
  const company2Id = companies.length > 1 ? companies[1].id : companies[0].id;

  // Get user IDs for references
  const users = await db.select().from(usersTable).limit(20);
  const userIds = users.map(u => u.id);

  console.log(`✅ Using companies: ${companies.map(c => c.name).join(", ")}`);
  console.log(`✅ Found ${users.length} users for references\n`);

  // ─── CONTACTS (150) ────────────────────────────────────────────────────────
  console.log("📇 Seeding contacts...");
  const contactTypes = ["customer", "customer", "customer", "supplier", "supplier", "lead"];
  const contactsToInsert = Array.from({ length: 150 }, (_, i) => {
    const name = fullName();
    const loc = pick(CITIES);
    const type = pick(contactTypes);
    const gstinStates = ["27", "07", "19", "33", "06", "08", "24", "29", "21", "09"];
    const hasGstin = type !== "lead" && Math.random() > 0.4;
    return {
      companyId: i % 3 === 0 ? company2Id : company1Id,
      type,
      name,
      phone: phone(),
      email: email(name, 1000 + i),
      gstin: hasGstin ? `${pick(gstinStates)}AAAAA${String(i).padStart(4, "0")}A1Z5` : null,
      address: `${rand(1, 200)}, ${pick(["Main Road", "MG Road", "Gandhi Nagar", "Nehru Street", "Park Avenue"])}`,
      city: loc.city,
      state: loc.state,
      creditLimit: type === "customer" ? currency(10000, 200000) : null,
      currentDue: "0.00",
    };
  });
  const insertedContacts = await db.insert(contactsTable).values(contactsToInsert).returning();
  console.log(`  ✅ ${insertedContacts.length} contacts added\n`);

  // ─── PRODUCTS (100) ────────────────────────────────────────────────────────
  console.log("📦 Seeding products...");
  const productsToInsert = Array.from({ length: 100 }, (_, i) => {
    const baseName = pick(PRODUCT_NAMES);
    const name = i < PRODUCT_NAMES.length ? baseName : `${baseName} ${pick(["Pro", "Plus", "Max", "Lite", "SE", "XL"])}`;
    const category = pick(PRODUCT_CATEGORIES);
    const brand = pick(PRODUCT_BRANDS);
    const isService = Math.random() < 0.08;
    const purchasePrice = isService ? 0 : rand(200, 80000);
    const sellingPrice = isService ? rand(500, 10000) : Math.round(purchasePrice * (1 + rand(10, 40) / 100));
    return {
      companyId: i % 4 === 0 ? company2Id : company1Id,
      name: `${name} (${i + 1})`,
      sku: `SKU-${String(i + 1000).padStart(5, "0")}`,
      hsnCode: pick(["8517", "8518", "8473", "8536", "9999", "998314", "3919", "8504", "8471", "8528"]),
      category,
      brand,
      unit: isService ? "SERVICE" : pick(["PCS", "BOX", "PACK", "SET", "UNIT"]),
      productType: isService ? "service" : "single",
      purchasePrice: purchasePrice.toFixed(2),
      sellingPrice: sellingPrice.toFixed(2),
      gstRate: pick(["5", "12", "18", "28"]),
      currentStock: isService ? "0" : String(rand(0, 200)),
      alertQuantity: isService ? null : String(rand(2, 20)),
    };
  });
  const insertedProducts = await db.insert(productsTable).values(productsToInsert).returning();
  console.log(`  ✅ ${insertedProducts.length} products added\n`);

  // ─── STOCK MOVEMENTS (150) ─────────────────────────────────────────────────
  console.log("🏭 Seeding stock movements...");
  const physicalProducts = insertedProducts.filter(p => p.productType !== "service");
  const stockMovTypes = ["stock_in", "stock_in", "stock_in", "stock_out", "stock_out", "adjustment"];
  const stockMovRefTypes = ["purchase", "sale", "opening_stock", "adjustment", "return", "damage"];
  const stockMovsToInsert = Array.from({ length: 150 }, (_, i) => {
    const product = pick(physicalProducts);
    const movType = pick(stockMovTypes);
    return {
      companyId: product.companyId,
      productId: product.id,
      movementType: movType,
      quantity: String(rand(1, 50)),
      rate: (parseFloat(product.purchasePrice ?? "0") * (1 + rand(-5, 5) / 100)).toFixed(2),
      referenceType: pick(stockMovRefTypes),
      notes: `${movType === "stock_in" ? "Received" : "Issued"} ${rand(1, 50)} units - Batch ${String(i + 1).padStart(3, "0")}`,
      createdAt: randDate(365),
    };
  });
  await db.insert(stockMovementsTable).values(stockMovsToInsert);
  console.log(`  ✅ 150 stock movements added\n`);

  // ─── LEADS (150) ───────────────────────────────────────────────────────────
  console.log("🎯 Seeding leads...");
  const leadsToInsert = Array.from({ length: 150 }, (_, i) => {
    const cName = fullName();
    const company = pick(COMPANY_NAMES);
    const status = pick(LEAD_STATUSES);
    const assignedUser = userIds.length > 0 ? pick(userIds) : null;
    const isWon = status === "won";
    const isLost = status === "lost";
    return {
      companyId: i % 4 === 0 ? company2Id : company1Id,
      title: `${pick(LEAD_TITLES)} - ${company}`,
      contactName: cName,
      contactEmail: email(cName, 2000 + i),
      contactPhone: phone(),
      contactCompany: company,
      source: pick(LEAD_SOURCES),
      status,
      priority: pick(LEAD_PRIORITIES),
      value: currency(5000, 1000000),
      notes: `Lead #${i + 1}: Potential ${pick(["high-value", "recurring", "one-time", "strategic"])} client from ${pick(CITIES).city}.`,
      assignedToId: assignedUser,
      assignedToName: assignedUser ? pick(users).name : null,
      createdById: assignedUser,
      createdByName: assignedUser ? pick(users).name : null,
      wonAt: isWon ? randDate(180) : null,
      lostAt: isLost ? randDate(180) : null,
      lostReason: isLost ? pick(["Budget constraint","Chose competitor","No response","Project cancelled","Pricing mismatch"]) : null,
      nextFollowupDate: (!isWon && !isLost) ? (() => { const d = new Date(); d.setDate(d.getDate() + rand(1, 30)); return d; })() : null,
      qualBudget: Math.random() > 0.5,
      qualRequirement: Math.random() > 0.5,
      qualDecisionMaker: Math.random() > 0.5,
      qualTimeline: Math.random() > 0.5,
      createdAt: randDate(365),
    };
  });
  const insertedLeads = await db.insert(leadsTable).values(leadsToInsert).returning();
  console.log(`  ✅ ${insertedLeads.length} leads added\n`);

  // ─── LEAD ACTIVITIES (15 per lead sampled → ~300 total) ───────────────────
  console.log("📝 Seeding lead activities...");
  const sampleLeads = insertedLeads.slice(0, 20); // 20 leads × 15 activities = 300
  const leadActivitiesToInsert: any[] = [];
  for (const lead of sampleLeads) {
    const count = rand(10, 15);
    for (let j = 0; j < count; j++) {
      const u = userIds.length > 0 ? pick(users) : null;
      leadActivitiesToInsert.push({
        leadId: lead.id,
        companyId: lead.companyId,
        type: pick(ACTIVITY_TYPES),
        title: pick(ACTIVITY_TITLES),
        description: `Activity log ${j + 1} for lead "${lead.title}". ${pick(["Positive response received.","No answer.","Will call back.","Requested demo.","Interested in pricing.","Needs approval.","Decision pending."])}`,
        performedById: u?.id ?? null,
        performedByName: u?.name ?? null,
        nextFollowupDate: Math.random() > 0.5 ? (() => { const d = new Date(); d.setDate(d.getDate() + rand(1, 14)); return d; })() : null,
        createdAt: randDate(180),
      });
    }
  }
  await db.insert(leadActivitiesTable).values(leadActivitiesToInsert);
  console.log(`  ✅ ${leadActivitiesToInsert.length} lead activities added\n`);

  // ─── SALES / INVOICES (150) ────────────────────────────────────────────────
  console.log("🧾 Seeding sales invoices...");
  const customerContacts = insertedContacts.filter(c => c.type === "customer");
  const salesToInsert = Array.from({ length: 150 }, (_, i) => {
    const contact = customerContacts.length > 0 ? pick(customerContacts) : null;
    const qty1 = rand(1, 10);
    const rate1 = rand(500, 50000);
    const qty2 = rand(1, 5);
    const rate2 = rand(200, 5000);
    const subtotal = qty1 * rate1 + qty2 * rate2;
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;
    const status = pick(SALE_STATUSES);
    const paidAmt = status === "paid" ? total : status === "partial" ? Math.round(total * rand(20, 80) / 100) : 0;
    const invoiceDate = randDate(365);
    const dueDate = new Date(invoiceDate);
    dueDate.setDate(dueDate.getDate() + pick([15, 30, 45, 60]));
    const product1 = pick(insertedProducts);
    const product2 = pick(insertedProducts);
    return {
      companyId: contact?.companyId ?? company1Id,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(5000 + i).padStart(5, "0")}`,
      contactId: contact?.id ?? null,
      contactName: contact?.name ?? `Walk-in Customer ${i + 1}`,
      invoiceDate,
      dueDate,
      status,
      items: [
        { productId: product1.id, productName: product1.name, quantity: qty1, unit: product1.unit, rate: rate1, gstRate: 18, gstAmount: Math.round(qty1 * rate1 * 0.18), amount: qty1 * rate1 },
        { productId: product2.id, productName: product2.name, quantity: qty2, unit: product2.unit, rate: rate2, gstRate: 18, gstAmount: Math.round(qty2 * rate2 * 0.18), amount: qty2 * rate2 },
      ],
      subtotal: subtotal.toFixed(2),
      discountAmount: "0.00",
      taxAmount: tax.toFixed(2),
      totalAmount: total.toFixed(2),
      paidAmount: paidAmt.toFixed(2),
      dueAmount: (total - paidAmt).toFixed(2),
      notes: status === "cancelled" ? "Order cancelled by customer." : `Invoice for ${contact?.name ?? "customer"}.`,
    };
  });
  const insertedSales = await db.insert(salesTable).values(salesToInsert).returning();
  console.log(`  ✅ ${insertedSales.length} sales invoices added\n`);

  // ─── PURCHASES (150) ──────────────────────────────────────────────────────
  console.log("🛒 Seeding purchases...");
  const supplierContacts = insertedContacts.filter(c => c.type === "supplier");
  const purchasesToInsert = Array.from({ length: 150 }, (_, i) => {
    const contact = supplierContacts.length > 0 ? pick(supplierContacts) : null;
    const qty1 = rand(5, 100);
    const rate1 = rand(200, 45000);
    const qty2 = rand(2, 50);
    const rate2 = rand(100, 10000);
    const subtotal = qty1 * rate1 + qty2 * rate2;
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;
    const status = pick(PURCHASE_STATUSES);
    const paidAmt = status === "received" ? total : status === "partial" ? Math.round(total * rand(20, 80) / 100) : 0;
    const purchaseDate = randDate(365);
    const dueDate = new Date(purchaseDate);
    dueDate.setDate(dueDate.getDate() + pick([15, 30, 45, 60]));
    const product1 = pick(insertedProducts);
    const product2 = pick(insertedProducts);
    return {
      companyId: contact?.companyId ?? company1Id,
      purchaseNumber: `PO-${new Date().getFullYear()}-${String(3000 + i).padStart(5, "0")}`,
      contactId: contact?.id ?? null,
      contactName: contact?.name ?? `Supplier ${i + 1}`,
      purchaseDate,
      dueDate,
      status,
      items: [
        { productId: product1.id, productName: product1.name, quantity: qty1, unit: product1.unit, rate: rate1, gstRate: 18, gstAmount: Math.round(qty1 * rate1 * 0.18), amount: qty1 * rate1 },
        { productId: product2.id, productName: product2.name, quantity: qty2, unit: product2.unit, rate: rate2, gstRate: 18, gstAmount: Math.round(qty2 * rate2 * 0.18), amount: qty2 * rate2 },
      ],
      subtotal: subtotal.toFixed(2),
      taxAmount: tax.toFixed(2),
      totalAmount: total.toFixed(2),
      paidAmount: paidAmt.toFixed(2),
      dueAmount: (total - paidAmt).toFixed(2),
      paymentMethod: pick(PAYMENT_MODES),
      notes: `Purchase from ${contact?.name ?? "supplier"} - Batch ${String(i + 1).padStart(3, "0")}`,
      referenceNo: `REF-${rand(10000, 99999)}`,
    };
  });
  const insertedPurchases = await db.insert(purchasesTable).values(purchasesToInsert).returning();
  console.log(`  ✅ ${insertedPurchases.length} purchases added\n`);

  // ─── PURCHASE RETURNS (100) ────────────────────────────────────────────────
  console.log("↩️  Seeding purchase returns...");
  const purchaseReturnsToInsert = Array.from({ length: 100 }, (_, i) => {
    const contact = supplierContacts.length > 0 ? pick(supplierContacts) : null;
    const product = pick(insertedProducts);
    const qty = rand(1, 20);
    const rate = rand(200, 10000);
    const total = qty * rate;
    const returnDate = randDate(365);
    return {
      companyId: contact?.companyId ?? company1Id,
      returnNumber: `PR-${new Date().getFullYear()}-${String(2000 + i).padStart(5, "0")}`,
      returnDate,
      contactId: contact?.id ?? null,
      contactName: contact?.name ?? `Supplier ${i + 1}`,
      items: [{ productId: product.id, productName: product.name, quantity: qty, rate, amount: total }],
      totalAmount: total.toFixed(2),
      reason: pick(PURCHASE_RETURN_REASONS),
      status: pick(["pending", "approved", "rejected"]),
    };
  });
  await db.insert(purchaseReturnsTable).values(purchaseReturnsToInsert);
  console.log(`  ✅ 100 purchase returns added\n`);

  // ─── EXPENSES (150) ───────────────────────────────────────────────────────
  console.log("💸 Seeding expenses...");
  const expensesToInsert = Array.from({ length: 150 }, (_, i) => {
    const amount = rand(500, 50000);
    const gst = Math.random() > 0.4 ? Math.round(amount * 0.18) : 0;
    return {
      companyId: i % 4 === 0 ? company2Id : company1Id,
      category: pick(EXPENSE_CATEGORIES),
      description: `${pick(EXPENSE_CATEGORIES)} expense - ${pick(["Monthly","Quarterly","Annual","One-time"])} - ${rand(2025, 2026)}`,
      amount: amount.toFixed(2),
      gstAmount: gst.toFixed(2),
      expenseDate: randDate(365),
      paymentMode: pick(PAYMENT_MODES),
      reference: `EXP-${rand(10000, 99999)}`,
    };
  });
  await db.insert(expensesTable).values(expensesToInsert);
  console.log(`  ✅ 150 expenses added\n`);

  // ─── INCOME (150) ─────────────────────────────────────────────────────────
  console.log("💰 Seeding income records...");
  const incomeToInsert = Array.from({ length: 150 }, (_, i) => {
    const amount = rand(5000, 500000);
    const tax = Math.random() > 0.5 ? Math.round(amount * 0.18) : 0;
    const contact = customerContacts.length > 0 ? pick(customerContacts) : null;
    return {
      companyId: i % 4 === 0 ? company2Id : company1Id,
      title: `${pick(INCOME_CATEGORIES)} Income - ${pick(["January","February","March","April","May","June","July","August","September","October","November","December"])} ${pick([2025, 2026])}`,
      category: pick(INCOME_CATEGORIES),
      amount: amount.toFixed(2),
      taxAmount: tax.toFixed(2),
      incomeDate: randDate(365),
      paymentMode: pick(PAYMENT_MODES),
      referenceNo: `INC-${rand(10000, 99999)}`,
      contactId: contact?.id ?? null,
      contactName: contact?.name ?? null,
      notes: `Income record #${i + 1}`,
    };
  });
  await db.insert(incomeTable).values(incomeToInsert);
  console.log(`  ✅ 150 income records added\n`);

  // ─── EMPLOYEES (100) ──────────────────────────────────────────────────────
  console.log("👥 Seeding employees...");
  const employeesToInsert = Array.from({ length: 100 }, (_, i) => {
    const name = fullName();
    const joining = randDate(1825); // up to 5 years
    return {
      companyId: i % 3 === 0 ? company2Id : company1Id,
      name,
      employeeCode: `EMP-BULK-${String(i + 1).padStart(4, "0")}`,
      designation: pick(DESIGNATIONS),
      department: pick(DEPARTMENTS),
      phone: phone(),
      email: email(name, 3000 + i),
      salary: currency(15000, 150000),
      joiningDate: joining,
    };
  });
  await db.insert(employeesTable).values(employeesToInsert);
  console.log(`  ✅ 100 employees added\n`);

  // ─── PROJECTS (20) ────────────────────────────────────────────────────────
  console.log("🗂️  Seeding projects...");
  const COLORS = ["#6366f1","#f59e0b","#10b981","#ef4444","#3b82f6","#8b5cf6","#06b6d4","#84cc16"];
  const PROJECT_STATUSES = ["active","active","active","completed","on_hold","cancelled"];
  const projectsToInsert = PROJECT_NAMES.map((name, i) => ({
    companyId: i % 3 === 0 ? company2Id : company1Id,
    name: `${name} ${2025 + (i % 2)}`,
    description: `${name} project to improve business operations and drive growth.`,
    status: pick(PROJECT_STATUSES),
    color: pick(COLORS),
    createdByUserId: userIds.length > 0 ? pick(userIds) : null,
  }));
  const insertedProjects = await db.insert(projectsTable).values(projectsToInsert).returning();
  console.log(`  ✅ ${insertedProjects.length} projects added\n`);

  // ─── TASKS (200) ──────────────────────────────────────────────────────────
  console.log("✅ Seeding tasks...");
  const tasksToInsert = Array.from({ length: 200 }, (_, i) => {
    const project = pick(insertedProjects);
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + rand(-30, 90));
    return {
      projectId: project.id,
      companyId: project.companyId,
      title: `${pick(TASK_TITLES)} - ${project.name} #${i + 1}`,
      description: `Task ${i + 1}: ${pick(["Complete the implementation","Review and update","Coordinate with team","Prepare report","Conduct analysis","Schedule meeting","Create documentation","Test functionality"])} for ${project.name}.`,
      status: pick(TASK_STATUSES),
      priority: pick(TASK_PRIORITIES),
      dueDate,
      order: i,
      createdByUserId: userIds.length > 0 ? pick(userIds) : null,
    };
  });
  await db.insert(tasksTable).values(tasksToInsert);
  console.log(`  ✅ 200 tasks added\n`);

  // ─── ACTIVITY LOGS (200) ──────────────────────────────────────────────────
  console.log("📊 Seeding activity logs...");
  const activityLogsToInsert = Array.from({ length: 200 }, (_, i) => {
    const userId = userIds.length > 0 ? pick(userIds) : null;
    const module = pick(LOG_MODULES);
    const action = pick(LOG_ACTIONS);
    const entityId = String(rand(1, 500));
    return {
      userId,
      action,
      module,
      entityType: module,
      entityId,
      ipAddress: `192.168.${rand(1, 10)}.${rand(1, 254)}`,
      userAgent: pick(["Mozilla/5.0 Chrome/120","Mozilla/5.0 Firefox/121","Mozilla/5.0 Safari/17","Mozilla/5.0 Edge/120"]),
      metadata: {
        description: `User ${action}d a ${module} record`,
        recordId: entityId,
        timestamp: new Date().toISOString(),
      },
      createdAt: randDate(90),
    };
  });
  await db.insert(activityLogsTable).values(activityLogsToInsert);
  console.log(`  ✅ 200 activity logs added\n`);

  // ─── Summary ──────────────────────────────────────────────────────────────
  console.log("🎉 Bulk seed complete! Summary:");
  console.log("   • Contacts:         150");
  console.log("   • Products:         100");
  console.log("   • Stock Movements:  150");
  console.log("   • Leads:            150");
  console.log("   • Lead Activities:  ~200+ (10–15 per 20 leads)");
  console.log("   • Sales Invoices:   150");
  console.log("   • Purchases:        150");
  console.log("   • Purchase Returns: 100");
  console.log("   • Expenses:         150");
  console.log("   • Income Records:   150");
  console.log("   • Employees:        100");
  console.log("   • Projects:          20");
  console.log("   • Tasks:            200");
  console.log("   • Activity Logs:    200");
  process.exit(0);
}

bulkSeed().catch(err => {
  console.error("❌ Bulk seed failed:", err);
  process.exit(1);
});
