# DogDays for the desktop

The same game as the web page, in its own window (Electron). Nothing in here changes the web version.

**It adds:** full screen that Escape doesn't drop you out of, F11 or Alt+Enter to switch, a **Quit** button, one copy at a time, a save file, recovery if the graphics driver stops, and Steam trophies once there's an app ID. It isn't slowed down behind other windows, so hosting carries on if you switch away.

## Making it
- **On Windows:** install [Node.js](https://nodejs.org) 22 or newer, then double-click `BUILD-WINDOWS.bat`.
- **Anywhere:** `npm install` in the main folder and in `desktop/`, then `node desktop/build.mjs win` (or `linux`).

The result is in `desktop/dist/DogDays-win`. The whole folder is the game: that's what goes to the store. Electron is downloaded once and checked against the fingerprint in `package.json`.

## Where things are kept
`%APPDATA%\DogDays`: `save.json` (progress), `save.json.bak` (the one before), `window.json` (size and full screen) and `log.txt` (what went wrong, if anything did). Picture and sound settings stay on the computer and aren't in the save.

## Steam
1. Put the app ID Valve gives you in `app/store.json`, then build again. With `0` in there, Steam is off.
2. **Trophies:** make the 21 achievements in Steamworks with the names in `achievements.csv` from the store kit (`T_FIRST`, `T_BITE` and so on). The game does the rest.
3. **Cloud saves:** in Steamworks, Steam Cloud, Auto-Cloud: root `WinAppDataRoaming`, folder `DogDays`, pattern `save.json`. 1 MB and 10 files is plenty.
4. **Launch option:** `DogDays.exe`, Windows, 64-bit.
5. **Uploading:** put your IDs in the two files in `steam/`, then run `steamcmd +login YOUR_NAME +run_app_build FULL_PATH\desktop\steam\app_build.vdf +quit`.
6. **Overlay:** Steam's Shift+Tab overlay often doesn't draw over Electron games. Check it on a real build.

To try Steam before it's released, put a file called `steam_appid.txt` holding just the app ID beside `DogDays.exe`. Don't upload it.

## Epic
The same folder works, with `store.json` at `0`. Epic also needs its own achievements if the game has them on another store. That needs Epic's Online Services SDK and isn't built yet.

## Keep the web version in step
Desktop players invite friends with a link to the web page, and the two play together. When `NET.ver` in `src/js/online/connection.js` changes, release both on the same day or they can't join each other.
