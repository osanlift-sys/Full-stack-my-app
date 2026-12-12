import { Alert, Text, View } from "react-native";
import { apiRequest } from "../services/api";
import { useList } from "../useList";
import { Btn, Card, Empty, ErrorBox, Loader, Row, Screen, Section } from "../ui";
import { colors } from "../theme";

export default function AdminPanelScreen({ navigation }) {
  const { items, loading, error, reload } = useList("/admin/employee-requests");
  async function decide(u, decision) {
    const employeeId = u.employee?.id || u.id;
    try { await apiRequest(`/admin/employees/${employeeId}/approval`, { method: "PATCH", body: { decision } }); reload(); }
    catch (e) { Alert.alert("Could not update", e.message); }
  }
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Section title="Pending employee requests" />
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {loading && !items.length ? <Loader /> : !items.length && !error ? <Empty text="No pending requests." icon="checkmark-done-outline" /> : items.map((u) => (
        <Card key={u.id}>
          <Text style={{ fontWeight: "800", color: colors.text }}>{u.name}</Text>
          <Text style={{ color: colors.muted, marginBottom: 10 }}>{u.email}</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn title="Approve" onPress={() => decide(u, "APPROVED")} style={{ flex: 1, paddingVertical: 10 }} />
            <Btn title="Reject" kind="ghost" onPress={() => decide(u, "REJECTED")} style={{ flex: 1, paddingVertical: 10 }} />
          </View>
        </Card>
      ))}
      <Section title="Manage" />
      <Row icon="people-outline" title="All users" subtitle="Employees, clients, admins" chevron onPress={() => navigation.navigate("Users")} />
      <Row icon="business-outline" title="Client companies" chevron onPress={() => navigation.navigate("Companies")} />
    </Screen>
  );
}
