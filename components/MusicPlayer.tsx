import React, { useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface MusicPlayerProps {
  isPlaying: boolean;
  togglePlay: () => void;
}

// 更换为更稳定的音频源 (Cinematic / Epic style)
const MUSIC_URL = "https://cdn.pixabay.com/audio/2024/01/16/audio_e2b992254f.mp3";

const MusicPlayer: React.FC<MusicPlayerProps> = ({ isPlaying, togglePlay }) => {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        // 用户交互后才能播放，处理自动播放策略
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                console.warn("Autoplay prevented:", error);
                // 可以在这里提示用户点击播放
            });
        }
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  return (
    <div className="fixed bottom-6 left-6 z-50 group">
      <audio ref={audioRef} src={MUSIC_URL} loop />
      <button
        onClick={togglePlay}
        className="bg-zinc-900/80 backdrop-blur-md border border-yellow-500/30 p-4 rounded-full text-yellow-500 hover:bg-yellow-500 hover:text-black transition-all shadow-[0_0_15px_rgba(234,179,8,0.3)] duration-300 relative overflow-hidden"
        title={isPlaying ? "暂停音乐" : "播放音乐"}
      >
        {isPlaying ? (
             <>
                <Volume2 size={24} className="relative z-10" />
                <span className="absolute inset-0 bg-yellow-500/20 animate-pulse rounded-full"></span>
             </>
        ) : (
             <VolumeX size={24} className="relative z-10" />
        )}
      </button>
      <span className="absolute left-16 top-1/2 -translate-y-1/2 text-sm text-yellow-500/80 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none bg-black/50 px-2 py-1 rounded">
        {isPlaying ? "背景音乐: ON" : "背景音乐: OFF"}
      </span>
    </div>
  );
};

export default MusicPlayer;