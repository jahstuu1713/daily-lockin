# Daily Lock-In v1.1

A mobile-first habit tracker designed for GitHub Pages.

## Included
- Daily habit check-ins, streaks, insights and calendar
- Local storage and JSON backup/restore
- Offline caching after the first successful load
- Dark/light mode and custom accent colour picker
- Built-in offline productivity coach
- Optional online AI through a separately deployed secure backend

## Publish with GitHub Pages
1. Open your `daily-lockin` repository.
2. Tap **Add file → Upload files** and upload the contents of this project folder to the repository root.
3. Commit to the `main` branch.
4. Open **Settings → Pages**.
5. Choose **Deploy from a branch**, branch `main`, folder `/(root)`, then Save.
6. Your site will be `https://YOUR-USERNAME.github.io/daily-lockin/`.

## iPhone installation
Open the published site in Safari → Share → Add to Home Screen. Load the site once while online so the offline cache can be installed.

## Offline and data storage
The app caches its files for offline use and stores habits, check-ins and settings in browser local storage on that device. It does not sync between devices. Export backups regularly. Clearing Safari website data can erase local app data.

## Online AI (optional)
The Offline Coach works without a network or API key. To use a real online model, deploy the optional `backend/worker.js` separately and follow `backend/README.md`. Never put provider API keys in the GitHub repository or in browser code. Online AI requires internet and may incur provider charges.
