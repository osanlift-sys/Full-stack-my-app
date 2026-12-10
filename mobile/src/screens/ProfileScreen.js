import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  const [modal, setModal] = useState("");
  const [saving, setSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user.name || "",
    designation: user.designation || "",
    phone: user.phone || "",
    address: user.address || "",
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "" });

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

  async function saveProfile() {
    setSaving(true);
    setError("");
    try {
      await apiRequest("/auth/me", { method: "PATCH", body: profileForm });
      setModal("");
      await loadProfile();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function changePassword() {
    if (!passwordForm.currentPassword || passwordForm.newPassword.length < 12) {
      setError("Enter your current password and a new password with at least 12 characters.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiRequest("/auth/change-password", { method: "POST", body: passwordForm });
      setPasswordForm({ currentPassword: "", newPassword: "" });
      setModal("");
      Alert.alert("Password updated", "Your password was changed successfully.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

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
      <View style={styles.actions}>
        <Pressable onPress={() => setModal("profile")} style={styles.actionButton}>
          <Text style={styles.actionText}>Edit profile</Text>
        </Pressable>
        <Pressable onPress={() => setModal("password")} style={styles.secondaryButton}>
          <Text style={styles.actionText}>Change password</Text>
        </Pressable>
      </View>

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
      <Modal animationType="slide" onRequestClose={() => setModal("")} transparent visible={Boolean(modal)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.sectionTitle}>{modal === "profile" ? "Edit profile" : "Change password"}</Text>
              {modal === "profile" ? (
                <>
                  {[
                    ["name", "Name"],
                    ["designation", "Designation"],
                    ["phone", "Phone"],
                    ["address", "Address"],
                  ].map(([key, label]) => (
                    <View key={key} style={styles.field}>
                      <Text style={styles.infoLabel}>{label}</Text>
                      <TextInput
                        onChangeText={(value) => setProfileForm((current) => ({ ...current, [key]: value }))}
                        placeholderTextColor={colors.muted}
                        style={styles.input}
                        value={profileForm[key]}
                      />
                    </View>
                  ))}
                </>
              ) : (
                <>
                  <View style={styles.field}>
                    <Text style={styles.infoLabel}>Current password</Text>
                    <TextInput
                      onChangeText={(value) => setPasswordForm((current) => ({ ...current, currentPassword: value }))}
                      secureTextEntry
                      style={styles.input}
                      value={passwordForm.currentPassword}
                    />
                  </View>
                  <View style={styles.field}>
                    <Text style={styles.infoLabel}>New password (minimum 12 characters)</Text>
                    <TextInput
                      onChangeText={(value) => setPasswordForm((current) => ({ ...current, newPassword: value }))}
                      secureTextEntry
                      style={styles.input}
                      value={passwordForm.newPassword}
                    />
                  </View>
                </>
              )}
              {error ? <Text style={styles.errorText}>{error}</Text> : null}
              <View style={styles.actions}>
                <Pressable disabled={saving} onPress={() => setModal("")} style={styles.secondaryButton}>
                  <Text style={styles.actionText}>Cancel</Text>
                </Pressable>
                <Pressable disabled={saving} onPress={modal === "profile" ? saveProfile : changePassword} style={styles.actionButton}>
                  <Text style={styles.actionText}>{saving ? "Saving…" : "Save"}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 36 },
  eyebrow: { color: colors.brandAccent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginTop: 8 },
  title: { color: colors.text, fontSize: 27, fontWeight: "800", marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  loader: { marginTop: 30 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, marginTop: 16, padding: 16, shadowColor: "#173d72", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 1 },
  avatar: { alignItems: "center", backgroundColor: colors.nav, borderRadius: 28, height: 56, justifyContent: "center", width: 56 },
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
  errorCard: { backgroundColor: "#fff0f0", borderColor: "#f2c5ca", borderRadius: 10, borderWidth: 1, marginTop: 16, padding: 12 },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  retry: { color: colors.brandAccent, fontSize: 12, fontWeight: "700", marginTop: 8 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  actionButton: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 9, justifyContent: "center", minHeight: 40, paddingHorizontal: 13 },
  secondaryButton: { alignItems: "center", backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 9, borderWidth: 1, justifyContent: "center", minHeight: 40, paddingHorizontal: 13 },
  actionText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  modalBackdrop: { backgroundColor: "#102b5777", flex: 1, justifyContent: "flex-end" },
  modal: { backgroundColor: colors.background, borderColor: colors.border, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1, maxHeight: "85%", padding: 18 },
  field: { marginBottom: 12 },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10, borderWidth: 1, color: colors.text, minHeight: 44, paddingHorizontal: 12 },
});
