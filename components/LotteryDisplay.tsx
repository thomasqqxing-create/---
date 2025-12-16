import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Participant, PrizeConfig, Winner } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Users, User, Shuffle, Sparkles, X } from 'lucide-react';

interface LotteryDisplayProps {
  participants: Participant[];
  winners: Winner[];
  onLotteryComplete: (winners: Participant[]) => void;
  currentPrize: PrizeConfig;
  allowRepeat: boolean;
  targetName: string; 
}

interface Point {
  x: number;
  y: number;
  z: number;
  participant: Participant;
}

// 升级版音效
const SFX_COUNTDOWN = "https://cdn.pixabay.com/audio/2022/03/24/audio_7a602c8091.mp3"; // Tick
const SFX_ROLL = "https://cdn.pixabay.com/audio/2021/08/04/audio_12b0c7443c.mp3"; // Fast drum roll
const SFX_WIN = "https://cdn.pixabay.com/audio/2020/06/18/audio_3439401704.mp3"; // Epic Win

const LotteryDisplay: React.FC<LotteryDisplayProps> = ({
  participants,
  winners,
  onLotteryComplete,
  currentPrize,
  allowRepeat,
  targetName
}) => {
  // --- State ---
  const [isRunning, setIsRunning] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  
  // Results
  const [currentWinners, setCurrentWinners] = useState<Participant[]>([]);
  
  // Slot Machine / Rolling Data
  const [drawCount, setDrawCount] = useState(1); 
  const [previewNames, setPreviewNames] = useState<string[]>([]); 

  // --- Refs ---
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>();
  const rotationRef = useRef({ x: 0, y: 0 });
  const countdownAudioRef = useRef<HTMLAudioElement | null>(null);
  const rollAudioRef = useRef<HTMLAudioElement | null>(null);
  const winAudioRef = useRef<HTMLAudioElement | null>(null);
  
  // Eligible Pool Calculation
  const eligibleParticipants = useMemo(() => {
    if (allowRepeat) {
        return participants;
    }
    return participants.filter(p => !winners.some(w => w.id === p.id));
  }, [participants, winners, allowRepeat]);

  // --- 3D Background Sphere ---
  const points: Point[] = useMemo(() => {
    const displayList = eligibleParticipants.length > 150 
        ? eligibleParticipants.slice(0, 150) 
        : eligibleParticipants;
    
    const n = displayList.length;
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    return displayList.map((p, i) => {
      const theta = 2 * Math.PI * i / goldenRatio;
      const phi = Math.acos(1 - 2 * (i + 0.5) / n);
      return {
        x: Math.cos(theta) * Math.sin(phi),
        y: Math.sin(theta) * Math.sin(phi),
        z: Math.cos(phi),
        participant: p
      };
    });
  }, [eligibleParticipants]);

  // --- Sound Effects Logic ---
  useEffect(() => {
    // Create Audio instances
    countdownAudioRef.current = new Audio(SFX_COUNTDOWN);
    countdownAudioRef.current.volume = 0.5;

    rollAudioRef.current = new Audio(SFX_ROLL);
    rollAudioRef.current.loop = true;
    rollAudioRef.current.volume = 0.6;

    winAudioRef.current = new Audio(SFX_WIN);
    winAudioRef.current.volume = 1.0;

    return () => {
        countdownAudioRef.current?.pause();
        rollAudioRef.current?.pause();
        winAudioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
      if (isRunning) {
          rollAudioRef.current?.play().catch(e => console.warn("Audio blocked", e));
      } else {
          rollAudioRef.current?.pause();
          if (rollAudioRef.current) rollAudioRef.current.currentTime = 0;
      }
  }, [isRunning]);

  useEffect(() => {
      if (showResult && currentWinners.length > 0) {
          winAudioRef.current?.play().catch(e => console.warn("Audio blocked", e));
      } else {
          winAudioRef.current?.pause();
          if (winAudioRef.current) winAudioRef.current.currentTime = 0;
      }
  }, [showResult, currentWinners]);

  useEffect(() => {
      if (countdown !== null && countdown > 0) {
          countdownAudioRef.current?.play().catch(() => {});
      }
  }, [countdown]);


  // --- Animation Loop for Sphere ---
  const animate = () => {
    if (!containerRef.current) return;
    
    if (isRunning) {
        rotationRef.current.x += 0.1; 
        rotationRef.current.y += 0.05;
    } else {
        rotationRef.current.y += 0.002;
        rotationRef.current.x *= 0.95;
    }

    const nodes = containerRef.current.children;
    const radius = Math.min(window.innerWidth, window.innerHeight) * 0.35;

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i] as HTMLElement;
      const point = points[i];
      if (!point) continue;

      let { x, y, z } = point;
      const ry = rotationRef.current.y;
      const x1 = x * Math.cos(ry) - z * Math.sin(ry);
      const z1 = z * Math.cos(ry) + x * Math.sin(ry);
      const rx = rotationRef.current.x;
      const y1 = y * Math.cos(rx) - z1 * Math.sin(rx);
      const z2 = z1 * Math.cos(rx) + y * Math.sin(rx);

      const scale = (z2 + 2) / 3;
      const opacity = Math.max(0.1, (z2 + 1) / 2);
      
      node.style.transform = `translate3d(${x1 * radius}px, ${y1 * radius}px, 0) scale(${scale})`;
      node.style.opacity = isRunning ? (opacity * 0.2).toString() : opacity.toString(); // Dim when running
      node.style.zIndex = Math.floor(z2 * 100).toString();
      node.style.filter = isRunning ? `blur(4px)` : 'none';
    }
    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [points, isRunning]);

  // --- Slot Machine Logic (Multi-Rolling) ---
  useEffect(() => {
    let interval: number;
    if (isRunning && eligibleParticipants.length > 0) {
        interval = window.setInterval(() => {
            const tempNames: string[] = [];
            for (let i = 0; i < drawCount; i++) {
                const r = Math.floor(Math.random() * eligibleParticipants.length);
                tempNames.push(eligibleParticipants[r].name);
            }
            setPreviewNames(tempNames);
        }, 60);
    } else {
        setPreviewNames([]);
    }
    return () => clearInterval(interval);
  }, [isRunning, eligibleParticipants, drawCount]);

  // --- Logic Control ---
  const startLottery = () => {
    if (eligibleParticipants.length < drawCount) {
      alert(`奖池人数不足！\n当前可用: ${eligibleParticipants.length} 人\n请求抽取: ${drawCount} 人\n\n${!allowRepeat ? "(已中奖人员默认不参与，可在设置中开启重复中奖)" : ""}`);
      return;
    }
    setShowResult(false);
    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCountdown(null);
      setIsRunning(true);
    }
  }, [countdown]);

  const stopLottery = () => {
    if (!isRunning) return;
    
    // 抽奖逻辑 (包含内定逻辑)
    const tempPool = [...eligibleParticipants];
    const picked: Participant[] = [];
    
    // 1. 优先处理内定 (支持去空格匹配)
    if (targetName) {
        const normalizedTarget = targetName.trim();
        const targetIndex = tempPool.findIndex(p => p.name.trim() === normalizedTarget);
        if (targetIndex !== -1) {
            picked.push(tempPool[targetIndex]);
            tempPool.splice(targetIndex, 1);
        }
    }

    // 2. 随机填充剩余名额
    while (picked.length < drawCount) {
        if (tempPool.length === 0) break;
        const r = Math.floor(Math.random() * tempPool.length);
        picked.push(tempPool[r]);
        tempPool.splice(r, 1);
    }
    
    setCurrentWinners(picked);
    setIsRunning(false);
    setPreviewNames(picked.map(p => p.name));

    setTimeout(() => {
        setShowResult(true);
        onLotteryComplete(picked);
        triggerConfetti();
    }, 800);
  };

  const triggerConfetti = () => {
    const duration = 5000;
    const end = Date.now() + duration;
    
    // Gold and Red confetti
    const colors = ['#FFD700', '#FFA500', '#FF4500', '#FFFFFF'];

    const frame = () => {
      confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: colors, zIndex: 100 });
      confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: colors, zIndex: 100 });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault(); 
        if (!isRunning && countdown === null && !showResult) startLottery();
        else if (isRunning) stopLottery();
        else if (showResult) setShowResult(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRunning, countdown, showResult, eligibleParticipants, drawCount]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,#1a1a1a_0%,#000000_100%)]">
      
      {/* Glow Background */}
      <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r ${currentPrize.color} rounded-full blur-[150px] opacity-20 animate-pulse`}></div>

      {/* Header */}
      <div className="absolute top-8 z-20 text-center w-full pointer-events-none">
         <motion.h2 
            key={currentPrize.id}
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className={`text-5xl md:text-7xl font-display font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-white/70 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]`}
         >
            {currentPrize.name}
         </motion.h2>
         <p className="text-yellow-500/80 mt-2 font-bold tracking-[0.3em] uppercase">
            奖池剩余: {eligibleParticipants.length} 人
         </p>
      </div>

      {/* 3D Sphere (Background) */}
      <div className="relative w-full h-full flex items-center justify-center perspective-container z-10 opacity-60">
        <div ref={containerRef} className="relative w-0 h-0 transform-style-3d">
            {points.map((p, i) => (
                <div 
                    key={p.participant.id + i}
                    className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 text-center whitespace-nowrap pointer-events-none will-change-transform"
                >
                    <span className={`font-bold text-lg md:text-xl ${currentPrize.color.includes('yellow') ? 'text-yellow-100' : 'text-white'} text-shadow-sm`}>
                        {p.participant.name}
                    </span>
                </div>
            ))}
        </div>
      </div>

      {/* --- ROLLING DISPLAY (Foreground) --- */}
      <div className="absolute z-20 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none w-full px-10">
         <AnimatePresence mode="wait">
            {isRunning && (
                <motion.div
                    key="slot-grid"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 1.1, opacity: 0 }}
                    className="flex flex-wrap justify-center items-center gap-6 max-w-7xl mx-auto"
                >
                    {previewNames.map((name, i) => (
                         <div key={i} className="relative flex items-center justify-center">
                            <div className={`absolute inset-0 bg-gradient-to-br ${currentPrize.color} blur-xl opacity-40 rounded-xl`}></div>
                            <div className={`
                                relative bg-black/40 backdrop-blur-md border border-white/20 rounded-xl flex items-center justify-center
                                ${drawCount === 1 ? 'w-[600px] h-[200px]' : 'w-[280px] h-[120px]'}
                                shadow-[0_0_30px_rgba(0,0,0,0.5)]
                            `}>
                                <span className={`
                                    font-black text-white font-display text-shadow-glow truncate px-4
                                    ${drawCount === 1 ? 'text-8xl' : 'text-4xl'}
                                `}>
                                    {name}
                                </span>
                            </div>
                         </div>
                    ))}
                </motion.div>
            )}
         </AnimatePresence>
      </div>

      {/* Countdown */}
      <AnimatePresence>
        {countdown !== null && countdown > 0 && (
            <motion.div 
                key={countdown}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1.5, opacity: 1 }}
                exit={{ scale: 2, opacity: 0 }}
                className="absolute z-30 inset-0 flex items-center justify-center pointer-events-none bg-black/60 backdrop-blur-sm"
            >
                <span className={`text-[15rem] font-display font-black text-transparent bg-clip-text bg-gradient-to-b ${currentPrize.color} drop-shadow-[0_0_50px_rgba(255,215,0,0.8)]`}>
                    {countdown}
                </span>
            </motion.div>
        )}
      </AnimatePresence>

      {/* Controls */}
      <div className="absolute bottom-16 z-30 flex flex-col items-center gap-6 w-full px-6">
        
        {/* Draw Count Selector */}
        {!isRunning && countdown === null && (
            <div className="flex gap-2 bg-zinc-900/90 p-2 rounded-full border border-zinc-700 shadow-2xl backdrop-blur-md">
                {[1, 3, 5, 10].map(num => (
                    <button
                        key={num}
                        onClick={() => setDrawCount(num)}
                        className={`
                            px-4 py-2 rounded-full font-bold text-sm transition-all flex items-center gap-1
                            ${drawCount === num 
                                ? 'bg-white text-black shadow-lg scale-105' 
                                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                            }
                        `}
                    >
                        <Users size={14} />
                        抽 {num} 人
                    </button>
                ))}
                 <div className="w-px h-6 bg-zinc-700 mx-1 self-center"></div>
                 <div className="flex items-center gap-2 px-2">
                    <span className="text-zinc-500 text-xs">自定义:</span>
                    <input 
                        type="number" 
                        min="1" 
                        max="50" 
                        value={drawCount}
                        onChange={(e) => setDrawCount(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-12 bg-black border border-zinc-600 rounded px-1 text-center text-white focus:border-yellow-500 outline-none text-sm"
                    />
                 </div>
            </div>
        )}

        {/* Start/Stop Button */}
        <div className="relative">
            {!isRunning && countdown === null && (
                <button 
                    onClick={startLottery}
                    className="group relative px-20 py-6 bg-transparent overflow-hidden rounded-full transition-transform active:scale-95 cursor-pointer"
                >
                    <div className={`absolute inset-0 bg-gradient-to-r ${currentPrize.color} opacity-80 blur-md group-hover:opacity-100 transition-opacity duration-500`}></div>
                    <div className="absolute inset-0 border-2 border-white/40 rounded-full group-hover:border-white transition-colors"></div>
                    <div className="relative flex items-center gap-3 text-3xl font-black text-white uppercase tracking-widest px-4 drop-shadow-md">
                        <Shuffle size={32} />
                        <span>开始抽奖</span>
                    </div>
                </button>
            )}

            {isRunning && (
                <button 
                    onClick={stopLottery}
                    className="group relative px-24 py-8 bg-red-600 rounded-full shadow-[0_0_60px_rgba(220,38,38,0.6)] hover:scale-105 transition-all active:scale-95 cursor-pointer"
                >
                    <span className="text-4xl font-black text-white uppercase tracking-[0.2em] drop-shadow-lg animate-pulse">
                    停止
                    </span>
                </button>
            )}
        </div>
        
        <div className="text-white/40 text-xs uppercase tracking-widest font-mono">
            {isRunning ? `正在抽取 ${drawCount} 位幸运观众...` : "空格键快速开始"}
        </div>
      </div>

      {/* --- Winner Modal (Visually Upgrade & Responsive) --- */}
      <AnimatePresence>
        {showResult && currentWinners.length > 0 && (
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex flex-col items-center bg-black/80 backdrop-blur-md overflow-y-auto"
                onClick={() => setShowResult(false)}
            >
                {/* Scrollable Container Content */}
                <div className="flex-1 w-full min-h-full flex flex-col items-center justify-center p-4 md:p-10 relative">
                    
                     {/* Close Button */}
                    <button 
                        onClick={() => setShowResult(false)}
                        className="absolute top-6 right-6 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-50"
                    >
                        <X size={24} />
                    </button>

                    {/* 1. Epic Spinning Background Light */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
                        <motion.div 
                            animate={{ rotate: 360 }}
                            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                            className="w-[150vw] h-[150vw] opacity-20"
                            style={{
                                background: `conic-gradient(from 0deg at 50% 50%, transparent 0deg, ${currentPrize.color.includes('yellow') ? '#FFD700' : '#ffffff'} 30deg, transparent 60deg, transparent 180deg, ${currentPrize.color.includes('yellow') ? '#FFD700' : '#ffffff'} 210deg, transparent 240deg)`
                            }}
                        />
                    </div>
                    
                    {/* 2. Floating Particles */}
                    <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-yellow-400 rounded-full animate-ping" />
                        <div className="absolute bottom-1/3 right-1/4 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                        <div className="absolute top-1/2 right-10 w-1 h-1 bg-white rounded-full animate-bounce" />
                    </div>

                    <motion.div 
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 300, damping: 20 }}
                        className="relative z-20 w-full max-w-[1400px] flex flex-col items-center"
                        onClick={(e) => e.stopPropagation()} 
                    >
                        {/* Header */}
                        <div className="flex flex-col items-center mb-8 md:mb-12 mt-10">
                            <motion.div 
                                initial={{ y: -50, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.2 }}
                                className="bg-gradient-to-br from-yellow-300 to-yellow-600 text-black p-3 rounded-full shadow-[0_0_40px_rgba(234,179,8,0.6)] mb-4"
                            >
                                <Sparkles size={32} />
                            </motion.div>
                            <h2 className="text-4xl md:text-6xl font-black font-display text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-yellow-400 to-yellow-600 uppercase tracking-widest drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)] text-center">
                                恭喜中奖
                            </h2>
                        </div>
                        
                        {/* Responsive Grid */}
                        <div className={`
                            flex flex-wrap justify-center gap-4 md:gap-8 w-full
                        `}>
                            {currentWinners.map((w, idx) => (
                                <motion.div 
                                    key={w.id}
                                    initial={{ opacity: 0, scale: 0.5, y: 50 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    transition={{ delay: 0.1 + idx * 0.1, type: "spring", stiffness: 200 }}
                                    className={`
                                        relative group flex-shrink-0
                                        ${currentWinners.length === 1 ? 'w-full max-w-lg aspect-[16/9]' : ''}
                                        ${currentWinners.length === 2 ? 'w-full md:w-[45%] max-w-md aspect-video' : ''}
                                        ${currentWinners.length === 3 ? 'w-full md:w-[30%] max-w-sm aspect-[4/3]' : ''}
                                        ${currentWinners.length > 3 ? 'w-[45%] md:w-[22%] max-w-[280px] aspect-[3/4]' : ''}
                                    `}
                                >
                                    {/* Card Background */}
                                    <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl rounded-xl border border-white/20 shadow-xl group-hover:border-yellow-400/50 transition-colors duration-500 overflow-hidden">
                                        {/* Inner Glow */}
                                        <div className="absolute inset-0 bg-gradient-to-t from-yellow-900/40 to-transparent opacity-60" />
                                    </div>

                                    {/* Content */}
                                    <div className="relative h-full flex flex-col items-center justify-center p-4 text-center z-10">
                                        <div className={`
                                            font-black text-white font-display mb-2 drop-shadow-md break-all
                                            ${currentWinners.length === 1 ? 'text-6xl md:text-8xl' : ''}
                                            ${currentWinners.length > 1 && currentWinners.length <= 3 ? 'text-3xl md:text-5xl' : ''}
                                            ${currentWinners.length > 3 ? 'text-2xl md:text-3xl' : ''}
                                        `}>
                                            {w.name}
                                        </div>
                                        
                                        {/* Department */}
                                        {w.department && w.department !== '手动添加' && (
                                            <div className={`
                                                inline-block mt-2 px-3 py-1 bg-yellow-500/20 border border-yellow-500/30 rounded-full text-yellow-200
                                                ${currentWinners.length === 1 ? 'text-xl' : 'text-xs md:text-sm'}
                                            `}>
                                                {w.department}
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                        
                        {/* Footer Button */}
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                            className="mt-12 mb-8"
                        >
                            <button 
                                onClick={() => setShowResult(false)}
                                className="px-10 py-3 bg-transparent border-2 border-yellow-500/50 text-yellow-400 font-bold tracking-[0.2em] rounded-full hover:bg-yellow-500 hover:text-black hover:scale-105 transition-all shadow-[0_0_20px_rgba(234,179,8,0.2)]"
                            >
                                继续抽奖
                            </button>
                        </motion.div>
                    </motion.div>
                </div>
            </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LotteryDisplay;