import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiRequest } from "../services/api";
import { colors } from "../theme";

const headings = {
  signup: ["Create an account", "Register as an employee or client."],
  "verify-email": ["Verify your email", "Paste the verification token from your email."],
  "password-reset": ["Reset password", "Request a reset token or complete a password reset."],
};

export default function AuthFlowScreen({ routeKey, onNavigate }) {
  const [role, setRole] = useState("CLIENT");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [completingReset, setCompletingReset] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [showVerification, setShowVerification] = useState(false);

  const [title, subtitle] = headings[routeKey] || headings.signup;

  async function submitRegistration() {
    if (!name.trim() || !email.trim() || !password) {
      setError("Enter your name, email, and password.");
      return;
    }
    if (password.length < 12 || password.length > 128) {
      setError("Password must contain 12 to 128 characters.");
      return;
    }
    if (role === "CLIENT" && !companyName.trim()) {
      setError("Enter your company name.");
      return;
    }
    const body = { name: name.trim(), email: email.trim(), password };
    if (role === "CLIENT") body.companyName = companyName.trim();
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/auth/register/${role.toLowerCase()}`, {
        method: "POST",
        authenticated: false,
        body,
      });
      setMessage("Registration received. Check your email and complete verification before signing in.");
      setShowVerification(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function requestVerification() {
    if (!email.trim()) {
      setError("Enter the account email address.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest("/auth/email-verification/request", {
        method: "POST",
        authenticated: false,
        body: { email: email.trim() },
      });
      setShowVerification(true);
      setMessage("If the account can be verified, a verification email has been sent.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function completeVerification() {
    if (!token.trim()) {
      setError("Enter the verification token.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest("/auth/email-verification/complete", {
        method: "POST",
        authenticated: false,
        body: { token: token.trim() },
      });
      setMessage("Email verified. You can now sign in.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function requestPasswordReset() {
    if (!email.trim()) {
      setError("Enter the account email address.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest("/auth/password-reset/request", {
        method: "POST",
        authenticated: false,
        body: { email: email.trim() },
      });
      setMessage("If the account exists, a password reset email has been sent.");
      setCompletingReset(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function completePasswordReset() {
    if (token.trim().length < 32 || newPassword.length < 12) {
      setError("Enter the reset token and a new password with at least 12 characters.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest("/auth/password-reset/complete", {
        method: "POST",
        authenticated: false,
        body: { token: token.trim(), password: newPassword },
      });
      setMessage("Password updated. Return to sign in.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  let actionLabel = "Continue";
  let action = () => {};
  if (routeKey === "signup") {
    actionLabel = showVerification ? "Verify email" : "Create account";
    action = showVerification ? completeVerification : submitRegistration;
  } else if (routeKey === "verify-email") {
    actionLabel = showVerification ? "Verify email" : "Send verification email";
    action = showVerification ? completeVerification : requestVerification;
  } else if (routeKey === "password-reset") {
    actionLabel = completingReset ? "Update password" : "Send reset email";
    action = completingReset ? completePasswordReset : requestPasswordReset;
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>OSAN LIFT MANAGEMENT</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {routeKey === "signup" ? (
          <View style={styles.roleRow}>
            {["CLIENT", "EMPLOYEE"].map((item) => (
              <Pressable key={item} onPress={() => setRole(item)} style={[styles.roleButton, role === item && styles.selectedRole]}>
                <Text style={[styles.roleText, role === item && styles.selectedRoleText]}>{item}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {routeKey === "signup" ? (
          <>
            <Field label="Full name" onChangeText={setName} value={name} />
            {role === "CLIENT" ? <Field label="Company name" onChangeText={setCompanyName} value={companyName} /> : null}
            <Field autoCapitalize="none" keyboardType="email-address" label="Email" onChangeText={setEmail} value={email} />
            <Field label="Password (minimum 12 characters)" onChangeText={setPassword} secureTextEntry value={password} />
            {showVerification ? <Field label="Verification token" onChangeText={setToken} value={token} /> : null}
          </>
        ) : routeKey === "verify-email" ? (
          <>
            <Field autoCapitalize="none" keyboardType="email-address" label="Email" onChangeText={setEmail} value={email} />
            {showVerification ? <Field label="Verification token" onChangeText={setToken} value={token} /> : null}
          </>
        ) : (
          <>
            <Field autoCapitalize="none" keyboardType="email-address" label="Email" onChangeText={setEmail} value={email} />
            {completingReset ? (
              <>
                <Field label="Reset token" onChangeText={setToken} value={token} />
                <Field label="New password" onChangeText={setNewPassword} secureTextEntry value={newPassword} />
              </>
            ) : null}
          </>
        )}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Pressable disabled={busy} onPress={action} style={[styles.primary, busy && styles.disabled]}>
          {busy ? <ActivityIndicator color={colors.background} /> : <Text style={styles.primaryText}>{actionLabel}</Text>}
        </Pressable>
        {routeKey === "signup" ? (
          <Pressable onPress={() => onNavigate("verify-email")} style={styles.secondary}>
            <Text style={styles.secondaryText}>Already registered? Verify email</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => onNavigate("login")} style={styles.secondary}>
          <Text style={styles.secondaryText}>Back to sign in</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, value, onChangeText, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        autoCapitalize="none"
        onChangeText={onChangeText}
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={value}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", padding: 24, paddingBottom: 42, paddingTop: 40 },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800", marginTop: 10 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 20, marginTop: 7 },
  roleRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  roleButton: { borderColor: colors.border, borderRadius: 9, borderWidth: 1, flex: 1, padding: 11 },
  selectedRole: { backgroundColor: colors.accent, borderColor: colors.accent },
  roleText: { color: colors.muted, fontSize: 12, fontWeight: "700", textAlign: "center" },
  selectedRoleText: { color: "#ffffff" },
  field: { marginBottom: 12 },
  fieldLabel: { color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10, borderWidth: 1, color: colors.text, minHeight: 48, paddingHorizontal: 12 },
  primary: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 11, justifyContent: "center", marginTop: 12, minHeight: 48 },
  primaryText: { color: "#ffffff", fontWeight: "800" },
  secondary: { alignItems: "center", padding: 12 },
  secondaryText: { color: colors.brandAccent, fontSize: 12, fontWeight: "700" },
  error: { backgroundColor: "#3b2026", borderRadius: 8, color: "#ffc4c4", lineHeight: 18, marginVertical: 8, padding: 10 },
  message: { color: colors.warning, lineHeight: 18, marginVertical: 8 },
  disabled: { opacity: 0.6 },
});
