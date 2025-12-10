
import React, { useMemo } from 'react';
import { DailyStats } from '../types';
import { Moon, Sun, Droplets, Clock, Smartphone } from 'lucide-react';

interface Props {
  stats: DailyStats;
  onChange: (newStats: DailyStats) => void;
}

const StatsPanel: React.FC<Props> = ({ stats, onChange }) => {
  const handleChange = (field: keyof DailyStats, value: any) => {
    onChange({ ...stats, [field]: value });
  };

  const sleepDuration = useMemo(() => {
    if (!stats.bedTime || !stats.wakeUpTime) return null;
    
    const [bedH, bedM] = stats.bedTime.split(':').map(Number);
    const [wakeH, wakeM] = stats.wakeUpTime.split(':').map(Number);
    
    let diffMinutes = (wakeH * 60 + wakeM) - (bedH * 60 + bedM);
    if (diffMinutes < 0) diffMinutes += 24 * 60; // Crosses midnight

    // Subtract phone usage
    if (stats.phoneUsageDurationMinutes) {
        diffMinutes -= stats.phoneUsageDurationMinutes;
    }

    if (diffMinutes < 0) diffMinutes = 0;

    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    
    return { hours, mins };
  }, [stats.bedTime, stats.wakeUpTime, stats.phoneUsageDurationMinutes]);

  return (
    <div className="flex flex-col gap-3 mb-4">
      
      {/* 1. Sleep Analysis Box */}
      <div className="bg-surface p-4 rounded-xl border border-indigo-200 shadow-sm relative overflow-hidden">
        <div className="flex items-center text-indigo-600 mb-3">
          <Moon className="w-4 h-4 mr-2" />
          <span className="text-xs uppercase font-bold tracking-wider">Sleep Analysis</span>
        </div>

        <div className="flex justify-between items-end mb-4">
            <div>
                 <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Hours Slept</p>
                 <div className="text-3xl font-bold text-slate-800">
                    {sleepDuration ? (
                        <span>{sleepDuration.hours}<span className="text-sm font-medium text-slate-400">h</span> {sleepDuration.mins}<span className="text-sm font-medium text-slate-400">m</span></span>
                    ) : (
                        <span className="text-slate-300 text-xl">-- h -- m</span>
                    )}
                 </div>
            </div>
             <div className="text-right">
                {stats.phoneUsageDurationMinutes > 0 && (
                     <div className="text-[10px] text-red-400 font-medium bg-red-50 px-2 py-1 rounded-lg">
                        -{stats.phoneUsageDurationMinutes}m phone usage
                     </div>
                )}
            </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
             {/* Bed Time (Last Night) */}
            <div>
                <label className="text-[10px] text-slate-500 font-medium mb-1 block">Bed Time (Last Night)</label>
                <input 
                    type="time" 
                    value={stats.bedTime || ''}
                    onChange={(e) => handleChange('bedTime', e.target.value)}
                    className="w-full bg-slate-50 text-slate-900 rounded-lg p-2 text-xs border border-slate-200 focus:ring-1 focus:ring-indigo-500 outline-none"
                />
            </div>
            {/* Wake Up (Today) */}
            <div>
                <label className="text-[10px] text-slate-500 font-medium mb-1 block">Wake Up (Today)</label>
                <input 
                    type="time" 
                    value={stats.wakeUpTime || ''}
                    onChange={(e) => handleChange('wakeUpTime', e.target.value)}
                    className="w-full bg-slate-50 text-slate-900 rounded-lg p-2 text-xs border border-slate-200 focus:ring-1 focus:ring-amber-500 outline-none"
                />
            </div>
        </div>

        {/* Phone Usage Input */}
        <div className="mt-3 bg-slate-50 rounded-lg p-2 flex items-center gap-2 border border-slate-100">
            <Smartphone className="w-4 h-4 text-slate-400" />
            <div className="flex-1">
                <input 
                    type="number"
                    placeholder="0"
                    value={stats.phoneUsageDurationMinutes || ''}
                    onChange={(e) => handleChange('phoneUsageDurationMinutes', parseInt(e.target.value) || 0)}
                    className="bg-transparent w-full text-xs outline-none text-slate-700 font-medium"
                />
            </div>
            <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">mins phone used</span>
        </div>
      </div>

      {/* 2. Water Box */}
      <div className="bg-surface p-4 rounded-xl border border-blue-200 shadow-sm">
        <div className="flex items-center justify-between mb-3">
            <div className="flex items-center text-blue-500">
                <Droplets className="w-4 h-4 mr-2" />
                <span className="text-xs uppercase font-bold tracking-wider">Water Intake</span>
            </div>
            <span className="text-xl font-mono text-slate-900 font-bold">{stats.waterIntakeMl || 0}<span className="text-xs text-slate-400 ml-1">ml</span></span>
        </div>
        <div className="flex gap-2 mb-2">
            <button 
                onClick={() => handleChange('waterIntakeMl', 3000)}
                className="flex-1 py-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg text-xs hover:bg-blue-100 transition font-bold"
            >
                3L
            </button>
            <button 
                onClick={() => handleChange('waterIntakeMl', 3500)}
                className="flex-1 py-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg text-xs hover:bg-blue-100 transition font-bold"
            >
                3.5L
            </button>
            <button 
                onClick={() => handleChange('waterIntakeMl', 4000)}
                className="flex-1 py-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg text-xs hover:bg-blue-100 transition font-bold"
            >
                4L
            </button>
        </div>
        <div className="flex gap-2">
             <button 
                onClick={() => handleChange('waterIntakeMl', (stats.waterIntakeMl || 0) + 250)}
                className="flex-1 py-1.5 bg-white text-slate-500 border border-slate-200 rounded-lg text-[10px] hover:bg-slate-50 transition"
            >
                +250ml
            </button>
            <button 
                onClick={() => handleChange('waterIntakeMl', (stats.waterIntakeMl || 0) + 500)}
                className="flex-1 py-1.5 bg-white text-slate-500 border border-slate-200 rounded-lg text-[10px] hover:bg-slate-50 transition"
            >
                +500ml
            </button>
        </div>
      </div>

       {/* 3. Target Sleep (Tonight) */}
       <div className="bg-surface p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center text-slate-500">
                <Clock className="w-3.5 h-3.5 mr-2" />
                <span className="text-[10px] uppercase font-bold tracking-wider">Target Sleep (Tonight)</span>
            </div>
            <input 
                type="time" 
                value={stats.sleepTime || ''}
                onChange={(e) => handleChange('sleepTime', e.target.value)}
                className="bg-slate-50 text-slate-900 rounded p-1.5 text-xs border border-slate-200 focus:ring-1 focus:ring-primary outline-none"
            />
       </div>

    </div>
  );
};

export default StatsPanel;
