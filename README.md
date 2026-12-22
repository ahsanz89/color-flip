# Weather Waddle

Dress a duckling for the weather. Puddle waddles through curtains of rain, sun, snow and wind; each tap moves one outfit along the pegs: umbrella, sun hat, scarf, kite, and round again. For all ages, offline, with no ads or account.

Game 2 of 20; the original brief calls it "Color Flip". Built with React Native (Expo SDK 58) and TypeScript.

## What makes it different
- **You match by meaning.** Every weather has its own face, outline and movement as well as its colour, and every outfit has its own note.
- **You can plan.** A washing line shows the next four curtains. Some offer two weathers ("snow or rain") and either outfit works, but going from rain straight into sun makes a rainbow, so the choice matters.
- **Mist hides, the forecast tells.** Later, mist covers some curtains until they are close. The washing line still shows them.
- **Kind.** A mix-up costs a cup of cocoa, the duckling then dresses itself, and twelve right in a row pours a cup back. Easy mode cannot be lost.
- **Always fair.** Every gap leaves at least 0.5 s plus 0.17 s for each tap it could need (Easy: 1 s plus 0.3 s). A tap up to 0.15 s late still counts.

## Rules in short
| | |
|---|---|
| Dressed right | 10 points, 1 button |
| Changed in the last 0.35 s | +10 |
| Rain, then sun | +50 and 5 buttons |
| Streak | ×1 to ×5, one step for every 6 in a row |
| Three mix-ups without a refill | The walk ends; one second chance with two cups |
| Every 20 curtains | A new place, five in all, and a postcard the first time |

"Today" is one seeded walk per calendar date, the same for everyone, with its own best score and 25 extra buttons a day.

## Run it
```bash
npm install
npm run check          # types, lint and tests
npx expo run:android   # needs Android Studio, or use a development build
```

## Structure
- `src/engine` – pure rules: `config` (tuning and weather patterns), `game`, `meta` (goals, friends, daily walk, payouts), `rng`
- `src/game` – `GameView` draws and runs the game on the UI thread; `Hud` has the washing line and pegs
- `src/ui/Art.tsx`, `src/ui/Backdrop.tsx` – every drawing, in code
- `src/app` – screens (Expo Router); `src/audio`, `src/state`, `src/storage` – sound, app state, saving
- `scripts` – generate every sound, the tune and the icons in the project

Engine functions are worklets: helpers must be defined above the functions that call them.

**Adding a pattern:** add a phrase to `PHRASES` in `config.ts`. The fairness tests walk hundreds of seeds and fail if any gap is too short.

## Android release
```bash
npx eas-cli@latest build -p android --profile preview      # APK to install and try
npx eas-cli@latest build -p android --profile production   # signed AAB for Google Play
```
EAS keeps the signing key; never commit a keystore. See `docs/RELEASE.md`.

## Licences
Art, tune and sounds are original to this project. Fonts: Chewy (Apache License 2.0) and Figtree (SIL Open Font License).
