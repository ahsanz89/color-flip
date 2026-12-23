# Release checklist

The policy rows come from Hopsong's checklist, where they were checked against Google's pages on 22 December 2026; they were not re-checked for this game. Check again before submitting.

| Requirement | Status |
|---|---|
| Target Android 16 (API 36), required for new apps since 31 Aug 2026 ([source](https://support.google.com/googleplay/android-developer/answer/11926878)) | React Native 0.88 defaults to 36; confirm in the built bundle |
| Signed AAB | Production build, after the playtest |
| Icon 512×512, feature graphic 1024×500, screenshots ([source](https://support.google.com/googleplay/android-developer/answer/9866151)) | In `design/store`. Screenshots come from the real game code running in a browser; retake them on a phone |
| Families policy, because children are part of the audience ([source](https://support.google.com/googleplay/android-developer/answer/9893335)) | No ads, analytics or identifiers today. Any future ads must come from a Families self-certified SDK and must not be personalised |
| Privacy policy URL | https://ahsanz89.github.io/games-legal/weather-waddle.html (also linked in Settings) |
| Data safety | Draft below |
| Content rating, target age groups, ads declaration | Owner confirms in Play Console |
| Closed test: 12 testers for 14 days in a row, only for personal accounts created after 13 Nov 2023 ([source](https://support.google.com/googleplay/android-developer/answer/14151465)) | Depends on the account |
| Public release | Only with the owner's explicit approval |

**Data safety draft:** no data collected, no data shared. The app makes no network requests. Progress is saved only in app storage (Android's own backup may copy it to the player's Google account).

**Name:** see `docs/RESEARCH.md`; no trademark check has been made. The application ID is still `com.colorflip.game` and can never change after the first upload, so decide on it before then.

## Store listing draft
- **Title:** Weather Waddle: Duck Dress-Up
- **Short description:** One tap, dressed for anything! Help a duckling through rain, sun and snow.
- **Full description:**
  Puddle the duckling is off for a walk, and the weather can't make up its mind. Tap to change outfit: umbrella for rain, sun hat for sun, scarf for snow, kite for wind.
  The washing line shows what's coming, so you can plan ahead. Walk from rain straight into sun to make a rainbow. When a curtain offers two weathers, pick the outfit that sets one up.
  Stroll from Clover Meadow to Moonlit Lake, collect postcards and win over seven new feathered friends. There's a new walk every day, the same for everyone.
  For everyone: weather you can tell apart by shape and sound as well as colour, just-in-time bonuses and long streaks for quick fingers, and an Easy mode where the cocoa never runs out.
  No ads. No account. Plays offline.
- **Category:** Arcade

## Manual check on a phone
- [ ] A child of about 5 can finish the tutorial and a walk on Easy
- [ ] Outfit changes feel instant; play stays smooth for two minutes on a mid-range phone, also with "Fewer effects" off
- [ ] Each outfit's note is heard on fast double and triple taps
- [ ] The music loops without a gap; it stops while paused and in the background
- [ ] Sound, music and vibration switches each work
- [ ] Back button pauses, then leaves; switching apps pauses; Resume counts down
- [ ] "Two more cups" works once; buttons are not paid twice; leaving from Pause keeps what was earned
- [ ] Today's walk is the same on two phones; its bonus is paid once
- [ ] Best scores, friends, postcards, goals and settings survive closing the app
- [ ] Airplane mode; large text; TalkBack on menus; a colour-blind player can tell the weathers apart
