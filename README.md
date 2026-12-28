# BUZZ

BUZZ is a local Windows buzzer app for quiz games.

The host runs the app on a Windows PC. Players connect from phones on the same LAN/Wi-Fi network, enter their names, and press BUZZ. The host sees the exact buzz order, and the transparent overlay shows the top 3 with timing.

## Features

- 27 [first-place sounds](SOUNDS.md) across Classic (12) and Cartoon Orchestra (15), with local previews and offline playback.

- Host screen with QR code and player list.
- Mobile-first player screen.
- Transparent overlay window for OBS/projector use.
- Top 3 overlay with first-player clock time and `+N ms` difference.
- Exact host timing in UTC/GMT down to milliseconds.
- Next round without restarting the app.
- Global reset hotkey, default `F9`, works even when BUZZ is not focused.
- RU / ENG language switch.
- Auto-reconnect for phones after browser minimize/lock.
- Windows portable executable launcher via `electron-builder`.

## Quick Start For Development

Requirements:

- Windows 10/11
- Node.js LTS or newer
- PC and phones on the same local network

Commands:

```bash
npm install
npm run dev
```

The host panel opens on this computer. Use Overlay to open or close the transparent top-three window on demand. Phones use the QR code in Safari or Chrome, without installing an app. Click the QR code to enlarge it.

Important: Windows Firewall may ask for network permission. Allow access for **Private networks**, otherwise phones may not connect.

## How To Play

1. Start the app on the host PC.
2. Scan the QR code from phones.
3. Choose a nickname, emoji and first-place sound. Tap a sound to preview it. The Windows host plays the winner’s sound once per round.
4. Press `BUZZ` on phones.
5. Check the order on Host screen.
6. Check top 3 in Overlay.
7. Press `Reset round` or the global reset hotkey for the next question.

The host PC may be connected by Ethernet while phones use Wi-Fi. This is fine if both are on the same LAN. If VPN is enabled, the QR code may use the wrong IP; disable VPN or make sure the link uses a local address like `192.168.x.x`.

On a phone, **Full screen** turns the whole game view into a buzzer. The browser may keep its own controls visible. Tap **Minimize** or press Escape to return to the round button. The selection stays in effect between rounds and during reconnection. Reloading the page starts in the standard view.

To reset one profile, choose **Remove** next to the player on the host and confirm their nickname, emoji and sound. The player can immediately rejoin on the same page. Disconnected players get the reset when they reconnect to the same running host. Previously recorded buzzes stay on the board until the next round.

## Troubleshooting QR entry

On the host, open Settings → Join diagnostics. Leave it open while one person reloads the exact HTTP link shown by BUZZ. Counters include retries since launch and reset when the app closes.

- If page requests stay flat, the server didn't receive a player page request. Check the address, whether phones can reach the host over the local network, and whether the browser opened the link using HTTP.
- If only page requests increase, the browser hasn't completed the WebSocket hello. Try the same link directly in Safari or Chrome.
- If connections increase, check whether the player can enter a nickname and join. A saved player session counts as a resume.

Concurrent retries and browser link previews can affect the numbers. The counters are anonymous totals, not individual device logs.

## Build Windows Launcher

```bash
npm run build
npm run package
```

The portable launcher is created in:

```text
release/
```

Expected file name:

```text
BUZZ-0.7.3-x64.exe
```

On launch, BUZZ creates a Windows desktop shortcut pointing to the portable file. Keep the file in a permanent folder. After moving or updating it, run the new file once to refresh the shortcut. Existing unrelated shortcuts are left alone.

This `.exe` can be copied to another Windows PC and launched there. Node.js is not required on the target PC when using the packaged launcher.

## Updating The App

In Settings, choose **Check for updates**, then **Update and restart** after finishing the game. BUZZ downloads the entire portable EXE, checks its size and SHA-256 against the latest stable GitHub Release, replaces the current file and restarts. The desktop shortcut keeps the same target and the filename stays unchanged. The in-app version is authoritative. Internet, a writable folder and the Windows .NET Framework are required for updates. The current game and player sessions end on restart.

To publish, bump the version, run `npm test` and `npm run package`, then attach `BUZZ-X.Y.Z-x64.exe` to stable release `vX.Y.Z` on Maxximilyan/BUZZ. The updater rejects missing digests and mismatched filenames. The package is unsigned and relies on the GitHub repository and HTTPS for authenticity.

## GitHub Workflow

First-time setup on a new PC:

```bash
git clone <repo-url>
cd BUZZ
npm install
npm run dev
```

Recommended commands after Git is installed:

```bash
git init
git add .
git commit -m "Initial BUZZ app"
git branch -M main
git remote add origin <repo-url>
git push -u origin main
```

Replace `<repo-url>` with your GitHub repository URL.

## Scripts

```bash
npm install
npm run dev
npm run build
npm run package
```

Run `npm test` with Node 22+ to build and exercise round transitions, reconnects, ranking and overlay updates with simulated players.

Run `npm run benchmark` to measure host WebSocket JSON bytes and overlay updates for 8, 32 and 64 players. It waits for each place before the next press to measure the cost of separate updates. It excludes the initial snapshot, WebSocket framing and network latency.

## Architecture

- Electron main process starts a local HTTP/WebSocket server.
- Server listens on `0.0.0.0:3000` so phones can connect via LAN IP.
- Static pages live in `public/`: Host, Player, Overlay.
- QR code points to `http://<LAN-IP>:3000/player`.
- WebSocket `/ws` syncs players, buzzes, reset round, reconnects, and overlay.
- Host controls and settings use 127.0.0.1 on the host computer. Use a trusted private LAN. Connections use HTTP without encryption.
- The host loads the full queue on connection, roster changes and resets. During play, the desktop app receives and appends only new places. The overlay stops receiving queue updates after the top three until reset.
- The server ranks received events in order. Deltas use a monotonic clock and include network delays. A phone shows its place only after server confirmation.
- App config, including global reset hotkey, is stored in Electron user data.

## Not Included Yet

- Auth
- Database
- Cloud backend
- Telegram
- Vercel
- Payments
- Accounts
- Game history
- macOS/Linux support
- Microsoft Store publishing
- Unattended background updates
