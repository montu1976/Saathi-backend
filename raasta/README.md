# Raasta

Offline-first desktop CRM for **SAI ASHOK TRANSPORT**.

- **Stack:** Electron + React (Vite) + SQLite (`better-sqlite3`)
- **Theme:** Blue / purple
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

For an unpackaged production folder:

```bash
npm run dist:dir
```

## Features (MVP)

- First-run admin profile (email, email password, name, phone, username) + Settings
- CHALLAN / DRIVERS top menus
- Stations, agents, drivers CRUD (ID proof upload)
- Create / edit / print challan with auto totals and filename `DDMM` + station(3) + `YY`
- Payment Received → fills challan field 11 by station + date
- Driver payments (Driver grid + Company mode) and monthly View Driver statement
- Admin Edit Fields (password `admin`) for future challans
- Reports by date range / party / agent / month / station / truck
- Export all tables as CSV zip; Sunday SMTP email backup (`data backup of raasta`)

## Sunday backup notes

While Raasta is open, it checks hourly and emails a CSV zip on Sundays to the admin email (SMTP settings in Settings). Gmail typically needs an **app password**.

If the app is closed all Sunday, open it once that day, or use **Settings → Email backup now** / **Export CSV zip**. Optional OS schedulers (Task Scheduler / cron / launchd) can launch Raasta or a wrapper later if always-on Sunday mail is required without opening the UI.

## Company header

Print header defaults to `SAI ASHOK TRANSPORT` and is editable in Settings until the full letterhead text is supplied.
