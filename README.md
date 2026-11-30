# On Air - a nerdy radio DJ for your Spotify

You pick the music. As a song ends, a DJ talks over the outro: who made it, where, and the story behind it. The music ducks under the voice, and the talk ends before the next song starts. Flip the cover for the credits.

<!-- ![On Air](public/demo.gif) -->

## How it works

- research: Perplexity finds the credits and the story behind each track
- voice: ElevenLabs v4 reads it, and its character timestamps sync the captions over the cover
- timing: the commentary is prepared near the end of each song, then mixed over the outro, like on the radio
- five DJ voices and a choice of languages, in the settings

Built with Next.js.

## Run it

```sh
npm install
npm run dev
```

Open http://127.0.0.1:3000 with these keys in `.env`:

```
SPOTIFY_CLIENT_ID=
PERPLEXITY_API_KEY=
ELEVENLABS_API_KEY=
```

Add `http://127.0.0.1:3000/callback` as a redirect URI in your Spotify app. The app needs Spotify Premium, and while it's in Spotify's Development Mode, only users added to the app can sign in.
