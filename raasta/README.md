# Raasta

Offline-first desktop CRM for **SAI ASHOK TRANSPORT CO.**

- **Stack:** Electron + React (Vite) + SQLite (`better-sqlite3`)
- **Theme:** Quiet light chrome; blue as accent only
- **Type:** Noto Serif Display titles + Arimo tables; tabular money columns
- **Branding:** Custom Raasta icon + splash (`build/`, `resources/branding/`)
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

Installers land in `raasta/release/` (AppImage/deb on Linux, NSIS on Windows, DMG on macOS depending on host OS).

Icons are wired via electron-builder `directories.buildResources = build`:

- `build/icon.png` — app / mac
- `build/icon.ico` — Windows + NSIS installer/uninstaller/header
- `build/icons/` — Linux icon set
- `resources/branding/` — also copied into packaged `resources/branding/`
- Startup splash: `electron/splash.html` + `electron/icon.png`

### Rebuild notes

1. `cd raasta && npm install` (rebuilds native `better-sqlite3` for Electron)
2. Smoke: `npm run smoke`
3. Dev: `npm run dev`
4. Packaged folder: `npm run dist:dir` → run `release/<platform>-unpacked/Raasta`
5. Installer: `npm run dist` → artifacts under `release/`

After UI/branding changes, always `npm run dist` (or `dist:dir`) so the splash/icon ship inside the package — Vite `public/icon.png` alone is not enough for the Windows shell icon.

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
- Create challan: ask **once** for Weight×Rate vs Packages×Rate; Save opens editable popup with SAVE (truck animation) + PRINT
- Edit/View/Print: newest-first list with Edit/Delete icons; confirm delete; editable popup
- Quiet chrome challan menu (soft elevation, blue accent); payment rows with Edit/Delete
- View Driver: totals by purpose; print on load; payments newest first
- Letterhead print preview; Print uses the same layout via a dedicated print frame
- Payment Received → fills Payment Received column by station + date
- Driver payments (Driver grid + Company mode) and monthly View Driver statement
- Admin Edit Fields (password `admin`) for future challans
- Reports: Date From defaults to today; month = year dropdown + month buttons
- CHALLAN → Backup: Upload (restore) or Backup data (email and/or folder) producing **two** zips — summary CSV (agents/parties/payments) + full restore backup
- Sunday SMTP email backup (`data backup of raasta`)

## Sunday backup notes

While Raasta is open, it checks hourly and emails a CSV zip on Sundays to the admin email (SMTP settings in Settings). Gmail typically needs an **app password**.

If the app is closed all Sunday, open it once that day, or use **Settings → Email backup now** / **Export CSV zip**.

## Company letterhead

Printed challans/reports use:

- **SAI ASHOK TRANSPORT CO.**
- GSTIN `07AFVFS8754DIZA`
- Mob `9811094778, 9811523342`
- Shop No. 5, Rajinder Market, Gokhle Market, Behind petrol Pump, Delhi 110006
