import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";
import DashboardScreen from "../screens/DashboardScreen";
import DetailScreen from "../screens/DetailScreen";
import ProfileScreen from "../screens/ProfileScreen";
import ProductDetailScreen from "../screens/ProductDetailScreen";
import NewPurchaseScreen from "../screens/NewPurchaseScreen";
import ProjectDetailScreen from "../screens/ProjectDetailScreen";
import AttendanceScreen from "../screens/AttendanceScreen";
import PayrollScreen from "../screens/PayrollScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import AdminPanelScreen from "../screens/AdminPanelScreen";
import { NewIncomeScreen, NewSupportScreen } from "../screens/forms";
import { AIBayMenu, ClientsMenu, MoreMenu, StockMenu } from "../screens/MenuScreen";
import * as L from "../screens/lists";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const header = { headerStyle: { backgroundColor: colors.navy }, headerTintColor: "#fff", headerTitleStyle: { fontWeight: "800" } };

function Tabs() {
  const { user } = useAuth();
  const staff = ["ADMIN", "EMPLOYEE"].includes(user.role);
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
  return (
    <Tab.Navigator screenOptions={{ ...header, tabBarActiveTintColor: colors.orange, tabBarInactiveTintColor: colors.muted }}>
      <Tab.Screen name="Home" component={DashboardScreen} options={{ title: "Osan Lift", tabBarLabel: "Home", tabBarIcon: icon("home") }} />
      <Tab.Screen name="Projects" component={L.ProjectsScreen} options={{ tabBarIcon: icon("business") }} />
      {staff ? <Tab.Screen name="StockMenu" component={StockMenu} options={{ title: "Inventory", tabBarLabel: "Inventory", tabBarIcon: icon("cube") }} /> : null}
      <Tab.Screen name="ClientsMenu" component={ClientsMenu} options={{ title: "Clients & billing", tabBarLabel: staff ? "Clients" : "Billing", tabBarIcon: icon("people") }} />
      <Tab.Screen name="MoreMenu" component={MoreMenu} options={{ title: "More", tabBarLabel: "More", tabBarIcon: icon("menu") }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={header}>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Detail" component={DetailScreen} options={({ route }) => ({ title: route.params?.title || "Details" })} />
        <Stack.Screen name="Stocks" component={L.StocksScreen} options={{ title: "Stocks" }} />
        <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={({ route }) => ({ title: route.params?.title || "Item" })} />
        <Stack.Screen name="NewPurchase" component={NewPurchaseScreen} options={{ title: "New purchase" }} />
        <Stack.Screen name="Purchases" component={L.PurchasesScreen} options={{ title: "Total purchase" }} />
        <Stack.Screen name="Sales" component={L.SalesScreen} options={{ title: "Sales & invoices" }} />
        <Stack.Screen name="Offers" component={L.OffersScreen} options={{ title: "Offers" }} />
        <Stack.Screen name="Challans" component={L.ChallansScreen} options={{ title: "Challans" }} />
        <Stack.Screen name="Companies" component={L.CompaniesScreen} options={{ title: "Client companies" }} />
        <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} options={({ route }) => ({ title: route.params?.title || "Project" })} />
        <Stack.Screen name="Employees" component={L.EmployeesScreen} options={{ title: "Employees" }} />
        <Stack.Screen name="Attendance" component={AttendanceScreen} options={{ title: "Attendance" }} />
        <Stack.Screen name="Payroll" component={PayrollScreen} options={{ title: "Payroll" }} />
        <Stack.Screen name="AIBay" component={AIBayMenu} options={{ title: "AIBay" }} />
        <Stack.Screen name="Income" component={L.IncomeScreen} options={({ route }) => ({ title: route.params?.title || "Income" })} />
        <Stack.Screen name="NewIncome" component={NewIncomeScreen} options={{ title: "New record" }} />
        <Stack.Screen name="Support" component={L.SupportScreen} options={{ title: "Support requests" }} />
        <Stack.Screen name="NewSupport" component={NewSupportScreen} options={{ title: "New request" }} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: "Notifications" }} />
        <Stack.Screen name="AdminPanel" component={AdminPanelScreen} options={{ title: "Admin panel" }} />
        <Stack.Screen name="Users" component={L.UsersScreen} options={{ title: "All users" }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: "Your profile" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
