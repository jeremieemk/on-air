"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Frame } from "@/components/Frame";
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
    <Frame>
      <main className="flex flex-1 flex-col items-center justify-center gap-10 p-6 text-center">
        <div className="space-y-5">
          <h1 className="font-display text-[clamp(4rem,16vw,11rem)] leading-[0.85] uppercase">Liner Notes</h1>
          <p className="mx-auto max-w-md text-lg text-neutral-300 md:text-2xl">
            A radio host for your Spotify. When a song ends, a voice tells you the story behind it.
          </p>
        </div>
        <button
          onClick={() => {
            setIsLoading(true);
            startLogin().catch(() => setIsLoading(false));
          }}
          disabled={isLoading}
          className="rounded-full bg-white px-7 py-3.5 text-sm font-bold tracking-wide text-black uppercase transition duration-300 ease-spring hover:scale-105 disabled:opacity-60"
        >
          {isLoading ? "Opening Spotify…" : "Connect Spotify"}
        </button>
      </main>
    </Frame>
  );
}
