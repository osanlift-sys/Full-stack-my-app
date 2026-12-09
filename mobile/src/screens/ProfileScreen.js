import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { apiRequest } from "../services/api";
import { colors } from "../theme";

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || "Not provided"}</Text>
    </View>
  );
}

export default function ProfileScreen({ user }) {
  const [profile, setProfile] = useState(user);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      const result = await apiRequest("/auth/me");
      setProfile(result.user);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchProfile() {
      try {
        const result = await apiRequest("/auth/me");
        if (active) {
          setProfile(result.user);
          setError("");
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProfile();
    return () => {
      active = false;
    };
  }, []);

  const isClient = profile?.role === "CLIENT";
  const employee = profile?.employee || {};
  const companies = profile?.companies || [];

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          colors={[colors.accent]}
          onRefresh={() => {
            setRefreshing(true);
            loadProfile();
          }}
          refreshing={refreshing}
          tintColor={colors.accent}
        />
      }
    >
      <Text style={styles.eyebrow}>{isClient ? "CLIENT ACCOUNT" : "YOUR ACCOUNT"}</Text>
      <Text style={styles.title}>{isClient ? "Client profile" : "My profile"}</Text>
      <Text style={styles.subtitle}>Account details for your {profile?.role?.toLowerCase() || "user"} workspace.</Text>

      {error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Text onPress={loadProfile} style={styles.retry}>Tap to retry</Text>
        </View>
      ) : null}
      {loading ? <ActivityIndicator color={colors.accent} size="large" style={styles.loader} /> : null}

      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(profile?.name || profile?.email || "?").trim().charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{profile?.name || "Name not provided"}</Text>
        <Text style={styles.email}>{profile?.email || "Email not provided"}</Text>
        <Text style={styles.status}>{profile?.status || "Account status unavailable"}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account details</Text>
        <InfoRow label="Role" value={profile?.role} />
        {profile?.role === "EMPLOYEE" ? (
          <>
            <InfoRow label="Designation" value={employee.designation || profile?.designation} />
            <InfoRow label="Phone" value={employee.phone || profile?.phone} />
            <InfoRow label="Address" value={employee.address || profile?.address} />
          </>
        ) : null}
      </View>

      {isClient ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Linked companies</Text>
          {companies.length ? companies.map((company) => (
            <View key={company.id} style={styles.company}>
              <Text style={styles.companyName}>{company.name}</Text>
              <InfoRow label="Address" value={company.address} />
              <InfoRow label="Phone" value={company.phone} />
              <InfoRow label="Email" value={company.email} />
              <InfoRow label="Status" value={company.status} />
            </View>
          )) : <Text style={styles.empty}>No company is linked to this account yet.</Text>}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 36 },
  eyebrow: { color: colors.brandAccent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginTop: 8 },
  title: { color: colors.text, fontSize: 27, fontWeight: "800", marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  loader: { marginTop: 30 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, marginTop: 16, padding: 16 },
  avatar: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 28, height: 56, justifyContent: "center", width: 56 },
  avatarText: { color: "#ffffff", fontSize: 24, fontWeight: "800" },
  name: { color: colors.text, fontSize: 19, fontWeight: "800", marginTop: 14 },
  email: { color: colors.muted, fontSize: 13, marginTop: 5 },
  status: { alignSelf: "flex-start", backgroundColor: colors.raised, borderRadius: 20, color: colors.brandAccent, fontSize: 10, fontWeight: "800", marginTop: 12, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 6 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "800", marginBottom: 12 },
  infoRow: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingVertical: 10 },
  infoLabel: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase" },
  infoValue: { color: colors.text, fontSize: 13, marginTop: 4 },
  company: { borderTopColor: colors.border, borderTopWidth: 1, marginTop: 8, paddingTop: 8 },
  companyName: { color: colors.text, fontSize: 14, fontWeight: "700", marginBottom: 2 },
  empty: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  errorCard: { backgroundColor: "#3b2026", borderColor: "#70343e", borderRadius: 10, borderWidth: 1, marginTop: 16, padding: 12 },
  errorText: { color: "#ffc4c4", fontSize: 13, lineHeight: 19 },
  retry: { color: colors.brandAccent, fontSize: 12, fontWeight: "700", marginTop: 8 },
});
