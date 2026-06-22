# 📖 Bible Reminder App

A fully **offline** Android app that:
- Shows your **4-stream Bible reading plan** (June 16 2026 – June 15 2027) every day
- Fires **alarm notifications** at times you choose — even when phone is locked
- **Auto-plays your audio or video** when you open the alarm notification
- Works with **zero internet** after installation

---

## ✅ Features

| Feature | Detail |
|---|---|
| Today's chapters | All 4 tracks shown with checkboxes |
| Custom alarms | Set as many times as you like (e.g. 8 AM, 8 PM) |
| Smart notifications | Each day's specific chapters appear in the notification |
| Media player | Pick any MP3, WAV, MP4, etc. from your phone |
| Auto-play | Media plays the moment you tap the alarm notification |
| 100% offline | No internet required after installation |

---

## 🚀 Build Your APK — Step by Step

You need to do this **once** on any computer (Windows, Mac, or Linux).

### Step 1 — Install Node.js
Download and install from: **https://nodejs.org** (choose the LTS version)

### Step 2 — Install EAS CLI
Open a terminal (Command Prompt on Windows) and run:
```
npm install -g eas-cli
```

### Step 3 — Create a free Expo account
Go to **https://expo.dev** → Sign Up (it's free, takes 1 minute).

### Step 4 — Log in on your terminal
```
eas login
```
Enter your Expo email and password.

### Step 5 — Go into the project folder
```
cd bible-alarm
```

### Step 6 — Install dependencies
```
npm install
```

### Step 7 — Link the project to your Expo account
```
eas init
```
When asked "Would you like to create a project?", say **Yes**.  
This automatically fills in the `projectId` in `app.json`.

### Step 8 — Build the APK
```
eas build --platform android --profile preview
```
- EAS will build the APK in the cloud (free).
- It takes about **5–10 minutes**.
- When done, you get a **download link** for the `.apk` file.

### Step 9 — Install on your phone
1. Download the `.apk` file to your Android phone.
2. Open it — Android will ask you to "Allow installs from unknown sources". Allow it.
3. Install and open the app.

---

## 📱 First Launch

1. **Grant notification permission** when prompted (required for alarms to fire).
2. Go to the **Alarms** tab → tap **+** → enter your time (e.g. `08` : `00` for 8 AM).
3. Go to the **Media** tab → tap **Pick Audio** or **Pick Video** → choose your file.
4. Go to the **Today** tab to see today's chapters.

---

## ⚡ Important Android Settings

For alarms to fire reliably when the screen is off:

1. Go to **Settings → Apps → Bible Reminder → Battery**.
2. Set to **"Unrestricted"** (not "Optimized").
3. This prevents Android from killing background alarms.

---

## 📂 Project Structure

```
bible-alarm/
├── App.js                      ← Main app + notification listener
├── src/
│   ├── data/
│   │   └── readingPlan.js      ← All 365 days of Bible chapters
│   ├── screens/
│   │   ├── TodayScreen.js      ← Today's chapters + checkboxes
│   │   ├── AlarmsScreen.js     ← Add/manage alarm times
│   │   └── MediaScreen.js      ← Pick + play audio/video
│   └── utils/
│       ├── notifications.js    ← Schedule/cancel alarms
│       └── storage.js          ← Save alarms & media to phone
├── assets/                     ← App icons
├── app.json                    ← Expo configuration
├── eas.json                    ← Build configuration
└── package.json                ← Dependencies
```

---

## 🔔 How Alarms Work

1. When you save an alarm, the app pre-schedules **90 days of notifications** — one per day per alarm.
2. Each notification shows that specific day's Bible chapters in the body.
3. Notifications use Android's `AlarmManager` — they fire even if the app is closed or the screen is off.
4. After phone restart, Expo automatically re-registers all pending alarms.
5. Every time you open the app, it checks and top-ups the schedule to always have 90 days ahead.

---

## 🎵 Media Auto-Play

1. Tap the notification → the app opens on the **Media** tab.
2. Your audio or video starts playing **automatically**.
3. Supported formats: MP3, WAV, AAC, M4A (audio) · MP4, MOV, MKV (video).
4. Files are copied into the app's private storage so they work offline.

---

## 🛠 Troubleshooting

| Problem | Fix |
|---|---|
| Alarm didn't fire | Check Battery setting → set to Unrestricted |
| "Build failed" on EAS | Run `npm install` again, then retry `eas build` |
| Notification permission denied | Go to Phone Settings → Apps → Bible Reminder → Notifications → Enable |
| Media won't play | Make sure the file isn't DRM-protected |
| Wrong time shown | Ensure your phone's date/time is correct |

---

Built with ❤️ using **Expo SDK 51** + **expo-notifications** + **expo-av**
