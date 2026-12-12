import { useState } from "react";
import { Alert } from "react-native";
import { apiRequest } from "../services/api";
import { Btn, Field, Screen } from "../ui";

export function NewIncomeScreen({ navigation, route }) {
  const type = route.params?.type || "OTHER";
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!(Number(amount) > 0)) return Alert.alert("Amount needed", "Enter an amount above zero.");
    setBusy(true);
    try {
      await apiRequest("/income", { method: "POST", body: { type, amount: String(amount), ...(category ? { category } : {}), details: note ? { note } : {} } });
      navigation.goBack();
    } catch (e) { Alert.alert("Could not save", e.message); } finally { setBusy(false); }
  }
  return (
    <Screen>
      <Field label="Amount (৳)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />
      <Field label="Category" value={category} onChangeText={setCategory} placeholder="Optional" />
      <Field label="Note" value={note} onChangeText={setNote} multiline placeholder="Optional" />
      <Btn title="Save record" onPress={save} loading={busy} />
    </Screen>
  );
}

export function NewSupportScreen({ navigation }) {
  const [title, setTitle] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!title.trim() || whatsapp.trim().length < 5 || !details.trim()) return Alert.alert("Missing details", "Fill in every field.");
    setBusy(true);
    try {
      const serviceId = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80) || "general";
      await apiRequest("/support/requests", { method: "POST", body: { serviceId, serviceTitle: title.trim(), whatsapp: whatsapp.trim(), problemDetails: details.trim() } });
      Alert.alert("Request sent", "We will get back to you.", [{ text: "OK", onPress: () => navigation.goBack() }]);
    } catch (e) { Alert.alert("Could not send", e.message); } finally { setBusy(false); }
  }
  return (
    <Screen>
      <Field label="What do you need help with?" value={title} onChangeText={setTitle} placeholder="e.g. Lift door not closing" />
      <Field label="WhatsApp number" value={whatsapp} onChangeText={setWhatsapp} keyboardType="phone-pad" placeholder="+8801…" />
      <Field label="Describe the problem" value={details} onChangeText={setDetails} multiline />
      <Btn title="Send request" onPress={send} loading={busy} />
    </Screen>
  );
}
