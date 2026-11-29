"use client";

import { useEffect, useState } from 'react';
import { generateCodeChallenge, generateCodeVerifier } from './utils/spotifyAuth';

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);

  // Spotify only accepts 127.0.0.1 (not localhost) as a loopback redirect URI,
  // and localStorage is per-origin, so keep the whole flow on 127.0.0.1
  useEffect(() => {
    if (window.location.hostname === 'localhost') {
      window.location.hostname = '127.0.0.1';
    }
  }, []);

  const handleSpotifyLogin = async () => {
    setIsLoading(true);
    try {
      const verifier = generateCodeVerifier();
      localStorage.setItem('spotify_code_verifier', verifier);
      const challenge = await generateCodeChallenge(verifier);
      const response = await fetch(`/api/auth?code_challenge=${challenge}`);
      const data = await response.json();
      
      if (data.authUrl) {
        window.location.href = data.authUrl;
      }
    } catch (error) {
      console.error('Failed to initiate Spotify auth:', error);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <button 
        onClick={handleSpotifyLogin}
        disabled={isLoading}
        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors disabled:bg-green-300"
      >
        {isLoading ? 'Loading...' : 'Log in to Spotify!'}
      </button>
    </div>
  );
}