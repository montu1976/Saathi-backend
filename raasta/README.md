# Raasta

Offline-first desktop CRM for **SAI ASHOK TRANSPORT CO.**

- **Stack:** Electron + React (Vite) + SQLite (`better-sqlite3`)
- **Theme:** Blue / grey
- **Offline:** All day-to-day data is local. Only Sunday email backup needs network.

## Quick start

```bash
cd raasta
npm install
npm run dev
```

## Production build / installer

```bash
cd raasta
npm install
npm run dist
```

Installers are written to `raasta/release/` (AppImage/deb on Linux, NSIS on Windows, DMG on macOS depending on host OS).

### Windows notes

If `electron-builder` fails on Windows with a `winCodeSign` / symlink error, rebuild with code-sign discovery disabled:

```powershell
cd raasta
$env:CSC_IDENTITY_AUTO_DISCOVERY="false"
npm run dist
```

Or unpackaged:

```powershell
$env:CSC_IDENTITY_AUTO_DISCOVERY="false"
npm run dist:dir
```

Then run `release\win-unpacked\Raasta.exe`.

For an unpackaged production folder on any OS:

```bash
npm run dist:dir
```

## Features (MVP)

- First-run admin profile (email, email password, name, phone, username) + Settings
- CHALLAN / DRIVERS top menus
- Stations, agents, drivers CRUD (ID proof upload)
- Create / edit challan with Weight×Rate or Packages×Rate prompt, Total column, add/delete rows, highlighted Balance left
- Letterhead print preview (challan + reports) matching SAI ASHOK TRANSPORT CO. invoice layout
- Payment Received → fills Payment Received column by station + date
- Driver payments (Driver grid + Company mode) and monthly View Driver statement
- Admin Edit Fields (password `admin`) for future challans
- Reports: Date From defaults to today; month = year dropdown + month buttons
- Export all tables as CSV zip; Sunday SMTP email backup (`data backup of raasta`)

## Sunday backup notes

While Raasta is open, it checks hourly and emails a CSV zip on Sundays to the admin email (SMTP settings in Settings). Gmail typically needs an **app password**.

If the app is closed all Sunday, open it once that day, or use **Settings → Email backup now** / **Export CSV zip**.

## Company letterhead

Printed challans/reports use:

- **SAI ASHOK TRANSPORT CO.**
- GSTIN `07AFVFS8754DIZA`
- Mob `9811094778, 9811523342`
- Shop No. 5, Rajinder Market, Gokhle Market, Behind petrol Pump, Delhi 110006
