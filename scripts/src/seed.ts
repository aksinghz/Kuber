import { db, usersTable, companiesTable, userCompaniesTable, contactsTable, productsTable, salesTable, purchasesTable, expensesTable, employeesTable } from "@workspace/db";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("🌱 Seeding database...");

  // Create demo user
  const passwordHash = await bcrypt.hash("demo123", 10);
  const existingUser = await db.select().from(usersTable).where(eq(usersTable.email, "demo@bizos.in")).limit(1);
  
  let userId: number;
  if (existingUser.length > 0) {
    userId = existingUser[0].id;
    console.log("✅ User already exists, skipping...");
  } else {
    const [user] = await db.insert(usersTable).values({
      email: "demo@bizos.in",
      passwordHash,
      name: "Admin User",
      role: "super_admin",
    }).returning();
    userId = user.id;
    console.log("✅ Demo user created: demo@bizos.in / demo123");
  }

  // Create two demo companies
  const existingCompanies = await db.select().from(companiesTable).limit(1);
  
  let company1Id: number;
  let company2Id: number;

  if (existingCompanies.length > 0) {
    console.log("✅ Companies already exist, skipping...");
    const uc = await db.select().from(userCompaniesTable).where(eq(userCompaniesTable.userId, userId));
    company1Id = uc[0]?.companyId || 1;
    company2Id = uc[1]?.companyId || 2;
  } else {
    const [company1] = await db.insert(companiesTable).values({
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
    }).returning();
    company1Id = company1.id;

    const [company2] = await db.insert(companiesTable).values({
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
    }).returning();
    company2Id = company2.id;

    // Link user to both companies
    await db.insert(userCompaniesTable).values([
      { userId, companyId: company1Id, role: "admin" },
      { userId, companyId: company2Id, role: "admin" },
    ]);

    // Update user's active company
    await db.update(usersTable).set({ activeCompanyId: company1Id }).where(eq(usersTable.id, userId));

    console.log(`✅ Companies created: ${company1.name} & ${company2.name}`);

    // Seed contacts for company 1
    const contactsData = [
      { companyId: company1Id, type: "customer", name: "Rajesh Kumar", phone: "9876543210", email: "rajesh@example.com", gstin: "27CCCCC0000C1Z5", city: "Mumbai", state: "Maharashtra" },
      { companyId: company1Id, type: "customer", name: "Priya Patel", phone: "9876543211", email: "priya@example.com", city: "Pune", state: "Maharashtra" },
      { companyId: company1Id, type: "supplier", name: "Global Imports Ltd", phone: "9876543212", gstin: "06DDDDD0000D1Z5", city: "Delhi", state: "Delhi" },
      { companyId: company1Id, type: "supplier", name: "Mumbai Wholesale", phone: "9876543213", city: "Mumbai", state: "Maharashtra" },
      { companyId: company1Id, type: "lead", name: "Amit Shah", phone: "9876543214", email: "amit@startup.com", city: "Bangalore", state: "Karnataka" },
    ];
    const insertedContacts = await db.insert(contactsTable).values(contactsData).returning();
    console.log(`✅ ${insertedContacts.length} contacts seeded`);

    // Seed products for company 1
    const productsData = [
      { companyId: company1Id, name: "Samsung Galaxy S24", sku: "SAM-S24", hsnCode: "8517", category: "Electronics", brand: "Samsung", unit: "PCS", productType: "single", purchasePrice: "45000", sellingPrice: "55000", gstRate: "18", currentStock: "25", alertQuantity: "5" },
      { companyId: company1Id, name: "Apple iPhone 15", sku: "APL-IP15", hsnCode: "8517", category: "Electronics", brand: "Apple", unit: "PCS", productType: "single", purchasePrice: "70000", sellingPrice: "85000", gstRate: "18", currentStock: "15", alertQuantity: "3" },
      { companyId: company1Id, name: "Boat Wireless Earbuds", sku: "BOAT-EAR", hsnCode: "8518", category: "Accessories", brand: "Boat", unit: "PCS", productType: "single", purchasePrice: "1200", sellingPrice: "1999", gstRate: "18", currentStock: "50", alertQuantity: "10" },
      { companyId: company1Id, name: "Laptop Stand", sku: "LSTND-01", hsnCode: "8473", category: "Accessories", brand: "Generic", unit: "PCS", productType: "single", purchasePrice: "500", sellingPrice: "899", gstRate: "18", currentStock: "3", alertQuantity: "5" },
      { companyId: company1Id, name: "USB-C Hub 7-in-1", sku: "USB-HUB7", hsnCode: "8536", category: "Accessories", brand: "Anker", unit: "PCS", productType: "single", purchasePrice: "1800", sellingPrice: "2799", gstRate: "18", currentStock: "30", alertQuantity: "8" },
      { companyId: company1Id, name: "Annual Maintenance", sku: "SVC-AMS", hsnCode: "998314", category: "Services", brand: "", unit: "SERVICE", productType: "service", purchasePrice: "0", sellingPrice: "5000", gstRate: "18", currentStock: "0", alertQuantity: null },
    ];
    const insertedProducts = await db.insert(productsTable).values(productsData).returning();
    console.log(`✅ ${insertedProducts.length} products seeded`);

    // Seed employees
    const employeesData = [
      { companyId: company1Id, name: "Ravi Sharma", employeeCode: "EMP001", designation: "Sales Manager", department: "Sales", phone: "9876543220", email: "ravi@sharmatraders.com", salary: "45000", joiningDate: new Date("2022-04-01") },
      { companyId: company1Id, name: "Sunita Verma", employeeCode: "EMP002", designation: "Accountant", department: "Finance", phone: "9876543221", email: "sunita@sharmatraders.com", salary: "35000", joiningDate: new Date("2022-06-15") },
      { companyId: company1Id, name: "Kiran Mehta", employeeCode: "EMP003", designation: "Store Manager", department: "Operations", phone: "9876543222", salary: "30000", joiningDate: new Date("2023-01-10") },
    ];
    await db.insert(employeesTable).values(employeesData);
    console.log(`✅ ${employeesData.length} employees seeded`);

    // Seed some sales
    const saleItems = [
      { productId: insertedProducts[0].id, productName: "Samsung Galaxy S24", quantity: 2, unit: "PCS", rate: 55000, discount: 1000, gstRate: 18, gstAmount: 19080, amount: 109000 + 19080 },
    ];
    const salesToInsert = [
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0001",
        contactId: insertedContacts[0].id,
        contactName: "Rajesh Kumar",
        invoiceDate: new Date("2025-03-01"),
        status: "paid",
        items: saleItems,
        subtotal: "109000",
        discountAmount: "1000",
        taxAmount: "19080",
        totalAmount: "127080",
        paidAmount: "127080",
        dueAmount: "0",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0002",
        contactId: insertedContacts[1].id,
        contactName: "Priya Patel",
        invoiceDate: new Date("2025-03-10"),
        status: "partial",
        items: [{ productId: insertedProducts[1].id, productName: "Apple iPhone 15", quantity: 1, unit: "PCS", rate: 85000, discount: 0, gstRate: 18, gstAmount: 15300, amount: 100300 }],
        subtotal: "85000",
        discountAmount: "0",
        taxAmount: "15300",
        totalAmount: "100300",
        paidAmount: "50000",
        dueAmount: "50300",
      },
      {
        companyId: company1Id,
        invoiceNumber: "INV-2025-0003",
        invoiceDate: new Date("2025-03-20"),
        status: "draft",
        items: [{ productId: insertedProducts[2].id, productName: "Boat Wireless Earbuds", quantity: 5, unit: "PCS", rate: 1999, discount: 0, gstRate: 18, gstAmount: 1799.1, amount: 11794.1 }],
        subtotal: "9995",
        discountAmount: "0",
        taxAmount: "1799",
        totalAmount: "11794",
        paidAmount: "0",
        dueAmount: "11794",
      },
    ];
    await db.insert(salesTable).values(salesToInsert);
    console.log(`✅ ${salesToInsert.length} sales seeded`);

    // Seed expenses
    const expensesData = [
      { companyId: company1Id, category: "Rent", description: "Shop rent March 2025", amount: "25000", gstAmount: "0", expenseDate: new Date("2025-03-01"), paymentMode: "bank" },
      { companyId: company1Id, category: "Utilities", description: "Electricity bill", amount: "3500", gstAmount: "0", expenseDate: new Date("2025-03-05"), paymentMode: "upi" },
      { companyId: company1Id, category: "Salary", description: "Staff salary March 2025", amount: "110000", gstAmount: "0", expenseDate: new Date("2025-03-31"), paymentMode: "bank" },
      { companyId: company1Id, category: "Marketing", description: "Google Ads", amount: "8000", gstAmount: "1440", expenseDate: new Date("2025-03-15"), paymentMode: "card" },
    ];
    await db.insert(expensesTable).values(expensesData);
    console.log(`✅ ${expensesData.length} expenses seeded`);
  }

  console.log("\n🎉 Seed complete!");
  console.log("Login with: demo@bizos.in / demo123");
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
