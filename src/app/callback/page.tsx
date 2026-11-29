"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { exchangeCodeForToken } from "../utils/spotifyAuth";

export default function Callback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  // The code can only be exchanged once; guard against Strict Mode's double effect
  const exchanged = useRef(false);

  useEffect(() => {
    if (exchanged.current) return;
    exchanged.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const verifier = localStorage.getItem("spotify_code_verifier");

    if (params.get("error") || !code || !verifier) {
      setError(params.get("error") || "Missing authorization code");
      return;
    }

    const exchange = async () => {
      try {
        const { clientId, redirectUri } = await (await fetch("/api/auth")).json();
        await exchangeCodeForToken({ code, clientId, redirectUri, verifier });
        localStorage.removeItem("spotify_code_verifier");
        router.push("/dashboard");
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    };

    exchange();
  }, [router]);

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        {error ? (
          <>
            <h1 className="text-xl font-bold mb-4">Spotify login failed</h1>
            <p className="mb-4 text-gray-400">{error}</p>
            <a href="/" className="underline">Try again</a>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold mb-4">Authenticating...</h1>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          </>
        )}
      </div>
    </div>
  );
}
