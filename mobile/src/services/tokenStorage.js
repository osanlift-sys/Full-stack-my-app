import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

const accessKey = "session.accessToken";
const refreshKey = "session.refreshToken";

async function canUseSecureStore() {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

async function readToken(key) {
  if (await canUseSecureStore()) {
    try {
      const value = await SecureStore.getItemAsync(key);
      if (value) return value;
    } catch {
      return AsyncStorage.getItem(key);
    }
  }
  return AsyncStorage.getItem(key);
}

async function writeToken(key, value) {
  if (await canUseSecureStore()) {
    try {
      await SecureStore.setItemAsync(key, value);
      return;
    } catch {
      await AsyncStorage.setItem(key, value);
      return;
    }
  }
  await AsyncStorage.setItem(key, value);
}

async function removeToken(key) {
  const secureAvailable = await canUseSecureStore();
  const operations = [AsyncStorage.removeItem(key)];
  if (secureAvailable) operations.push(SecureStore.deleteItemAsync(key));
  const outcomes = await Promise.allSettled(operations);
  if (outcomes.some((outcome) => outcome.status === "rejected")) {
    throw new Error("Unable to clear saved credentials from device storage.");
  }
}

export const tokenStorage = {
  getAccessToken: () => readToken(accessKey),
  getRefreshToken: () => readToken(refreshKey),
  setAccessToken: (token) => writeToken(accessKey, token),
  setRefreshToken: (token) => writeToken(refreshKey, token),
  async setTokens({ accessToken, refreshToken }) {
    await Promise.all([
      writeToken(accessKey, accessToken),
      writeToken(refreshKey, refreshToken),
    ]);
  },
  async clear() {
    await Promise.all([removeToken(accessKey), removeToken(refreshKey)]);
  },
};
