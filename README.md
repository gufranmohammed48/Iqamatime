# Iqama Time

Iqamah (congregation) times for South Florida masjids: today's times, a countdown to the next prayer, a week view, and reminders before iqamah, with an optional adhan. It runs as a website (PWA) and as Android and iPhone apps built from the same code.

<p>
  <img src="store/apple-handover/iphone-screenshots/01-today.png" width="180" alt="Today's times">
  <img src="store/apple-handover/iphone-screenshots/02-week.png" width="180" alt="Week table">
  <img src="store/apple-handover/iphone-screenshots/03-choose-masjid.png" width="180" alt="Choosing a masjid">
  <img src="store/apple-handover/iphone-screenshots/05-prayer-reminders.png" width="180" alt="Prayer reminders">
</p>

- **Web:** https://gufranmohammed48.github.io/Iqamatime/
- **Android:** Google Play (closed testing)
- **iPhone:** version 1.2, being prepared for the App Store
- **Masjids:** IMOF Masjid (Hollywood), Masjid As-Sunnah (Miami), Masjid e Khaleel (Davie)

## Features

- Today's iqamah times, with Jumu'ah in place of Zuhr on Fridays, and Taraweeh and Eid when a masjid posts them
- A live countdown to the next iqamah, always in the masjid's time zone, even if the phone is set to another one
- A week table you can swipe through
- Masjid search, including alternate names ("Masjid Khalil" finds Masjid e Khaleel)
- Reminders for each prayer, set to off, a notification, or a notification with the adhan, from 10 to 30 minutes before iqamah
- Works offline: the last masjid data stays cached on the phone
- Light, dark, or follow the phone
- No accounts, no ads, no tracking ([privacy policy](privacy.html))

## How it works

### Masjid data is plain JSON

Each masjid is one file in [`masjids/`](masjids/), listed in [`masjids/index.json`](masjids/index.json). The apps fetch these files from GitHub Pages every time they open, so adding a masjid or changing its times takes a `git push`, not an app-store release.

A schedule is a set of rules for each prayer. Each rule is one of:

```jsonc
"fajr":    "6:35 AM",                                       // the same time all year
"maghrib": { "after": "sunset", "minutes": 5 },             // follows the sun
"isha":    { "after": "adhan", "minutes": 15, "round": 5 }, // calculated adhan + 15, rounded up to :x5
"zuhr":    [                                                // different times by date
  { "at": "1:30 PM", "since": "03-sun2", "until": "11-sun1" }, // US daylight saving
  { "at": "12:45 PM" }
]
```

[`schedule.js`](schedule.js) turns these rules into times for any date. It calculates sunrise, sunset and the adhan from the masjid's latitude and longitude, with ISNA or custom Fajr and Isha angles and standard or Hanafi Asr. The full format is in [`masjids/README.md`](masjids/README.md).

### Ramadan and Eid come from masjid admins

Ramadan, Eid and one-off schedule changes vary year to year, so each masjid enters them itself on the [admin page](admin/index.html), using Firebase Auth and Firestore. The app reads them through Firestore's public REST API, so the app itself needs no Firebase SDK. Writes are locked down in [`firestore.rules`](firestore.rules):

- Public sign-up is off.
- Each admin login maps to its own masjids.
- Every write is checked for shape, size, timestamp and author.

### Reminders that fire when the app is closed

- **Phone apps:** [`native.js`](native.js) hands the next 14 days of reminders to the phone's own alarm system through Capacitor Local Notifications. iOS allows only 64 pending notifications, so on iPhone the app schedules the nearest 60 and tops them up each time it opens. Times are converted to the masjid's time zone, so daylight saving changes are handled.
- **Website:** the service worker ([`sw.js`](sw.js)) shows notifications and plays the adhan when a notification is tapped.

## Project layout

| Path | Purpose |
|---|---|
| `index.html` | The app shell and styles |
| `app.js` | Today's view, countdown, week table, swipe gestures |
| `schedule.js` | Schedule rule engine and sun/adhan calculations |
| `picker.js` | Masjid list and search, data loading, offline cache, Ramadan/Eid data from Firestore |
| `settings.js` | Reminder and theme settings (stored on the phone) |
| `native.js` | Native notification scheduling (Android/iOS only) |
| `sw.js` | Service worker: network-first caching, notification taps |
| `admin/` | Masjid admin page (Firebase Auth + Firestore) |
| `masjids/` | Masjid data, one JSON file each |
| `android/`, `ios/` | Capacitor native projects |
| `scripts/build-www.js` | Copies the web files into `www/` for Capacitor |
| `store/` | Store listings, screenshots, App Store handover guide |
| `.github/workflows/` | CI: Android debug APK, signed Play Store AAB, iOS build check |

The stack is plain JavaScript with no framework and no bundler, plus [Capacitor 8](https://capacitorjs.com) for the native apps.

## Running it

**Website:**

```bash
npx serve .
```

Any static server works; open the printed URL. Netlify and GitHub Pages serve the repo root as-is.

**Native apps:**

```bash
npm install
npm run sync          # copy web files into www/ and sync both native projects
npx cap open android  # Android Studio
npx cap open ios      # Xcode (macOS only)
```

Step-by-step iPhone guides are in [`IOS-SETUP.md`](IOS-SETUP.md) and [`store/apple-handover/START-HERE.md`](store/apple-handover/START-HERE.md).

**Tests:**

```bash
npm test
```

Unit tests for the schedule engine live in [`tests/`](tests/). They use Node's built-in test runner, so there is nothing extra to install. They check time parsing, daylight saving switch days, sunset and adhan math, the minimum gap after the adhan, and that every listed masjid has five iqamah times in order for every day of 2026 to 2028.

**Releasing a web update:** bump `VERSION` in `sw.js`, or installed copies will keep serving the cached files.

## CI

| Workflow | What it does |
|---|---|
| `android.yml` | Builds a debug APK |
| `android-release.yml` | Builds a signed release AAB for Google Play. The keystore and passwords come from GitHub Secrets and are never committed |
| `test.yml` | Runs the schedule engine unit tests on every push and pull request |
| `ios-check.yml` | Builds for the iPhone simulator on a macOS runner, so iOS breakage shows up without a Mac |

## Adding a masjid

Copy `masjids/_template.json`, fill in the details and schedule, add a line to `masjids/index.json`, and push. See [`masjids/README.md`](masjids/README.md). Want your masjid added? Email 104tutorials104@gmail.com.

## Roadmap

- Type checking with JSDoc and `tsc --checkJs`
- An admin page for regular weekly times, not just Ramadan and Eid
- Home-screen widgets for Android and iOS
- Arabic and Urdu translations
- More masjids in Broward and Miami-Dade

## License

The code is under the [MIT License](LICENSE). The adhan recordings (`adhan.mp3`, `adhan-short.mp3` and their copies in `android/` and `ios/`) are third-party audio and are not covered by it.
