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
- Songs play their music version by default, the kind YouTube Music plays. When a song also has a video, the **Song / Video** switch above the player changes between them and stays at the same moment. The choice is saved in the browser. When the other version is too short for that moment, it starts from the beginning.
- The clock always follows the music versions. A video of another length plays to its end, so the station can move away from the live position, and **Back to live** returns to it.
- The switch sits above the player and not on it, because [YouTube's rules](https://developers.google.com/youtube/terms/required-minimum-functionality) do not allow anything to cover its player or its title.
- Back and Next move between stations and wrap around the dial. Pause stops the sound, and Play returns to whatever is on at that moment.
- The last station, the volume and the choice between song and video are saved in the browser.

## Listening statistics

**Show statistics** swaps the station list for your five most listened songs, stations and artists, and your total listening time.

- Only time when the player is really playing counts. The order follows that time, so a long song can pass a short one that played more often.
- A song and its video count as one song, also when more than one station plays it. The talk stations count as stations only.
- The statistics stay in this browser, under `gta-6-radio-statistics` in its local storage, and are never sent anywhere. Another browser or port starts its own. Clearing the site data in the browser erases them.

## Add songs to a YouTube playlist

**Add to playlist** saves the current song to your own YouTube playlist. The radio works without it. Everyone who runs the radio sets this up once, with their own Google client ID and playlist:

1. Open [Google's Personal mode page](https://console.cloud.google.com/auth/overview/personal) with the Google account that owns the playlist. Only that account will be able to sign in.
2. Create a project and choose **Web application**. Add `http://localhost` and `http://localhost:2026` as authorized JavaScript origins. If the page does not ask for them, add them later on the [Clients page](https://console.cloud.google.com/auth/clients).
3. Turn on the [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) for the same project.
4. Copy `public/playlist-config.example.json` to `public/playlist-config.json` and fill it in:
   - `clientId`: the client ID, which ends in `.apps.googleusercontent.com`.
   - `playlistId`: the part after `list=` in the playlist's link.
5. Reload the page.

Git ignores `public/playlist-config.json`, so your values stay on your computer. The client secret is not needed, so never put it in this project.

Good to know:

- Google opens a window to sign in. The sign-in stays only in the page's memory, so it ends when the page is closed or reloaded, or when Google's access expires.
- Google has no permission for a single playlist, so its window asks to manage the whole YouTube account. The radio only reads and adds to the playlist above. Access can be removed at https://myaccount.google.com/permissions.
- The version that is playing is the one added. A song is not added again when either of its versions is already in the playlist.
- Each new song costs 51 of the 10,000 free daily units, or 52 when it has two versions, which is about 192 songs a day.

## Stations and songs

`public/stations.js` holds 24 stations. The numbers follow the order of the in-game radio wheel, with the two unlockable ones, The Vault Radio and The Sniper of La Perle, at the end.

- Song lists come from [VICE](https://www.vice.com/en/article/gta-6-radio-songs-list/), which copied them from the game credits, compared with [GTABase](https://www.gtabase.com/gta-6/radio-stations/) and [a third list on Substack](https://musicexp.substack.com/p/a-complete-list-of-every-track-in).
- Most video ids come from GTABase. Most music versions were found in playlists that fans made for each station. Lengths were read from YouTube.
- The order of the songs is a fixed shuffle, because no source publishes the order used in the game.
- Vice City Rap Radio also carries the Bodega the DJ and DJ Stevie J shows, one after the other.
- The Wipe and WKTT are talk stations. Each one is a single recording uploaded by a fan.

Known gaps, checked on 2026-12-28:

- Not found on YouTube, so left out: "Blowin' Smoke" by BADBADNOTGOOD and Randy Brecker (Leonida Jazz Radio) and the Louie Vega edit of "Love From The Sun" by Elements Of Life (Worldwide FM).
- Only an instrumental was found: "I'm A Monster" by ATL Jacob and "OFF MY CHEST" by Stevie J.
- A different version plays: "FTH" instead of its PAWSA remix, and "Moral Tem Hora" without the Ray Mang edit.
- Only a video was found so far, so it plays by default and has no switch: "La Pari", "Lean On", "Disparate Youth", "Where The Party At", "One Night/All Night", "Across That Fine Line", "Do It", "North American Scum", "What Love Is", "Time Machine", "I WANNA BE YOUR SLAVE", "Yoppa Ratta", "Rock N Roll", "WHATCHU KNOW ABOUT ME", "Cyclone", "Miss Me Blind", "Love On Your Side", "Heartbeat" and "Jessica".
- Some songs that were never released play from fan uploads, which YouTube may remove.
- Five Real Dimez songs play on Vice City Rap Radio, where only GTABase lists them.
- The eight Liquid City songs of Honey FM, "Pax" and "Politik" by DWNPLY, and the original "Cooties" by Real Dimez are not included.

To change a song, edit its line: YouTube video id, length in whole seconds, title and artist. `video` is optional and holds the id and length of its video.
