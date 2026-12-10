import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiRequest } from "../services/api";
import { colors } from "../theme";

const featureGroups = [
  {
    title: "Header menu",
    features: [
      ["nav_home", "Home"],
      ["nav_ai_bay", "AI Bay"],
      ["nav_clients", "Clients"],
      ["nav_projects", "Projects"],
      ["nav_inventory", "Inventory & billing"],
      ["nav_employee", "Employee data"],
      ["nav_admin", "Admin panel"],
    ],
  },
  {
    title: "Inventory",
    features: [
      ["inventory_tab_products", "View products"],
      ["inventory_action_products", "Manage products"],
      ["inventory_action_stock", "Adjust stock"],
    ],
  },
  {
    title: "Orders and reports",
    features: [
      ["orders_tab_manage", "View orders"],
      ["orders_action_manage", "Manage orders and payments"],
      ["reports_tab_dashboard", "View dashboard"],
      ["reports_action_financial", "View financial reports"],
    ],
  },
  {
    title: "Clients",
    features: [
      ["clients_tab_list", "Client list"],
      ["clients_tab_offer", "Offers"],
      ["clients_tab_challan", "Challans"],
      ["clients_tab_invoice", "Invoices"],
      ["clients_action_save", "Create client documents"],
      ["clients_action_update", "Update client documents"],
      ["clients_action_delete", "Delete client documents"],
      ["clients_action_pdf", "Download PDFs"],
    ],
  },
  {
    title: "Projects",
    features: [
      ["projects_tab_summary", "Project summary"],
      ["projects_tab_serviced", "Service schedule"],
      ["projects_action_add", "Add projects"],
      ["projects_action_save", "Save project changes"],
      ["projects_action_edit", "Edit project details"],
      ["projects_action_update", "Update service schedule"],
      ["projects_action_delete", "Delete projects"],
    ],
  },
  {
    title: "Employee data",
    features: [
      ["emp_tab_profile", "Employee profile"],
      ["emp_tab_attendance", "Attendance"],
      ["emp_tab_list", "Employee list"],
      ["emp_tab_payroll", "Payroll"],
      ["emp_action_edit_profile", "Edit employee profile"],
      ["emp_action_download_pdf", "Download salary statements"],
    ],
  },
];

const roles = ["ADMIN", "EMPLOYEE", "CLIENT", "SELLER"];

async function fetchAllUsers() {
  const users = [];
  let page = 1;
  let total = Infinity;

  while (users.length < total) {
    const result = await apiRequest(`/admin/users?page=${page}&limit=100`);
    if (!Array.isArray(result.items) || !Number.isFinite(Number(result.total))) {
      throw new Error("The users response was incomplete.");
    }
    if (result.items.length === 0 && users.length < Number(result.total)) {
      throw new Error("The users list ended before all accounts were loaded.");
    }
    users.push(...result.items);
    total = Number(result.total);
    page += 1;
  }

  return users;
}

async function fetchPanelData() {
  const [users, employeeRequests, companyResult] = await Promise.all([
    fetchAllUsers(),
    apiRequest("/admin/employee-requests"),
    apiRequest("/admin/companies"),
  ]);
  if (!Array.isArray(employeeRequests.items) || !Array.isArray(companyResult.items)) {
    throw new Error("The Admin Panel response was incomplete.");
  }
  return {
    users,
    employeeRequests: employeeRequests.items,
    companies: companyResult.items,
  };
}

function Field({ label, onChangeText, value, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        onChangeText={onChangeText}
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={value}
        {...props}
      />
    </View>
  );
}

