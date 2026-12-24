# spotifynd

Home of **Passalong**, a small web app.

Paste a Spotify song link and listen without Spotify.

## Run it

Install [Node.js](https://nodejs.org) 20.12 or newer, then in this folder:

    node server.js

Open http://localhost:3000. There is nothing else to install.

## Get full songs automatically (free YouTube key)

Without a key the app plays a 30-second preview, and you can paste a YouTube link to get the
full song. With a key it finds the YouTube video itself.

1. Go to https://console.cloud.google.com and create a project.
2. Open "APIs & Services", then "Library", search for "YouTube Data API v3" and press Enable.
3. Open "Credentials", then "Create credentials", then "API key". Restrict it to that one API.
4. In this folder, make a file named `.env` containing:

       YOUTUBE_API_KEY=your-key-here

5. Start the app again.

YouTube limits how many searches a free key can make each day. The app remembers answers for a day,
and falls back to previews when the limit is reached. Keep `.env` private.

## How it finds a song

It reads the song's name from its public Spotify page, then looks for the same title, artist and
length on Apple Music and Deezer, and on YouTube if there is a key. Other services get a search link.
Full songs play in YouTube's own player. No audio is downloaded or copied.

It handles single songs, not albums or playlists.

## Put it online

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/franceslapenna-art/spotifynd)

Tap the button, sign in with GitHub and confirm; `render.yaml` fills in the rest. For full songs found
automatically, add `YOUTUBE_API_KEY` under Environment in Render afterwards.

Any other host that runs Node works too: start command `node server.js`, no build step.
Once it is online, links from "Copy a link anyone can play" work for friends.

Tests: `npm test`
