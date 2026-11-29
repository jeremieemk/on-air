// Spotify login config. The PKCE flow itself runs in the browser (see lib/spotify-auth.ts).

const redirectUri =
  process.env.NODE_ENV === "production"
    ? "https://spotify-liner-notes.vercel.app/callback"
    : "http://127.0.0.1:3000/callback";

export async function GET() {
  return Response.json({ clientId: process.env.SPOTIFY_CLIENT_ID, redirectUri });
}
