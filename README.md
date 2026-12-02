# Color Flip
One-touch colour-matching reflex arcade. React Native (Expo, TypeScript), offline, no backend.
Tap to cycle your orb's colour; the part of each sliding bar under the orb must match. Colour shapes (● ■ ▲ ◆) make it colour-blind friendly.

    npm install && npm test && npx tsc --noEmit && npx expo start --android

Fairness rules (tested): every row contains all 4 colours; >=1.15s between rows; rows stop sliding 140 units before contact; a bot that follows the rules survives 120s.
Daily challenge uses a UTC-date seed. `design/` holds icons and Play Store assets.

Release checklist: EAS AAB build, verify current Play policies/target API, privacy policy + Data safety, replace stylised screenshots with device captures, internal testing first.
