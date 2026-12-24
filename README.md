# Muscle Museum

A workout tracker for gym machines, made for a phone. Pick a machine, set the pounds, sets and reps, tap Add. It shows the calories burned, an estimate of the muscle gained, and which muscles you worked, by day, week, month and year.

**Open it: https://kyoojincho.github.io/muscle-museum/**

## Put it on your phone

**iPhone:** open the address in Safari, tap Share (if you don't see it, tap the three dots first), then Add to Home Screen. Leave Open as Web App on and tap Add. It needs iOS 16.2 or later.

**Android:** open the address in Chrome and tap Add it, or choose Add to Home screen in the menu.

After the first visit it also works without a connection. A short guide opens the first time; later it is in Settings, How to use.

## Your log stays with you

There is no account and no server. What you log is kept on your phone, in the app's own storage, and is never sent anywhere. That also means nobody can bring it back for you, so save a backup now and then: Settings, Back up. Restore, on the same screen, puts it back or moves it to a new phone.

## Changing it

The files at the top are what people open. They are built from `src/`, so change things there and build again:

```
python3 src/build.py --date 2026-12-23 --site https://kyoojincho.github.io/muscle-museum/
```

| File in `src/` | What it holds |
| --- | --- |
| `page.html` | the page and its styles |
| `model.js` | the machines, their muscles, and the sums |
| `colours.js` | the colour themes |
| `app.js` | what the app does |
| `store.web.js`, `web.js`, `sw.js` | saving on the phone, the Home Screen, working without a connection |
| `store.claude.js` | saving in a Claude account, for the version that runs inside Claude |
| `figures.json`, `crops.json` | the muscle drawings |
| `guide.js` | takes the pictures in `guide/`, for How to use |
| `logo/`, `icon.png`, `icon-round.png` | the logo: a 3D scene, its colours, and the script that makes every size in `icons/` |

`python3 src/build.py --claude file.html` builds the version for Claude from the same sources.

The pictures in the guide are taken from the app itself, with made-up workouts. When the look of the app changes, build it, run `node src/guide.js`, and build it again.

The checks need [Node](https://nodejs.org) and [Playwright](https://playwright.dev):

```
node tests/model.test.js      # the sums
node tests/colours.test.js    # every colour theme can be read
node tests/app.test.js        # using the app
node tests/web.test.js        # saving, backups, no connection, new versions
```

People who have the app get a new version by themselves: the phone fetches it when the app is opened and shows it the next time. The logo is the exception: an iPhone keeps the one from the day the app was added, until it is added again.

## Credits

- Muscle drawings adapted from [MuscleMap](https://github.com/Jsplice/MuscleMap), MIT licence, in `src/musclemap-licence.txt`.
- The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License, in `fonts/OFL.txt`.

The calories and muscle gain are estimates, not measurements. The app explains the sums under Settings, How the numbers are worked out.
