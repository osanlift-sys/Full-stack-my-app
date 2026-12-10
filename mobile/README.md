# Osan Lift mobile app

The Expo app uses the same `/api/v1` REST API and database as the web app. Its current native screens include a role-aware dashboard, employee/client account profiles, product inventory management, purchase entry and supplier summaries, and an Admin Panel for accounts, signup approvals, employee permissions, and companies. The interface uses the company logo's blue as its primary color and orange as an accent. Purchase creation, editing, and deletion are saved through the shared backend, which updates product stock and purchase prices transactionally. Dashboard, inventory, and purchase data refresh every 30 seconds while their screens are open and when the app returns to the foreground.

Other web header workspaces, including Clients, Projects, Employee data, and AI Bay, are not yet available as native mobile screens.

## Requirements

- Node.js 22 or later
- Expo Go on a development device, or an EAS account for cloud builds
- A reachable backend API URL. Use HTTPS for deployed builds.

## Configure and run with Expo Go

1. From this directory, copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_API_URL` to the backend API root. The path may include `/api/v1`, for example:

   ```dotenv
   EXPO_PUBLIC_API_URL=https://api.example.com/api/v1
   ```

   If running the backend on your development computer, use its LAN address, such as `http://192.168.1.25:4000/api/v1`. `localhost` on a phone points to the phone itself. Make sure the API host firewall and backend deployment allow connections from your device.
3. Install dependencies and start Expo:

   ```sh
   npm install
   npx expo start
   ```

4. Scan the QR code with Expo Go. The backend must be reachable from the device. Native requests do not send a browser `Origin`; browser CORS allowlists do not need to include an Expo origin.

Expo embeds `EXPO_PUBLIC_*` values in the app bundle. Do not put credentials, private keys, or other secrets in these variables.

## Session, roles, and synchronization

The app stores access and rotating refresh tokens with `expo-secure-store`, falling back to AsyncStorage only when secure storage is unavailable. Requests use `Authorization: Bearer <accessToken>`. A `401` triggers one refresh attempt; an expired refresh token clears the saved session and prompts sign-in, while temporary network/server failures preserve the session.

Requests allow up to 60 seconds for the API, which can take time to wake after Render idles. A temporary timeout or network failure is shown as a mobile-friendly retry message and does not discard a saved session. Authentication errors direct the user to sign in again rather than showing browser-oriented instructions.

The backend remains authoritative for roles and permissions. The app reflects the user role and inventory permissions returned by `/auth/me`; protected API routes enforce them again. If an account is inactive, pending, or lacks permission, the app displays the backend's explanation.

There is no push/websocket transport in the current backend, so cross-device updates use polling rather than server-pushed events. A write from either client is immediately saved to the shared database; the mobile Purchase and Total Purchase screens and the web purchase flow read the same transactions and observe changes on their 30-second refresh. Pull-to-refresh and foreground refresh are also available in the mobile app.

## Android APK with EAS

Install and configure EAS CLI, sign in, and set the production API URL in the EAS build environment. Then run:

```sh
npx eas-cli build:configure
npx eas-cli build -p android --profile preview
```

The `preview` profile in `eas.json` produces an installable APK and embeds the live Render API URL. The `production` profile builds a Play Store Android App Bundle.

```sh
npx eas-cli build --platform android --profile production
```

Ensure `EXPO_PUBLIC_API_URL` is configured for the build environment before building. Do not commit the real `.env` file.
