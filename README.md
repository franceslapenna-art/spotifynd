# spotifynd

Home of **Passalong**: paste a song link from Spotify or YouTube (or Apple Music or Deezer), play it,
and open it in the music app you use.

## Put it online, free, with GitHub Pages

1. Open this repository's **Settings**, then **Pages**.
2. Under **Source**, choose **Deploy from a branch**.
3. Choose the branch **main** and the folder **/docs**, then **Save**.

A minute or two later it is at https://franceslapenna-art.github.io/spotifynd/

## Full songs found for you

YouTube links play the full song. For other links the app plays a 30-second preview, and you can paste
a YouTube link to get the full song. With a free key it finds the video itself:

1. Go to https://console.cloud.google.com and create a project.
2. Open "APIs & Services", then "Library", search for "YouTube Data API v3" and press Enable.
3. Open "Credentials", then "Create credentials", then "API key". Restrict it to that one API.
4. In the app, open "Find full songs automatically" and paste the key.

The key stays in that browser. Never put it in this repository. YouTube limits how many searches a
free key can make each day; after that the app goes back to previews.

## Run it on a computer

Install [Node.js](https://nodejs.org) 20.12 or newer, run `node server.js` in this folder and open
http://localhost:3000.

## How it works

The app is the `docs` folder and runs entirely in the browser. Spotify gives a web page only a song's
title and cover, so the app finds the artist by comparing that cover with the ones on Apple Music and
Deezer, and asks if none match. For YouTube it reads the video's title and channel. It links straight
to the song on Apple Music and Deezer, and to a search on the others. Full songs play in YouTube's own
player; no audio is downloaded or copied. It handles single songs, not albums or playlists.

Tests: `npm test`

## Overlap

A planner for two people living between London and Chilliwack, BC. It is one page, `docs/overlap/index.html`,
and appears at https://franceslapenna-art.github.io/spotifynd/overlap/ once it is on `main`.

- **Sharing.** "Send it" makes a link that carries a copy of the plan, so it needs no setup. Each device
  then keeps its own copy. For automatic syncing, the same dialog walks one person through making a free
  Firebase Realtime Database, then gives a private link for the other. The link holds the database address
  and a random code; no names, code or address belong in this repository.
- **Fares** come from Kiwi.com's open search service (`mcp.kiwi.com`), one request per day and direction.
- **Music** plays in Passalong itself, embedded from the folder above with `?url=`.
- **Opening photos** (`us.bin`) are encrypted. The key travels only in the private link, so without it the page
  shows the drawn skyline instead.
- **Photos and tickets** are shrunk and kept in the browser's IndexedDB. With syncing on they also go to the
  database under the room's code plus `-files`. They are never in the "Send it" link.
- **Clocks.** BC stopped changing its clocks in March 2026, so the page treats Chilliwack as UTC-7 all year.
- The same file also runs as a Claude artifact, where it uses Claude's own storage and connectors.

## Slaygebra

Maths practice with a sense of humour, in `docs/slaygebra`. It appears at
https://franceslapenna-art.github.io/spotifynd/slaygebra/ once it is on `main`.

- A path of twelve levels (fractions, equations, geometry, pi; easy, medium, hard) and a finale. Three of
  five opens the next level; four of five on a locked one skips ahead. Points, a daily streak and ranks.
- `questions.js` makes the questions, the step-by-step explanations and the hints for common mistakes.
  `app.js` draws the pages and holds the praise words (`YAY`) and the "not yet" ones (`NOPE`).
- The product pictures are 3D renders made with Blender. The script that made them is `tools/render_slaygebra.py`.
- Progress is kept in the browser's localStorage. There are no accounts and nothing is sent anywhere.
