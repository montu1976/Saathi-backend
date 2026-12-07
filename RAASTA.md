# Raasta desktop CRM

The offline desktop app for **SAI ASHOK TRANSPORT CO.** lives in [`raasta/`](./raasta/).

```bash
cd raasta
npm install
npm run dev      # development
npm run dist     # installers → raasta/release/
```

**Windows:** if `winCodeSign` / symlink fails, set `CSC_IDENTITY_AUTO_DISCOVERY=false` then `npm run dist`, or run `release\win-unpacked\Raasta.exe` after `npm run dist:dir`.

See [`raasta/README.md`](./raasta/README.md) for features, letterhead print, backup notes, and build details.
