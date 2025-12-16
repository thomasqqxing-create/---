import React, { useState, useMemo } from 'react';
import { Participant, Winner } from '../types';
import { parseExcel, exportWinners } from '../services/excelService';
import { Upload, Trash2, UserPlus, Download, Users, Award, X, AlertTriangle, RefreshCw, ToggleLeft, ToggleRight, Fingerprint, Lock, ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SettingsPanelProps {
  participants: Participant[];
  setParticipants: (p: Participant[]) => void;
  winners: Winner[];
  clearWinners: () => void;
  removeWinner: (id: string) => void;
  allowRepeat: boolean;
  setAllowRepeat: (allow: boolean) => void;
  onClose: () => void;
  targetName: string;
  setTargetName: (name: string) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  participants,
  setParticipants,
  winners,
  clearWinners,
  removeWinner,
  allowRepeat,
  setAllowRepeat,
  onClose,
  targetName,
  setTargetName
}) => {
  const [newParticipantName, setNewParticipantName] = useState('');
  
  // Custom Confirmation State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  // 验证内定人员是否有效（存在且未中奖/允许重复）
  const targetStatus = useMemo(() => {
    if (!targetName.trim()) return 'idle';
    
    const name = targetName.trim();
    // 检查是否存在于人员池
    const exists = participants.some(p => p.name === name);
    if (!exists) return 'not_found';
    
    // 检查是否已经中奖（如果禁止重复）
    if (!allowRepeat) {
        const hasWon = winners.some(w => w.name === name);
        if (hasWon) return 'already_won';
    }
    
    return 'ready';
  }, [targetName, participants, winners, allowRepeat]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const newParticipants = await parseExcel(e.target.files[0]);
        const combined = [...participants, ...newParticipants];
        const unique = combined.filter((v, i, a) => a.findIndex(t => t.id === v.id || (t.name === v.name && t.department === v.department)) === i);
        setParticipants(unique);
        alert(`导入成功！\n新增: ${newParticipants.length} 人\n当前总数: ${unique.length} 人`);
      } catch (err) {
        alert("解析表格失败。请确保表格包含 'Name' 或 '姓名' 列。");
      }
      e.target.value = '';
    }
  };

  const handleAddManual = () => {
    if (!newParticipantName.trim()) return;
    const newP: Participant = {
      id: `manual-${Date.now()}`,
      name: newParticipantName,
      department: '' // 修改：手动添加默认为空，不显示"手动添加"字样
    };
    setParticipants([...participants, newP]);
    setNewParticipantName('');
  };

  const handleDelete = (id: string) => {
    setParticipants(participants.filter(p => p.id !== id));
  };

  const requestClearParticipants = () => {
      setConfirmModal({
          isOpen: true,
          title: '清空人员池',
          message: `确定要清空所有 ${participants.length} 名参与者吗？此操作不可恢复！`,
          onConfirm: () => {
              setParticipants([]);
              setConfirmModal(prev => ({ ...prev, isOpen: false }));
          }
      });
  };

  const requestClearWinners = () => {
      setConfirmModal({
          isOpen: true,
          title: '重置中奖记录',
          message: '确定要清空所有中奖历史记录吗？（人员将保留，仅重置中奖状态）',
          onConfirm: () => {
              clearWinners();
              setConfirmModal(prev => ({ ...prev, isOpen: false }));
          }
      });
  };

  const requestRemoveWinner = (id: string) => {
      setConfirmModal({
          isOpen: true,
          title: '作废中奖记录',
          message: '确定要作废这条中奖记录吗？作废后，该人员将自动回到奖池，可重新抽取。',
          onConfirm: () => {
              removeWinner(id);
              setConfirmModal(prev => ({ ...prev, isOpen: false }));
          }
      });
  };

  return (
    <>
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="w-full max-w-7xl mx-auto p-6 md:p-8 bg-[#0a0a0a] backdrop-blur-3xl rounded-3xl border border-zinc-800 shadow-2xl h-[90vh] flex flex-col relative z-40 text-white"
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-6 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
             <div className="bg-zinc-800 p-2 rounded-lg">
                <RefreshCw className="animate-spin-slow text-emerald-400" size={24} />
             </div>
             <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-500">
              数据管理中心
            </h2>
        </div>
        <button onClick={onClose} className="p-3 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors bg-zinc-900 border border-zinc-800">
          <X size={24} />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-1 overflow-hidden">
        
        {/* --- Left: Participant Management --- */}
        <div className="flex flex-col h-full bg-zinc-900/30 rounded-2xl border border-zinc-800 overflow-hidden">
          <div className="p-5 border-b border-zinc-800 bg-zinc-900/50">
             <h3 className="text-xl font-semibold flex items-center gap-2 text-zinc-200">
                <Users className="text-blue-500" size={24} />
                人员池
                <span className="ml-auto text-sm bg-blue-500/10 text-blue-400 px-3 py-1 rounded-full border border-blue-500/20 font-mono">
                    Total: {participants.length}
                </span>
            </h3>
          </div>
          
          <div className="p-5 space-y-4">
            {/* Add & Import */}
            <div className="flex gap-2">
                <div className="flex-1 flex gap-2">
                    <input 
                    type="text" 
                    placeholder="输入姓名..." 
                    value={newParticipantName}
                    onChange={(e) => setNewParticipantName(e.target.value)}
                    className="flex-1 bg-black/50 border border-zinc-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 transition-all"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddManual()}
                    />
                    <button onClick={handleAddManual} className="bg-blue-600 hover:bg-blue-500 text-white px-4 rounded-lg transition-colors"><UserPlus size={20} /></button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                 <label className="flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-4 py-3 rounded-lg cursor-pointer transition-colors border border-dashed border-zinc-600 hover:border-blue-500 hover:text-blue-400 group">
                    <Upload size={18} className="group-hover:-translate-y-1 transition-transform" />
                    <span>Excel 导入</span>
                    <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="hidden" />
                </label>
                
                <button 
                type="button"
                onClick={requestClearParticipants}
                className="flex items-center justify-center gap-2 bg-red-900/20 text-red-500 border border-red-900/30 rounded-lg hover:bg-red-600 hover:text-white transition-all cursor-pointer z-10"
                >
                <Trash2 size={18} />
                清空全部人员
                </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-2 bg-black/20 custom-scrollbar">
            {participants.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-2">
                {participants.map(p => (
                  <div key={p.id} className="flex justify-between items-center p-2 pl-3 bg-zinc-800/40 hover:bg-zinc-700 rounded border border-transparent hover:border-zinc-600 group transition-all">
                    <div className="truncate min-w-0 pr-2">
                      <div className="font-medium text-zinc-200 truncate text-sm">{p.name}</div>
                      {p.department && <div className="text-xs text-zinc-500 truncate">{p.department}</div>}
                    </div>
                    <button 
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="text-zinc-600 hover:text-red-400 opacity-40 hover:opacity-100 transition-all p-1.5 hover:bg-black rounded-md cursor-pointer"
                      title="删除"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600 space-y-3 opacity-50">
                 <Users size={48} />
                 <p>名单空空如也</p>
              </div>
            )}
          </div>
        </div>

        {/* --- Right: Winner Management --- */}
        <div className="flex flex-col h-full bg-zinc-900/30 rounded-2xl border border-zinc-800 overflow-hidden relative">
          <div className="p-5 border-b border-zinc-800 bg-zinc-900/50 flex flex-col gap-3">
             <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold flex items-center gap-2 text-zinc-200">
                    <Award className="text-yellow-500" size={24} />
                    中奖记录
                    <span className="text-sm bg-yellow-500/10 text-yellow-500 px-3 py-1 rounded-full border border-yellow-500/20 font-mono">
                        Count: {winners.length}
                    </span>
                </h3>
                
                <button 
                    onClick={() => setAllowRepeat(!allowRepeat)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${allowRepeat ? 'bg-emerald-900/30 border-emerald-500/50 text-emerald-400' : 'bg-zinc-800 border-zinc-700 text-zinc-500'}`}
                    title="开启后，中奖人员可以再次参与抽奖"
                >
                    {allowRepeat ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                    <span className="text-sm font-medium">{allowRepeat ? '允许重复中奖' : '禁止重复中奖'}</span>
                </button>
             </div>
          </div>

          <div className="p-5 grid grid-cols-2 gap-3">
             <button 
              type="button"
              onClick={() => exportWinners(winners)}
              className="flex items-center justify-center gap-2 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-600/30 px-4 py-3 rounded-lg transition-all"
              disabled={winners.length === 0}
            >
              <Download size={18} />
              导出名单
            </button>
            <button 
              type="button"
              onClick={requestClearWinners}
              className="flex items-center justify-center gap-2 bg-zinc-800 text-zinc-400 border border-zinc-700 rounded-lg hover:bg-red-900/20 hover:text-red-400 hover:border-red-900/50 transition-colors cursor-pointer z-10"
            >
              <AlertTriangle size={18} />
              重置记录
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 bg-black/20 custom-scrollbar relative">
            <div className="space-y-2 p-2 pb-16">
                {winners.map((w, idx) => (
                <div key={idx} className="flex justify-between items-center p-3 bg-zinc-800/60 border-l-4 border-yellow-500 rounded shadow-sm hover:bg-zinc-800 transition-colors group relative z-0">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold text-black bg-yellow-500 px-1.5 py-0.5 rounded uppercase tracking-wider whitespace-nowrap">{w.prizeLevel}</span>
                        </div>
                        <div className="flex items-baseline gap-2">
                             <span className="font-bold text-white text-lg truncate">{w.name}</span>
                             {w.department && <span className="text-xs text-zinc-500 truncate">({w.department})</span>}
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-3 pl-3">
                        <div className="text-xs text-zinc-600 font-mono text-right hidden sm:block">
                            {new Date(w.wonAt).toLocaleTimeString()}
                        </div>
                        
                        <button 
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                requestRemoveWinner(w.id);
                            }}
                            className="p-2 text-zinc-500 hover:text-red-400 hover:bg-zinc-900 rounded transition-all opacity-40 hover:opacity-100 cursor-pointer z-10"
                            title="作废该记录（人员将回到奖池）"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>
                ))}
                {winners.length === 0 && (
                <div className="h-full py-20 flex flex-col items-center justify-center text-zinc-600 space-y-3 opacity-50">
                    <Award size={48} />
                    <p>等待幸运儿诞生</p>
                </div>
                )}
            </div>
          </div>
          
           {/* Magic Rigged Input Footer */}
           <div className="absolute bottom-0 left-0 w-full p-2 bg-gradient-to-t from-black via-zinc-900/90 to-transparent flex justify-end items-end gap-2 z-20">
             <div className="group flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-zinc-800/80 transition-all cursor-pointer">
                 {targetStatus === 'ready' && <CheckCircle2 size={14} className="text-emerald-500" />}
                 {targetStatus === 'not_found' && <XCircle size={14} className="text-red-500" />}
                 {targetStatus === 'already_won' && <ShieldAlert size={14} className="text-red-500" />}
                 {targetStatus === 'idle' && <Lock size={14} className="text-zinc-700 group-hover:text-zinc-500" />}
                 
                 <input 
                    type="text" 
                    value={targetName}
                    onChange={(e) => setTargetName(e.target.value)}
                    placeholder="SC"
                    className={`
                        w-16 bg-transparent border-none text-xs focus:outline-none placeholder-zinc-800 group-hover:w-32 transition-all
                        ${targetStatus === 'ready' ? 'text-emerald-400' : ''}
                        ${targetStatus === 'not_found' || targetStatus === 'already_won' ? 'text-red-400' : 'text-zinc-600 focus:text-white'}
                    `}
                    title={
                        targetStatus === 'ready' ? "目标锁定" :
                        targetStatus === 'not_found' ? "未找到人员" :
                        targetStatus === 'already_won' ? "该人员已中奖" : "System Configuration"
                    }
                 />
             </div>
          </div>
          
        </div>

      </div>
    </motion.div>

    {/* Custom Confirmation Modal */}
    <AnimatePresence>
        {confirmModal.isOpen && (
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
            >
                <motion.div 
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
                    onClick={e => e.stopPropagation()}
                >
                    <div className="flex flex-col items-center text-center gap-4">
                        <div className="p-3 bg-red-500/10 rounded-full text-red-500">
                            <ShieldAlert size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-white">{confirmModal.title}</h3>
                        <p className="text-zinc-400">{confirmModal.message}</p>
                        
                        <div className="flex gap-3 w-full mt-2">
                            <button 
                                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                                className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700 font-medium transition-colors"
                            >
                                取消
                            </button>
                            <button 
                                onClick={confirmModal.onConfirm}
                                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-500 font-medium transition-colors shadow-lg shadow-red-900/20"
                            >
                                确认
                            </button>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        )}
    </AnimatePresence>
    </>
  );
};

export default SettingsPanel;