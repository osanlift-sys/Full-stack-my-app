import { useAuth } from "../context/AuthContext";
import { Btn, Card, KV, Screen } from "../ui";
export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  return (
    <Screen>
      <Card>
        <KV label="Name" value={user.name || "-"} />
        <KV label="Email" value={user.email || "-"} />
        <KV label="Role" value={user.role} />
        {user.phone ? <KV label="Phone" value={user.phone} /> : null}
      </Card>
      <Btn title="Sign out" kind="danger" onPress={() => signOut()} />
    </Screen>
  );
}
