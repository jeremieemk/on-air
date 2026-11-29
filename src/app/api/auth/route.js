import { NextResponse } from 'next/server';

const redirect_uri = process.env.NODE_ENV === "production"
  ? "https://spotify-liner-notes.vercel.app/callback"
  : "http://127.0.0.1:3000/callback";

export async function GET(request) {
  const client_id = process.env.SPOTIFY_CLIENT_ID;
  const code_challenge = request.nextUrl.searchParams.get("code_challenge");

  // Without a challenge, just return the config the callback needs to exchange the code
  if (!code_challenge) {
    return NextResponse.json({ clientId: client_id, redirectUri: redirect_uri });
  }

  const scope = [
    "user-read-playback-state", "user-modify-playback-state"
  ].join(" ");

  const params = new URLSearchParams({
    client_id,
    response_type: 'code',
    redirect_uri,
    scope,
    code_challenge_method: 'S256',
    code_challenge,
    show_dialog: 'true'
  });

  const authUrl = `https://accounts.spotify.com/authorize?${params.toString()}`;

  // Return the URL instead of redirecting directly
  return NextResponse.json({ authUrl });
}
