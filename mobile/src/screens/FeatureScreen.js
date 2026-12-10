import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiRequest } from "../services/api";
import { mobileRoutes, canOpenRoute } from "../navigation/routeRegistry";
import { colors } from "../theme";

const today = () => new Date().toISOString().slice(0, 10);
const currentMonth = () => today().slice(0, 7);
const priorDate = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
};
const serviceCatalog = [
  {
    id: 1,
    title: "New Lift Installation",
    tag: "Installation",
    description: "Complete elevator installation for residential and commercial buildings.",
    details: "Includes shaft measurement, structural engineering, traction systems, cabin design, and safety certification.",
  },
  {
    id: 2,
    title: "Automatic Rescue Device (ARD)",
    tag: "Power Solution",
    description: "Passenger evacuation to the nearest floor during power outages.",
    details: "ARD detects power loss and uses battery backup to move the cabin safely.",
  },
  {
    id: 3,
    title: "Generator & Power Backup",
    tag: "Power Solution",
    description: "Generator supply, setup, and control system integration.",
    details: "Industrial power backup integration with automatic transfer systems.",
  },
  {
    id: 4,
    title: "Elevator Spare Parts & Controller",
    tag: "Parts Supply",
    description: "Genuine controllers, inverters, encoders, door operators, and safety parts.",
    details: "Parts supply for major elevator brands and compatible systems.",
  },
  {
    id: 5,
    title: "Comprehensive Maintenance & AMC",
    tag: "Maintenance",
    description: "Routine inspections, preventive repairs, and emergency support.",
    details: "Scheduled checks, lubrication, rope inspections, safety tests, and breakdown assistance.",
  },
  {
    id: 6,
    title: "24/7 Emergency Technical Support",
    tag: "Support",
    description: "Rapid-response troubleshooting and technical support.",
    details: "Emergency troubleshooting, passenger release, controller configuration, and hardware repairs.",
  },
];
const displayValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};
const queryString = (params) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  const value = search.toString();
  return value ? `?${value}` : "";
};

async function fetchAllPages(path, filters = {}) {
  const rows = [];
  let page = 1;
  let total = Infinity;
  while (rows.length < total) {
    const result = await apiRequest(`${path}${queryString({ ...filters, page, limit: 100 })}`);
    if (!Array.isArray(result?.items) || !Number.isFinite(Number(result.total))) {
      throw new Error("The server returned an incomplete paginated response.");
    }
    if (!result.items.length && rows.length < Number(result.total)) {
      throw new Error("The server ended the list before all records were loaded.");
    }
    rows.push(...result.items);
    total = Number(result.total);
    page += 1;
  }
  return rows;
}

const definitions = {
  services: { title: "Our Services", endpoint: null, empty: "Service information is available from the web service catalogue." },
  "ai-bay": { title: "AI Bay", endpoint: "/reports/dashboard", kind: "dashboard" },
  notifications: { title: "Notifications", endpoint: "/notifications", kind: "notifications" },
  "income-installation": { title: "Installation income", endpoint: "/income", kind: "income", incomeType: "INSTALLATION" },
  "income-spare-parts": { title: "Spare parts income", endpoint: "/income", kind: "income", incomeType: "OTHER" },
  "income-service-sales": { title: "Service sales income", endpoint: "/income", kind: "income", incomeType: "OTHER" },
  "income-servicing-projects": { title: "Servicing projects income", endpoint: "/income", kind: "income", incomeType: "OTHER" },
  "income-conveyance": { title: "Conveyance", endpoint: "/income", kind: "income", incomeType: "CONVEYANCE" },
  "income-allowances": { title: "Bills and allowances", endpoint: "/income", kind: "income", incomeType: "ALLOWANCE" },
  "client-list": { title: "Client summary & ledger", endpoint: null, kind: "client-ledger" },
  "client-details": { title: "Client details", endpoint: null, kind: "client-ledger" },
  "client-document-details": { title: "Client document", endpoint: "/bills", kind: "bills" },
  offers: { title: "Offers", endpoint: "/offers", kind: "offers" },
  invoices: { title: "Invoices", endpoint: "/bills", kind: "bills" },
  challans: { title: "Challans", endpoint: "/challans", kind: "challans" },
  "projects-summary": { title: "Project summary", endpoint: "/projects", kind: "projects" },
  "project-details": { title: "Project details", endpoint: "/projects", kind: "project-details" },
  "service-schedule": { title: "Service schedule", endpoint: "/projects", kind: "service-schedule" },
  "service-bill": { title: "Service bill", endpoint: "/bills", kind: "bills" },
  checklist: { title: "Service checklist", endpoint: "/projects", kind: "checklists" },
  stocks: { title: "Stock levels", endpoint: "/products", kind: "products" },
  sales: { title: "Sales", endpoint: "/orders", kind: "orders" },
  "employee-profile": { title: "Employee profile", endpoint: "/auth/me", kind: "profile" },
  "employee-list": { title: "Employees", endpoint: "/admin/users", kind: "users", role: "EMPLOYEE" },
  attendance: { title: "Attendance", endpoint: "/attendance", kind: "attendance" },
  "attendance-requests": { title: "Attendance requests", endpoint: "/attendance/requests", kind: "attendance-requests" },
  payroll: { title: "Payroll", endpoint: "/payroll", kind: "payroll" },
  support: { title: "Technical support", endpoint: "/support/requests", kind: "support" },
  "support-quotation": { title: "Support quotation", endpoint: "/support/requests", kind: "support" },
  reports: { title: "Reports", endpoint: "/reports/financial", kind: "financial-report" },
  "outstanding-bills": { title: "Outstanding bills", endpoint: "/reports/outstanding-bills", kind: "records" },
  transactions: { title: "Transactions", endpoint: "/reports/transactions", kind: "records" },
};

const titleFor = (item) => item.name || item.projectName || item.title || item.companyName || item.clientName ||
  item.billNo || item.challanNo || item.offerNo || item.serviceTitle ||
  item.employee?.name || item.email || item.id || "Record";

function isAdmin(user) {
  return user?.role === "ADMIN";
}

function canWrite(user, permission) {
  return isAdmin(user) || (user?.role === "EMPLOYEE" && user.permissions?.[permission] === true);
}

