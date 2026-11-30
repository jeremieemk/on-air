// Spotify Authorization Code flow with PKCE (Spotify removed the implicit grant).
// https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow

const SCOPES = ["user-read-playback-state", "user-modify-playback-state"];
const TOKEN_URL = "https://accounts.spotify.com/api/token";

const KEYS = {
  access: "spotify_access_token",
  refresh: "spotify_refresh_token",
  expiresAt: "spotify_token_expires_at",
  verifier: "spotify_code_verifier",
};

type AuthConfig = { clientId: string; redirectUri: string };

let configPromise: Promise<AuthConfig> | null = null;
const getConfig = () => (configPromise ??= fetch("/api/auth").then((r) => r.json()));

const base64url = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

export async function startLogin() {
  const { clientId, redirectUri } = await getConfig();
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(64)));
  const challenge = base64url(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))
  );
  localStorage.setItem(KEYS.verifier, verifier);

  window.location.href = `https://accounts.spotify.com/authorize?${new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    scope: SCOPES.join(" "),
    code_challenge_method: "S256",
    code_challenge: challenge,
  })}`;
}

async function requestToken(body: Record<string, string>) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error_description || data.error || "Token request failed");

  localStorage.setItem(KEYS.access, data.access_token);
  if (data.refresh_token) localStorage.setItem(KEYS.refresh, data.refresh_token);
  localStorage.setItem(KEYS.expiresAt, String(Date.now() + data.expires_in * 1000));
  return data.access_token as string;
}

export async function finishLogin(code: string) {
  const verifier = localStorage.getItem(KEYS.verifier);
  if (!verifier) throw new Error("Login session expired, please try again");
  const { clientId, redirectUri } = await getConfig();
  await requestToken({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: verifier,
  });
  localStorage.removeItem(KEYS.verifier);
}

let refreshing: Promise<string> | null = null;

// Returns a valid access token, refreshing it if it expires within a minute. Null when logged out.
export async function getAccessToken(): Promise<string | null> {
  const token = localStorage.getItem(KEYS.access);
  const expiresAt = Number(localStorage.getItem(KEYS.expiresAt));
  if (token && expiresAt > Date.now() + 60_000) return token;

  const refreshToken = localStorage.getItem(KEYS.refresh);
  if (!refreshToken) return null;

  refreshing ??= getConfig()
    .then(({ clientId }) =>
      requestToken({ grant_type: "refresh_token", refresh_token: refreshToken, client_id: clientId })
    )
    .finally(() => (refreshing = null));

  try {
    return await refreshing;
  } catch {
    logout();
    return null;
  }
}

// The stored token without refreshing it, for requests that must go out synchronously (page closing)
export const getStoredAccessToken = () => localStorage.getItem(KEYS.access);

export function logout() {
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
}
