# GTA 6 radio

The sister of Cyberpunk radio: every station plays on a loop all the time, so tuning in drops you into whatever is on at that moment. A personal fan project, not affiliated with Rockstar Games.

## Run

Needs Node.js 22 or newer. There is nothing to install.

```
npm start
```

Open http://localhost:2026. To use another port, set the `PORT` environment variable.

```
npm test
```

## How it works

- Each song is its own YouTube video, played in the official YouTube player. An internet connection is needed.
- The player comes from `www.youtube.com`, so it can use the YouTube account signed in to the same browser. If the browser blocks third-party cookies, YouTube treats you as signed out and may show ads.
- `public/schedule.js` works out what is on from the computer's clock and the length of each song. Nothing is stored or synchronized.
- `public/app.js` checks the player against that schedule every second, starts the next song when its time comes, and moves the player back to the live position when it is more than 5 seconds away.
- Moving the song position shifts the clock of the tuned station, so it carries on from there. **Back to live** or another station removes the shift.
- Back and Next move between stations and wrap around the dial. Pause stops the sound, and Play returns to whatever is on at that moment.
- The last station and the volume are saved in the browser.

## Add songs to a YouTube playlist

**Add to playlist** saves the current song to one YouTube playlist. Fill in `public/playlist-config.js` first:

- `clientId`: a Google client ID of the type "Web application", from a project with the YouTube Data API turned on. Its authorized JavaScript origins must be `http://localhost` and `http://localhost:2026`. The client ID is public. The client secret is not needed, so never put it in this project.
- `playlistId`: the part after `list=` in the playlist's link.

Good to know:

- Google opens a window to sign in. The sign-in stays only in the page's memory, so it ends when the page is closed or reloaded, or when Google's access expires.
- Google has no permission for a single playlist, so its window asks to manage the whole YouTube account. The radio only reads and adds to the playlist above. Access can be removed at https://myaccount.google.com/permissions.
- A song that is already in the playlist is not added again. Each new song costs 51 of the 10,000 free daily units, which is about 196 songs a day.

## Stations and songs

`public/stations.js` holds 24 stations. The numbers follow the order of the in-game radio wheel, with the two unlockable ones, The Vault Radio and The Sniper of La Perle, at the end.

- Song lists come from [VICE](https://www.vice.com/en/article/gta-6-radio-songs-list/), which copied them from the game credits, compared with [GTABase](https://www.gtabase.com/gta-6/radio-stations/) and [a third list on Substack](https://musicexp.substack.com/p/a-complete-list-of-every-track-in).
- Most video ids come from GTABase. Lengths were read from the YouTube player.
- The order of the songs is a fixed shuffle, because no source publishes the order used in the game.
- Vice City Rap Radio also carries the Bodega the DJ and DJ Stevie J shows, one after the other.
- The Wipe and WKTT are talk stations. Each one is a single recording uploaded by a fan.

Known gaps, checked on 2026-12-28:

- Not found on YouTube, so left out: "Blowin' Smoke" by BADBADNOTGOOD and Randy Brecker (Leonida Jazz Radio) and the Louie Vega edit of "Love From The Sun" by Elements Of Life (Worldwide FM).
- Only an instrumental was found: "I'm A Monster" by ATL Jacob and "OFF MY CHEST" by Stevie J.
- A different version plays: "FTH" instead of its PAWSA remix, and "Moral Tem Hora" without the Ray Mang edit.
- Some songs that were never released play from fan uploads, which YouTube may remove.
- Five Real Dimez songs play on Vice City Rap Radio, where only GTABase lists them.
- The eight Liquid City songs of Honey FM, "Pax" and "Politik" by DWNPLY, and the original "Cooties" by Real Dimez are not included.

To change a song, edit its line: YouTube video id, length in whole seconds, title and artist.
