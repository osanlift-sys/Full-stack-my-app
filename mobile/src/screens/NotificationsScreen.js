import { FlatList, View } from "react-native";
import { apiRequest } from "../services/api";
import { useList } from "../useList";
import { Empty, ErrorBox, Loader, Row } from "../ui";
import { colors } from "../theme";
import { shortDate } from "../format";

export default function NotificationsScreen() {
  const { items, loading, refreshing, error, refresh, reload, loadMore } = useList("/notifications");
  async function open(n) {
    if (n.readAt) return;
    try { await apiRequest(`/notifications/${n.id}/read`, { method: "PATCH" }); reload(); } catch { /* ignore */ }
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList data={items} keyExtractor={(i) => String(i.id)} contentContainerStyle={{ padding: 16 }}
        refreshing={refreshing} onRefresh={refresh} onEndReached={loadMore}
        ListHeaderComponent={error ? <ErrorBox message={error} onRetry={reload} /> : null}
        ListEmptyComponent={loading ? <Loader /> : error ? null : <Empty text="No notifications." icon="notifications-outline" />}
        renderItem={({ item }) => (
          <Row icon={item.readAt ? "mail-open-outline" : "mail-unread-outline"} title={item.title}
            subtitle={`${item.message}\n${shortDate(item.createdAt)}`} tag={item.readAt ? undefined : "New"} tone="warn" onPress={() => open(item)} />
        )} />
    </View>
  );
}
