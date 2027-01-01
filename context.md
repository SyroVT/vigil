# Vigil: where things are

An Electron app for Windows that replaces the desktop, taskbar and Start menu. `README.md` says what it does and how to build it. Read this file first, then open only what the job needs.

## What's here

| Path | What it is |
| --- | --- |
| `main.js` | Windows, settings file, tray, shortcuts, music, messages, calls, timers, and the list of everything the screens can ask for |
| `preload.js` | The small bridge that gives the screens `api` |
| `ui/` | Everything you see. Has its own `context.md` |
| `lib/` | Plain logic, Discord, web lookups, demo data. Has its own `context.md` |
| `native/` | The C# helper that talks to Windows. Has its own `context.md` |
| `test/` | `logic.test.js` and `discord.test.js`, both run with `npm test` |
| `build/` | `package.js` makes the app and installer, `setup.nsi` is the installer, `bridge.sh` compiles the helper |
| `assets/` | Pictures for the four inked looks (`art/`), fonts, logo and icons |
| `docs/` | Screenshots used by the README |
| `licenses/`, `THIRD-PARTY.md` | Credits. Update both when adding a font or library |

## What to read for each job

| Job | Read |
| --- | --- |
| Change how something looks | `ui/context.md` |
| Add a setting | `main.js` ("What Vigil remembers"), then `ui/studio.js` |
| Add an action a screen can ask for | `main.js` ("Everything the screens can ask for") |
| Change window size, place or layering | `main.js` ("Windows"), then `native/context.md` |
| Messages, calls | `main.js` ("Messages and calls"), `lib/logic.js` |
| Discord calls | `lib/discord.js`, `test/discord.test.js` |
| Weather, song words | `lib/web.js` |
| Anything Windows itself has to do | `native/context.md` |
| Installer, packaging | `build/package.js`, `build/setup.nsi` |
| Try it without Windows | `npm run demo`, data in `lib/demo.js` |

`main.js` is split by comments that start with `// ----`. Search for the names in quotes above instead of reading it all.

## Skip

- `node_modules/`, `dist/`, `package-lock.json`
- `native/VigilBridge.exe`: compiled from `native/Bridge.cs`
- `assets/` and `docs/` pictures, unless the job is about a picture
- `ui/icons.js`: long lines of icon drawings. Search it for an icon's name

## Keep in mind

- `personal.json` is private and ignored by git. Never commit it.
- Text from messages must go through `h()` in `ui/shared.js`, so it can't run as code.
- After changing `native/Bridge.cs`, run `npm run bridge` and commit the new `.exe` with it.
