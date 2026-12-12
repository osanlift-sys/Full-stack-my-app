import { Alert } from "react-native";
import { useAuth } from "../context/AuthContext";
import { Row, Screen } from "../ui";

export function makeMenu(buildItems) {
  return function Menu({ navigation }) {
    const { user, signOut } = useAuth();
    const items = buildItems(user, signOut);
    return (
      <Screen>
        {items.map((it) => (
          <Row key={it.title} icon={it.icon} title={it.title} subtitle={it.sub} chevron={!it.action}
            onPress={() => (it.action ? it.action() : navigation.navigate(it.to, it.params))} />
        ))}
      </Screen>
    );
  };
}
const isAdmin = (u) => u.role === "ADMIN";
const isStaff = (u) => ["ADMIN", "EMPLOYEE"].includes(u.role);

export const StockMenu = makeMenu(() => [
  { icon: "cube-outline", title: "Stocks", sub: "Items and quantities", to: "Stocks" },
  { icon: "download-outline", title: "Purchase", sub: "Record new purchase", to: "NewPurchase" },
  { icon: "list-outline", title: "Total purchase", sub: "Purchase history", to: "Purchases" },
  { icon: "trending-up-outline", title: "Sales", sub: "Bills and payments", to: "Sales" },
]);
export const ClientsMenu = makeMenu((u) => [
  ...(isAdmin(u) ? [{ icon: "business-outline", title: "Client companies", sub: "All client companies", to: "Companies" }] : []),
  { icon: "document-text-outline", title: "Offers", sub: "Quotations sent to clients", to: "Offers" },
  { icon: "receipt-outline", title: "Invoices", sub: "Bills and payment status", to: "Sales" },
  ...(isStaff(u) ? [{ icon: "car-outline", title: "Challans", sub: "Delivery challans", to: "Challans" }] : []),
  { icon: "headset-outline", title: "Support requests", sub: "Technical support and quotations", to: "Support" },
]);
export const MoreMenu = makeMenu((u, signOut) => [
  { icon: "person-circle-outline", title: "Your profile", sub: u.email, to: "Profile" },
  ...(isStaff(u) ? [
    { icon: "people-outline", title: "Employees", sub: "Employee list", to: "Employees" },
    { icon: "calendar-outline", title: "Attendance", sub: "Records and correction requests", to: "Attendance" },
    { icon: "wallet-outline", title: "Payroll", sub: "Monthly salary", to: "Payroll" },
    { icon: "stats-chart-outline", title: "AIBay income", sub: "Income, conveyance, allowances", to: "AIBay" },
  ] : []),
  { icon: "notifications-outline", title: "Notifications", to: "Notifications" },
  ...(isAdmin(u) ? [{ icon: "shield-checkmark-outline", title: "Admin panel", sub: "Approvals, users, permissions", to: "AdminPanel" }] : []),
  { icon: "log-out-outline", title: "Sign out", action: () => Alert.alert("Sign out", "Do you want to sign out?", [{ text: "Cancel" }, { text: "Sign out", style: "destructive", onPress: () => signOut() }]) },
]);
export const AIBayMenu = makeMenu(() => [
  { icon: "construct-outline", title: "Income from servicing projects", sub: "Service schedule and bills", to: "Projects" },
  { icon: "settings-outline", title: "Income from spare parts", sub: "Parts sold on bills", to: "Sales" },
  { icon: "receipt-outline", title: "Income from service sales", sub: "Service bills", to: "Sales" },
  { icon: "hammer-outline", title: "Income from installation", to: "Income", params: { params: { type: "INSTALLATION" }, type: "INSTALLATION", title: "Installation income" } },
  { icon: "bus-outline", title: "Conveyance", to: "Income", params: { params: { type: "CONVEYANCE" }, type: "CONVEYANCE", title: "Conveyance" } },
  { icon: "gift-outline", title: "Bills & allowances", to: "Income", params: { params: { type: "ALLOWANCE" }, type: "ALLOWANCE", title: "Bills & allowances" } },
]);
