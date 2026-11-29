"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { finishLogin } from "@/lib/spotify-auth";

export default function Callback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  // The code can only be exchanged once; guard against Strict Mode's double effect
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    (code ? finishLogin(code) : Promise.reject(new Error(params.get("error") ?? "No login code")))
      .then(() => router.replace("/player"))
      .catch((err) => setError(err.message));
  }, [router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      {error ? (
        <>
          <p className="text-lg">Spotify login failed</p>
          <p className="text-neutral-400">{error}</p>
          <Link href="/" className="underline">
            Try again
          </Link>
        </>
      ) : (
        <p className="text-neutral-400">Connecting to Spotify…</p>
      )}
    </main>
  );
}