function makeFields(kind) {
  const text = (name, label, options = {}) => ({ name, label, ...options });
  if (kind === "offers") return [
    text("companyName", "Company name", { required: true }),
    text("address", "Address"),
    text("subject", "Subject"),
    text("date", "Date", { placeholder: "YYYY-MM-DD" }),
    text("discountAmount", "Discount", { keyboardType: "decimal-pad" }),
  ];
  if (kind === "bills") return [
    text("companyName", "Company name", { required: true }),
    text("billNo", "Invoice number"),
    text("subject", "Subject"),
    text("date", "Invoice date", { placeholder: "YYYY-MM-DD" }),
    text("dueDate", "Due date", { placeholder: "YYYY-MM-DD" }),
    text("paidAmount", "Paid amount", { keyboardType: "decimal-pad" }),
  ];
  if (kind === "challans") return [
    text("companyName", "Company name"),
    text("challanNo", "Challan number"),
    text("address", "Address"),
    text("subject", "Subject"),
    text("challanDate", "Date", { placeholder: "YYYY-MM-DD" }),
  ];
  if (kind === "projects") return [
    text("companyId", "Company ID"),
    text("projectName", "Project name", { required: true }),
    text("status", "Status"),
    text("liftQuantity", "Lift quantity", { keyboardType: "number-pad" }),
    text("servicingDate", "Next service date", { placeholder: "YYYY-MM-DD" }),
  ];
  if (kind === "income") return [
    text("category", "Category"),
    text("amount", "Amount", { required: true, keyboardType: "decimal-pad" }),
    text("occurredAt", "Date/time", { placeholder: "YYYY-MM-DDTHH:mm:ss.000Z" }),
  ];
  if (kind === "attendance") return [
    text("employeeId", "Employee profile ID", { required: true }),
    text("date", "Date", { required: true, placeholder: "YYYY-MM-DD" }),
    text("status", "Status (PRESENT / ABSENT / LEAVE)"),
    text("statusIn", "Time in"),
    text("statusOut", "Time out"),
    text("advanceDeduction", "Advance deduction", { keyboardType: "decimal-pad" }),
    text("notes", "Notes"),
  ];
  if (kind === "attendance-requests") return [
    text("requestedDate", "Requested date", { required: true, placeholder: "YYYY-MM-DD" }),
    text("type", "Type (IN / OUT / LEAVE / ADVANCE)", { required: true }),
    text("time", "Time (for IN / OUT)"),
    text("amount", "Advance amount", { keyboardType: "decimal-pad" }),
    text("reason", "Reason / request details", { multiline: true }),
  ];
  if (kind === "service-schedule") return [
    text("month", "Month"),
    text("servicingDate", "Service date", { placeholder: "YYYY-MM-DD" }),
    text("servicingStatus", "Service status"),
    text("advanceDeduction", "Advance deduction", { keyboardType: "decimal-pad" }),
  ];
  if (kind === "support") return [
    text("serviceId", "Service ID", { required: true }),
    text("serviceTitle", "Service title", { required: true }),
    text("serviceTag", "Service type"),
    text("whatsapp", "WhatsApp number", { required: true, keyboardType: "phone-pad" }),
    text("problemDetails", "Problem details", { required: true, multiline: true }),
  ];
  if (kind === "payment") return [
    text("amount", "Payment amount", { required: true, keyboardType: "decimal-pad" }),
    text("paymentMethod", "Payment method", { required: true }),
    text("reference", "Reference"),
  ];
  if (kind === "quotation") return [
    text("suggestion", "Engineering suggestion", { multiline: true }),
  ];
  if (kind === "salary") return [
    text("baseSalary", "Base salary", { required: true, keyboardType: "decimal-pad" }),
    text("advanceDeduction", "Advance deduction", { required: true, keyboardType: "decimal-pad" }),
  ];
  return [];
}

function initialValues(fields) {
  return Object.fromEntries(fields.map((field) => [field.name, ""]));
}

function createPayload(kind, key, values, itemRows) {
  if (kind === "offers") {
    return {
      companyName: values.companyName.trim(),
      headerData: {
        toCompany: values.companyName.trim(),
        address: values.address.trim(),
        subject: values.subject.trim(),
        date: values.date.trim() || today(),
      },
      items: itemRows.map((row) => ({
        name: row.name.trim(),
        quantity: row.quantity.trim(),
        unit: row.unit.trim() || "Pcs",
        price: row.price.trim(),
      })),
      discountAmount: values.discountAmount.trim() || "0",
    };
  }
  if (kind === "bills") {
    return {
      companyName: values.companyName.trim(),
      billNo: values.billNo.trim() || undefined,
      subject: values.subject.trim(),
      date: values.date.trim() || today(),
      dueDate: values.dueDate.trim() || undefined,
      items: itemRows.map((row) => ({
        name: row.name.trim(),
        quantity: row.quantity.trim(),
        unit: row.unit.trim() || "Pcs",
        price: row.price.trim(),
      })),
      paidAmount: values.paidAmount.trim() || "0",
    };
  }
  if (kind === "challans") {
    return {
      companyName: values.companyName.trim(),
      challanNo: values.challanNo.trim() || undefined,
      address: values.address.trim(),
      subject: values.subject.trim(),
      challanDate: values.challanDate.trim() || today(),
      items: itemRows.map((row) => ({
        description: row.description.trim(),
        quantity: row.quantity.trim(),
        unit: row.unit.trim() || "Pcs",
      })),
    };
  }
  if (kind === "projects") {
    return {
      companyId: values.companyId.trim() || undefined,
      projectName: values.projectName.trim(),
      status: values.status.trim() || "Active",
      liftQuantity: values.liftQuantity.trim() ? Number(values.liftQuantity) : 0,
      servicingDate: values.servicingDate.trim() || null,
    };
  }
  if (kind === "income") {
    const typeByKey = {
      "income-installation": "INSTALLATION",
      "income-spare-parts": "OTHER",
      "income-service-sales": "OTHER",
      "income-servicing-projects": "OTHER",
      "income-conveyance": "CONVEYANCE",
      "income-allowances": "ALLOWANCE",
    };
    return {
      type: typeByKey[key] || "OTHER",
      category: values.category.trim() || key,
      amount: values.amount.trim(),
      ...(values.occurredAt.trim() ? { occurredAt: new Date(values.occurredAt).toISOString() } : {}),
      details: {},
    };
  }
  if (kind === "attendance") {
    return {
      employeeId: values.employeeId.trim(),
      date: values.date.trim(),
      status: values.status.trim() || "PRESENT",
      statusIn: values.statusIn.trim(),
      statusOut: values.statusOut.trim(),
      advanceDeduction: values.advanceDeduction.trim() || "0",
      notes: values.notes.trim(),
    };
  }
  if (kind === "service-schedule") {
    return {
      month: values.month.trim(),
      servicingDate: values.servicingDate.trim() || null,
      servicingStatus: values.servicingStatus.trim(),
      advanceDeduction: values.advanceDeduction.trim() || "0",
    };
  }
  if (kind === "support") {
    return {
      serviceId: values.serviceId.trim(),
      serviceTitle: values.serviceTitle.trim(),
      serviceTag: values.serviceTag.trim(),
      whatsapp: values.whatsapp.trim(),
      problemDetails: values.problemDetails.trim(),
    };
  }
  if (kind === "attendance-requests") {
    const requestType = values.type.trim().toUpperCase();
    const requestedDate = values.requestedDate.trim();
    return {
      requestedDate,
      requestData: {
        type: requestType,
        ...(requestType === "IN" || requestType === "OUT" ? { time: values.time.trim() } : {}),
        ...(requestType === "ADVANCE" ? { amount: Number(values.amount) } : {}),
        ...(values.reason.trim() ? { reason: values.reason.trim() } : {}),
        ...(["LEAVE", "ADVANCE"].includes(requestType)
          ? { monthYear: new Date(`${requestedDate}T00:00:00`).toLocaleString("en-US", { month: "long", year: "numeric" }) }
          : {}),
      },
    };
  }
  if (kind === "salary") {
    return {
      baseSalary: values.baseSalary.trim(),
      advanceDeduction: values.advanceDeduction.trim(),
    };
  }
  if (kind === "payment") {
    return {
      amount: values.amount.trim(),
      paymentMethod: values.paymentMethod.trim(),
      reference: values.reference.trim(),
    };
  }
  if (kind === "quotation") {
    return {
      suggestion: values.suggestion.trim(),
      status: "SENT",
      items: itemRows.map((row) => ({
        name: row.name.trim(),
        qty: row.quantity.trim(),
        price: row.price.trim(),
      })),
    };
  }
  return {};
}

