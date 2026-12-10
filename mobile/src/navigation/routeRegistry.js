const route = (key, title, group, options = {}) => ({
  key,
  title,
  group,
  ...options,
});

export const mobileRoutes = [
  route("services", "Our Services", "General", { webPath: "/Services", public: true }),
  route("notifications", "Notifications", "General", { webPath: "/EmployeeData/Attendance", roles: ["ADMIN", "EMPLOYEE", "CLIENT", "SELLER"], feature: "notifications" }),
  route("ai-bay", "AI Bay overview", "AI Bay", { webPath: "/ai-bay", permission: "nav_ai_bay" }),
  route("income-installation", "Income from Installation", "AI Bay", { webPath: "/ai-bay/installation", permission: "nav_ai_bay", allPermissions: ["reports_action_financial"], feature: "income" }),
  route("income-spare-parts", "Income from Spare Parts", "AI Bay", { webPath: "/ai-bay/spare-parts", permission: "nav_ai_bay", allPermissions: ["reports_action_financial"], feature: "income" }),
  route("income-service-sales", "Income from Service Sales", "AI Bay", { webPath: "/ai-bay/service-sales", permission: "nav_ai_bay", allPermissions: ["reports_action_financial"], feature: "income" }),
  route("income-servicing-projects", "Income from Servicing Projects", "AI Bay", { webPath: "/ai-bay/servicing-projects", permission: "nav_ai_bay", allPermissions: ["reports_action_financial"], feature: "income" }),
  route("income-conveyance", "Conveyance", "AI Bay", { webPath: "/ai-bay/conveyance", permission: "nav_ai_bay", allPermissions: ["reports_action_financial"], feature: "income" }),
  route("income-allowances", "Bills and allowances", "AI Bay", { webPath: "/ai-bay/bills-allowances", permission: "nav_ai_bay", allPermissions: ["reports_action_financial"], feature: "income" }),
  route("client-profile", "Client profile", "Clients", { webPath: "/Clints/ClientProfile", roles: ["CLIENT"] }),
  route("client-list", "Client list", "Clients", { webPath: "/Clints/ClintList", permission: "nav_clients", roles: ["ADMIN"], feature: "clients" }),
  route("client-details", "Client details", "Clients", { webPath: "/Clints/ClientDetails/:clientName", permission: "nav_clients", roles: ["ADMIN"], feature: "clients" }),
  route("client-document-details", "Client document details", "Clients", { webPath: "/Clints/ClientDetails/:clientName/document/:docId", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "clients" }),
  route("offers", "Offers", "Clients", { webPath: "/Clints/Offer", permission: "clients_tab_offer", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "offers" }),
  route("invoices", "Invoices", "Clients", { webPath: "/Clints/Invoice", permission: "clients_tab_invoice", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "invoices" }),
  route("challans", "Challans", "Clients", { webPath: "/Clints/Challan", permission: "clients_tab_challan", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "challans" }),
  route("projects-summary", "Project summary", "Projects", { webPath: "/Projects/Summery", permission: "projects_tab_summary", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "projects" }),
  route("project-details", "Project details", "Projects", { webPath: "/Projects/project-details/:id", permission: "projects_tab_summary", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "project-details" }),
  route("service-schedule", "Service schedule", "Projects", { webPath: "/Projects/Serviced_and_Schedule", permission: "projects_tab_serviced", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "service-schedule" }),
  route("service-bill", "Service bill", "Projects", { webPath: "/service-bill", permission: "projects_tab_serviced", roles: ["ADMIN", "EMPLOYEE"], feature: "invoices" }),
  route("checklist", "Service checklist", "Projects", { webPath: "/checklist", permission: "projects_tab_serviced", roles: ["ADMIN", "EMPLOYEE"], feature: "checklists" }),
  route("inventory-products", "Products", "Inventory", { webPath: "/InventoryBilling/Stocks", permission: "inventory_tab_products", feature: "products" }),
  route("stocks", "Stock levels", "Inventory", { webPath: "/InventoryBilling/Stocks", permission: "inventory_tab_products", feature: "stocks" }),
  route("purchase", "Purchase entry", "Inventory", { webPath: "/InventoryBilling/Purchase", permission: "inventory_action_products", anyPermissions: ["inventory_tab_products", "inventory_action_products", "inventory_action_stock"], feature: "purchase" }),
  route("total-purchase", "Total purchase", "Inventory", { webPath: "/InventoryBilling/TotalPurchase", permission: "inventory_action_products", anyPermissions: ["inventory_tab_products", "inventory_action_products", "inventory_action_stock"], feature: "purchase-summary" }),
  route("sales", "Sales", "Inventory", { webPath: "/InventoryBilling/Sales", permission: "orders_tab_manage", roles: ["ADMIN", "EMPLOYEE", "SELLER"], feature: "sales" }),
  route("employee-profile", "Employee profile", "Employee data", { webPath: "/EmployeeData/YourProfile", roles: ["EMPLOYEE"], feature: "profile" }),
  route("employee-list", "Employee list", "Employee data", { webPath: "/EmployeeData/EmployeeList", roles: ["ADMIN"], feature: "employees" }),
  route("attendance", "Attendance", "Employee data", { webPath: "/EmployeeData/Attendance", permission: "emp_tab_attendance", roles: ["ADMIN", "EMPLOYEE"], feature: "attendance" }),
  route("attendance-requests", "Attendance requests", "Employee data", { webPath: "/EmployeeData/Attendance", roles: ["ADMIN", "EMPLOYEE"], feature: "attendance-requests" }),
  route("payroll", "Payroll", "Employee data", { webPath: "/EmployeeData/Payroll", permission: "emp_tab_payroll", roles: ["ADMIN", "EMPLOYEE"], feature: "payroll" }),
  route("admin", "Admin panel", "Administration", { webPath: "/AdminPanel", permission: "nav_admin", roles: ["ADMIN"], feature: "admin" }),
  route("support", "Technical support", "Support", { webPath: "/technical-support-response", roles: ["ADMIN", "CLIENT", "EMPLOYEE", "SELLER"], feature: "support" }),
  route("support-quotation", "Support quotation", "Support", { webPath: "/technical-support-quotation/:requestId", roles: ["ADMIN", "CLIENT"], feature: "support" }),
  route("reports", "Financial reports", "Reports", { webPath: "/ai-bay", permission: "reports_action_financial", roles: ["ADMIN", "EMPLOYEE"], feature: "reports" }),
  route("outstanding-bills", "Outstanding bills", "Reports", { webPath: "/ai-bay", permission: "reports_action_financial", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "outstanding-bills" }),
  route("transactions", "Transactions", "Reports", { webPath: "/ai-bay", permission: "reports_action_financial", roles: ["ADMIN", "EMPLOYEE", "CLIENT"], feature: "transactions" }),
];

const aliases = {
  nav_clients: ["nav_clients", "canAccessClients"],
  nav_projects: ["nav_projects", "canAccessProjects"],
  nav_inventory: ["nav_inventory", "canAccessInventory"],
  nav_employee: ["nav_employee", "canAccessEmployees"],
  nav_ai_bay: ["nav_ai_bay"],
  nav_admin: ["nav_admin"],
};

export function canOpenRoute(user, item) {
  if (!user) return Boolean(item.public);
  if (item.public) return true;
  if (item.roles && !item.roles.includes(user.role)) return false;
  if (user.role === "ADMIN") return true;
  if (user.role === "CLIENT" && item.roles?.includes("CLIENT")) return true;
  if (user.role === "SELLER" && ["inventory-products", "stocks", "sales"].includes(item.key)) return true;

  const permissions = user.permissions || {};
  const keys = aliases[item.permission] || [item.permission];
  return (!item.anyPermissions || item.anyPermissions.some((key) => permissions[key] === true)) &&
    (!item.permission || keys.some((key) => permissions[key] === true)) &&
    (item.allPermissions || []).every((key) => permissions[key] === true);
}

export function visibleMobileRoutes(user) {
  return mobileRoutes.filter((item) => canOpenRoute(user, item));
}
