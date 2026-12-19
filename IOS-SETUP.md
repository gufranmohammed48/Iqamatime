# Iqama Time on the App Store (Xcode on your Mac)

Iqama Time is a Capacitor app: the web app (`index.html`, `app.js`, …) runs inside a native
iPhone project in `ios/App`. Xcode builds, signs and uploads it. Steps marked 🔑 use your Apple
Developer sign-in, and steps marked 📄 may show terms to accept.

| | |
|---|---|
| App name | Iqama Time |
| Bundle ID / App ID | `com.hassan.iqamatime` (iPhone only; Android is `com.mohammed.iqamatime`) |
| Version / build | 1.2 / 1 (Xcode: target App → General → Identity) |
| Devices | iPhone only, iOS 15 or later |
| Capabilities | none (reminders are local notifications: no Push, iCloud or Sign in with Apple) |
| Encryption | already declared in Info.plist (`ITSAppUsesNonExemptEncryption = NO`) |
| Privacy manifest | `ios/App/App/PrivacyInfo.xcprivacy` (no data collected) |
| Listing text | `store/appstore-listing.md` |
| Screenshots | `store/apple-handover/iphone-screenshots/` (1320 x 2868, 6.9-inch) |

## 1. Get the code on the Mac (once)
1. Install **Node.js LTS** from https://nodejs.org if `node -v` in Terminal shows nothing.
2. In Terminal:
   ```bash
   git clone https://github.com/gufranmohammed48/Iqamatime.git
   cd Iqamatime
   npm install
   npm run sync
   npx cap open ios
   ```
   Xcode opens `ios/App/App.xcodeproj`. The first time, it downloads the Capacitor packages
   ("Resolving packages" at the top). Wait for it to finish.

Later updates: `git pull` then `npm run sync` before building.

## 2. 🔑 Register the App ID (bundle ID)
developer.apple.com → Account → **Certificates, IDs & Profiles → Identifiers → +**
→ **App IDs** → **App** → Continue
- Description: `Iqama Time`
- Bundle ID: **Explicit** → `com.hassan.iqamatime`
- Capabilities: leave all unticked → Continue → **Register**

(Xcode can also create it automatically in step 3, but registering it first makes it appear in
App Store Connect in step 4.)

## 3. 🔑 Signing in Xcode
1. Xcode → **Settings → Accounts**: your Apple ID with the paid team should be listed.
2. Click **App** (blue icon, top of the left list) → target **App** → **Signing & Capabilities**:
   - Tick **Automatically manage signing**
   - **Team**: your paid team (not "Personal Team")
   - **Bundle Identifier**: `com.hassan.iqamatime` (already set in the project)
3. Xcode creates the development certificate and profile itself. The **Apple Distribution**
   certificate and App Store profile are created automatically when you upload (step 6).
   You do not need to make certificates by hand on the website.

## 4. 🔑 📄 Create the app record in App Store Connect
appstoreconnect.apple.com → **Apps → + → New App**
- Platform **iOS**, Name **Iqama Time**, Primary language **English (U.S.)**
- Bundle ID: choose `com.hassan.iqamatime`
- SKU: `iqamatime001`, User access: **Full access** → **Create**

If App Store Connect shows agreements to accept (**Business → Agreements**), only the free-app
agreement is needed; Iqama Time is free, so no banking or tax forms are required.

## 5. Test on the simulator (optional, recommended)
Top bar: choose an **iPhone 16 Pro Max** (or any Pro Max) simulator → **Run** (▶).
Check: choose a masjid, today's times, swipe the week table, Settings → "Test my reminder".

## 6. 🔑 Archive and upload
1. Top bar destination: **Any iOS Device (arm64)**.
2. **Product → Archive** (a few minutes). The **Organizer** window opens.
3. Select the new archive → **Distribute App → App Store Connect → Distribute** (keep the
   default options: upload symbols, automatic signing). Xcode creates the distribution
   certificate and profile and uploads the build.
4. Each new upload needs a higher **Build** number (target App → General → Identity → Build).

## 7. 🔑 TestFlight
After 10–30 minutes the build appears under **TestFlight** in App Store Connect (you also get
an email). Add yourself under **Internal Testing**, install the **TestFlight** app on an
iPhone, and test notifications and the adhan on a real device.

## 8. 🔑 📄 Listing and submit for review
On the **1.2 Prepare for Submission** page:
- Paste the text from `store/appstore-listing.md` (subtitle, promotional text, description,
  keywords, support/marketing/privacy URLs, copyright, review notes).
- Upload the 6 screenshots from `store/apple-handover/iphone-screenshots/` into the
  **6.9" Display** slot.
- **Build**: pick the uploaded build.
- **App Information**: category Lifestyle (secondary Reference); **Age Rating**: all No (4+).
- **App Privacy**: Data Not Collected. **Pricing**: Free, all countries.
- **Add for Review → Submit**. Review usually takes 1–3 days.

## Notes
- iPhones keep at most 64 scheduled notifications, so the app schedules the nearest ~60 and
  refreshes them every time it opens.
- New masjids and time changes reach iPhones automatically; only app features need a new build.
- A cloud Mac build ("iPhone build check" in GitHub Actions) already confirmed this project
  compiles for the iPhone simulator with the adhan sound, privacy manifest and app name.