function blankItemRow(kind) {
  if (kind === "quotation") return { name: "", quantity: "", price: "" };
  return kind === "challans"
    ? { description: "", quantity: "", unit: "" }
    : { name: "", quantity: "", unit: "", price: "" };
}

function itemSummary(item) {
  const entries = Object.entries(item || {}).filter(([, value]) =>
    value !== null && value !== undefined && typeof value !== "object"
  );
  return entries.slice(0, 7);
}

export default function FeatureScreen({ routeKey, params = {}, user, onNavigate }) {
  const definition = definitions[routeKey] || definitions.services;
  const [items, setItems] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(Boolean(definition.endpoint));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [ledgerMonth, setLedgerMonth] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState(() => priorDate(30));
  const [toDate, setToDate] = useState(today);
  const [modalVisible, setModalVisible] = useState(false);
  const [mode, setMode] = useState("create");
  const [selectedItem, setSelectedItem] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(false);
  const fields = useMemo(() => makeFields(definition.kind, routeKey), [definition.kind, routeKey]);
  const [values, setValues] = useState(() => initialValues(fields));
  const [itemRows, setItemRows] = useState([]);

  const load = useCallback(async (quiet = false) => {
    if (!definition.endpoint && definition.kind !== "client-ledger") {
      setLoading(false);
      return;
    }
    if (!quiet) setLoading(true);
    try {
      let path = definition.endpoint;
      if (definition.kind === "client-ledger") {
        const [offers, bills] = await Promise.all([
          fetchAllPages("/offers"),
          fetchAllPages("/bills"),
        ]);
        const groups = new Map();
        const add = (name) => {
          const key = String(name || "Unspecified company").trim().toLowerCase();
          if (!groups.has(key)) {
            groups.set(key, {
              id: key,
              clientName: String(name || "Unspecified company").trim(),
              totalOffer: 0,
              totalBill: 0,
              totalReceived: 0,
              totalDue: 0,
            });
          }
          return groups.get(key);
        };
        offers.filter((offer) => !ledgerMonth || String(offer.createdAt || "").slice(0, 7) === ledgerMonth)
          .forEach((offer) => {
            add(offer.companyName).totalOffer += Number(offer.grandTotal || 0);
          });
        bills.filter((bill) => !ledgerMonth || String(bill.date || bill.createdAt || "").slice(0, 7) === ledgerMonth)
          .forEach((bill) => {
            const group = add(bill.companyName || bill.toCompany);
            group.totalBill += Number(bill.totalBill || bill.grandTotal || 0);
            group.totalReceived += Number(bill.paidAmount || 0);
            group.totalDue += Number(bill.dueAmount || 0);
          });
        let ledgerItems = [...groups.values()];
        if (params.clientName) {
          const clientName = String(params.clientName).trim().toLowerCase();
          const summary = ledgerItems.find((item) => item.clientName.toLowerCase() === clientName);
            ledgerItems = [
              ...offers
                .filter((item) => String(item.companyName || "").toLowerCase() === clientName &&
                  (!ledgerMonth || String(item.createdAt || "").slice(0, 7) === ledgerMonth))
                .map((item) => ({ ...item, documentType: "Offer" })),
              ...bills
                .filter((item) => String(item.companyName || item.toCompany || "").toLowerCase() === clientName &&
                  (!ledgerMonth || String(item.date || item.createdAt || "").slice(0, 7) === ledgerMonth))
                .map((item) => ({ ...item, documentType: "Invoice" })),
            ];
          setDashboard({
            totalOffer: summary?.totalOffer || 0,
            totalBill: summary?.totalBill || 0,
            totalReceived: summary?.totalReceived || 0,
            totalDue: summary?.totalDue || 0,
          });
        } else {
          setDashboard(ledgerItems.reduce((totals, item) => ({
            totalOffer: totals.totalOffer + item.totalOffer,
            totalBill: totals.totalBill + item.totalBill,
            totalReceived: totals.totalReceived + item.totalReceived,
            totalDue: totals.totalDue + item.totalDue,
          }), { totalOffer: 0, totalBill: 0, totalReceived: 0, totalDue: 0 }));
        }
        setItems(ledgerItems);
      } else if (definition.kind === "dashboard") {
        const result = await apiRequest(path);
        setDashboard(result.dashboard || null);
        setItems([]);
      } else if (definition.kind === "profile") {
        const result = await apiRequest(path);
        setItems(result.user ? [result.user] : []);
        setDashboard(null);
      } else if (definition.kind === "notifications") {
        const [all, unread] = await Promise.all([
          fetchAllPages(path),
          apiRequest(`${path}${queryString({ unreadOnly: "true", page: 1, limit: 100 })}`),
        ]);
        setItems(all);
        setUnreadNotifications(unread.items?.some((entry) => !entry.readAt) || false);
        setDashboard(null);
      } else if (definition.kind === "users" && params.id) {
        const result = await apiRequest(`${path}/${encodeURIComponent(params.id)}`);
        setItems(result.user ? [result.user] : []);
      } else if (routeKey === "client-document-details" && params.docId) {
        const result = await apiRequest(`/bills/${encodeURIComponent(params.docId)}`);
        setItems(result.bill ? [result.bill] : []);
        setDashboard(null);
      } else if (routeKey === "support-quotation" && params.requestId) {
        const result = await apiRequest(`/support/requests/${encodeURIComponent(params.requestId)}/quotation`);
        setItems(result.quotation ? [{ ...result.quotation, requestData: result }] : []);
        setDashboard(result);
      } else if (definition.kind === "project-details" && params.id) {
        const result = await apiRequest(`${path}/${encodeURIComponent(params.id)}`);
        setItems(result.project ? [result.project] : []);
      } else if (definition.kind === "project-details") {
        setItems([]);
      } else if (definition.kind === "service-schedule" && params.projectId) {
        const result = await apiRequest(`${path}/${encodeURIComponent(params.projectId)}/service-records`);
        setItems(result.items || []);
      } else if (definition.kind === "checklists" && params.projectId) {
        const result = await apiRequest(`${path}/${encodeURIComponent(params.projectId)}/checklists`);
        setItems(Array.isArray(result) ? result : result.items || []);
      } else if (["service-schedule", "checklists"].includes(definition.kind)) {
        if (definition.kind === "service-schedule") {
          setItems(await fetchAllPages(path));
        } else {
          const projects = await fetchAllPages(path);
          const checklists = await Promise.all(projects.map(async (project) => {
            const result = await apiRequest(`${path}/${encodeURIComponent(project.id)}/checklists`);
            return (Array.isArray(result) ? result : result.items || []).map((item) => ({
              ...item,
              projectName: project.projectName,
            }));
          }));
          setItems(checklists.flat());
        }
      } else {
        if (definition.kind === "orders" && user?.role === "SELLER") path = "/seller/sales";
        const query = {};
        if (definition.role) query.role = definition.role;
        if (definition.kind === "payroll") query.month = month;
        if (definition.kind === "income" && definition.incomeType) query.type = definition.incomeType;
        if (["financial-report", "outstanding-bills", "transactions"].includes(definition.kind)) {
          if (fromDate) query.from = fromDate;
          if (toDate) query.to = toDate;
        }
        if (definition.kind === "financial-report") {
          const result = await apiRequest(`${path}${queryString(query)}`);
          setDashboard(result.report || null);
          setItems([]);
        } else {
          setItems(await fetchAllPages(path, query));
          setDashboard(null);
        }
      }
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    definition,
    fromDate,
    ledgerMonth,
    month,
    params.clientName,
    params.docId,
    params.id,
    params.projectId,
    params.requestId,
    routeKey,
    toDate,
    user,
  ]);

  useEffect(() => {
    const initialLoad = setTimeout(load, 0);
    return () => clearTimeout(initialLoad);
  }, [load]);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) => JSON.stringify(item).toLowerCase().includes(term));
  }, [items, search]);
  const ledgerItems = useMemo(() => filteredItems.filter((item) =>
    routeKey !== "client-list" ||
    statusFilter === "ALL" ||
    (statusFilter === "DUE" ? Number(item.totalDue || item.dueAmount || 0) > 0 : Number(item.totalDue || item.dueAmount || 0) <= 0)
  ), [filteredItems, routeKey, statusFilter]);

  function openCreate() {
    const defaults = initialValues(fields);
    if (definition.kind === "income") defaults.category = routeKey.replace(/^income-/, "");
    if (definition.kind === "attendance") defaults.date = today();
    if (definition.kind === "bills") defaults.date = today();
    if (definition.kind === "challans") defaults.challanDate = today();
    if (definition.kind === "service-schedule") defaults.month = currentMonth();
    if (definition.kind === "support") {
      defaults.serviceId = params.serviceId || "";
      defaults.serviceTitle = params.serviceTitle || "";
      defaults.serviceTag = params.serviceTag || "";
    }
    setValues(defaults);
    setItemRows(["offers", "bills", "challans"].includes(definition.kind)
      ? [blankItemRow(definition.kind)]
      : []);
    setSelectedItem(null);
    setMode("create");
    setFormError("");
    setModalVisible(true);
  }

  function openPayment(item) {
    setValues(initialValues(makeFields("payment")));
    setSelectedItem(item);
    setMode("payment");
    setFormError("");
    setModalVisible(true);
  }

  function openQuotation(item) {
    setValues({ suggestion: item.quotation?.suggestion || "" });
    const previousItems = item.quotation?.items || [];
    setItemRows(previousItems.length
      ? previousItems.map((row) => ({
        name: row.name || "",
        quantity: String(row.qty || "1"),
        price: String(row.price || "0"),
      }))
      : [{ name: "", quantity: "1", price: "0" }]);
    setSelectedItem(item);
    setMode("quotation");
    setFormError("");
    setModalVisible(true);
  }

  function openEdit(item) {
    const defaults = initialValues(fields);
    if (definition.kind === "offers") {
      Object.assign(defaults, {
        companyName: item.companyName || "",
        address: item.headerData?.address || "",
        subject: item.headerData?.subject || item.subject || "",
        date: item.headerData?.date || "",
        discountAmount: String(item.discountAmount || "0"),
      });
      setItemRows((item.items || []).map((row) => ({
        name: row.name || row.description || "",
        quantity: String(row.quantity || ""),
        unit: row.unit || "",
        price: String(row.price || row.unitPrice || ""),
      })));
    } else if (definition.kind === "bills") {
      Object.assign(defaults, {
        companyName: item.companyName || item.toCompany || "",
        billNo: item.billNo || "",
        subject: item.subject || "",
        date: item.date || "",
        dueDate: item.dueDate || "",
        paidAmount: String(item.paidAmount || "0"),
      });
      setItemRows((item.items || []).map((row) => ({
        name: row.name || row.description || "",
        quantity: String(row.quantity || ""),
        unit: row.unit || "",
        price: String(row.price || row.unitPrice || ""),
      })));
    } else if (definition.kind === "challans") {
      Object.assign(defaults, {
        companyName: item.companyName || "",
        challanNo: item.challanNo || "",
        address: item.address || "",
        subject: item.subject || "",
        challanDate: String(item.challanDate || "").slice(0, 10),
      });
      setItemRows((item.items || []).map((row) => ({
        description: row.description || "",
        quantity: String(row.quantity || ""),
        unit: row.unit || "",
      })));
    } else if (definition.kind === "projects") {
      Object.assign(defaults, {
        companyId: item.companyId || "",
        projectName: item.projectName || "",
        status: item.status || "",
        liftQuantity: String(item.liftQuantity ?? ""),
        servicingDate: String(item.servicingDate || "").slice(0, 10),
      });
      setItemRows([]);
    } else if (definition.kind === "income") {
      Object.assign(defaults, {
        category: item.category || "",
        amount: String(item.amount || ""),
        occurredAt: item.occurredAt || "",
      });
      setItemRows([]);
    } else if (definition.kind === "attendance") {
      Object.assign(defaults, {
        employeeId: item.employeeId || "",
        date: item.date || "",
        status: item.status || "",
        statusIn: item.statusIn || "",
        statusOut: item.statusOut || "",
        advanceDeduction: String(item.advanceDeduction || "0"),
        notes: item.notes || "",
      });
      setItemRows([]);
    } else if (definition.kind === "service-schedule") {
      Object.assign(defaults, {
        month: item.month || "",
        servicingDate: String(item.servicingDate || "").slice(0, 10),
        servicingStatus: item.servicingStatus || "",
        advanceDeduction: String(item.advanceDeduction || "0"),
      });
      setItemRows([]);
    } else {
      return;
    }
    setValues(defaults);
    setSelectedItem(item);
    setMode("edit");
    setFormError("");
    setModalVisible(true);
  }

  function openSalary(item) {
    setValues({
      baseSalary: String(item.baseSalary || ""),
      advanceDeduction: String(item.advanceDeduction || "0"),
    });
    setSelectedItem(item);
    setMode("salary");
    setFormError("");
    setModalVisible(true);
  }

  async function submitForm() {
    const formFields = mode === "payment" ? makeFields("payment")
      : mode === "salary" ? makeFields("salary")
        : mode === "quotation" ? makeFields("quotation") : fields;
    const required = formFields.filter((field) => field.required);
    const missing = required.find((field) => !String(values[field.name] || "").trim());
    if (missing) {
      setFormError(`${missing.label} is required.`);
      return;
    }
    if (["offers", "bills", "challans"].includes(definition.kind)) {
      const missingRow = itemRows.find((row) =>
        !(row.name || row.description).trim() || !row.quantity.trim() ||
        (definition.kind !== "challans" && !row.price.trim())
      );
      if (!itemRows.length || missingRow) {
        setFormError("Add an item description and quantity.");
        return;
      }
    }
    if (definition.kind === "income" && (!Number.isFinite(Number(values.amount)) || Number(values.amount) < 0)) {
      setFormError("Enter a valid non-negative amount.");
      return;
    }
    if (mode === "salary" &&
        [values.baseSalary, values.advanceDeduction].some((value) => !/^\d{1,12}(?:\.\d{1,2})?$/.test(value))) {
      setFormError("Enter valid salary and advance amounts.");
      return;
    }
    if (definition.kind === "attendance-requests") {
      const requestType = values.type.trim().toUpperCase();
      if (!["IN", "OUT", "LEAVE", "ADVANCE"].includes(requestType)) {
        setFormError("Choose IN, OUT, LEAVE, or ADVANCE as the request type.");
        return;
      }
      if (requestType === "ADVANCE" && (!Number.isFinite(Number(values.amount)) || Number(values.amount) <= 0)) {
        setFormError("Enter an advance amount greater than zero.");
        return;
      }
    }
    if (mode === "quotation" && (!itemRows.length || itemRows.some((row) =>
      !row.name.trim() || !/^\d{1,9}(?:\.\d{1,3})?$/.test(row.quantity) ||
      Number(row.quantity) <= 0 || !/^\d{1,12}(?:\.\d{1,2})?$/.test(row.price)
    ))) {
      setFormError("Add at least one quotation line with a description, positive quantity, and valid price.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const payload = mode === "salary"
        ? createPayload("salary", routeKey, values, itemRows)
        : mode === "quotation"
          ? createPayload("quotation", routeKey, values, itemRows)
        : createPayload(definition.kind, routeKey, values, itemRows);
      if (mode === "quotation") {
        await apiRequest(`/support/requests/${encodeURIComponent(selectedItem.id)}/quotations`, {
          method: "POST",
          body: payload,
        });
      } else if (mode === "salary") {
        await apiRequest(`/payroll/employees/${encodeURIComponent(selectedItem.employeeId)}/salary`, {
          method: "PATCH",
          body: payload,
        });
      } else if (mode === "payment") {
        const paymentPath = definition.kind === "orders" ? "orders" : "bills";
        await apiRequest(`/${paymentPath}/${encodeURIComponent(selectedItem.id)}/payments`, {
          method: "POST",
          body: payload,
        });
      } else if (mode === "edit" && definition.kind === "service-schedule") {
        await apiRequest(`/projects/${encodeURIComponent(params.projectId)}/service-records/${encodeURIComponent(selectedItem.id)}`, {
          method: "PATCH",
          body: payload,
        });
      } else if (mode === "edit" && definition.kind === "attendance") {
        const attendanceUpdate = Object.fromEntries(
          Object.entries(payload).filter(([key]) => key !== "employeeId")
        );
        await apiRequest(`/attendance/${encodeURIComponent(selectedItem.id)}`, {
          method: "PATCH",
          body: attendanceUpdate,
        });
      } else if (mode === "edit") {
        const collection = {
          offers: "offers",
          bills: "bills",
          challans: "challans",
          projects: "projects",
          income: "income",
        }[definition.kind];
        await apiRequest(`/${collection}/${encodeURIComponent(selectedItem.id)}`, { method: "PATCH", body: payload });
      } else if (definition.kind === "attendance" && user?.role === "ADMIN") {
        await apiRequest("/attendance", { method: "PUT", body: payload });
      } else if (definition.kind === "attendance-requests") {
        await apiRequest("/attendance/requests", { method: "POST", body: payload });
      } else if (definition.kind === "service-schedule") {
        if (!params.projectId) throw new Error("Open a project before adding a service record.");
        await apiRequest(`/projects/${encodeURIComponent(params.projectId)}/service-records`, {
          method: "POST",
          body: payload,
        });
      } else {
        await apiRequest(definition.endpoint, {
          method: definition.kind === "attendance" ? "PUT" : "POST",
          body: payload,
        });
      }
      setModalVisible(false);
      await load(true);
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }
  function updateItemRow(index, fieldName, value) {
    setItemRows((current) => current.map((row, rowIndex) =>
      rowIndex === index ? { ...row, [fieldName]: value } : row
    ));
  }

  async function updateStatus(item, status) {
    try {
      if (definition.kind === "attendance-requests") {
        await apiRequest(`/attendance/requests/${encodeURIComponent(item.id)}/review`, { method: "PATCH", body: { status } });
      } else if (routeKey === "support-quotation") {
        await apiRequest(`/support/quotations/${encodeURIComponent(item.id)}/status`, { method: "PATCH", body: { status } });
      } else if (definition.kind === "checklists" && status === "APPROVED") {
        await apiRequest(`/projects/${encodeURIComponent(item.projectId)}/checklists/${encodeURIComponent(item.id)}/approve`, { method: "POST" });
      } else if (definition.kind === "support") {
        await apiRequest(`/support/requests/${encodeURIComponent(item.id)}/status`, { method: "PATCH", body: { status } });
      } else if (definition.kind === "orders") {
        await apiRequest(`/orders/${encodeURIComponent(item.id)}/status`, { method: "PATCH", body: { status } });
      } else if (definition.kind === "notifications") {
        await apiRequest(`/notifications/${encodeURIComponent(item.id)}/read`, { method: "PATCH" });
        setUnreadNotifications(items.some((entry) => entry.id !== item.id && !entry.readAt));
      }
      await load(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeItem(item) {
    const path = definition.kind === "bills"
      ? `/bills/${encodeURIComponent(item.id)}`
      : definition.kind === "projects"
        ? `/projects/${encodeURIComponent(item.id)}`
        : definition.kind === "offers"
          ? `/offers/${encodeURIComponent(item.id)}`
          : definition.kind === "attendance"
            ? `/attendance/${encodeURIComponent(item.id)}`
          : null;
    if (!path) return;
    Alert.alert("Confirm action", `Remove ${titleFor(item)}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: definition.kind === "bills" ? "Void invoice" : "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await apiRequest(path, { method: "DELETE" });
            await load(true);
          } catch (requestError) {
            setError(requestError.message);
          }
        },
      },
    ]);
  }

  async function recalculatePayroll() {
    try {
      await apiRequest(`/payroll/recalculate${queryString({ month })}`, { method: "POST" });
      await load(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function generateChecklist(projectId) {
    try {
      await apiRequest(`/projects/${encodeURIComponent(projectId)}/checklists/generate`, {
        method: "POST",
        body: { workDescription: "" },
      });
      await load(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function actionsFor(item) {
    const actions = [];
    if (definition.kind === "bills" && canWrite(user, "clients_action_update")) {
      actions.push(["Edit invoice", () => openEdit(item)]);
      actions.push(["Record payment", () => openPayment(item)]);
      if (canWrite(user, "clients_action_delete")) actions.push(["Void invoice", () => removeItem(item), true]);
    }
    if (definition.kind === "bills" && isAdmin(user)) {
      actions.push(["Document details", () => onNavigate("client-document-details", { docId: item.id })]);
    }
    if (definition.kind === "offers" && canWrite(user, "clients_action_delete")) {
      actions.push(["Delete offer", () => removeItem(item), true]);
    }
    if (definition.kind === "offers" && canWrite(user, "clients_action_update")) {
      actions.push(["Edit offer", () => openEdit(item)]);
    }
    if (definition.kind === "challans" && canWrite(user, "clients_action_update")) {
      actions.push(["Edit challan", () => openEdit(item)]);
    }
    if (definition.kind === "projects") {
      actions.push(["Details", () => onNavigate("project-details", { id: item.id })]);
      actions.push(["Service schedule", () => onNavigate("service-schedule", { projectId: item.id })]);
      actions.push(["Checklist", () => onNavigate("checklist", { projectId: item.id })]);
      if (canWrite(user, "projects_action_edit")) actions.push(["Edit", () => openEdit(item)]);
      if (canWrite(user, "projects_action_delete")) actions.push(["Delete", () => removeItem(item), true]);
    }
    if (definition.kind === "service-schedule" && !params.projectId) {
      actions.push(["Open schedule", () => onNavigate("service-schedule", { projectId: item.id })]);
    }
    if (definition.kind === "checklists" && !params.projectId) {
      actions.push(["Open checklist", () => onNavigate("checklist", { projectId: item.id })]);
    }
    if (definition.kind === "checklists" && params.projectId && item.status === "Draft" && isAdmin(user)) {
      actions.push(["Approve checklist", () => updateStatus(item, "APPROVED")]);
    }
    if (definition.kind === "checklists" && params.projectId && item.status === "Approved") {
      (item.tasks || []).forEach((task) => {
        actions.push([`${task.status === "Complete" ? "Reopen" : "Complete"}: ${task.title}`, async () => {
          try {
            await apiRequest(`/projects/${encodeURIComponent(params.projectId)}/checklists/${encodeURIComponent(item.id)}/tasks`, {
              method: "PATCH",
              body: {
                taskId: task.id,
                status: task.status === "Complete" ? "In Progress" : "Complete",
                technicianNotes: task.technicianNotes || "",
              },
            });
            await load(true);
          } catch (requestError) {
            setError(requestError.message);
          }
        }]);
      });
    }
    if (definition.kind === "service-schedule" && params.projectId && canWrite(user, "projects_action_update")) {
      actions.push(["Edit record", () => openEdit(item)]);
      actions.push(["Delete record", async () => {
        try {
          await apiRequest(`/projects/${encodeURIComponent(params.projectId)}/service-records/${encodeURIComponent(item.id)}`, { method: "DELETE" });
          await load(true);
        } catch (requestError) {
          setError(requestError.message);
        }
      }, true]);
    }
    if (definition.kind === "attendance-requests" && isAdmin(user)) {
      actions.push(["Approve", () => updateStatus(item, "APPROVED")]);
      actions.push(["Reject", () => updateStatus(item, "REJECTED"), true]);
    }
    if (definition.kind === "support" && routeKey !== "support-quotation" && isAdmin(user)) {
      actions.push(["Mark in review", () => updateStatus(item, "IN_REVIEW")]);
      actions.push(["Complete", () => updateStatus(item, "COMPLETE")]);
      actions.push(["Create quotation", () => openQuotation(item)]);
      actions.push(["View quotation", () => onNavigate("support-quotation", { requestId: item.id })]);
    }
    if (definition.kind === "support" && routeKey !== "support-quotation" && user?.role === "CLIENT") {
      actions.push(["View quotation", () => onNavigate("support-quotation", { requestId: item.id })]);
    }
    if (definition.kind === "orders" && canWrite(user, "orders_action_manage")) {
      actions.push(["Record payment", () => openPayment(item)]);
      actions.push(["Confirm order", () => updateStatus(item, "CONFIRMED")]);
      actions.push(["Mark processing", () => updateStatus(item, "PROCESSING")]);
    }
    if (definition.kind === "users" && item.role === "CLIENT" && isAdmin(user)) {
      actions.push(["Client details", () => onNavigate("client-details", {
        clientName: item.clientName || item.companyName || item.name,
      })]);
    }
    if (definition.kind === "income" && (isAdmin(user) || user?.permissions?.reports_action_financial === true)) {
      actions.push(["Edit", () => openEdit(item)]);
    }
    if (definition.kind === "attendance" && isAdmin(user)) {
      actions.push(["Edit", () => openEdit(item)]);
      actions.push(["Delete", () => removeItem(item), true]);
    }
    if (definition.kind === "payroll" && isAdmin(user)) {
      actions.push(["Edit salary", () => openSalary(item)]);
    }
    if (definition.kind === "notifications" && !item.readAt) {
      actions.push(["Mark as read", () => updateStatus(item, "READ")]);
    }
    if (routeKey === "support-quotation" && isAdmin(user)) {
      actions.push(["Accept quotation", () => updateStatus(item, "ACCEPTED")]);
      actions.push(["Reject quotation", () => updateStatus(item, "REJECTED"), true]);
    }
    if (definition.kind === "client-ledger" && routeKey === "client-list") {
      actions.push(["Client details", () => onNavigate("client-details", { clientName: item.clientName })]);
    }
    if (definition.kind === "client-ledger" && routeKey === "client-details" && item.documentType === "Invoice") {
      actions.push(["Document details", () => onNavigate("client-document-details", { docId: item.id })]);
    }
    return actions;
  }

  function renderItem(item, index) {
    const actions = actionsFor(item);
    return (
      <View key={item.id || `${titleFor(item)}-${index}`} style={styles.card}>
        {item.documentType ? <Text style={styles.eyebrow}>{item.documentType}</Text> : null}
        <Text style={styles.cardTitle}>{titleFor(item)}</Text>
        {itemSummary(item).filter(([key]) => key !== "id").map(([key, value]) => (
          <View key={key} style={styles.detailRow}>
            <Text style={styles.detailLabel}>{key.replace(/([A-Z])/g, " $1")}</Text>
            <Text style={styles.detailValue}>{displayValue(value)}</Text>
          </View>
        ))}
        {item.items?.length ? (
          <View style={styles.nested}>
            <Text style={styles.nestedTitle}>Items · {item.items.length}</Text>
            {item.items.slice(0, 6).map((child, index) => (
              <Text key={child.id || index} style={styles.nestedText}>
                {(child.name || child.description || child.productName || "Item")} · Qty {child.quantity || child.qty || "—"}
                {child.price || child.unitPrice ? ` · BDT ${child.price || child.unitPrice}` : ""}
              </Text>
            ))}
          </View>
        ) : null}
        {definition.kind === "support" && user?.role === "ADMIN" ? (
          <View style={styles.filterCard}>
            {["OPEN", "IN_REVIEW", "QUOTED", "COMPLETE", "REJECTED"].map((status) => (
              <ActionButton
                key={status}
                label={`Show ${status.toLowerCase().replace("_", " ")}`}
                onPress={() => setSearch(status.toLowerCase())}
              />
            ))}
            <ActionButton label="Show all statuses" onPress={() => setSearch("")} />
          </View>
        ) : null}
        {routeKey === "support-quotation" && dashboard ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Support request</Text>
            {Object.entries(dashboard).map(([key, value]) => (
              <View key={key} style={styles.detailRow}>
                <Text style={styles.detailLabel}>{key.replace(/([A-Z])/g, " $1")}</Text>
                <Text style={styles.detailValue}>{displayValue(value)}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {definition.kind === "notifications" && unreadNotifications ? (
          <Text style={styles.hint}>You have unread notifications.</Text>
        ) : null}
        {definition.kind === "projects" ? (
          <View style={styles.actions}>
            {actions.map(([label, action, danger]) => (
              <ActionButton danger={danger} key={label} label={label} onPress={action} />
            ))}
          </View>
        ) : actions.length ? (
          <View style={styles.actions}>
            {actions.map(([label, action, danger]) => (
              <ActionButton danger={danger} key={label} label={label} onPress={action} />
            ))}
          </View>
        ) : null}
      </View>
    );
  }

  const canCreate = (
    (["offers", "bills", "challans"].includes(definition.kind) && canWrite(user, "clients_action_save")) ||
    (definition.kind === "projects" && canWrite(user, "projects_action_add")) ||
    (definition.kind === "income" && (isAdmin(user) || user?.permissions?.reports_action_financial === true)) ||
    (definition.kind === "attendance" && isAdmin(user)) ||
    (definition.kind === "attendance-requests" && user?.role === "EMPLOYEE") ||
    (definition.kind === "service-schedule" && canWrite(user, "projects_action_update")) ||
    (definition.kind === "support" && routeKey !== "support-quotation" && ["CLIENT", "EMPLOYEE", "SELLER"].includes(user?.role))
  );
  const activeFields = mode === "payment"
    ? makeFields("payment")
    : mode === "salary"
      ? makeFields("salary")
      : mode === "quotation" ? makeFields("quotation") : fields;
  const detail = routeKey === "services"
    ? "Service catalogue and browser-specific quote links are available from the web service page."
    : null;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={() => { setRefreshing(true); load(true); }}
            refreshing={refreshing}
            tintColor={colors.accent}
          />
        }
      >
        <Text style={styles.eyebrow}>{definition.kind?.toUpperCase() || "SECTION"}</Text>
        <Text style={styles.title}>{definition.title}</Text>
        {definition.kind === "project-details" && !params.id ? (
          <Text style={styles.hint}>Open Project summary and choose a project to see its details.</Text>
        ) : null}
        {definition.kind === "service-schedule" && !params.projectId ? (
          <Text style={styles.hint}>Choose a project from Project summary to view its service schedule.</Text>
        ) : null}
        {definition.kind === "checklists" && !params.projectId ? (
          <Text style={styles.hint}>Choose a project from Project summary to open its checklist.</Text>
        ) : null}
        {detail ? <Text style={styles.hint}>{detail}</Text> : null}
        {routeKey === "services" ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Engineering and power solutions</Text>
            {serviceCatalog.map((service) => (
              <View key={service.id} style={styles.serviceCard}>
                <Text style={styles.serviceTitle}>{service.title}</Text>
                <Text style={styles.serviceTag}>{service.tag}</Text>
                <Text style={styles.serviceDescription}>{service.description}</Text>
                <Text style={styles.serviceDescription}>{service.details}</Text>
                <ActionButton
                  label="Request support"
                  onPress={() => onNavigate("support", {
                    serviceId: String(service.id),
                    serviceTitle: service.title,
                    serviceTag: service.tag,
                  })}
                />
              </View>
            ))}
          </View>
        ) : null}
        {definition.kind === "payroll" ? (
          <Field label="Month (YYYY-MM)" onChangeText={setMonth} value={month} />
        ) : null}
        {["financial-report", "records"].includes(definition.kind) ? (
          <View style={styles.filterCard}>
            <Field label="From (YYYY-MM-DD)" onChangeText={setFromDate} value={fromDate} />
            <Field label="To (YYYY-MM-DD)" onChangeText={setToDate} value={toDate} />
            <ActionButton label="Apply date range" onPress={() => load()} />
            <Text style={styles.hint}>Results use your permitted date range.</Text>
          </View>
        ) : null}
        {["users", "client-ledger", "offers", "bills", "challans", "projects", "products", "orders", "support", "attendance", "payroll", "notifications", "records"].includes(definition.kind) ? (
          <Field label="Search records" onChangeText={setSearch} value={search} />
        ) : null}
        {definition.kind === "client-ledger" ? (
          <View style={styles.filterCard}>
            <Field label="Month (YYYY-MM, optional)" onChangeText={setLedgerMonth} value={ledgerMonth} />
            <ActionButton label="Apply filters" onPress={() => load()} />
            <View style={styles.actions}>
              {["ALL", "DUE", "PAID"].map((status) => (
                <ActionButton
                  key={status}
                  label={status === "ALL" ? "All clients" : status === "DUE" ? "Due only" : "Paid / clear"}
                  onPress={() => setStatusFilter(status)}
                  disabled={statusFilter === status}
                />
              ))}
            </View>
          </View>
        ) : null}
        {definition.kind === "client-ledger" && dashboard ? (
          <View style={styles.summaryGrid}>
            {Object.entries(dashboard).map(([key, value]) => (
              <View key={key} style={styles.summaryCard}>
                <Text style={styles.summaryValue}>BDT {Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}</Text>
                <Text style={styles.detailLabel}>{key.replace(/([A-Z])/g, " $1")}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {definition.kind === "financial-report" ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Financial report</Text>
            {dashboard ? Object.entries(dashboard).map(([key, value]) => (
              <View key={key} style={styles.detailRow}>
                <Text style={styles.detailLabel}>{key.replace(/([A-Z])/g, " $1")}</Text>
                <Text style={styles.detailValue}>{displayValue(value)}</Text>
              </View>
            )) : <Text style={styles.empty}>No report data returned.</Text>}
          </View>
        ) : null}
        {definition.kind === "records" ? <Text style={styles.cardTitle}>{definition.title}</Text> : null}
        {definition.kind === "dashboard" && dashboard ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Dashboard data</Text>
            {Object.entries(dashboard).map(([key, value]) => (
              <View key={key} style={styles.detailRow}>
                <Text style={styles.detailLabel}>{key.replace(/([A-Z])/g, " $1")}</Text>
                <Text style={styles.detailValue}>{displayValue(value)}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {definition.kind === "profile" && filteredItems[0] ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{filteredItems[0].name || "Your profile"}</Text>
            {Object.entries(filteredItems[0]).filter(([, value]) => value === null || typeof value !== "object")
              .map(([key, value]) => (
                <View key={key} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{key.replace(/([A-Z])/g, " $1")}</Text>
                  <Text style={styles.detailValue}>{displayValue(value)}</Text>
                </View>
              ))}
          </View>
        ) : null}
        {routeKey === "ai-bay" ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Income sections</Text>
            {[
              ["income-servicing-projects", "Servicing projects"],
              ["income-spare-parts", "Spare parts"],
              ["income-service-sales", "Service sales"],
              ["income-installation", "Installation"],
              ["income-conveyance", "Conveyance"],
              ["income-allowances", "Bills and allowances"],
            ].filter(([key]) => canOpenRoute(user, mobileRoutes.find((item) => item.key === key)))
              .map(([key, label]) => (
              <ActionButton key={key} label={label} onPress={() => onNavigate(key)} />
            ))}
            {canOpenRoute(user, mobileRoutes.find((item) => item.key === "reports")) ? (
              <ActionButton label="Financial reports" onPress={() => onNavigate("reports")} />
            ) : null}
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => load()}><Text style={styles.retry}>Try again</Text></Pressable>
          </View>
        ) : null}
        {loading ? <ActivityIndicator color={colors.accent} size="large" style={styles.loader} /> : null}
        {!loading && !error && filteredItems.length === 0 &&
          (!dashboard || definition.kind === "client-ledger") &&
          !["financial-report", "dashboard"].includes(definition.kind) &&
          !(definition.kind === "client-ledger" && routeKey === "client-list") ? (
          <View style={styles.emptyCard}><Text style={styles.empty}>{definition.empty || "No records found."}</Text></View>
        ) : null}
        {(definition.kind === "client-ledger" && routeKey === "client-list" ? ledgerItems : filteredItems).map(renderItem)}
        {definition.kind === "payroll" && isAdmin(user) ? (
          <ActionButton label="Recalculate payroll" onPress={recalculatePayroll} />
        ) : null}
        {definition.kind === "service-schedule" && !params.projectId ? (
          <ActionButton label="Browse projects" onPress={() => onNavigate("projects-summary")} />
        ) : null}
        {definition.kind === "attendance" ? (
          <ActionButton label="Attendance requests" onPress={() => onNavigate("attendance-requests")} />
        ) : null}
        {definition.kind === "checklists" && params.projectId ? (
          <ActionButton label="Generate checklist" onPress={() => generateChecklist(params.projectId)} />
        ) : null}
        {definition.kind === "checklists" && !params.projectId ? (
          <ActionButton label="Browse projects" onPress={() => onNavigate("projects-summary")} />
        ) : null}
        {canCreate ? <ActionButton label={definition.kind === "support" ? "New support request" : `Create ${definition.title.toLowerCase()}`} onPress={openCreate} /> : null}
      </ScrollView>

      <Modal animationType="slide" onRequestClose={() => setModalVisible(false)} transparent visible={modalVisible}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>
                {mode === "payment" ? "Record payment" : mode === "salary" ? "Update employee salary" : mode === "quotation" ? "Create support quotation" : `${mode === "edit" ? "Edit" : "Create"} ${definition.title.toLowerCase()}`}
              </Text>
              {activeFields.map((field) => (
                <Field
                  key={field.name}
                  label={field.label}
                  keyboardType={field.keyboardType}
                  multiline={field.multiline}
                  onChangeText={(value) => updateField(field.name, value)}
                  placeholder={field.placeholder}
                  value={values[field.name] || ""}
                />
              ))}
              {mode !== "payment" && ["offers", "bills", "challans"].includes(definition.kind) ? (
                <View style={styles.itemsForm}>
                  <Text style={styles.cardTitle}>Items</Text>
                  {itemRows.map((row, index) => (
                    <View key={`item-${index}`} style={styles.itemRow}>
                      <Field
                        label="Description"
                        onChangeText={(value) => updateItemRow(index, definition.kind === "challans" ? "description" : "name", value)}
                        value={row.name || row.description}
                      />
                      <Field
                        label="Quantity"
                        keyboardType="decimal-pad"
                        onChangeText={(value) => updateItemRow(index, "quantity", value)}
                        value={row.quantity}
                      />
                      {definition.kind !== "challans" ? (
                        <Field
                          label="Unit price"
                          keyboardType="decimal-pad"
                          onChangeText={(value) => updateItemRow(index, "price", value)}
                          value={row.price}
                        />
                      ) : null}
                      <Field
                        label="Unit"
                        onChangeText={(value) => updateItemRow(index, "unit", value)}
                        value={row.unit}
                      />
                      {itemRows.length > 1 ? (
                        <ActionButton
                          danger
                          label="Remove item"
                          onPress={() => setItemRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                        />
                      ) : null}
                    </View>
                  ))}
                  <ActionButton label="Add another item" onPress={() => setItemRows((current) => [...current, blankItemRow(definition.kind)])} />
                </View>
              ) : null}
              {mode === "quotation" ? (
                <View style={styles.itemsForm}>
                  <Text style={styles.cardTitle}>Quotation items</Text>
                  {itemRows.map((row, index) => (
                    <View key={`quote-${index}`} style={styles.itemRow}>
                      <Field label="Description" onChangeText={(value) => updateItemRow(index, "name", value)} value={row.name} />
                      <Field label="Quantity" keyboardType="decimal-pad" onChangeText={(value) => updateItemRow(index, "quantity", value)} value={row.quantity} />
                      <Field label="Unit price" keyboardType="decimal-pad" onChangeText={(value) => updateItemRow(index, "price", value)} value={row.price} />
                      {itemRows.length > 1 ? <ActionButton danger label="Remove item" onPress={() => setItemRows((current) => current.filter((_, rowIndex) => rowIndex !== index))} /> : null}
                    </View>
                  ))}
                  <ActionButton label="Add another item" onPress={() => setItemRows((current) => [...current, blankItemRow("quotation")])} />
                </View>
              ) : null}
              {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
              <View style={styles.actions}>
                <ActionButton label="Cancel" onPress={() => setModalVisible(false)} />
                <ActionButton disabled={saving} label={saving ? "Saving…" : "Save"} onPress={submitForm} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Field({ label, value, onChangeText, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        onChangeText={onChangeText}
        placeholderTextColor={colors.muted}
        style={[styles.input, props.multiline && styles.multiline]}
        value={value}
        {...props}
      />
    </View>
  );
}

function ActionButton({ label, onPress, danger = false, disabled = false }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[styles.actionButton, danger && styles.dangerButton, disabled && styles.disabled]}
    >
      <Text style={[styles.actionText, danger && styles.dangerText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1 },
  content: { padding: 18, paddingBottom: 36 },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.4, marginTop: 6 },
  title: { color: colors.text, fontSize: 25, fontWeight: "800", marginBottom: 14, marginTop: 6 },
  hint: { color: colors.muted, fontSize: 12, lineHeight: 18, marginBottom: 12 },
  loader: { marginVertical: 28 },
  field: { marginBottom: 12 },
  fieldLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", marginBottom: 6 },
  input: {
    backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10,
    borderWidth: 1, color: colors.text, fontSize: 14, minHeight: 44, paddingHorizontal: 12,
  },
  multiline: { minHeight: 82, paddingTop: 10, textAlignVertical: "top" },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 13, borderWidth: 1, marginBottom: 12, padding: 14 },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "800", marginBottom: 8 },
  detailRow: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingVertical: 7 },
  detailLabel: { color: colors.muted, fontSize: 10, fontWeight: "700", textTransform: "capitalize" },
  detailValue: { color: colors.text, fontSize: 12, marginTop: 3 },
  nested: { backgroundColor: colors.raised, borderRadius: 9, marginTop: 10, padding: 10 },
  nestedTitle: { color: colors.text, fontSize: 11, fontWeight: "800", marginBottom: 5 },
  nestedText: { color: colors.muted, fontSize: 11, lineHeight: 17 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  actionButton: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 9, justifyContent: "center", marginTop: 10, minHeight: 40, paddingHorizontal: 12 },
  actionText: { color: "#ffffff", fontSize: 12, fontWeight: "800" },
  dangerButton: { backgroundColor: "#4b252a", borderColor: colors.danger, borderWidth: 1 },
  dangerText: { color: colors.danger },
  disabled: { opacity: 0.6 },
  emptyCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, marginBottom: 12, padding: 16 },
  empty: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  errorCard: { backgroundColor: "#3b2026", borderColor: "#70343e", borderRadius: 10, borderWidth: 1, marginBottom: 12, padding: 12 },
  errorText: { color: "#ffc4c4", fontSize: 12, lineHeight: 18 },
  retry: { color: colors.brandAccent, fontWeight: "700", marginTop: 8 },
  modalBackdrop: { backgroundColor: "#000000bb", flex: 1, justifyContent: "flex-end" },
  modal: { backgroundColor: colors.background, borderColor: colors.border, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1, maxHeight: "90%", padding: 18 },
  modalTitle: { color: colors.text, fontSize: 19, fontWeight: "800", marginBottom: 14 },
  filterCard: { backgroundColor: colors.surface, borderRadius: 10, marginBottom: 10, padding: 12 },
  summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  summaryCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10, borderWidth: 1, flexGrow: 1, minWidth: "47%", padding: 10 },
  summaryValue: { color: colors.text, fontSize: 13, fontWeight: "800", marginBottom: 5 },
});
