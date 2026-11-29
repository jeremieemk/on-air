"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAccessToken, startLogin } from "@/lib/spotify-auth";

export default function Home() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Spotify only accepts 127.0.0.1 (not localhost) as a local redirect URI,
    // and the token is stored per origin, so keep the whole app on 127.0.0.1
    if (window.location.hostname === "localhost") {
      window.location.hostname = "127.0.0.1";
      return;
    }
    getAccessToken().then((token) => token && router.replace("/player"));
  }, [router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-6 text-center">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight">Liner Notes</h1>
        <p className="max-w-sm text-neutral-400">
          A radio host for your Spotify. When a song ends, a voice tells you the story behind it.
        </p>
      </div>
      <button
        onClick={() => {
          setIsLoading(true);
          startLogin().catch(() => setIsLoading(false));
        }}
        disabled={isLoading}
        className="rounded-full bg-[#1ed760] px-6 py-3 font-medium text-black transition hover:brightness-110 disabled:opacity-60"
      >
        {isLoading ? "Opening Spotify…" : "Connect Spotify"}
      </button>
    </main>
  );
}
