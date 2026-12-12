import { Text, View } from "react-native";
import { Btn, Card, ErrorBox, KV, Loader, Screen, Section, Tag } from "../ui";
import { useOne } from "../useList";
import { humanize, money, shortDate, toneFor } from "../format";
import { colors } from "../theme";

const HIDE = /^(id|legacyId|legacyData|docId|salesId|billId|companyId|companyDocId|productId|userId|employeeId|passwordHash|images|createdAt|updatedAt)$/;
const MONEY = /(amount|price|total|salary|payable|balance|due|paid|deduction|allowance|subtotal|discount)/i;
const isIso = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}(T|$)/.test(v);

function fmt(key, v) {
  if (v === null || v === undefined || v === "") return "-";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (isIso(v)) return shortDate(v);
  if (MONEY.test(key) && !Number.isNaN(Number(v))) return money(v);
  return String(v);
}
function Obj({ obj }) {
  const rows = Object.entries(obj).filter(([k, v]) => !HIDE.test(k) && v !== null && typeof v !== "object");
  const nested = Object.entries(obj).filter(([k, v]) => !HIDE.test(k) && v && typeof v === "object");
  return (
    <>
      {rows.map(([k, v]) => (k === "status" || k === "paymentStatus")
        ? <KV key={k} label={humanize(k)} value={String(v).replace("_", " ")} />
        : <KV key={k} label={humanize(k)} value={fmt(k, v)} />)}
      {nested.map(([k, v]) => (
        <View key={k}>
          <Section title={humanize(k)} />
          {Array.isArray(v)
            ? v.length ? v.map((it, i) => <Card key={i}>{typeof it === "object" ? <Obj obj={it} /> : <Text>{String(it)}</Text>}</Card>) : <Text style={{ color: colors.muted }}>None</Text>
            : <Card><Obj obj={v} /></Card>}
        </View>
      ))}
    </>
  );
}

export default function DetailScreen({ route }) {
  const { path, data: given } = route.params || {};
  const { data, loading, error, reload } = useOne(path || "", !!path);
  const obj = given || data;
  if (!given && loading) return <Screen><Loader /></Screen>;
  if (!given && error) return <Screen><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!obj) return <Screen><Text>No data.</Text></Screen>;
  return (
    <Screen onRefresh={path ? reload : undefined} refreshing={loading}>
      <Card><Obj obj={obj} /></Card>
    </Screen>
  );
}
