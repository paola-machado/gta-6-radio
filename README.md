<div align="center">

<img src="public/logo.png" alt="GTA VI logo" width="140">

# GTA 6 radio

**24 stations that never stop. Tune in and catch whatever is on.**

</div>

![The radio tuned to Flash FM: song details and controls on the left, the YouTube player on the right, switched off, and the 24 stations below, each with the song it is playing now](docs/radio.webp)

Every station plays on a loop by the clock, like in the game. Leave one, come back later, and it has moved on without you.

- **Live stations:** see what all 24 are playing before you switch.
- **Song or video:** hear the music version, or watch the video when there is one.
- **Add to playlist:** save the current song to your own YouTube playlist.
- **Statistics:** see your most played songs, stations and artists. They never leave your browser.

![The statistics panel with example data: top five songs, stations and artists, each with its listening time](docs/statistics.webp)

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer and an internet connection.

```
git clone https://github.com/paola-machado/gta-6-radio.git
cd gta-6-radio
npm install
npm start
```

Open http://localhost:2026. To use another port, run `npm start -- -p 3000`.

`npm start` builds the radio first. While you change the code, use `npm run dev` instead, which updates the page as you save.

## Set up "Add to playlist"

This is optional. You do it once, with your own Google account and playlist.

1. Open [Google's Personal mode page](https://console.cloud.google.com/auth/overview/personal) with the account that owns the playlist. Only that account will be able to sign in.
2. Create a project and choose **Web application**. Add `http://localhost` and `http://localhost:2026` as authorized JavaScript origins. If the page does not ask for them, add them on the [Clients page](https://console.cloud.google.com/auth/clients).
3. Turn on the [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) for the same project.
4. Copy `public/playlist-config.example.json` to `public/playlist-config.json` and fill it in:
   - `clientId`: your client ID, which ends in `.apps.googleusercontent.com`.
   - `playlistId`: the part after `list=` in your playlist's link.
5. Stop the radio and start it again.

Git ignores `public/playlist-config.json`, so your values stay on your computer. Never put the client secret in this project; it is not needed.

Google's window asks to manage your whole YouTube account, because it has no permission for a single playlist. The radio only reads and adds to the playlist you chose. You can [remove its access](https://myaccount.google.com/permissions) at any time.

## Change the songs

Stations and songs are in `lib/stations.ts`. Each song has a YouTube video id, its length in seconds, a title and an artist. Run `npm test` after a change.

## How it is built

[Next.js](https://nextjs.org), React, TypeScript and [Sass](https://sass-lang.com).

- `app`: the page.
- `components`: the parts of the radio.
- `design-system`: colors, type, spacing and reusable pieces such as buttons and sliders. Styles take their values from here.
- `lib`: what the radio does, without the interface.

## Credits

A personal fan project, not affiliated with Rockstar Games. Music plays through the official YouTube player. Song lists come from [VICE](https://www.vice.com/en/article/gta-6-radio-songs-list/), [GTABase](https://www.gtabase.com/gta-6/radio-stations/) and [musicexp](https://musicexp.substack.com/p/a-complete-list-of-every-track-in). A few songs are missing or play in another version, because YouTube does not have the original.

## License

The code is under the [MIT License](LICENSE). The license does not cover the VI logo, the palm artwork or the game's names, which belong to Rockstar Games, or the music, which belongs to its owners.
