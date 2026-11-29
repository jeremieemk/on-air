"use client";

import CommentarySettings from "./components/CommentarySettings";
import LoadingSpinner from "./components/LoadingSpinner";
import NoTrackPlaying from "./components/NoTrackPlaying";
import ProgressBar from "./components/ProgressBar";
import SpotifyControls from "./components/SpotifyControls";
import TrackDiscogsCredits from "./components/TrackDiscogsCredits";
import TrackMusicBrainzCredits from "./components/TrackMusicBrainzCredits";
import TrackInfo from "./components/TrackInfos";
import TrackLyrics from "./components/TrackLyrics";
import ArtistBio from "./components/ArtistBio";
import TrackLLMInfo from "./components/TrackLLMInfo";

import { useAuth } from "../context/AuthContext";
import { useSongData } from "../context/SongDataContext";
import { useEffect, useState } from "react";

const Dashboard = () => {
  const { token, isLoading: authLoading } = useAuth();
  const { spotifyData } = useSongData();
  const [showNoTrack, setShowNoTrack] = useState(false);

  useEffect(() => {
    let timer;
    if (!spotifyData) {
      timer = setTimeout(() => setShowNoTrack(true), 1000);
    } else {
      setShowNoTrack(false);
    }
    return () => clearTimeout(timer);
  }, [spotifyData]);

  if (authLoading) return <LoadingSpinner />;
  if (!token) return <LoadingSpinner />;

  if (!spotifyData) {
    return showNoTrack ? <NoTrackPlaying /> : <LoadingSpinner />;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-black to-gray-900 text-white p-8">
      <div className="max-w-4xl w-full">
        <div className="bg-black/50 backdrop-blur-lg rounded-lg p-8 shadow-xl">
          <ProgressBar />
          <CommentarySettings />
          <SpotifyControls />
          <TrackInfo />
          <TrackLLMInfo />
          <TrackLyrics />
          <ArtistBio />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