function ActionButton({ label, onPress, disabled, danger = false }) {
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

export default function AdminPanelScreen({ user }) {
  const [activeTab, setActiveTab] = useState("users");
  const [data, setData] = useState({ users: [], employeeRequests: [], companies: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [selectedCompanies, setSelectedCompanies] = useState({});
  const [selectedUser, setSelectedUser] = useState(null);
  const [companyForm, setCompanyForm] = useState({ name: "", address: "", phone: "", email: "" });

  const reload = useCallback(async () => {
    try {
      setError("");
      setData(await fetchPanelData());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = await fetchPanelData();
        if (active) setData(result);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const perform = useCallback(async (key, action) => {
    setBusyKey(key);
    setError("");
    try {
      await action();
      await reload();
      setSelectedUser(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyKey("");
    }
  }, [reload]);

  if (user?.role !== "ADMIN") {
    return (
      <View style={styles.state}>
        <Text style={styles.title}>Admin access required</Text>
        <Text style={styles.muted}>This workspace is available to administrators only.</Text>
      </View>
    );
  }

  const pendingClients = data.users.filter((item) => item.role === "CLIENT" && item.status === "PENDING");
  const pendingEmployees = data.employeeRequests.filter(
    (item) => (item.employee?.approvalStatus || item.status) === "PENDING"
  );
  const activeCompanies = data.companies.filter((company) => company.status === "ACTIVE");
  const employees = data.users.filter((item) => item.role === "EMPLOYEE");
  const admins = data.users.filter((item) => item.role === "ADMIN");

  function updateUserStatus(target, status) {
    const body = { status };
    if (target.role === "CLIENT" && status === "ACTIVE") {
      body.companyId = selectedCompanies[target.id] || target.companies?.[0]?.id;
      if (!body.companyId) {
        setError("Choose an active company before approving this client.");
        return;
      }
      if (!target.emailVerifiedAt) {
        setError("This client must verify their email before approval.");
        return;
      }
    }
    perform(`status-${target.id}`, () => apiRequest(`/admin/users/${encodeURIComponent(target.id)}/status`, {
      method: "PATCH",
      body,
    }));
  }

  function reviewEmployee(request, decision) {
    const employeeId = request.employee?.id || request.employeeId;
    if (!employeeId) {
      setError("The employee request does not include an employee ID.");
      return;
    }
    perform(`employee-${request.id}`, () => apiRequest(
      `/admin/employees/${encodeURIComponent(employeeId)}/approval`,
      { method: "PATCH", body: { decision } }
    ));
  }

  function updateRole(target, role) {
    perform(`role-${target.id}`, () => apiRequest(`/admin/users/${encodeURIComponent(target.id)}/role`, {
      method: "PATCH",
      body: { role },
    }));
  }

  function togglePermission(employee, key) {
    const permissions = { ...(employee.permissions || {}), [key]: !employee.permissions?.[key] };
    perform(`permission-${employee.id}-${key}`, () => apiRequest(
      `/admin/users/${encodeURIComponent(employee.id)}/permissions`,
      { method: "PUT", body: { permissions } }
    ));
  }

  function createCompany() {
    if (!companyForm.name.trim()) {
      setError("Company name is required.");
      return;
    }
    const body = {
      name: companyForm.name.trim(),
      ...(companyForm.address.trim() ? { address: companyForm.address.trim() } : {}),
      ...(companyForm.phone.trim() ? { phone: companyForm.phone.trim() } : {}),
      ...(companyForm.email.trim() ? { email: companyForm.email.trim() } : {}),
    };
    perform("create-company", async () => {
      await apiRequest("/admin/companies", { method: "POST", body });
      setCompanyForm({ name: "", address: "", phone: "", email: "" });
    });
  }

  const tabs = [
    ["users", `Accounts (${data.users.length})`],
    ["requests", `Signups (${pendingEmployees.length + pendingClients.length})`],
    ["permissions", "Permissions"],
    ["companies", `Companies (${data.companies.length})`],
    ["admins", `Admins (${admins.length})`],
  ];

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={() => {
              setRefreshing(true);
              reload();
            }}
            refreshing={refreshing}
            tintColor={colors.accent}
          />
        }
      >
        <Text style={styles.eyebrow}>ADMIN WORKSPACE</Text>
        <Text style={styles.title}>Admin Control Panel</Text>
        <Text style={styles.muted}>Manage accounts, employee access, signup approvals and companies.</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
          {tabs.map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => setActiveTab(key)}
              style={[styles.tab, activeTab === key && styles.tabSelected]}
            >
              <Text style={[styles.tabText, activeTab === key && styles.tabTextSelected]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={reload}><Text style={styles.retry}>Retry</Text></Pressable>
          </View>
        ) : null}
        {loading ? <ActivityIndicator color={colors.accent} size="large" style={styles.loader} /> : null}

        {!loading && activeTab === "users" ? (
          data.users.map((account) => (
            <View key={account.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.identity}>
                  <Text style={styles.cardTitle}>{account.name || "Unnamed account"}</Text>
                  <Text style={styles.muted}>{account.email}</Text>
                </View>
                <Text style={styles.badge}>{account.role}</Text>
              </View>
              <Text style={styles.statusLine}>Status: {account.status}</Text>
              {account.companies?.length ? (
                <Text style={styles.muted}>Company: {account.companies.map((company) => company.name).join(", ")}</Text>
              ) : null}
              <View style={styles.actions}>
                <ActionButton
                  disabled={Boolean(busyKey) || account.id === user.id}
                  label="Change role"
                  onPress={() => setSelectedUser(account)}
                />
                {account.id !== user.id && account.status === "ACTIVE" ? (
                  <ActionButton
                    danger
                    disabled={Boolean(busyKey)}
                    label="Suspend"
                    onPress={() => Alert.alert("Suspend account?", account.email, [
                      { text: "Cancel", style: "cancel" },
                      { text: "Suspend", style: "destructive", onPress: () => updateUserStatus(account, "SUSPENDED") },
                    ])}
                  />
                ) : null}
                {account.id !== user.id && account.status === "SUSPENDED" ? (
                  <ActionButton
                    disabled={Boolean(busyKey)}
                    label="Reactivate"
                    onPress={() => updateUserStatus(account, "ACTIVE")}
                  />
                ) : null}
                {busyKey.includes(account.id) ? <ActivityIndicator color={colors.accent} /> : null}
              </View>
            </View>
          ))
        ) : null}

        {!loading && activeTab === "requests" ? (
          <>
            <Text style={styles.sectionTitle}>Employee requests</Text>
            {pendingEmployees.length ? pendingEmployees.map((request) => (
              <View key={request.id} style={styles.card}>
                <Text style={styles.cardTitle}>{request.name || "New employee"}</Text>
                <Text style={styles.muted}>{request.email}</Text>
                <Text style={styles.statusLine}>Email: {request.emailVerifiedAt ? "Verified" : "Not verified"}</Text>
                <View style={styles.actions}>
                  <ActionButton
                    disabled={Boolean(busyKey)}
                    label="Approve"
                    onPress={() => reviewEmployee(request, "APPROVED")}
                  />
                  <ActionButton
                    danger
                    disabled={Boolean(busyKey)}
                    label="Reject"
                    onPress={() => reviewEmployee(request, "REJECTED")}
                  />
                </View>
              </View>
            )) : <Text style={styles.empty}>No pending employee requests.</Text>}

            <Text style={styles.sectionTitle}>Client signup requests</Text>
            {pendingClients.length ? pendingClients.map((request) => (
              <View key={request.id} style={styles.card}>
                <Text style={styles.cardTitle}>{request.name || "New client"}</Text>
                <Text style={styles.muted}>{request.email}</Text>
                <Text style={styles.statusLine}>
                  Requested company: {request.requestedCompanyName || "Not specified"}
                </Text>
                <Text style={styles.statusLine}>
                  Email: {request.emailVerifiedAt ? "Verified" : "Not verified"}
                </Text>
                <Text style={styles.fieldLabel}>Assign company</Text>
                <View style={styles.chips}>
                  {activeCompanies.map((company) => (
                    <Pressable
                      key={company.id}
                      onPress={() => setSelectedCompanies((current) => ({ ...current, [request.id]: company.id }))}
                      style={[
                        styles.companyChip,
                        selectedCompanies[request.id] === company.id && styles.companyChipSelected,
                      ]}
                    >
                      <Text style={styles.chipText}>{company.name}</Text>
                    </Pressable>
                  ))}
                  {!activeCompanies.length ? <Text style={styles.muted}>Create an active company first.</Text> : null}
                </View>
                <View style={styles.actions}>
                  <ActionButton
                    disabled={Boolean(busyKey) || !request.emailVerifiedAt ||
                      !(selectedCompanies[request.id] || request.companies?.[0]?.id)}
                    label="Approve client"
                    onPress={() => updateUserStatus(request, "ACTIVE")}
                  />
                  <ActionButton
                    danger
                    disabled={Boolean(busyKey)}
                    label="Reject"
                    onPress={() => updateUserStatus(request, "REJECTED")}
                  />
                </View>
              </View>
            )) : <Text style={styles.empty}>No pending client requests.</Text>}
          </>
        ) : null}

        {!loading && activeTab === "permissions" ? (
          employees.map((employee) => (
            <View key={employee.id} style={styles.card}>
              <Text style={styles.cardTitle}>{employee.name || "Employee"}</Text>
              <Text style={styles.muted}>{employee.email}</Text>
              {featureGroups.map((group) => (
                <View key={group.title} style={styles.permissionGroup}>
                  <Text style={styles.sectionTitle}>{group.title}</Text>
                  {group.features.map(([key, label]) => (
                    <View key={key} style={styles.permissionRow}>
                      <Text style={styles.permissionLabel}>{label}</Text>
                      <Switch
                        disabled={Boolean(busyKey)}
                        onValueChange={() => togglePermission(employee, key)}
                        thumbColor={employee.permissions?.[key] ? colors.accent : colors.muted}
                        trackColor={{ false: colors.border, true: "#174f77" }}
                        value={Boolean(employee.permissions?.[key])}
                      />
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ))
        ) : null}

        {!loading && activeTab === "companies" ? (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Add a company</Text>
              <Field label="Company name *" onChangeText={(name) => setCompanyForm((current) => ({ ...current, name }))} value={companyForm.name} />
              <Field label="Address" onChangeText={(address) => setCompanyForm((current) => ({ ...current, address }))} value={companyForm.address} />
              <Field label="Phone" keyboardType="phone-pad" onChangeText={(phone) => setCompanyForm((current) => ({ ...current, phone }))} value={companyForm.phone} />
              <Field label="Email" keyboardType="email-address" autoCapitalize="none" onChangeText={(email) => setCompanyForm((current) => ({ ...current, email }))} value={companyForm.email} />
              <ActionButton disabled={Boolean(busyKey)} label="Create company" onPress={createCompany} />
            </View>
            {data.companies.map((company) => (
              <View key={company.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{company.name}</Text>
                  <Text style={styles.badge}>{company.status}</Text>
                </View>
                <Text style={styles.muted}>{company.email || "No company email"}</Text>
              </View>
            ))}
          </>
        ) : null}

        {!loading && activeTab === "admins" ? (
          <>
            {admins.map((admin) => (
              <View key={admin.id} style={styles.card}>
                <Text style={styles.cardTitle}>{admin.name || "Administrator"}</Text>
                <Text style={styles.muted}>{admin.email}</Text>
                <Text style={styles.statusLine}>Status: {admin.status}</Text>
                {admin.id !== user.id ? (
                  <ActionButton
                    danger
                    disabled={Boolean(busyKey) || admins.length <= 1}
                    label="Demote to employee"
                    onPress={() => Alert.alert("Remove administrator access?", admin.email, [
                      { text: "Cancel", style: "cancel" },
                      { text: "Demote", style: "destructive", onPress: () => updateRole(admin, "EMPLOYEE") },
                    ])}
                  />
                ) : null}
              </View>
            ))}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Promote an existing account</Text>
              {data.users.filter((account) => account.role !== "ADMIN").map((account) => (
                <View key={account.id} style={styles.rowBetween}>
                  <View style={styles.identity}>
                    <Text style={styles.permissionLabel}>{account.name || account.email}</Text>
                    <Text style={styles.muted}>{account.email}</Text>
                  </View>
                  <ActionButton
                    disabled={Boolean(busyKey) || account.status !== "ACTIVE" || !account.emailVerifiedAt}
                    label="Make admin"
                    onPress={() => Alert.alert("Grant administrator access?", account.email, [
                      { text: "Cancel", style: "cancel" },
                      { text: "Make admin", onPress: () => updateRole(account, "ADMIN") },
                    ])}
                  />
                </View>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>

      <Modal animationType="slide" onRequestClose={() => setSelectedUser(null)} transparent visible={Boolean(selectedUser)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Change account role</Text>
            <Text style={styles.muted}>{selectedUser?.email}</Text>
            {roles.map((role) => (
              <ActionButton
                key={role}
                disabled={Boolean(busyKey) || role === selectedUser?.role}
                label={role}
                onPress={() => updateRole(selectedUser, role)}
              />
            ))}
            <ActionButton label="Cancel" onPress={() => setSelectedUser(null)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1 },
  content: { padding: 18, paddingBottom: 36 },
  eyebrow: { color: colors.brandAccent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginTop: 8 },
  title: { color: colors.text, fontSize: 25, fontWeight: "800", marginTop: 6 },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  tabs: { flexGrow: 0, marginBottom: 12, marginTop: 20 },
  tab: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10, borderWidth: 1, marginRight: 8, paddingHorizontal: 12, paddingVertical: 10 },
  tabSelected: { backgroundColor: colors.nav, borderColor: colors.nav },
  tabText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  tabTextSelected: { color: "#ffffff" },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, marginBottom: 12, padding: 14, shadowColor: "#173d72", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 1 },
  rowBetween: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  identity: { flex: 1, paddingRight: 8 },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  badge: { backgroundColor: colors.raised, borderRadius: 20, color: colors.brandAccent, fontSize: 9, fontWeight: "800", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
  statusLine: { color: colors.muted, fontSize: 11, marginTop: 9 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  actionButton: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 9, justifyContent: "center", marginTop: 8, minHeight: 38, paddingHorizontal: 12 },
  dangerButton: { backgroundColor: "#fff0f0", borderColor: "#f2c5ca", borderWidth: 1 },
  actionText: { color: "#ffffff", fontSize: 11, fontWeight: "800" },
  dangerText: { color: colors.danger },
  disabled: { opacity: 0.45 },
  field: { marginBottom: 12 },
  fieldLabel: { color: colors.text, fontSize: 11, fontWeight: "700", marginBottom: 6 },
  input: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 9, borderWidth: 1, color: colors.text, minHeight: 44, paddingHorizontal: 12 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "800", marginBottom: 8, marginTop: 6 },
  permissionGroup: { borderTopColor: colors.border, borderTopWidth: 1, marginTop: 12, paddingTop: 8 },
  permissionRow: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 46, paddingVertical: 4 },
  permissionLabel: { color: colors.text, flex: 1, fontSize: 11, paddingRight: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  companyChip: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 20, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7 },
  companyChipSelected: { borderColor: colors.accent },
  chipText: { color: colors.text, fontSize: 10, fontWeight: "700" },
  empty: { color: colors.muted, fontSize: 12, marginBottom: 12 },
  loader: { marginTop: 40 },
  state: { alignItems: "center", backgroundColor: colors.background, flex: 1, justifyContent: "center", padding: 24 },
  errorCard: { backgroundColor: "#fff0f0", borderColor: "#f2c5ca", borderRadius: 10, borderWidth: 1, marginBottom: 12, padding: 12 },
  errorText: { color: colors.danger, fontSize: 12, lineHeight: 18 },
  retry: { color: colors.brandAccent, fontSize: 12, fontWeight: "700", marginTop: 8 },
  modalBackdrop: { backgroundColor: "#102b5777", flex: 1, justifyContent: "flex-end" },
  modal: { backgroundColor: colors.background, borderColor: colors.border, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 20, paddingBottom: 28 },
  modalTitle: { color: colors.text, fontSize: 19, fontWeight: "800", marginBottom: 4 },
});
