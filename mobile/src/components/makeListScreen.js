import { useState } from "react";
import { FlatList, View } from "react-native";
import { Chips, Empty, ErrorBox, Fab, Loader, Row, SearchBar } from "../ui";
import { useDebounced, useList } from "../useList";
import { colors } from "../theme";

export function makeListScreen(cfg) {
  return function ListScreen({ navigation, route }) {
    const extra = route.params?.params || {};
    const [q, setQ] = useState("");
    const dq = useDebounced(q);
    const [chip, setChip] = useState(cfg.chips?.[0]?.value ?? "");
    const params = {
      ...(cfg.params || {}), ...extra,
      ...(cfg.search && dq ? { [cfg.search]: dq } : {}),
      ...(cfg.chipParam && chip ? { [cfg.chipParam]: chip } : {}),
    };
    const { items, loading, refreshing, error, refresh, reload, loadMore } = useList(cfg.path, params);
    const header = (
      <View>
        {cfg.search ? <SearchBar value={q} onChangeText={setQ} placeholder={cfg.searchHint || "Search…"} /> : null}
        {cfg.chips ? <Chips options={cfg.chips} value={chip} onChange={setChip} /> : null}
        {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      </View>
    );
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <FlatList
          data={items}
          keyExtractor={(it, i) => String(it.id ?? it.docId ?? i)}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          ListHeaderComponent={header}
          ListEmptyComponent={loading ? <Loader /> : error ? null : <Empty text={cfg.empty || "Nothing here yet."} />}
          refreshing={refreshing} onRefresh={refresh}
          onEndReached={loadMore} onEndReachedThreshold={0.4}
          renderItem={({ item }) => {
            const m = cfg.map(item);
            return <Row {...m} chevron onPress={cfg.open ? () => cfg.open(item, navigation) : undefined} />;
          }}
        />
        {cfg.add ? <Fab onPress={() => navigation.navigate(cfg.add, route.params || {})} /> : null}
      </View>
    );
  };
}
