import { db, usersTable, companiesTable, userCompaniesTable, contactsTable, productsTable, salesTable, purchasesTable, expensesTable, employeesTable, leadsTable, stockMovementsTable } from "@workspace/db";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("🌱 Seeding database...");

  const passwordHash = await bcrypt.hash("demo123", 10);
  const existingUser = await db.select().from(usersTable).where(eq(usersTable.email, "demo@kuber.in")).limit(1);

  let userId: number;
  if (existingUser.length > 0) {
    userId = existingUser[0].id;
    console.log("✅ User already exists, skipping...");
  } else {
    const [user] = await db.insert(usersTable).values({
      email: "demo@kuber.in",
      passwordHash,
      name: "Admin User",
      role: "super_admin",
    }).returning();
    userId = user.id;
    console.log("✅ Demo user created: demo@kuber.in / demo123");
  }

  const existingCompany1 = await db.select().from(companiesTable).where(eq(companiesTable.name, "Sharma Traders Pvt Ltd")).limit(1);
  const existingCompany2 = await db.select().from(companiesTable).where(eq(companiesTable.name, "Delhi Tech Solutions")).limit(1);

  let company1Id: number;
  let company2Id: number;

  const company1Fields = {
    name: "Sharma Traders Pvt Ltd",
    legalName: "Sharma Traders Private Limited",
    gstin: "27AAAAA0000A1Z5",
    pan: "AAAAA0000A",
    phone: "+91-9876543210",
    email: "info@sharmatraders.com",
    address: "Shop No. 12, Linking Road",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400050",
    country: "India",
    currency: "INR",
    financialYearStart: "04-01",
    website: "https://www.sharmatraders.com",
    bankName: "HDFC Bank",
    bankAccountNumber: "50100123456789",
    bankIfsc: "HDFC0001234",
    bankAccountHolder: "Sharma Traders Private Limited",
    bankBranch: "Linking Road, Mumbai",
    upiId: "sharmatraders@hdfcbank",
    msmeNumber: "MH-2019-0012345",
    cin: "U51900MH2010PTC123456",
    invoicePrefix: "ST",
    invoiceNotes: "Thank you for your business! Payment due within 30 days. For queries, contact accounts@sharmatraders.com.",
    logo: "https://placehold.co/200x200/2563eb/ffffff?text=ST",
  };
  const company2Fields = {
    name: "Delhi Tech Solutions",
    legalName: "Delhi Tech Solutions LLP",
    gstin: "07BBBBB0000B1Z5",
    pan: "BBBBB0000B",
    phone: "+91-9876543211",
    email: "info@delhitech.com",
    address: "C-45, Connaught Place",
    city: "New Delhi",
    state: "Delhi",
    pincode: "110001",
    country: "India",
    currency: "INR",
    financialYearStart: "04-01",
    website: "https://www.delhitechsolutions.in",
    bankName: "ICICI Bank",
    bankAccountNumber: "002201234567890",
    bankIfsc: "ICIC0000022",
    bankAccountHolder: "Delhi Tech Solutions LLP",
    bankBranch: "Connaught Place, New Delhi",
    upiId: "delhitech@icici",
    msmeNumber: "DL-2020-0098765",
    cin: "AAA-0887",
    invoicePrefix: "DTS",
    invoiceNotes: "GST registered entity. E-way bill mandatory for goods above Rs 50,000. Contact billing@delhitechsolutions.in for invoice queries.",
    logo: "https://placehold.co/200x200/16a34a/ffffff?text=DTS",
  };

  if (existingCompany1.length > 0 || existingCompany2.length > 0) {
    if (existingCompany1.length > 0) {
      company1Id = existingCompany1[0].id;
      await db.update(companiesTable).set({
        website: company1Fields.website, bankName: company1Fields.bankName,
        bankAccountNumber: company1Fields.bankAccountNumber, bankIfsc: company1Fields.bankIfsc,
        bankAccountHolder: company1Fields.bankAccountHolder, bankBranch: company1Fields.bankBranch,
        upiId: company1Fields.upiId, msmeNumber: company1Fields.msmeNumber,
        cin: company1Fields.cin, invoicePrefix: company1Fields.invoicePrefix,
        invoiceNotes: company1Fields.invoiceNotes, logo: company1Fields.logo,
      }).where(eq(companiesTable.id, company1Id));
      console.log("✅ Company 1 updated with full details");
    } else {
      const [c1] = await db.insert(companiesTable).values(company1Fields).returning();
      company1Id = c1.id;
      console.log("✅ Company 1 created");
    }

    if (existingCompany2.length > 0) {
      company2Id = existingCompany2[0].id;
      await db.update(companiesTable).set({
        website: company2Fields.website, bankName: company2Fields.bankName,
        bankAccountNumber: company2Fields.bankAccountNumber, bankIfsc: company2Fields.bankIfsc,
        bankAccountHolder: company2Fields.bankAccountHolder, bankBranch: company2Fields.bankBranch,
        upiId: company2Fields.upiId, msmeNumber: company2Fields.msmeNumber,
        cin: company2Fields.cin, invoicePrefix: company2Fields.invoicePrefix,
        invoiceNotes: company2Fields.invoiceNotes, logo: company2Fields.logo,
      }).where(eq(companiesTable.id, company2Id));
      console.log("✅ Company 2 updated with full details");
    } else {
      const [c2] = await db.insert(companiesTable).values(company2Fields).returning();
      company2Id = c2.id;
      console.log("✅ Company 2 created");
    }

    const allComp2Employees = [
      { companyId: company2Id, name: "Arjun Khanna",      employeeCode: "DTS001", designation: "CTO",                   department: "Technology",  phone: "9871234501", email: "arjun@delhitechsolutions.in",   salary: "120000", joiningDate: new Date("2020-06-01") },
      { companyId: company2Id, name: "Neha Agarwal",      employeeCode: "DTS002", designation: "Project Manager",       department: "PMO",         phone: "9871234502", email: "neha@delhitechsolutions.in",    salary: "85000",  joiningDate: new Date("2020-09-15") },
      { companyId: company2Id, name: "Varun Malhotra",    employeeCode: "DTS003", designation: "Senior Developer",      department: "Engineering", phone: "9871234503", email: "varun@delhitechsolutions.in",   salary: "75000",  joiningDate: new Date("2021-01-10") },
      { companyId: company2Id, name: "Pooja Kapoor",      employeeCode: "DTS004", designation: "UX Designer",           department: "Design",      phone: "9871234504", email: "pooja@delhitechsolutions.in",   salary: "60000",  joiningDate: new Date("2021-04-01") },
      { companyId: company2Id, name: "Rahul Bose",        employeeCode: "DTS005", designation: "Business Analyst",      department: "Analytics",   phone: "9871234505", email: "rahul@delhitechsolutions.in",   salary: "65000",  joiningDate: new Date("2021-07-01") },
      { companyId: company2Id, name: "Divya Srivastava",  employeeCode: "DTS006", designation: "QA Engineer",           department: "Quality",     phone: "9871234506", email: "divya@delhitechsolutions.in",   salary: "50000",  joiningDate: new Date("2022-01-15") },
      { companyId: company2Id, name: "Sandeep Rao",       employeeCode: "DTS007", designation: "DevOps Engineer",       department: "Engineering", phone: "9871234507", email: "sandeep@delhitechsolutions.in", salary: "70000",  joiningDate: new Date("2022-03-01") },
      { companyId: company2Id, name: "Meghna Tripathi",   employeeCode: "DTS008", designation: "HR Manager",            department: "HR",          phone: "9871234508", email: "meghna@delhitechsolutions.in",  salary: "55000",  joiningDate: new Date("2022-06-01") },
      { companyId: company2Id, name: "Vikrant Singh",     employeeCode: "DTS009", designation: "Sales Executive",       department: "Sales",       phone: "9871234509", email: "vikrant@delhitechsolutions.in", salary: "40000",  joiningDate: new Date("2023-02-01") },
      { companyId: company2Id, name: "Priyanka Nair",     employeeCode: "DTS010", designation: "Finance Manager",       department: "Finance",     phone: "9871234510", email: "priyanka@delhitechsolutions.in",salary: "80000",  joiningDate: new Date("2023-05-15") },
    ];
    const existingComp2Employees = await db.select().from(employeesTable).where(eq(employeesTable.companyId, company2Id));
    const existingComp2Codes = new Set(existingComp2Employees.map(e => e.employeeCode));
    const comp2ToInsert = allComp2Employees.filter(e => !existingComp2Codes.has(e.employeeCode));
    if (comp2ToInsert.length > 0) {
      await db.insert(employeesTable).values(comp2ToInsert);
      console.log(`✅ ${comp2ToInsert.length} employees seeded for company 2`);
    } else {
      console.log("✅ Company 2 employees already exist, skipping...");
    }

    const allComp1Employees = [
      { companyId: company1Id, name: "Ravi Sharma",       employeeCode: "EMP001", designation: "Sales Manager",         department: "Sales",       phone: "9876543220", email: "ravi@sharmatraders.com",       salary: "45000", joiningDate: new Date("2022-04-01") },
      { companyId: company1Id, name: "Sunita Verma",      employeeCode: "EMP002", designation: "Accountant",            department: "Finance",     phone: "9876543221", email: "sunita@sharmatraders.com",     salary: "35000", joiningDate: new Date("2022-06-15") },
      { companyId: company1Id, name: "Kiran Mehta",       employeeCode: "EMP003", designation: "Store Manager",         department: "Operations",  phone: "9876543222", email: "kiran@sharmatraders.com",      salary: "30000", joiningDate: new Date("2023-01-10") },
      { companyId: company1Id, name: "Anjali Desai",      employeeCode: "EMP004", designation: "HR Executive",          department: "HR",          phone: "9876543223", email: "anjali@sharmatraders.com",     salary: "28000", joiningDate: new Date("2023-03-01") },
      { companyId: company1Id, name: "Manoj Tiwari",      employeeCode: "EMP005", designation: "IT Support",            department: "IT",          phone: "9876543224", email: "manoj@sharmatraders.com",      salary: "32000", joiningDate: new Date("2023-06-01") },
      { companyId: company1Id, name: "Preeti Bhatia",     employeeCode: "EMP006", designation: "Sales Executive",       department: "Sales",       phone: "9876543225", email: "preeti@sharmatraders.com",     salary: "22000", joiningDate: new Date("2023-08-15") },
      { companyId: company1Id, name: "Rohit Pillai",      employeeCode: "EMP007", designation: "Logistics Coordinator", department: "Logistics",   phone: "9876543226", email: "rohit@sharmatraders.com",      salary: "26000", joiningDate: new Date("2023-10-01") },
      { companyId: company1Id, name: "Kavita Joshi",      employeeCode: "EMP008", designation: "Admin Assistant",       department: "Admin",       phone: "9876543227", email: "kavita@sharmatraders.com",     salary: "20000", joiningDate: new Date("2024-01-05") },
      { companyId: company1Id, name: "Deepak Choudhary",  employeeCode: "EMP009", designation: "Warehouse Incharge",    department: "Logistics",   phone: "9876543228", email: "deepak@sharmatraders.com",     salary: "24000", joiningDate: new Date("2024-03-20") },
      { companyId: company1Id, name: "Shalini Gupta",     employeeCode: "EMP010", designation: "Finance Analyst",       department: "Finance",     phone: "9876543229", email: "shalini@sharmatraders.com",    salary: "38000", joiningDate: new Date("2024-05-01") },
    ];
    const existingComp1Employees = await db.select().from(employeesTable).where(eq(employeesTable.companyId, company1Id));
    const existingComp1Codes = new Set(existingComp1Employees.map(e => e.employeeCode));
    const comp1ToInsert = allComp1Employees.filter(e => !existingComp1Codes.has(e.employeeCode));
    if (comp1ToInsert.length > 0) {
      await db.insert(employeesTable).values(comp1ToInsert);
      console.log(`✅ ${comp1ToInsert.length} employees seeded for company 1`);
    } else {
      console.log("✅ Company 1 employees already exist, skipping...");
    }

    const userRoles = [
      "admin", "hr_manager", "account_manager", "contact_manager", "product_manager",
      "inventory_manager", "purchase_manager", "ca", "project_manager", "admin",
      "hr_manager", "account_manager", "contact_manager", "product_manager",
      "inventory_manager", "purchase_manager", "ca", "project_manager", "admin", "hr_manager",
    ] as const;
    const moduleAccessSets = [
      ["sales", "purchases", "expenses", "contacts"],
      ["hr", "employees", "payroll"],
      ["sales", "invoices", "expenses", "reports"],
      ["contacts", "leads", "sales"],
      ["products", "inventory", "purchases"],
      ["inventory", "stock", "products"],
      ["purchases", "suppliers", "expenses"],
      ["accounts", "reports", "tax"],
      ["projects", "tasks", "reports"],
      ["sales", "purchases", "inventory", "expenses", "contacts"],
      ["hr", "employees", "attendance", "payroll"],
      ["sales", "invoices", "reports"],
      ["contacts", "leads", "crm"],
      ["products", "catalog", "inventory"],
      ["inventory", "warehouse", "logistics"],
      ["purchases", "vendors", "expenses"],
      ["accounts", "gst", "tds", "reports"],
      ["projects", "milestones", "billing"],
      ["sales", "leads", "contacts", "reports"],
      ["hr", "recruitment", "onboarding"],
    ];
    const userNames = [
      "Amit Sharma",      "Babita Verma",    "Chetan Patel",     "Divya Joshi",
      "Eshan Gupta",      "Falguni Mehta",   "Gaurav Nair",      "Hina Kapoor",
      "Ishaan Bose",      "Jyoti Agarwal",   "Karan Malhotra",   "Lalita Singh",
      "Manish Tiwari",    "Nalini Desai",    "Omkar Pillai",     "Priya Choudhary",
      "Qadir Khan",       "Rupa Srivastava", "Siddharth Rao",    "Tanvi Kulkarni",
    ];

    let newUserCount = 0;
    for (let i = 1; i <= 20; i++) {
      const email = `user${i}@kuber.in`;
      const companyId = i <= 10 ? company1Id : company2Id;
      const existingU = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
      let uId: number;
      if (existingU.length === 0) {
        const [newUser] = await db.insert(usersTable).values({
          email,
          passwordHash,
          name: userNames[i - 1],
          role: userRoles[i - 1],
          isActive: true,
          moduleAccess: moduleAccessSets[i - 1],
          activeCompanyId: companyId,
        }).returning();
        uId = newUser.id;
        newUserCount++;
      } else {
        uId = existingU[0].id;
        await db.update(usersTable).set({ activeCompanyId: companyId }).where(eq(usersTable.id, uId));
      }
      const existingLink = await db.select().from(userCompaniesTable)
        .where(eq(userCompaniesTable.userId, uId))
        .limit(1);
      if (existingLink.length === 0) {
        await db.insert(userCompaniesTable).values({ userId: uId, companyId, role: "member" });
      }
    }
    console.log(`✅ ${newUserCount} new users created, 20 users fully reconciled`);
  } else {
    const [company1] = await db.insert(companiesTable).values(company1Fields).returning();
    company1Id = company1.id;

    const [company2] = await db.insert(companiesTable).values(company2Fields).returning();
    company2Id = company2.id;

    await db.insert(userCompaniesTable).values([
      { userId, companyId: company1Id, role: "admin" },
      { userId, companyId: company2Id, role: "admin" },
    ]);

    await db.update(usersTable).set({ activeCompanyId: company1Id }).where(eq(usersTable.id, userId));

    console.log(`✅ Companies created: ${company1.name} & ${company2.name}`);

    // ─── CONTACTS (10) ───────────────────────────────────────────────────────────
    const contactsData = [
      { companyId: company1Id, type: "customer", name: "Rajesh Kumar",       phone: "9876543210", email: "rajesh@example.com",   gstin: "27CCCCC0000C1Z5", city: "Mumbai",    state: "Maharashtra" },
      { companyId: company1Id, type: "customer", name: "Priya Patel",        phone: "9876543211", email: "priya@example.com",    city: "Pune",      state: "Maharashtra" },
      { companyId: company1Id, type: "supplier", name: "Global Imports Ltd", phone: "9876543212", gstin: "06DDDDD0000D1Z5",      city: "Delhi",     state: "Delhi" },
      { companyId: company1Id, type: "supplier", name: "Mumbai Wholesale",   phone: "9876543213", city: "Mumbai",    state: "Maharashtra" },
      { companyId: company1Id, type: "lead",     name: "Amit Shah",          phone: "9876543214", email: "amit@startup.com",     city: "Bangalore", state: "Karnataka" },
      { companyId: company1Id, type: "customer", name: "Meena Agarwal",      phone: "9876543215", email: "meena@agarwal.com",    gstin: "08EEEEE0000E1Z5", city: "Jaipur",    state: "Rajasthan" },
      { companyId: company1Id, type: "customer", name: "Suresh Nair",        phone: "9876543216", email: "suresh@nairco.com",    city: "Kochi",     state: "Kerala" },
      { companyId: company1Id, type: "supplier", name: "Chennai Electronics Hub", phone: "9876543217", gstin: "33FFFFF0000F1Z5", city: "Chennai",   state: "Tamil Nadu" },
      { companyId: company1Id, type: "supplier", name: "Ahmedabad Goods Co", phone: "9876543218", gstin: "24GGGGG0000G1Z5",      city: "Ahmedabad", state: "Gujarat" },
      { companyId: company1Id, type: "lead",     name: "Deepika Rao",        phone: "9876543219", email: "deepika@techstartup.in", city: "Hyderabad", state: "Telangana" },
    ];
    const insertedContacts = await db.insert(contactsTable).values(contactsData).returning();
    console.log(`✅ ${insertedContacts.length} contacts seeded`);

    // ─── PRODUCTS (10) ───────────────────────────────────────────────────────────
    const productsData = [
      { companyId: company1Id, name: "Samsung Galaxy S24",    sku: "SAM-S24",    hsnCode: "8517",   category: "Electronics",  brand: "Samsung",  unit: "PCS",     productType: "single",  purchasePrice: "45000", sellingPrice: "55000", gstRate: "18", currentStock: "25", alertQuantity: "5" },
      { companyId: company1Id, name: "Apple iPhone 15",       sku: "APL-IP15",   hsnCode: "8517",   category: "Electronics",  brand: "Apple",    unit: "PCS",     productType: "single",  purchasePrice: "70000", sellingPrice: "85000", gstRate: "18", currentStock: "15", alertQuantity: "3" },
      { companyId: company1Id, name: "Boat Wireless Earbuds", sku: "BOAT-EAR",   hsnCode: "8518",   category: "Accessories",  brand: "Boat",     unit: "PCS",     productType: "single",  purchasePrice: "1200",  sellingPrice: "1999",  gstRate: "18", currentStock: "50", alertQuantity: "10" },
      { companyId: company1Id, name: "Laptop Stand",          sku: "LSTND-01",   hsnCode: "8473",   category: "Accessories",  brand: "Generic",  unit: "PCS",     productType: "single",  purchasePrice: "500",   sellingPrice: "899",   gstRate: "18", currentStock: "3",  alertQuantity: "5" },
      { companyId: company1Id, name: "USB-C Hub 7-in-1",      sku: "USB-HUB7",   hsnCode: "8536",   category: "Accessories",  brand: "Anker",    unit: "PCS",     productType: "single",  purchasePrice: "1800",  sellingPrice: "2799",  gstRate: "18", currentStock: "30", alertQuantity: "8" },
      { companyId: company1Id, name: "Annual Maintenance",    sku: "SVC-AMS",    hsnCode: "998314", category: "Services",     brand: "",         unit: "SERVICE", productType: "service", purchasePrice: "0",     sellingPrice: "5000",  gstRate: "18", currentStock: "0",  alertQuantity: null },
      { companyId: company1Id, name: "OnePlus 12 Pro",        sku: "OP-12PRO",   hsnCode: "8517",   category: "Electronics",  brand: "OnePlus",  unit: "PCS",     productType: "single",  purchasePrice: "55000", sellingPrice: "67000", gstRate: "18", currentStock: "20", alertQuantity: "4" },
      { companyId: company1Id, name: "MI Wireless Charger",   sku: "MI-WC20",    hsnCode: "8504",   category: "Accessories",  brand: "Xiaomi",   unit: "PCS",     productType: "single",  purchasePrice: "800",   sellingPrice: "1299",  gstRate: "18", currentStock: "40", alertQuantity: "10" },
      { companyId: company1Id, name: "Screen Guard Pack",     sku: "SG-PACK-5",  hsnCode: "3919",   category: "Accessories",  brand: "Generic",  unit: "PACK",    productType: "single",  purchasePrice: "50",    sellingPrice: "149",   gstRate: "12", currentStock: "200", alertQuantity: "50" },
      { companyId: company1Id, name: "Device Setup & Config", sku: "SVC-SETUP",  hsnCode: "998314", category: "Services",     brand: "",         unit: "SERVICE", productType: "service", purchasePrice: "0",     sellingPrice: "1500",  gstRate: "18", currentStock: "0",  alertQuantity: null },
    ];
    const insertedProducts = await db.insert(productsTable).values(productsData).returning();
    console.log(`✅ ${insertedProducts.length} products seeded`);

    // ─── STOCK MOVEMENTS (10) ────────────────────────────────────────────────────
    const stockMovementsData = [
      { companyId: company1Id, productId: insertedProducts[0].id, movementType: "stock_in", quantity: "25", rate: "45000", referenceType: "opening_stock", notes: "Opening stock - Samsung Galaxy S24" },
      { companyId: company1Id, productId: insertedProducts[1].id, movementType: "stock_in", quantity: "15", rate: "70000", referenceType: "opening_stock", notes: "Opening stock - Apple iPhone 15" },
      { companyId: company1Id, productId: insertedProducts[2].id, movementType: "stock_in", quantity: "50", rate: "1200",  referenceType: "opening_stock", notes: "Opening stock - Boat Earbuds" },
      { companyId: company1Id, productId: insertedProducts[3].id, movementType: "stock_in", quantity: "10", rate: "500",   referenceType: "purchase",      notes: "Stock in - Laptop Stands" },
      { companyId: company1Id, productId: insertedProducts[4].id, movementType: "stock_in", quantity: "30", rate: "1800",  referenceType: "opening_stock", notes: "Opening stock - USB-C Hubs" },
      { companyId: company1Id, productId: insertedProducts[6].id, movementType: "stock_in", quantity: "20", rate: "55000", referenceType: "opening_stock", notes: "Opening stock - OnePlus 12 Pro" },
      { companyId: company1Id, productId: insertedProducts[7].id, movementType: "stock_in", quantity: "40", rate: "800",   referenceType: "opening_stock", notes: "Opening stock - MI Wireless Charger" },
      { companyId: company1Id, productId: insertedProducts[8].id, movementType: "stock_in", quantity: "200", rate: "50",   referenceType: "opening_stock", notes: "Opening stock - Screen Guard Packs" },
      { companyId: company1Id, productId: insertedProducts[0].id, movementType: "stock_in", quantity: "5",  rate: "44000", referenceType: "purchase",      notes: "Restocking - Samsung Galaxy S24" },
      { companyId: company1Id, productId: insertedProducts[2].id, movementType: "stock_in", quantity: "20", rate: "1150",  referenceType: "purchase",      notes: "Restocking - Boat Earbuds" },
    ];
    await db.insert(stockMovementsTable).values(stockMovementsData);
    console.log(`✅ ${stockMovementsData.length} stock movements seeded`);

    // ─── LEADS (10) ──────────────────────────────────────────────────────────────
    const leadsData = [
      { companyId: company1Id, title: "Bulk Phone Order - Rajiv Electronics", contactName: "Rajiv Menon",     contactEmail: "rajiv@rajivelectronics.com", contactPhone: "9900112233", contactCompany: "Rajiv Electronics",   source: "referral",       status: "new",              priority: "high",   value: "250000", notes: "Interested in 5 Samsung S24 units" },
      { companyId: company1Id, title: "Office Setup - Mehta Consulting",       contactName: "Pooja Mehta",     contactEmail: "pooja@mehtaconsulting.in",   contactPhone: "9900223344", contactCompany: "Mehta Consulting",    source: "website",        status: "contacted",        priority: "medium", value: "80000",  notes: "Needs 3 laptops and accessories" },
      { companyId: company1Id, title: "Earbud Reseller - Sound Zone",          contactName: "Arjun Tiwari",    contactEmail: "arjun@soundzone.in",         contactPhone: "9900334455", contactCompany: "Sound Zone",          source: "cold_call",      status: "qualified",        priority: "high",   value: "150000", notes: "Wants 50 units for retail" },
      { companyId: company1Id, title: "Annual Contract - BrightStar Corp",     contactName: "Nisha Kapoor",    contactEmail: "nisha@brightstar.com",       contactPhone: "9900445566", contactCompany: "BrightStar Corp",     source: "email_campaign", status: "quotation_sent",   priority: "high",   value: "500000", notes: "Annual maintenance contract for fleet devices" },
      { companyId: company1Id, title: "Charger Bulk - GreenMart",              contactName: "Sanjay Dubey",    contactEmail: "sanjay@greenmart.in",        contactPhone: "9900556677", contactCompany: "GreenMart",           source: "trade_show",     status: "negotiation",      priority: "medium", value: "60000",  notes: "Negotiating price on 100 chargers" },
      { companyId: company1Id, title: "iPhone Fleet - Lakshmi Hospital",       contactName: "Dr. Ramesh Babu", contactEmail: "ramesh@lakshmihospital.com", contactPhone: "9900667788", contactCompany: "Lakshmi Hospital",    source: "referral",       status: "won",              priority: "high",   value: "850000", wonAt: new Date("2025-02-15"), notes: "10 iPhones for doctors" },
      { companyId: company1Id, title: "Screen Guard Deal - Quick Fix",         contactName: "Vikram Joshi",    contactEmail: "vikram@quickfix.in",         contactPhone: "9900778899", contactCompany: "Quick Fix Repairs",   source: "walk_in",        status: "lost",             priority: "low",    value: "10000",  lostReason: "Price too high", lostAt: new Date("2025-01-20"), notes: "Went with cheaper alternative" },
      { companyId: company1Id, title: "Tablet Order - Nav Public School",      contactName: "Geeta Singh",     contactEmail: "geeta@navschool.edu.in",     contactPhone: "9900889900", contactCompany: "Nav Public School",   source: "advertisement",  status: "followup_scheduled", priority: "high", value: "300000", notes: "30 tablets for student lab" },
      { companyId: company1Id, title: "Accessories Bundle - CafeNet",          contactName: "Imran Shaikh",    contactEmail: "imran@cafenet.in",           contactPhone: "9900991100", contactCompany: "CafeNet",             source: "social_media",   status: "contacted",        priority: "low",    value: "25000",  notes: "Hubs and stands for 10 workstations" },
      { companyId: company1Id, title: "Device Management - RealProp Realty",   contactName: "Anita Kulkarni",  contactEmail: "anita@realprop.in",          contactPhone: "9901112233", contactCompany: "RealProp Realty",     source: "referral",       status: "qualified",        priority: "medium", value: "120000", notes: "Setup and config service for 20 devices" },
    ];
    await db.insert(leadsTable).values(leadsData);
    console.log(`✅ ${leadsData.length} leads seeded`);

    // ─── SALES / INVOICES (10) ───────────────────────────────────────────────────
    const salesToInsert = [
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0001",
        contactId: insertedContacts[0].id,
        contactName: "Rajesh Kumar",
        invoiceDate: new Date("2025-03-01"),
        status: "paid",
        items: [{ productId: insertedProducts[0].id, productName: "Samsung Galaxy S24", quantity: 2, unit: "PCS", rate: 55000, discount: 1000, gstRate: 18, gstAmount: 19080, amount: 109000 + 19080 }],
        subtotal: "109000", discountAmount: "1000", taxAmount: "19080", totalAmount: "127080", paidAmount: "127080", dueAmount: "0",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0002",
        contactId: insertedContacts[1].id,
        contactName: "Priya Patel",
        invoiceDate: new Date("2025-03-10"),
        status: "partial",
        items: [{ productId: insertedProducts[1].id, productName: "Apple iPhone 15", quantity: 1, unit: "PCS", rate: 85000, discount: 0, gstRate: 18, gstAmount: 15300, amount: 100300 }],
        subtotal: "85000", discountAmount: "0", taxAmount: "15300", totalAmount: "100300", paidAmount: "50000", dueAmount: "50300",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0003",
        invoiceDate: new Date("2025-03-20"),
        status: "draft",
        items: [{ productId: insertedProducts[2].id, productName: "Boat Wireless Earbuds", quantity: 5, unit: "PCS", rate: 1999, discount: 0, gstRate: 18, gstAmount: 1799, amount: 11794 }],
        subtotal: "9995", discountAmount: "0", taxAmount: "1799", totalAmount: "11794", paidAmount: "0", dueAmount: "11794",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0004",
        contactId: insertedContacts[5].id,
        contactName: "Meena Agarwal",
        invoiceDate: new Date("2025-03-05"),
        dueDate: new Date("2025-04-05"),
        status: "due",
        items: [{ productId: insertedProducts[6].id, productName: "OnePlus 12 Pro", quantity: 2, unit: "PCS", rate: 67000, discount: 0, gstRate: 18, gstAmount: 24120, amount: 158120 }],
        subtotal: "134000", discountAmount: "0", taxAmount: "24120", totalAmount: "158120", paidAmount: "0", dueAmount: "158120",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0005",
        contactId: insertedContacts[6].id,
        contactName: "Suresh Nair",
        invoiceDate: new Date("2025-02-18"),
        status: "paid",
        items: [
          { productId: insertedProducts[7].id, productName: "MI Wireless Charger", quantity: 3, unit: "PCS", rate: 1299, discount: 0, gstRate: 18, gstAmount: 702, amount: 4599 },
          { productId: insertedProducts[8].id, productName: "Screen Guard Pack", quantity: 5, unit: "PACK", rate: 149, discount: 0, gstRate: 12, gstAmount: 89, amount: 834 },
        ],
        subtotal: "4642", discountAmount: "0", taxAmount: "791", totalAmount: "5433", paidAmount: "5433", dueAmount: "0",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0006",
        contactId: insertedContacts[0].id,
        contactName: "Rajesh Kumar",
        invoiceDate: new Date("2025-02-25"),
        status: "paid",
        items: [{ productId: insertedProducts[4].id, productName: "USB-C Hub 7-in-1", quantity: 4, unit: "PCS", rate: 2799, discount: 0, gstRate: 18, gstAmount: 2015, amount: 13211 }],
        subtotal: "11196", discountAmount: "0", taxAmount: "2015", totalAmount: "13211", paidAmount: "13211", dueAmount: "0",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0007",
        contactId: insertedContacts[1].id,
        contactName: "Priya Patel",
        invoiceDate: new Date("2025-01-15"),
        dueDate: new Date("2025-02-15"),
        status: "overdue",
        items: [{ productId: insertedProducts[5].id, productName: "Annual Maintenance", quantity: 1, unit: "SERVICE", rate: 5000, discount: 0, gstRate: 18, gstAmount: 900, amount: 5900 }],
        subtotal: "5000", discountAmount: "0", taxAmount: "900", totalAmount: "5900", paidAmount: "0", dueAmount: "5900",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0008",
        contactId: insertedContacts[9].id,
        contactName: "Deepika Rao",
        invoiceDate: new Date("2025-03-22"),
        status: "draft",
        items: [
          { productId: insertedProducts[6].id, productName: "OnePlus 12 Pro", quantity: 1, unit: "PCS", rate: 67000, discount: 2000, gstRate: 18, gstAmount: 11700, amount: 76700 },
          { productId: insertedProducts[9].id, productName: "Device Setup & Config", quantity: 1, unit: "SERVICE", rate: 1500, discount: 0, gstRate: 18, gstAmount: 270, amount: 1770 },
        ],
        subtotal: "66500", discountAmount: "2000", taxAmount: "11970", totalAmount: "76470", paidAmount: "0", dueAmount: "76470",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0009",
        contactId: insertedContacts[5].id,
        contactName: "Meena Agarwal",
        invoiceDate: new Date("2025-01-30"),
        status: "partial",
        items: [{ productId: insertedProducts[1].id, productName: "Apple iPhone 15", quantity: 3, unit: "PCS", rate: 85000, discount: 5000, gstRate: 18, gstAmount: 43200, amount: 283200 }],
        subtotal: "255000", discountAmount: "5000", taxAmount: "43200", totalAmount: "293200", paidAmount: "100000", dueAmount: "193200",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0010",
        contactId: insertedContacts[6].id,
        contactName: "Suresh Nair",
        invoiceDate: new Date("2025-03-28"),
        status: "paid",
        items: [
          { productId: insertedProducts[3].id, productName: "Laptop Stand", quantity: 2, unit: "PCS", rate: 899, discount: 0, gstRate: 18, gstAmount: 323, amount: 2121 },
          { productId: insertedProducts[7].id, productName: "MI Wireless Charger", quantity: 2, unit: "PCS", rate: 1299, discount: 0, gstRate: 18, gstAmount: 467, amount: 3065 },
        ],
        subtotal: "4396", discountAmount: "0", taxAmount: "790", totalAmount: "5186", paidAmount: "5186", dueAmount: "0",
      },
    ];
    await db.insert(salesTable).values(salesToInsert);
    console.log(`✅ ${salesToInsert.length} sales seeded`);

    // ─── PURCHASES (10) ──────────────────────────────────────────────────────────
    const purchasesToInsert = [
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0001",
        contactId: insertedContacts[2].id,
        contactName: "Global Imports Ltd",
        purchaseDate: new Date("2025-02-10"),
        status: "received",
        items: [{ productName: "Samsung Galaxy S24", quantity: 10, unit: "PCS", rate: 45000, gstRate: 18, gstAmount: 81000, amount: 531000 }],
        subtotal: "450000", taxAmount: "81000", totalAmount: "531000", paidAmount: "531000", dueAmount: "0",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0002",
        contactId: insertedContacts[3].id,
        contactName: "Mumbai Wholesale",
        purchaseDate: new Date("2025-02-15"),
        status: "received",
        items: [{ productName: "Boat Wireless Earbuds", quantity: 50, unit: "PCS", rate: 1200, gstRate: 18, gstAmount: 10800, amount: 70800 }],
        subtotal: "60000", taxAmount: "10800", totalAmount: "70800", paidAmount: "70800", dueAmount: "0",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0003",
        contactId: insertedContacts[7].id,
        contactName: "Chennai Electronics Hub",
        purchaseDate: new Date("2025-02-20"),
        status: "partial",
        items: [{ productName: "Apple iPhone 15", quantity: 10, unit: "PCS", rate: 70000, gstRate: 18, gstAmount: 126000, amount: 826000 }],
        subtotal: "700000", taxAmount: "126000", totalAmount: "826000", paidAmount: "400000", dueAmount: "426000",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0004",
        contactId: insertedContacts[8].id,
        contactName: "Ahmedabad Goods Co",
        purchaseDate: new Date("2025-03-01"),
        status: "pending",
        items: [
          { productName: "USB-C Hub 7-in-1",    quantity: 20, unit: "PCS", rate: 1800, gstRate: 18, gstAmount: 6480, amount: 42480 },
          { productName: "MI Wireless Charger", quantity: 20, unit: "PCS", rate: 800,  gstRate: 18, gstAmount: 2880, amount: 18880 },
        ],
        subtotal: "52000", taxAmount: "9360", totalAmount: "61360", paidAmount: "0", dueAmount: "61360",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0005",
        contactId: insertedContacts[2].id,
        contactName: "Global Imports Ltd",
        purchaseDate: new Date("2025-03-05"),
        status: "received",
        items: [{ productName: "OnePlus 12 Pro", quantity: 10, unit: "PCS", rate: 55000, gstRate: 18, gstAmount: 99000, amount: 649000 }],
        subtotal: "550000", taxAmount: "99000", totalAmount: "649000", paidAmount: "649000", dueAmount: "0",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0006",
        contactId: insertedContacts[3].id,
        contactName: "Mumbai Wholesale",
        purchaseDate: new Date("2025-03-08"),
        status: "received",
        items: [{ productName: "Screen Guard Pack", quantity: 500, unit: "PACK", rate: 50, gstRate: 12, gstAmount: 3000, amount: 28000 }],
        subtotal: "25000", taxAmount: "3000", totalAmount: "28000", paidAmount: "28000", dueAmount: "0",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0007",
        contactId: insertedContacts[7].id,
        contactName: "Chennai Electronics Hub",
        purchaseDate: new Date("2025-03-12"),
        status: "partial",
        items: [{ productName: "Laptop Stand", quantity: 20, unit: "PCS", rate: 500, gstRate: 18, gstAmount: 1800, amount: 11800 }],
        subtotal: "10000", taxAmount: "1800", totalAmount: "11800", paidAmount: "6000", dueAmount: "5800",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0008",
        contactId: insertedContacts[8].id,
        contactName: "Ahmedabad Goods Co",
        purchaseDate: new Date("2025-03-15"),
        dueDate: new Date("2025-04-15"),
        status: "pending",
        items: [{ productName: "Samsung Galaxy S24", quantity: 5, unit: "PCS", rate: 44000, gstRate: 18, gstAmount: 39600, amount: 259600 }],
        subtotal: "220000", taxAmount: "39600", totalAmount: "259600", paidAmount: "0", dueAmount: "259600",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0009",
        contactId: insertedContacts[2].id,
        contactName: "Global Imports Ltd",
        purchaseDate: new Date("2025-01-20"),
        status: "received",
        items: [{ productName: "Boat Wireless Earbuds", quantity: 30, unit: "PCS", rate: 1150, gstRate: 18, gstAmount: 6210, amount: 40710 }],
        subtotal: "34500", taxAmount: "6210", totalAmount: "40710", paidAmount: "40710", dueAmount: "0",
      },
      {
        companyId: company1Id,
        purchaseNumber: "PO-2025-0010",
        contactId: insertedContacts[3].id,
        contactName: "Mumbai Wholesale",
        purchaseDate: new Date("2025-03-25"),
        status: "draft",
        items: [{ productName: "MI Wireless Charger", quantity: 50, unit: "PCS", rate: 800, gstRate: 18, gstAmount: 7200, amount: 47200 }],
        subtotal: "40000", taxAmount: "7200", totalAmount: "47200", paidAmount: "0", dueAmount: "47200",
      },
    ];
    await db.insert(purchasesTable).values(purchasesToInsert);
    console.log(`✅ ${purchasesToInsert.length} purchases seeded`);

    // ─── EXPENSES (10) ───────────────────────────────────────────────────────────
    const expensesData = [
      { companyId: company1Id, category: "Rent",           description: "Shop rent March 2025",          amount: "25000", gstAmount: "0",    expenseDate: new Date("2025-03-01"), paymentMode: "bank" },
      { companyId: company1Id, category: "Utilities",      description: "Electricity bill",               amount: "3500",  gstAmount: "0",    expenseDate: new Date("2025-03-05"), paymentMode: "upi" },
      { companyId: company1Id, category: "Salary",         description: "Staff salary March 2025",        amount: "110000", gstAmount: "0",   expenseDate: new Date("2025-03-31"), paymentMode: "bank" },
      { companyId: company1Id, category: "Marketing",      description: "Google Ads March 2025",          amount: "8000",  gstAmount: "1440", expenseDate: new Date("2025-03-15"), paymentMode: "card" },
      { companyId: company1Id, category: "Travel",         description: "Sales team travel - Delhi trip", amount: "12000", gstAmount: "0",    expenseDate: new Date("2025-03-10"), paymentMode: "cash" },
      { companyId: company1Id, category: "Maintenance",    description: "AC servicing - shop",            amount: "2500",  gstAmount: "450",  expenseDate: new Date("2025-03-12"), paymentMode: "upi" },
      { companyId: company1Id, category: "Insurance",      description: "Shop insurance annual premium",  amount: "18000", gstAmount: "3240", expenseDate: new Date("2025-03-20"), paymentMode: "bank" },
      { companyId: company1Id, category: "Office Supplies",description: "Stationery and packaging",       amount: "4200",  gstAmount: "504",  expenseDate: new Date("2025-03-22"), paymentMode: "cash" },
      { companyId: company1Id, category: "Utilities",      description: "Internet & phone bills",         amount: "2800",  gstAmount: "504",  expenseDate: new Date("2025-03-08"), paymentMode: "upi" },
      { companyId: company1Id, category: "Marketing",      description: "Local newspaper advertisement",  amount: "5000",  gstAmount: "0",    expenseDate: new Date("2025-03-18"), paymentMode: "bank" },
    ];
    await db.insert(expensesTable).values(expensesData);
    console.log(`✅ ${expensesData.length} expenses seeded`);

    // ─── EMPLOYEES (20: 10 per company) ─────────────────────────────────────────
    const employeesData = [
      { companyId: company1Id, name: "Ravi Sharma",       employeeCode: "EMP001", designation: "Sales Manager",         department: "Sales",       phone: "9876543220", email: "ravi@sharmatraders.com",       salary: "45000", joiningDate: new Date("2022-04-01") },
      { companyId: company1Id, name: "Sunita Verma",      employeeCode: "EMP002", designation: "Accountant",            department: "Finance",     phone: "9876543221", email: "sunita@sharmatraders.com",     salary: "35000", joiningDate: new Date("2022-06-15") },
      { companyId: company1Id, name: "Kiran Mehta",       employeeCode: "EMP003", designation: "Store Manager",         department: "Operations",  phone: "9876543222", email: "kiran@sharmatraders.com",      salary: "30000", joiningDate: new Date("2023-01-10") },
      { companyId: company1Id, name: "Anjali Desai",      employeeCode: "EMP004", designation: "HR Executive",          department: "HR",          phone: "9876543223", email: "anjali@sharmatraders.com",     salary: "28000", joiningDate: new Date("2023-03-01") },
      { companyId: company1Id, name: "Manoj Tiwari",      employeeCode: "EMP005", designation: "IT Support",            department: "IT",          phone: "9876543224", email: "manoj@sharmatraders.com",      salary: "32000", joiningDate: new Date("2023-06-01") },
      { companyId: company1Id, name: "Preeti Bhatia",     employeeCode: "EMP006", designation: "Sales Executive",       department: "Sales",       phone: "9876543225", email: "preeti@sharmatraders.com",     salary: "22000", joiningDate: new Date("2023-08-15") },
      { companyId: company1Id, name: "Rohit Pillai",      employeeCode: "EMP007", designation: "Logistics Coordinator", department: "Logistics",   phone: "9876543226", email: "rohit@sharmatraders.com",      salary: "26000", joiningDate: new Date("2023-10-01") },
      { companyId: company1Id, name: "Kavita Joshi",      employeeCode: "EMP008", designation: "Admin Assistant",       department: "Admin",       phone: "9876543227", email: "kavita@sharmatraders.com",     salary: "20000", joiningDate: new Date("2024-01-05") },
      { companyId: company1Id, name: "Deepak Choudhary",  employeeCode: "EMP009", designation: "Warehouse Incharge",    department: "Logistics",   phone: "9876543228", email: "deepak@sharmatraders.com",     salary: "24000", joiningDate: new Date("2024-03-20") },
      { companyId: company1Id, name: "Shalini Gupta",     employeeCode: "EMP010", designation: "Finance Analyst",       department: "Finance",     phone: "9876543229", email: "shalini@sharmatraders.com",    salary: "38000", joiningDate: new Date("2024-05-01") },
      { companyId: company2Id, name: "Arjun Khanna",      employeeCode: "DTS001", designation: "CTO",                   department: "Technology",  phone: "9871234501", email: "arjun@delhitechsolutions.in",  salary: "120000", joiningDate: new Date("2020-06-01") },
      { companyId: company2Id, name: "Neha Agarwal",      employeeCode: "DTS002", designation: "Project Manager",       department: "PMO",         phone: "9871234502", email: "neha@delhitechsolutions.in",   salary: "85000",  joiningDate: new Date("2020-09-15") },
      { companyId: company2Id, name: "Varun Malhotra",    employeeCode: "DTS003", designation: "Senior Developer",      department: "Engineering", phone: "9871234503", email: "varun@delhitechsolutions.in",  salary: "75000",  joiningDate: new Date("2021-01-10") },
      { companyId: company2Id, name: "Pooja Kapoor",      employeeCode: "DTS004", designation: "UX Designer",           department: "Design",      phone: "9871234504", email: "pooja@delhitechsolutions.in",  salary: "60000",  joiningDate: new Date("2021-04-01") },
      { companyId: company2Id, name: "Rahul Bose",        employeeCode: "DTS005", designation: "Business Analyst",      department: "Analytics",   phone: "9871234505", email: "rahul@delhitechsolutions.in",  salary: "65000",  joiningDate: new Date("2021-07-01") },
      { companyId: company2Id, name: "Divya Srivastava",  employeeCode: "DTS006", designation: "QA Engineer",           department: "Quality",     phone: "9871234506", email: "divya@delhitechsolutions.in",  salary: "50000",  joiningDate: new Date("2022-01-15") },
      { companyId: company2Id, name: "Sandeep Rao",       employeeCode: "DTS007", designation: "DevOps Engineer",       department: "Engineering", phone: "9871234507", email: "sandeep@delhitechsolutions.in",salary: "70000",  joiningDate: new Date("2022-03-01") },
      { companyId: company2Id, name: "Meghna Tripathi",   employeeCode: "DTS008", designation: "HR Manager",            department: "HR",          phone: "9871234508", email: "meghna@delhitechsolutions.in", salary: "55000",  joiningDate: new Date("2022-06-01") },
      { companyId: company2Id, name: "Vikrant Singh",     employeeCode: "DTS009", designation: "Sales Executive",       department: "Sales",       phone: "9871234509", email: "vikrant@delhitechsolutions.in",salary: "40000",  joiningDate: new Date("2023-02-01") },
      { companyId: company2Id, name: "Priyanka Nair",     employeeCode: "DTS010", designation: "Finance Manager",       department: "Finance",     phone: "9871234510", email: "priyanka@delhitechsolutions.in",salary: "80000", joiningDate: new Date("2023-05-15") },
    ];
    await db.insert(employeesTable).values(employeesData);
    console.log(`✅ ${employeesData.length} employees seeded`);

    // ─── USERS (20) ──────────────────────────────────────────────────────────────
    const userRoles = [
      "admin", "hr_manager", "account_manager", "contact_manager", "product_manager",
      "inventory_manager", "purchase_manager", "ca", "project_manager", "admin",
      "hr_manager", "account_manager", "contact_manager", "product_manager",
      "inventory_manager", "purchase_manager", "ca", "project_manager", "admin", "hr_manager",
    ] as const;
    const moduleAccessSets = [
      ["sales", "purchases", "expenses", "contacts"],
      ["hr", "employees", "payroll"],
      ["sales", "invoices", "expenses", "reports"],
      ["contacts", "leads", "sales"],
      ["products", "inventory", "purchases"],
      ["inventory", "stock", "products"],
      ["purchases", "suppliers", "expenses"],
      ["accounts", "reports", "tax"],
      ["projects", "tasks", "reports"],
      ["sales", "purchases", "inventory", "expenses", "contacts"],
      ["hr", "employees", "attendance", "payroll"],
      ["sales", "invoices", "reports"],
      ["contacts", "leads", "crm"],
      ["products", "catalog", "inventory"],
      ["inventory", "warehouse", "logistics"],
      ["purchases", "vendors", "expenses"],
      ["accounts", "gst", "tds", "reports"],
      ["projects", "milestones", "billing"],
      ["sales", "leads", "contacts", "reports"],
      ["hr", "recruitment", "onboarding"],
    ];
    const userNames = [
      "Amit Sharma",      "Babita Verma",    "Chetan Patel",     "Divya Joshi",
      "Eshan Gupta",      "Falguni Mehta",   "Gaurav Nair",      "Hina Kapoor",
      "Ishaan Bose",      "Jyoti Agarwal",   "Karan Malhotra",   "Lalita Singh",
      "Manish Tiwari",    "Nalini Desai",    "Omkar Pillai",     "Priya Choudhary",
      "Qadir Khan",       "Rupa Srivastava", "Siddharth Rao",    "Tanvi Kulkarni",
    ];

    const insertedUsers: { id: number }[] = [];
    for (let i = 1; i <= 20; i++) {
      const [newUser] = await db.insert(usersTable).values({
        email: `user${i}@kuber.in`,
        passwordHash,
        name: userNames[i - 1],
        role: userRoles[i - 1],
        isActive: true,
        moduleAccess: moduleAccessSets[i - 1],
      }).returning();
      insertedUsers.push(newUser);
    }

    const userCompanyLinks = insertedUsers.map((u, idx) => ({
      userId: u.id,
      companyId: idx < 10 ? company1Id : company2Id,
      role: "member",
    }));
    await db.insert(userCompaniesTable).values(userCompanyLinks);

    for (const [idx, u] of insertedUsers.entries()) {
      const compId = idx < 10 ? company1Id : company2Id;
      await db.update(usersTable).set({ activeCompanyId: compId }).where(eq(usersTable.id, u.id));
    }

    console.log(`✅ ${insertedUsers.length} users seeded`);
  }

  console.log("\n🎉 Seed complete!");
  console.log("Login with: demo@kuber.in / demo123");
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
