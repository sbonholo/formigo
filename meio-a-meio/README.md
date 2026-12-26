# Not Fair! Sibling Split / Meio a Meio: Briga de Irmaos

One-swipe game: cut food exactly in half for two siblings. Publisher Arborium App LLC. App ID `com.arborium.meioameio`.

- `www/index.html` is the whole game (one file, fonts inside, no network calls). Same file as https://www.arborium.app/meioameio/ (repo `sbonholo/arborium-app`, folder `meioameio/`).
- Daily foods come from the day number. Never change `POOL`, `CEIA` or the order of `F` for days already played, or web and app will show different challenges. Add new foods at the end.
- The holiday menu (`CEIA`) runs every year from 23 Dec to 1 Jan (`ceiaDay`).
- Builds: workflows "Meio a Meio iOS / Android / listing". Texts and images in `fastlane/`; screenshots with `python3 tools/shots.py`.
- Store answers: free, no ads, no purchases, no data collected, general audience (13+ on Google, not Kids), no violence, not published in mainland China.
