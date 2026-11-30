# On Air - a nerdy radio DJ for your Spotify

As a song ends, a voice tells you about it: who made it, where, and the story behind it. 
Flip the cover for the credits.

Built with Next.js, Perplexity (research) and ElevenLabs (voice).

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
