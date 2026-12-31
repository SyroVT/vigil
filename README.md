<img src="docs/logo.png" width="96" alt="Vigil logo: an eye cut by a V">

# Vigil

A dark front page for Windows 10 and 11. It replaces the desktop, the taskbar and the Start menu with its own, and puts everything back the moment it closes.

![Vigil with the Omen look](docs/omen.jpg)
![Vigil with the Ash look and a Discord call open](docs/ash.jpg)
![The card editor](docs/card.jpg)

*Screenshots use the built-in demo. The people, songs and messages are made up.*

**Early days.** This is the first version. It has been run on one Windows 11 PC so far. A lighter Rust version is being looked at.

## What it does

- **Desktop:** four inked looks and ten calmer places, or your own picture or video. Widgets for Discord, Claude, music, clock, weather, habits, tasks, notes, countdown, water, moon, photos and PC health, each with an on/off switch.
- **Your card:** a profile card you can dress up: profile picture (pick, paste or drop one, then zoom and position it), name style, theme colours, banner, picture decoration, nameplate, frame and a drifting effect.
- **Sound wave:** follows whatever your speakers are playing, along any edge of the screen or as a widget, in seven styles. The sound is measured and thrown away, never recorded.
- **Top bar:** move the mouse to the top of the screen for music with synced words, messages, calls, a volume for every app, a focus timer, tasks, the last 24 things you copied, a shelf for files, and screen recording.
- **Dock and Start:** your taskbar pins, open windows, real app icons, and a Start menu on the Windows key.
- **Calls:** who is in your Discord call and who is talking, with mute, deafen and leave. WhatsApp calls can be muted, answered and left.
- **A crow** who lives on the dock.
- **Games first:** everything hides, stops drawing and lets go of the keyboard while a game is full screen.

## Build it

    npm install
    npm start            # on Windows
    npm run demo         # anywhere, with made-up data
    npm test
    npm run bridge       # rebuild the native helper, needs Mono's mcs
    npm run package      # build dist/Vigil-Setup.exe, needs makensis, unzip and curl

The installer is not code-signed, so Windows SmartScreen warns about it the first time.

Shortcuts: the Windows key or Ctrl Alt Space opens Start, Ctrl Alt S opens settings, Ctrl Alt D swaps to the plain Windows desktop and back.

## Updates

Settings, Updates shows when a new version is out. Press Update and Vigil fetches only the files that changed, checks each one, swaps them in and opens again. It only needs the whole installer when a version brings a newer Electron.

Merging to `main` makes the release: `.github/workflows/release.yml` runs the tests, picks the next version, builds the installer and publishes it. The version in `package.json` is used if it has not been released yet, otherwise the last number goes up by one. To start a bigger version, such as 1.6.0, change it in `package.json`. Anything new that has to be on the PC must be under a folder or file listed in `ships` there.

## Connecting things

- **WhatsApp, Discord and Telegram messages** come from Windows notifications. Leave notifications on in each app. Turn on Do not disturb in Windows if you don't want to see both copies.
- **Music** follows Spotify and other players through Windows. No sign-in.
- **Discord call details** need your own free Discord application, because Discord only allows this for an app's owner and testers. Settings, Messages and calls walks through it. The secret is encrypted by Windows and stays on your PC.
- **Claude schedules** are read from `Downloads/Vigil/claude-tasks.json`:

      { "tasks": [ { "name": "Morning brief", "cron": "CRON_TZ=Europe/London 0 7 * * *" }, { "name": "One time", "at": "2027-02-01T09:00:00Z" } ] }

## What leaves your PC

The song title goes to LRCLIB for its words, your chosen city goes to Open-Meteo for the weather, and Discord sign-in goes to Discord. Vigil asks GitHub for the newest version every six hours, which can be switched off under Updates. Vigil sends nothing else anywhere. Messages and copied text are kept in memory only.

## How it fits together

| Part | Job |
| --- | --- |
| `main.js` | windows and state |
| `native/Bridge.cs` | talks to Windows: music, notifications, volume, windows, icons, the Windows key, the taskbar |
| `lib/discord.js` | talks to the Discord app over its local pipe |
| `lib/logic.js` | the rules, with tests |
| `ui/` | everything you see |

To start with your own settings, copy `personal.example.json` to `personal.json`. It is ignored by git.

MIT licence. Credits are in [THIRD-PARTY.md](THIRD-PARTY.md).
