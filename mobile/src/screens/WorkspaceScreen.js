import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { visibleMobileRoutes } from "../navigation/routeRegistry";
import { colors } from "../theme";

export default function WorkspaceScreen({ user, onNavigate }) {
  const routes = visibleMobileRoutes(user);
  const groups = [...new Set(routes.map((item) => item.group))];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>WORKSPACE</Text>
      <Text style={styles.title}>All sections</Text>
      <Text style={styles.subtitle}>Open a section to view its records and available actions.</Text>
      {groups.map((group) => (
        <View key={group} style={styles.group}>
          <Text style={styles.groupTitle}>{group}</Text>
          {routes.filter((item) => item.group === group).map((item) => (
            <Pressable
              key={item.key}
              onPress={() => onNavigate(item.key)}
              style={({ pressed }) => [styles.route, pressed && styles.pressed]}
            >
              <View style={styles.copy}>
                <Text style={styles.routeTitle}>{item.title}</Text>
                <Text style={styles.routePath}>{item.webPath}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 36 },
  eyebrow: { color: colors.brandAccent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginTop: 8 },
  title: { color: colors.text, fontSize: 27, fontWeight: "800", marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  group: { marginTop: 24 },
  groupTitle: { color: colors.text, fontSize: 17, fontWeight: "800", marginBottom: 9 },
  route: {
    alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border,
    borderRadius: 12, borderWidth: 1, flexDirection: "row", marginBottom: 8, minHeight: 62, paddingHorizontal: 14,
    shadowColor: "#173d72", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 5, elevation: 1,
  },
  pressed: { opacity: 0.75 },
  copy: { flex: 1, paddingVertical: 11 },
  routeTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  routePath: { color: colors.muted, fontSize: 10, marginTop: 4 },
  chevron: { color: colors.brandAccent, fontSize: 24, paddingLeft: 12 },
});
