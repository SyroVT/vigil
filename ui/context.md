# ui: everything you see

Plain HTML, CSS and JavaScript with no framework and no build step. Each screen is a page with its own script, and the pages share the helper files below through `<script>` tags.

## Screens

| Screen | Files |
| --- | --- |
| Desktop and where widgets sit | `desktop.html`, `desktop.css`, `desktop.js` |
| Dock | `dock.html` (its styles are inside), `dock.js`, `pet.js` for the crow |
| Top bar | `island.html`, `island.css`, `island.js` |
| Start menu | `start.html` (its styles are inside), `start.js` |
| Settings and card editor | `studio.html`, `studio.css`, `studio.js` |

## Shared by the screens

| File | What it holds |
| --- | --- |
| `shared.js`, `shared.css` | `h()` to build elements, `run()` to ask `main.js` for something, start-up, app icons, the ink and eyes |
| `scenes.js` | Every look and place: colours, and how the painted ones are drawn |
| `card.js` | Your card: nameplates, picture decorations, frames |
| `widgets.js` | Every widget, in the `WIDGETS` list |
| `sound.js` | The sound wave styles |
| `board.js` | The mood board |
| `icons.js` | Lucide icons |

## What to read for each job

| Job | Read |
| --- | --- |
| Add or change a widget | `widgets.js` |
| Dragging, snapping, arranging widgets | `desktop.js` |
| Add a look or change its colours | `scenes.js`, `dress()` in `shared.js` |
| Nameplates, decorations, frames | `card.js`, then the card page in `studio.js` |
| A settings page | `studio.js`: `NAV` lists the pages |
| A page in the top bar | `island.js`: `TABS` and `PAGES` |
| Dock icons, hiding, hover | `dock.js`, styles in `dock.html` |
| Search in Start | `start.js` |

## Skip

- `icons.js`, unless you need an icon. Search it by name
- The other screens' files when the job names one screen

## Keep in mind

- Settings are in `st.cfg`. What is happening right now (music, calls, messages) is also on `st`.
- A new script file has to be added to each `.html` page that uses it.
- Each page has a content security policy at the top. A new web address for pictures has to be allowed there.
