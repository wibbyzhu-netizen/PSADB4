
import React, { useState } from 'react';
import { architectAppChange } from '../services/geminiService';
import { Bot, Send, Code, Zap, X, Loader2, Sparkles, BrainCircuit } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const AIArchitect: React.FC<Props> = ({ isOpen, onClose }) => {
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleConsult = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    try {
      const result = await architectAppChange(prompt);
      setResponse(result || "No response received.");
    } catch (error) {
      setResponse("Failed to connect to AI Architect. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full md:w-[500px] bg-slate-900 border-l border-blue-500/30 shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-blue-900/20 to-transparent">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-500/20">
            <BrainCircuit className="text-white" size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white">AI App Architect</h3>
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest">Dev Mode Enabled</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {!response && !isLoading && (
          <div className="text-center py-10">
            <div className="inline-block p-4 bg-slate-800/50 rounded-2xl mb-4 text-blue-400">
              <Sparkles size={32} />
            </div>
            <h4 className="text-white font-bold mb-2">Build something new?</h4>
            <p className="text-slate-400 text-sm px-10 leading-relaxed">
              Ask me to design a snack bar system, a membership loyalty program, or even a tournament bracket generator.
            </p>
          </div>
        )}

        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="animate-spin text-blue-500 mb-4" size={40} />
            <p className="text-slate-400 animate-pulse text-sm">Architecting solution...</p>
          </div>
        )}

        {response && !isLoading && (
          <div className="bg-slate-800/40 border border-slate-700 p-6 rounded-2xl prose prose-invert prose-sm max-w-none prose-pre:bg-slate-900 prose-pre:border prose-pre:border-slate-700">
            <div className="flex items-center gap-2 mb-4 text-blue-400">
              <Code size={16} />
              <span className="text-[10px] font-bold uppercase tracking-widest">Blueprint Received</span>
            </div>
            <div className="whitespace-pre-wrap text-slate-300 font-sans leading-relaxed">
              {response}
            </div>
          </div>
        )}
      </div>

      {/* Footer Input */}
      <div className="p-6 bg-slate-900/80 backdrop-blur-md border-t border-slate-800">
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Add a system to track snacks and soft drinks sales..."
            className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 pr-14 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none h-24"
          />
          <button
            onClick={handleConsult}
            disabled={isLoading || !prompt.trim()}
            className={`absolute bottom-4 right-4 p-2 rounded-xl transition-all ${
              isLoading || !prompt.trim() ? 'bg-slate-700 text-slate-500' : 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 hover:scale-105'
            }`}
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-[9px] text-slate-500 mt-4 text-center">
          Note: This architect provides logic and structures. Modifications must be reviewed by the lead engineer.
        </p>
      </div>
    </div>
  );
};

export default AIArchitect;
