import { makeListScreen } from "../components/makeListScreen";
import { money, shortDate, toneFor } from "../format";

const detail = (base, title) => (item, nav) => nav.navigate("Detail", { path: `${base}/${item.id}`, title: title(item) });

export const StocksScreen = makeListScreen({
  path: "/products", search: "search", searchHint: "Search items…", empty: "No items in stock list.",
  map: (p) => {
    const low = Number(p.stockQuantity) <= 5;
    return { icon: "cube-outline", title: p.name, subtitle: `${p.category?.name || p.category || "Item"} · ${p.sku || ""}`.trim(),
      right: `${Number(p.stockQuantity)} ${p.unit || ""}`, tag: low ? "Low" : "In stock", tone: low ? "bad" : "ok" };
  },
  open: (p, nav) => nav.navigate("ProductDetail", { id: p.id, title: p.name }),
});
export const PurchasesScreen = makeListScreen({
  path: "/purchases", empty: "No purchases recorded.",
  map: (p) => ({ icon: "download-outline", title: money(p.totalAmount), subtitle: `${shortDate(p.purchasedAt)} · ${p.items?.length || 0} items`, }),
  open: (p, nav) => nav.navigate("Detail", { data: p, title: "Purchase" }),
  add: "NewPurchase",
});
export const SalesScreen = makeListScreen({
  path: "/bills", search: "search", searchHint: "Search bills…", chipParam: "paymentStatus",
  chips: [{ label: "All", value: "" }, { label: "Pending", value: "PENDING" }, { label: "Partly paid", value: "PARTIALLY_PAID" }, { label: "Paid", value: "PAID" }],
  map: (b) => ({ icon: "receipt-outline", title: b.billNo || "Bill", subtitle: `${b.companyName || b.company?.name || ""} · ${shortDate(b.createdAt || b.date)}`,
    right: money(b.totalAmount ?? b.grandTotal ?? b.total), tag: (b.paymentStatus || b.status || "").replace("_", " "), tone: toneFor(b.paymentStatus || b.status) }),
  open: detail("/bills", (b) => b.billNo || "Bill"),
});
export const OffersScreen = makeListScreen({
  path: "/offers", search: "search", searchHint: "Search offers…",
  map: (o) => ({ icon: "document-text-outline", title: o.offerNo || "Offer", subtitle: `${o.companyName || ""}${o.subject ? " · " + o.subject : ""}`, right: money(o.totalAmount ?? o.grandTotal ?? o.total) }),
  open: detail("/offers", (o) => o.offerNo || "Offer"),
});
export const ChallansScreen = makeListScreen({
  path: "/challans", empty: "No challans yet.",
  map: (c) => ({ icon: "car-outline", title: `Challan ${c.challanNo || ""}`, subtitle: `${c.companyName || ""} · ${shortDate(c.challanDate)}`, right: `${c.items?.length || 0} items` }),
  open: detail("/challans", (c) => `Challan ${c.challanNo || ""}`),
});
export const CompaniesScreen = makeListScreen({
  path: "/admin/companies", empty: "No client companies yet.",
  map: (c) => ({ icon: "business-outline", title: c.name, subtitle: c.address || c.email || "Client company" }),
  open: (c, nav) => nav.navigate("Detail", { data: c, title: c.name }),
});
export const ProjectsScreen = makeListScreen({
  path: "/projects", search: "search", searchHint: "Search projects…",
  map: (p) => ({ icon: "business-outline", title: p.projectName, subtitle: `${p.company?.name || "-"} · ${p.liftQuantity ?? 0} lift(s)${p.servicingDate ? " · next " + shortDate(p.servicingDate) : ""}`, tag: p.status || undefined, tone: toneFor(p.status) }),
  open: (p, nav) => nav.navigate("ProjectDetail", { id: p.id, title: p.projectName }),
});
export const EmployeesScreen = makeListScreen({
  path: "/admin/users", params: { role: "EMPLOYEE" }, search: "search", searchHint: "Search employee…",
  map: (u) => ({ icon: "person-circle-outline", title: u.name, subtitle: u.employee?.designation || u.email, tag: u.status, tone: toneFor(u.status) }),
  open: (u, nav) => nav.navigate("Detail", { data: u, title: u.name }),
});
export const UsersScreen = makeListScreen({
  path: "/admin/users", search: "search", searchHint: "Search users…", chipParam: "role",
  chips: [{ label: "All", value: "" }, { label: "Employees", value: "EMPLOYEE" }, { label: "Clients", value: "CLIENT" }, { label: "Admins", value: "ADMIN" }],
  map: (u) => ({ icon: "person-outline", title: u.name, subtitle: `${u.role} · ${u.email}`, tag: u.status, tone: toneFor(u.status) }),
  open: (u, nav) => nav.navigate("Detail", { data: u, title: u.name }),
});
export const SupportScreen = makeListScreen({
  path: "/support/requests", chipParam: "status", empty: "No support requests.",
  chips: [{ label: "All", value: "" }, { label: "Open", value: "OPEN" }, { label: "In review", value: "IN_REVIEW" }, { label: "Quoted", value: "QUOTED" }, { label: "Complete", value: "COMPLETE" }],
  map: (r) => ({ icon: "headset-outline", title: r.serviceTitle, subtitle: `${r.userName || ""} · ${shortDate(r.createdAt)}`, tag: (r.status || "").replace("_", " "), tone: toneFor(r.status) }),
  open: detail("/support/requests", (r) => r.serviceTitle),
  add: "NewSupport",
});
const incomeMap = (i) => ({ icon: "cash-outline", title: money(i.amount), subtitle: `${i.category || i.type} · ${shortDate(i.occurredAt || i.createdAt)}`, tag: i.type, tone: "info" });
export const IncomeScreen = makeListScreen({ path: "/income", empty: "No records yet.", map: incomeMap, open: (i, nav) => nav.navigate("Detail", { data: i, title: "Income record" }), add: "NewIncome" });
