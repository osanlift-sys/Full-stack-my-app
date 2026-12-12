import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "./theme";

export function Screen({ children, scroll = true, refreshing, onRefresh, pad = true }) {
  const style = [s.screen, pad && { padding: 16 }];
  if (!scroll) return <View style={[s.screen, pad && { padding: 16 }]}>{children}</View>;
  return (
    <ScrollView style={s.screen} contentContainerStyle={pad && { padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.orange} /> : undefined}>
      {children}
    </ScrollView>
  );
}
export function Card({ children, style, onPress }) {
  if (onPress) return <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { opacity: 0.85 }]}>{children}</Pressable>;
  return <View style={[s.card, style]}>{children}</View>;
}
const tones = {
  ok: [colors.okBg, colors.ok], bad: [colors.badBg, colors.danger], warn: [colors.warnBg, "#B55A00"],
  info: [colors.infoBg, colors.info], neutral: [colors.raised, colors.navy],
};
export function Tag({ label, tone = "neutral" }) {
  const [bg, fg] = tones[tone] || tones.neutral;
  return <View style={[s.tag, { backgroundColor: bg }]}><Text style={[s.tagText, { color: fg }]}>{label}</Text></View>;
}
export function Btn({ title, onPress, kind = "primary", loading, disabled, style, icon }) {
  const bg = kind === "primary" ? colors.orange : kind === "danger" ? colors.danger : kind === "navy" ? colors.navy : colors.surface;
  const fg = kind === "ghost" ? colors.navy : "#fff";
  return (
    <Pressable disabled={disabled || loading} onPress={onPress}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, kind === "ghost" && { borderWidth: 1, borderColor: colors.border }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>
        {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 6 }} /> : null}
        <Text style={[s.btnText, { color: fg }]}>{title}</Text></>}
    </Pressable>
  );
}
export function Field({ label, style, ...props }) {
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={colors.muted} {...props} style={[s.input, props.multiline && { minHeight: 90, textAlignVertical: "top" }, style]} />
    </View>
  );
}
export function SearchBar({ value, onChangeText, placeholder = "Search…" }) {
  return (
    <View style={s.search}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} style={{ flex: 1, marginLeft: 8, color: colors.text, paddingVertical: 10 }} />
    </View>
  );
}
export function Chips({ options, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 12 }}>
      {options.map((o) => (
        <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={[s.chip, value === o.value && { backgroundColor: colors.navy }]}>
          <Text style={[s.chipText, value === o.value && { color: "#fff" }]}>{o.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
export function Row({ icon = "ellipse-outline", title, subtitle, right, tag, tone, onPress, chevron }) {
  return (
    <Card onPress={onPress} style={s.row}>
      <View style={s.ic}><Ionicons name={icon} size={20} color={colors.navy} /></View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={s.rowSub} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {right ? <Text style={s.rowRight}>{right}</Text> : null}
      {tag ? <Tag label={tag} tone={tone} /> : null}
      {chevron ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null}
    </Card>
  );
}
export function Section({ title, action, onAction }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14, marginBottom: 8 }}>
      <Text style={s.section}>{title}</Text>
      {action ? <Pressable onPress={onAction}><Text style={{ color: colors.orange, fontWeight: "700" }}>{action}</Text></Pressable> : null}
    </View>
  );
}
export function KV({ label, value }) {
  return (
    <View style={s.kv}>
      <Text style={s.kvLabel}>{label}</Text>
      <Text style={s.kvValue}>{value}</Text>
    </View>
  );
}
export function Empty({ text = "Nothing here yet.", icon = "file-tray-outline" }) {
  return <View style={{ alignItems: "center", padding: 40 }}><Ionicons name={icon} size={40} color={colors.muted} /><Text style={{ color: colors.muted, marginTop: 10, textAlign: "center" }}>{text}</Text></View>;
}
export function ErrorBox({ message, onRetry }) {
  return (
    <Card style={{ borderColor: colors.danger, borderWidth: 1 }}>
      <Text style={{ color: colors.danger, fontWeight: "700", marginBottom: 6 }}>Could not load</Text>
      <Text style={{ color: colors.text, marginBottom: 10 }}>{message}</Text>
      {onRetry ? <Btn title="Try again" kind="navy" onPress={onRetry} /> : null}
    </Card>
  );
}
export function Loader() { return <View style={{ padding: 40 }}><ActivityIndicator size="large" color={colors.orange} /></View>; }
export function Fab({ onPress, icon = "add" }) {
  return <Pressable onPress={onPress} style={s.fab}><Ionicons name={icon} size={28} color="#fff" /></Pressable>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 14, marginBottom: 10 },
  tag: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4, marginLeft: 6 },
  tagText: { fontSize: 11, fontWeight: "700" },
  btn: { borderRadius: radius.sm, paddingVertical: 13, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", flexDirection: "row" },
  btnText: { fontSize: 14, fontWeight: "800" },
  label: { color: colors.muted, fontSize: 12, fontWeight: "700", marginBottom: 5 },
  input: { backgroundColor: colors.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 11, color: colors.text, fontSize: 15 },
  search: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 30, paddingHorizontal: 14, marginBottom: 12 },
  chip: { backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  chipText: { color: colors.muted, fontWeight: "700", fontSize: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 11 },
  ic: { width: 40, height: 40, borderRadius: 11, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  rowSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  rowRight: { color: colors.navy, fontWeight: "800", fontSize: 13 },
  section: { color: colors.text, fontSize: 15, fontWeight: "800" },
  kv: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  kvLabel: { color: colors.muted, fontSize: 13, flex: 1 },
  kvValue: { color: colors.text, fontSize: 13, fontWeight: "700", flex: 1.3, textAlign: "right" },
  fab: { position: "absolute", right: 18, bottom: 22, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.orange, alignItems: "center", justifyContent: "center", elevation: 5 },
});
