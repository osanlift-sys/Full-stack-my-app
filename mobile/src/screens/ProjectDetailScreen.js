import { Text, View } from "react-native";
import { useOne } from "../useList";
import { Card, Empty, ErrorBox, KV, Loader, Row, Screen, Section, Tag } from "../ui";
import { money, shortDate, toneFor } from "../format";
import { colors } from "../theme";

export default function ProjectDetailScreen({ route }) {
  const { id } = route.params;
  const { data: p, loading, error, reload } = useOne(`/projects/${id}`);
  const records = useOne(`/projects/${id}/service-records`);
  if (loading && !p) return <Screen><Loader /></Screen>;
  if (error) return <Screen><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!p) return null;
  const list = Array.isArray(records.data?.items) ? records.data.items : Array.isArray(records.data) ? records.data : p.serviceRecords || [];
  return (
    <Screen onRefresh={() => { reload(); records.reload(); }} refreshing={loading}>
      <Card>
        <KV label="Project" value={p.projectName} />
        <KV label="Company" value={p.company?.name || "-"} />
        <KV label="Status" value={p.status || "-"} />
        <KV label="Lifts" value={String(p.liftQuantity ?? 0)} />
        <KV label="Next service" value={shortDate(p.servicingDate)} />
      </Card>
      <Section title="Service schedule" />
      {records.loading ? <Loader /> : !list.length ? <Empty text="No service records yet." icon="calendar-outline" /> : list.map((r) => (
        <Row key={r.id} icon="build-outline" title={r.month || shortDate(r.servicingDate)} subtitle={shortDate(r.servicingDate)}
          tag={r.servicingStatus || undefined} tone={toneFor(r.servicingStatus)} right={Number(r.advanceDeduction) ? money(r.advanceDeduction) : undefined} />
      ))}
    </Screen>
  );
}
