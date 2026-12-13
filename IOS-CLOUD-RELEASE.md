# Iqama Time on the App Store, without a Mac

The iPhone app is built, signed and uploaded by GitHub Actions on GitHub's Mac machines
(workflow **"Build iPhone release (upload to App Store Connect)"**, file
`.github/workflows/ios-release.yml`). No Mac, Xcode or Expo is needed. The repo is public, so
the Mac build minutes are free.

Fixed facts:

| | |
|---|---|
| App name | Iqama Time |
| Bundle ID | `com.mohammed.iqamatime` (same as Android) |
| Version | 1.2 (build number = the workflow run number) |
| Devices | iPhone only |
| Capabilities | none (reminders are local notifications; no push, no iCloud, no sign-in) |
| Encryption | already declared in Info.plist (`ITSAppUsesNonExemptEncryption = NO`) |
| Privacy manifest | `ios/App/App/PrivacyInfo.xcprivacy` (no data collected) |

## Steps (the ones marked 🔑 need you signed in to Apple)

### 1. 🔑 Register the App ID (bundle ID)
developer.apple.com → Account → **Certificates, Identifiers & Profiles → Identifiers → +**
- **App IDs** → **App** → Continue
- Description: `Iqama Time`
- Bundle ID: **Explicit**, `com.mohammed.iqamatime`
- Capabilities: leave everything unticked → Continue → Register

### 2. 🔑 Find your Team ID
developer.apple.com → Account → **Membership details** → **Team ID** (10 characters).

### 3. 🔑 Create the app record in App Store Connect
appstoreconnect.apple.com → **Apps → + → New App**
- Platform **iOS**, Name **Iqama Time**, Primary language **English (U.S.)**
- Bundle ID: pick `com.mohammed.iqamatime` from the list (appears after step 1)
- SKU: `iqamatime1`, User access: Full access → Create

### 4. 🔑 Create an App Store Connect API key (this replaces certificates on a Mac)
App Store Connect → **Users and Access → Integrations → App Store Connect API**
- If asked, **Request Access** (agree to the API terms; only the Account Holder can).
- **Team Keys → +**, name `GitHub iPhone build`, Access **Admin** → Generate
  (Admin is needed so the build can create the distribution certificate and profile for you.)
- Note the **Key ID** and the **Issuer ID** (shown above the list).
- **Download API Key** → a file `AuthKey_XXXXXXXXXX.p8`. It can be downloaded only once; keep it private.

### 5. Add four secrets to GitHub (you type these; never share them in chat)
github.com/gufranmohammed48/Iqamatime → **Settings → Secrets and variables → Actions → New repository secret**

| Name | Value |
|---|---|
| `APPLE_TEAM_ID` | Team ID from step 2 |
| `ASC_KEY_ID` | Key ID from step 4 |
| `ASC_ISSUER_ID` | Issuer ID from step 4 |
| `ASC_KEY_P8` | open the .p8 file in Notepad and paste **all** of it, including the BEGIN/END lines |

### 6. Build and upload (no Apple sign-in needed)
GitHub → **Actions → Build iPhone release (upload to App Store Connect) → Run workflow**.
About 10 minutes. On the first run Apple creates the distribution certificate and the App Store
provisioning profile automatically (you will see them under Certificates/Profiles afterwards).

### 7. 🔑 TestFlight
After 10–30 minutes the build appears in App Store Connect → **TestFlight**. Answer the export
compliance question if asked (the app only uses standard HTTPS → exempt). Add yourself as an
internal tester and install it with the TestFlight app on an iPhone.

### 8. 🔑 Store listing and submit
Fill in the version page with the text in `store/appstore-listing.md` and the screenshots in
`store/apple-handover/iphone-screenshots/` (6.9-inch). App Privacy: **Data Not Collected**.
Age rating: all No. Price: Free. Pick the build, then **Add for Review → Submit**.

## Updating later
Change the code, bump `MARKETING_VERSION` in `ios/App/App.xcodeproj/project.pbxproj` for a new
version, push, and run the workflow again. Masjid times and new masjids never need a new build.
