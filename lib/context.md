# lib: the parts without a screen

Small modules that `main.js` loads.

| File | What it does |
| --- | --- |
| `logic.js` | Plain rules with no Electron and no Windows: messages, calls, dock grouping, schedules, streaks, moon, song words |
| `discord.js` | Talks to the Discord app on this PC over its local pipe. Voice only |
| `web.js` | Weather (Open-Meteo) and synced words (LRCLIB). No keys |
| `bridge.js` | Starts the Windows helper and speaks to it, one JSON object per line |
| `demo.js` | Made-up data for `npm run demo` and for machines that aren't Windows |

## What to read for each job

| Job | Read |
| --- | --- |
| What counts as a call, a message or a friend request | `logic.js`, `../test/logic.test.js` |
| How windows are grouped on the dock | `dockItems` in `logic.js` |
| Discord sign-in, who is talking, mute, leave | `discord.js`, `../test/discord.test.js` |
| Weather or song words are wrong | `web.js`, `parseLrc` in `logic.js` |
| The helper doesn't start or answer | `bridge.js`, then `../native/context.md` |
| Show something new in the demo | `demo.js` |

## Skip

- `demo.js`, unless the job is about the demo or screenshots. Nothing in it is real

## Keep in mind

- New rules go in `logic.js` with a test, so they can be checked on any computer.
- Run `npm test` after a change here.
- Discord sign-in details are saved by `main.js`, encrypted by Windows. Keep them out of logs and demo data.
