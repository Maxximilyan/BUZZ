# BUZZ

BUZZ is a local Windows buzzer app for quiz games.

The host runs the app on a Windows PC. Players connect from phones on the same LAN/Wi-Fi network, enter their names, and press BUZZ. The host sees the exact buzz order, and the transparent overlay shows the top 3 with timing.

## Features

- 12 [first-place sounds](SOUNDS.md) with local previews and offline playback.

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

## SImulator team buttons (experimental)

This mode targets the [SImulator 3.5.0 WebNew hub](https://github.com/VladimirKhil/SI/tree/simulator-v3.5.0/src/SImulator/SImulator/Implementation/ButtonManagers/WebNew) on the same Windows PC. It does not read or change scores.

1. In SImulator, create at least one free player seat per team. Empty seats are fine. Enable **Кнопки → Веб-доступ** and **Показывать рамку в момент, когда можно нажимать на кнопку**. Start the web server. Leave the seats free and note the port.
2. Before opening a question, click **СИмулятор** in BUZZ, enter that port and connect. BUZZ uses existing names and skips blank seats. When all seats are unnamed it registers two teams (one if only one seat exists). To override, enter one team name per line before connecting. New names replace the names of free slots. Players scan the BUZZ QR code, enter their nicknames and choose a team. Multiple phones may select the same team.
3. Each SImulator `TRY` starts a fresh race. BUZZ counts the first arrival from each team and forwards only the leading team's press. Other teams can still register their order until the signal closes. `ORAL_ANSWER` confirms the winner and triggers the sound. If confirmation is missing, the arrival order alone does not mean SImulator accepted the team.
4. The overlay shows the first three teams with their fastest member. Phones show the first two teams. Network delay affects the order. A new opening after a wrong answer starts a fresh race without forwarding the previous runner-up. SImulator handles eligibility.
5. The connection status appears in place of reset. F9 does not reset a synchronized race. Reconnect manually after a disconnect, or switch back to standalone mode. Test a practice question before playing.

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
BUZZ-0.6.1-x64.exe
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

## Architecture

- Electron main process starts a local HTTP/WebSocket server.
- Server listens on `0.0.0.0:3000` so phones can connect via LAN IP.
- Static pages live in `public/`: Host, Player, Overlay.
- QR code points to `http://<LAN-IP>:3000/player`.
- WebSocket `/ws` syncs players, buzzes, reset round, reconnects, and overlay.
- Host controls and settings use 127.0.0.1 on the host computer. Use a trusted private LAN. Connections use HTTP without encryption.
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
