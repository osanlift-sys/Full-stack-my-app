import { useState } from "react";
import { Alert, FlatList, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useList } from "../useList";
import { Btn, Card, Chips, Empty, ErrorBox, Field, Loader, Row, Screen, Tag } from "../ui";
import { colors } from "../theme";
import { monthKey, monthLabel, monthRange, shiftMonth, shortDate, toneFor } from "../format";

export function MonthBar({ month, onChange }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <Pressable onPress={() => onChange(shiftMonth(month, -1))} hitSlop={12}><Ionicons name="chevron-back" size={24} color={colors.navy} /></Pressable>
      <Text style={{ fontWeight: "800", fontSize: 16, color: colors.navy }}>{monthLabel(month)}</Text>
      <Pressable onPress={() => onChange(shiftMonth(month, 1))} hitSlop={12}><Ionicons name="chevron-forward" size={24} color={colors.navy} /></Pressable>
    </View>
  );
}

export default function AttendanceScreen() {
  const { user } = useAuth();
  const isAdmin = user.role === "ADMIN";
  const [tab, setTab] = useState("records");
  const [month, setMonth] = useState(monthKey(new Date()));
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const recs = useList("/attendance", monthRange(month), { enabled: tab === "records" });
  const reqs = useList("/attendance/requests", {}, { enabled: tab === "requests" });

  async function review(id, status) {
    try { await apiRequest(`/attendance/requests/${id}/review`, { method: "PATCH", body: { status } }); reqs.reload(); }
    catch (e) { Alert.alert("Could not update request", e.message); }
  }
  async function send() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return Alert.alert("Date needed", "Use the format YYYY-MM-DD.");
    setBusy(true);
    try {
      await apiRequest("/attendance/requests", { method: "POST", body: { requestedDate: date, requestData: { note } } });
      setDate(""); setNote(""); setTab("requests"); reqs.reload();
      Alert.alert("Request sent", "An admin will review it.");
    } catch (e) { Alert.alert("Could not send request", e.message); } finally { setBusy(false); }
  }
  const tabs = [{ label: "Records", value: "records" }, { label: "Requests", value: "requests" }, ...(!isAdmin ? [{ label: "New request", value: "new" }] : [])];
  const cur = tab === "records" ? recs : reqs;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {tab === "new" ? (
        <Screen>
          <Chips options={tabs} value={tab} onChange={setTab} />
          <Field label="Date to correct (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-12-01" autoCapitalize="none" />
          <Field label="What should be changed?" value={note} onChangeText={setNote} multiline placeholder="e.g. I was present but marked absent" />
          <Btn title="Send request" onPress={send} loading={busy} />
        </Screen>
      ) : (
        <FlatList
          data={cur.items} keyExtractor={(i) => String(i.id)} contentContainerStyle={{ padding: 16 }}
          refreshing={cur.refreshing} onRefresh={cur.refresh} onEndReached={cur.loadMore}
          ListHeaderComponent={<>
            <Chips options={tabs} value={tab} onChange={setTab} />
            {tab === "records" ? <MonthBar month={month} onChange={setMonth} /> : null}
            {cur.error ? <ErrorBox message={cur.error} onRetry={cur.reload} /> : null}
          </>}
          ListEmptyComponent={cur.loading ? <Loader /> : cur.error ? null : <Empty text="No records." icon="calendar-outline" />}
          renderItem={({ item }) => tab === "records" ? (
            <Row icon="calendar-outline" title={shortDate(item.date)} subtitle={`${item.employee?.name || ""} ${item.notes || ""}`.trim() || undefined} tag={item.status} tone={toneFor(item.status)} />
          ) : (
            <Card>
              <Text style={{ fontWeight: "800", color: colors.text }}>{item.employee?.name || "Request"} · {shortDate(item.requestedDate)}</Text>
              <Text style={{ color: colors.muted, marginVertical: 4 }}>{item.requestData?.note || "-"}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Tag label={item.status} tone={toneFor(item.status)} />
                {isAdmin && item.status === "PENDING" ? <>
                  <Btn title="Approve" onPress={() => review(item.id, "APPROVED")} style={{ paddingVertical: 8 }} />
                  <Btn title="Reject" kind="ghost" onPress={() => review(item.id, "REJECTED")} style={{ paddingVertical: 8 }} />
                </> : null}
              </View>
            </Card>
          )}
        />
      )}
    </View>
  );
}
