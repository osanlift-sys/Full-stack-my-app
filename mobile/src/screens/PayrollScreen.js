import { useState } from "react";
import { Alert, FlatList, View } from "react-native";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useList } from "../useList";
import { Btn, Card, Empty, ErrorBox, KV, Loader } from "../ui";
import { MonthBar } from "./AttendanceScreen";
import { colors } from "../theme";
import { money, monthKey } from "../format";

export default function PayrollScreen() {
  const { user } = useAuth();
  const [month, setMonth] = useState(monthKey(new Date()));
  const [busy, setBusy] = useState(false);
  const { items, loading, refreshing, error, refresh, reload } = useList("/payroll", { month });
  async function recalc() {
    setBusy(true);
    try { await apiRequest(`/payroll/recalculate?month=${month}`, { method: "POST" }); reload(); }
    catch (e) { Alert.alert("Could not recalculate", e.message); } finally { setBusy(false); }
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList data={items} keyExtractor={(i) => String(i.id)} contentContainerStyle={{ padding: 16 }}
        refreshing={refreshing} onRefresh={refresh}
        ListHeaderComponent={<>
          <MonthBar month={month} onChange={setMonth} />
          {user.role === "ADMIN" ? <Btn title="Recalculate this month" kind="navy" onPress={recalc} loading={busy} style={{ marginBottom: 12 }} /> : null}
          {error ? <ErrorBox message={error} onRetry={reload} /> : null}
        </>}
        ListEmptyComponent={loading ? <Loader /> : error ? null : <Empty text="No payroll saved for this month." icon="wallet-outline" />}
        renderItem={({ item }) => (
          <Card>
            <KV label="Employee" value={item.employee?.name || "-"} />
            <KV label="Base salary" value={money(item.baseSalary)} />
            <KV label="Present / Leave / Absent" value={`${Number(item.presentDays)} / ${Number(item.leaveDays)} / ${Number(item.absentDays)}`} />
            <KV label="Friday allowance" value={money(item.fridayAllowance)} />
            <KV label="Advance deduction" value={money(item.advanceDeduction)} />
            <KV label="Net payable" value={money(item.netPayable)} />
          </Card>
        )} />
    </View>
  );
}
