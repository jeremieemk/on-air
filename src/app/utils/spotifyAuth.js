// Spotify Authorization Code flow with PKCE (implicit grant was removed by Spotify).
// https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow

const TOKEN_URL = "https://accounts.spotify.com/api/token";

const base64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

export const generateCodeVerifier = () =>
  base64url(crypto.getRandomValues(new Uint8Array(64)));

export const generateCodeChallenge = async (verifier) =>
  base64url(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))
  );

export const saveTokens = ({ access_token, refresh_token, expires_in }) => {
  localStorage.setItem("spotify_access_token", access_token);
  if (refresh_token) localStorage.setItem("spotify_refresh_token", refresh_token);
  localStorage.setItem(
    "spotify_token_expires_at",
    String(Date.now() + expires_in * 1000)
  );
};

export const clearTokens = () => {
  localStorage.removeItem("spotify_access_token");
  localStorage.removeItem("spotify_refresh_token");
  localStorage.removeItem("spotify_token_expires_at");
};

const requestToken = async (body) => {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error_description || data.error || "Token request failed");
  }
  saveTokens(data);
  return data.access_token;
};

export const exchangeCodeForToken = ({ code, clientId, redirectUri, verifier }) =>
  requestToken({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: verifier,
  });

export const refreshAccessToken = (clientId) => {
  const refreshToken = localStorage.getItem("spotify_refresh_token");
  if (!refreshToken) return Promise.reject(new Error("No refresh token"));
  return requestToken({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
  });
};
