# native: the Windows helper

`Bridge.cs` is one C# program that does what Electron can't. Vigil starts it and they exchange one JSON object per line. It runs on the .NET Framework that comes with Windows 10 and 11.

| File | What it is |
| --- | --- |
| `Bridge.cs` | All of the source |
| `VigilBridge.exe` | The compiled helper that ships with Vigil |
| `VigilBridge.exe.config` | Written by the build script |

## What to read for each job

`Bridge.cs` is about 800 lines. Search for the class and read only that.

| Job | Class in `Bridge.cs` |
| --- | --- |
| Commands, windows in front, full-screen games, microphone use, open windows, clipboard, taskbar | `Program` |
| The Windows key | `WinKey` |
| Music | `Media` |
| Messages from Windows notifications | `Notifications` |
| Pressing answer, mute or leave in another app | `Buttons` |
| App icons | `Icons` |
| Screen brightness | `Bright` |
| The sound wave | `Ear` |
| Volume for each app | `Audio` |
| Windows functions and interfaces | `Native` |

`../lib/bridge.js` is the other end of the conversation, and `../main.js` decides what to do with what arrives.

## Skip

- `VigilBridge.exe`, and `VigilBridge.exe.config`
- `Native`, unless you are adding a Windows function

## Keep in mind

- Build with `npm run bridge` (needs Mono's `mcs`) and commit the new `.exe` together with the source.
- When Vigil closes for any reason, the helper puts the taskbar and screen colours back. Keep that working.
- Sound is measured and thrown away, never recorded.
- There are no tests for this folder. Changes need trying on a real Windows PC.
