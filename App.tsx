import React, { useState, useEffect } from 'react';
import { Participant, Winner, AppMode, DEFAULT_PRIZES } from './types';
import SettingsPanel from './components/SettingsPanel';
import LotteryDisplay from './components/LotteryDisplay';
import MusicPlayer from './components/MusicPlayer';
import { Settings, Gem, ChevronRight, ChevronLeft } from 'lucide-react';
import * as XLSX from 'xlsx';

// Initialize global dependencies for simple usage if needed
if (typeof window !== 'undefined') {
  (window as any).XLSX = XLSX;
}

const App: React.FC = () => {
  // --- State ---
  const [mode, setMode] = useState<AppMode>(AppMode.LOTTERY);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [currentPrizeIdx, setCurrentPrizeIdx] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [allowRepeat, setAllowRepeat] = useState(false); 
  const [targetName, setTargetName] = useState(''); // 内定名单

  const currentPrize = DEFAULT_PRIZES[currentPrizeIdx];

  // --- Persistence ---
  useEffect(() => {
    const storedP = localStorage.getItem('participants');
    const storedW = localStorage.getItem('winners');
    const storedRepeat = localStorage.getItem('allowRepeat');
    
    if (storedP) setParticipants(JSON.parse(storedP));
    if (storedW) setWinners(JSON.parse(storedW));
    if (storedRepeat) setAllowRepeat(JSON.parse(storedRepeat));
    
    // Default Demo Data if empty
    if (!storedP) {
        const demo: Participant[] = Array.from({length: 60}, (_, i) => ({
            id: `demo-${i}`,
            name: `员工 ${i + 1}`,
            department: ['技术部', '销售部', '人事部', '市场部'][i % 4]
        }));
        setParticipants(demo);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('participants', JSON.stringify(participants));
  }, [participants]);

  useEffect(() => {
    localStorage.setItem('winners', JSON.stringify(winners));
  }, [winners]);

  useEffect(() => {
    localStorage.setItem('allowRepeat', JSON.stringify(allowRepeat));
  }, [allowRepeat]);

  // --- Handlers ---
  const handleLotteryComplete = (newWinners: Participant[]) => {
    const winnersToAdd: Winner[] = newWinners.map(w => ({
      ...w,
      prizeLevel: currentPrize.name,
      wonAt: new Date().toISOString()
    }));
    setWinners(prev => [...winnersToAdd, ...prev]);

    // 如果内定的人被抽中，清空内定目标，避免下次误中
    if (targetName && newWinners.some(w => w.name === targetName)) {
        setTargetName('');
    }
  };

  // 纯逻辑删除，确认框移至UI组件层
  const handleRemoveWinner = (winnerId: string) => {
      setWinners(prev => prev.filter(w => w.id !== winnerId));
  };

  const nextPrize = () => setCurrentPrizeIdx(p => (p + 1) % DEFAULT_PRIZES.length);
  const prevPrize = () => setCurrentPrizeIdx(p => (p - 1 + DEFAULT_PRIZES.length) % DEFAULT_PRIZES.length);

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden font-sans">
      
      {/* Global Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
          {/* Subtle grid pattern */}
          <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(#333 1px, transparent 1px)', backgroundSize: '30px 30px'}}></div>
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent opacity-60"></div>
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-60"></div>
      </div>

      <MusicPlayer isPlaying={isMusicPlaying} togglePlay={() => setIsMusicPlaying(!isMusicPlaying)} />

      {/* Navigation / Header */}
      <header className="fixed top-0 left-0 w-full p-6 flex justify-between items-center z-40 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3">
             <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-800 rounded-xl rotate-6 shadow-[0_0_20px_rgba(16,185,129,0.5)] flex items-center justify-center border border-emerald-300/30">
                <Gem className="text-white w-7 h-7" />
             </div>
             <div className="hidden md:block">
                 <h1 className="font-display font-black text-2xl tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400">
                     碧玺<span className="text-emerald-400">抽奖</span>
                 </h1>
                 <p className="text-[10px] text-zinc-500 tracking-[0.4em] uppercase">Bixi Annual Meeting</p>
             </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-4">
            {mode === AppMode.LOTTERY && (
                <div className="flex items-center gap-2 bg-zinc-900/80 backdrop-blur-md rounded-full px-2 py-1 border border-zinc-700 shadow-xl">
                    <button onClick={prevPrize} className="p-3 hover:bg-zinc-700 rounded-full text-zinc-400 hover:text-white transition-colors">
                        <ChevronLeft size={20} />
                    </button>
                    <div className="px-4 text-center min-w-[140px]">
                        <div className="text-xs text-zinc-500 uppercase tracking-wider">当前奖项</div>
                        <div className="font-bold text-white text-lg leading-none">{currentPrize.name}</div>
                    </div>
                    <button onClick={nextPrize} className="p-3 hover:bg-zinc-700 rounded-full text-zinc-400 hover:text-white transition-colors">
                        <ChevronRight size={20} />
                    </button>
                </div>
            )}

            <button 
                onClick={() => setMode(mode === AppMode.SETUP ? AppMode.LOTTERY : AppMode.SETUP)}
                className="group p-3 bg-zinc-800 rounded-full hover:bg-zinc-700 transition-colors border border-zinc-600 shadow-lg flex items-center gap-2"
                title="系统设置"
            >
                <Settings size={20} className={`text-zinc-300 group-hover:text-emerald-400 transition-colors ${mode === AppMode.SETUP ? "animate-spin-slow text-emerald-400" : ""}`} />
                {mode === AppMode.LOTTERY && <span className="hidden md:block text-sm font-medium text-zinc-300 group-hover:text-white pr-2">设置</span>}
            </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="h-screen w-full pt-16 pb-6 px-0 md:px-6">
        {mode === AppMode.LOTTERY ? (
          <LotteryDisplay 
            participants={participants} 
            winners={winners} 
            onLotteryComplete={handleLotteryComplete}
            currentPrize={currentPrize}
            allowRepeat={allowRepeat}
            targetName={targetName} 
          />
        ) : (
          <div className="h-full flex items-center justify-center p-4">
             <SettingsPanel 
                participants={participants}
                setParticipants={setParticipants}
                winners={winners}
                clearWinners={() => setWinners([])}
                removeWinner={handleRemoveWinner}
                allowRepeat={allowRepeat}
                setAllowRepeat={setAllowRepeat}
                targetName={targetName}
                setTargetName={setTargetName}
                onClose={() => setMode(AppMode.LOTTERY)}
             />
          </div>
        )}
      </main>

    </div>
  );
};

export default App;