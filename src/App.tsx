/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Droplet, 
  GlassWater, 
  Settings as SettingsIcon, 
  History as HistoryIcon, 
  Plus, 
  Bell, 
  BellOff,
  Trash2,
  Trophy,
  ChevronLeft,
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { format, subDays, startOfDay, isSameDay, parseISO } from 'date-fns';
import confetti from 'canvas-confetti';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

import { LogEntry, UserSettings, DEFAULT_GOAL, DRINK_SIZES } from './types.ts';
import { cn } from './lib/utils.ts';

export default function App() {
  // --- State ---
  const [logs, setLogs] = useState<LogEntry[]>(() => {
    const saved = localStorage.getItem('hydroflow_logs');
    return saved ? JSON.parse(saved) : [];
  });

  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = localStorage.getItem('hydroflow_settings');
    return saved ? JSON.parse(saved) : {
      dailyGoal: DEFAULT_GOAL,
      reminderInterval: 60,
      notificationsEnabled: false,
    };
  });

  const [view, setView] = useState<'main' | 'stats' | 'settings'>('main');
  const [showConfetti, setShowConfetti] = useState(false);

  // --- Persistence ---
  useEffect(() => {
    localStorage.setItem('hydroflow_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('hydroflow_settings', JSON.stringify(settings));
  }, [settings]);

  // --- Calculations ---
  const today = startOfDay(new Date());
  const todayLogs = logs.filter(log => isSameDay(new Date(log.timestamp), today));
  const totalToday = todayLogs.reduce((sum, log) => sum + log.amount, 0);
  const progressPercent = Math.min(Math.round((totalToday / settings.dailyGoal) * 100), 100);

  // --- Handlers ---
  const addWater = (amount: number) => {
    const newEntry: LogEntry = {
      id: crypto.randomUUID(),
      amount,
      timestamp: Date.now(),
    };
    const newLogs = [...logs, newEntry];
    setLogs(newLogs);

    // Check for goal completion
    const newTotal = totalToday + amount;
    if (newTotal >= settings.dailyGoal && totalToday < settings.dailyGoal) {
      triggerConfetti();
    }
  };

  const deleteLog = (id: string) => {
    setLogs(logs.filter(l => l.id !== id));
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#0077ff', '#00aaff', '#ffffff']
    });
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3000);
  };

  // --- Chart Data ---
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const date = subDays(new Date(), 6 - i);
    const dayLogs = logs.filter(log => isSameDay(new Date(log.timestamp), date));
    const total = dayLogs.reduce((sum, log) => sum + log.amount, 0);
    return {
      name: format(date, 'EEE'),
      amount: total,
    };
  });

  // --- Notifications ---
  const requestNotifications = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setSettings(prev => ({ ...prev, notificationsEnabled: true }));
      }
    }
  };

  useEffect(() => {
    if (!settings.notificationsEnabled) return;

    const interval = setInterval(() => {
      if (Notification.permission === 'granted') {
        new Notification('Time to hydrate!', {
          body: 'Stay refreshed with a glass of water.',
          icon: '/favicon.ico' // Or a public water icon
        });
      }
    }, settings.reminderInterval * 60 * 1000);

    return () => clearInterval(interval);
  }, [settings.notificationsEnabled, settings.reminderInterval]);

  return (
    <div className="min-h-screen py-10 px-4 md:px-0 flex items-center justify-center">
      <div className="glass-effect w-full max-w-5xl min-h-[700px] rounded-[40px] shadow-2xl flex flex-col md:flex-row overflow-hidden border border-white/40">
        
        {/* Sidebar / Left Panel */}
        <aside className="w-full md:w-[340px] glass-card md:bg-white/15 p-10 flex flex-col items-center border-b md:border-b-0 md:border-r border-white/30">
          <div className="flex items-center gap-2 mb-10 w-full justify-center md:justify-start">
            <div className="w-8 h-8 rounded-lg bg-glass-accent flex items-center justify-center text-white shadow-lg shadow-sky-400/20">
              <Droplet size={20} fill="currentColor" />
            </div>
            <h1 className="font-bold text-xl tracking-tight text-glass-heading">HydroFlow</h1>
          </div>

          {/* Progress Circle - Themed */}
          <div className="relative w-56 h-56 rounded-full flex items-center justify-center mb-10 group" style={{
            background: `conic-gradient(var(--color-glass-accent) 0% ${progressPercent}%, rgba(255,255,255,0.2) ${progressPercent}% 100%)`
          }}>
            {/* Inner glass overlay */}
            <div className="absolute inset-[15px] rounded-full bg-white/40 backdrop-blur-md flex flex-col items-center justify-center text-center shadow-inner">
              <motion.span 
                key={totalToday}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-5xl font-black text-glass-heading drop-shadow-sm"
              >
                {Math.round(progressPercent)}%
              </motion.span>
              <p className="text-glass-text font-bold mt-1 uppercase tracking-widest text-[10px] opacity-80">Hydrated</p>
            </div>
          </div>

          <div className="text-center w-full space-y-2 mb-10">
            <h2 className="text-3xl font-black text-glass-heading">{totalToday.toLocaleString()} ml</h2>
            <p className="text-sm font-medium text-glass-text opacity-70 italic">Daily Goal: {settings.dailyGoal.toLocaleString()} ml</p>
          </div>

          {/* Next Reminder Card */}
          <div className="glass-card w-full p-6 rounded-3xl shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Bell size={14} className="text-glass-accent" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-glass-text">Next Reminder</p>
            </div>
            <p className="text-lg font-bold text-glass-heading">
              {settings.notificationsEnabled 
                ? `Drink 250ml in ${settings.reminderInterval} mins`
                : "Reminders are off"}
            </p>
          </div>

          <div className="mt-auto pt-10 text-center">
            <p className="text-xs font-medium text-glass-text opacity-60">Keep it up!</p>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-8 md:p-12 overflow-y-auto">
          <AnimatePresence mode="wait">
            {view === 'main' && (
              <motion.div 
                key="main"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-12"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-black text-glass-heading tracking-tight">Quick Log</h3>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => settings.notificationsEnabled ? setSettings(p => ({ ...p, notificationsEnabled: false })) : requestNotifications()}
                      className={cn(
                        "p-2.5 rounded-2xl transition-all glass-card",
                        settings.notificationsEnabled ? "text-glass-accent shadow-lg shadow-sky-400/10" : "text-slate-400"
                      )}
                    >
                      {settings.notificationsEnabled ? <Bell size={20} /> : <BellOff size={20} />}
                    </button>
                    <button 
                      onClick={() => setView('settings')}
                      className="p-2.5 text-slate-400 glass-card rounded-2xl hover:text-glass-heading transition-all"
                    >
                      <SettingsIcon size={20} />
                    </button>
                  </div>
                </div>

                {/* Status Grid from Design */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="glass-card p-6 rounded-3xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-glass-text mb-2">Completion Status</p>
                    <h3 className="text-3xl font-black text-glass-heading">
                      {totalToday >= settings.dailyGoal ? "Goal Met!" : `${settings.dailyGoal - totalToday}ml Left`}
                    </h3>
                  </div>
                  <div className="glass-card p-6 rounded-3xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-glass-text mb-2">Hydration Score</p>
                    <h3 className="text-3xl font-black text-glass-heading">{Math.round((totalToday/settings.dailyGoal) * 100)} / 100</h3>
                  </div>
                </div>

                {/* Quick Add Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {DRINK_SIZES.slice(0, 3).map((size) => (
                    <button
                      key={size.label}
                      onClick={() => addWater(size.amount)}
                      className="bg-glass-accent text-white font-bold py-4 px-6 rounded-2xl shadow-xl shadow-sky-500/30 hover:scale-105 active:scale-95 transition-all flex flex-col items-center justify-center gap-1"
                    >
                      <span className="text-lg">+{size.amount}ml</span>
                      <span className="text-[10px] opacity-80 uppercase tracking-widest">{size.label}</span>
                    </button>
                  ))}
                </div>

                {/* Recent Activity */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-glass-heading tracking-tight">Recent Activity</h3>
                    <button 
                      onClick={() => setView('stats')}
                      className="text-sm font-bold text-glass-accent hover:underline"
                    >
                      View Insights
                    </button>
                  </div>
                  
                  <div className="glass-card rounded-[32px] overflow-hidden p-2">
                    {todayLogs.length === 0 ? (
                      <div className="p-12 text-center">
                        <p className="text-glass-text text-sm opacity-60 italic">Stay ahead of your thirst.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-white/20">
                        {todayLogs.slice().reverse().map((log) => (
                          <div key={log.id} className="flex items-center justify-between p-5 transition-colors hover:bg-white/10 group">
                            <div className="flex items-center gap-4">
                              <div className="p-2.5 bg-glass-accent/10 text-glass-accent rounded-xl">
                                <Droplet size={18} fill="currentColor" />
                              </div>
                              <div>
                                <p className="font-bold text-glass-heading">{log.amount} ml</p>
                                <p className="text-xs text-glass-text opacity-70">{format(log.timestamp, 'h:mm a')}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="bg-sky-100 text-glass-accent px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">+ {log.amount}ml</span>
                              <button 
                                onClick={() => deleteLog(log.id)}
                                className="p-2 text-slate-300 opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {view === 'stats' && (
              <motion.div 
                key="stats"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-10"
              >
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setView('main')}
                    className="p-3 text-glass-text glass-card rounded-2xl transition-all"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <h2 className="text-3xl font-black text-glass-heading tracking-tight">Hydration Insights</h2>
                </div>

                <div className="glass-card p-8 rounded-[40px] shadow-sm">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <p className="text-[10px] font-black text-glass-text uppercase tracking-widest mb-1">7-Day Trend</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black text-glass-heading">
                          {Math.round(chartData.reduce((s, d) => s + d.amount, 0) / 7).toLocaleString()}
                        </span>
                        <span className="text-glass-text font-bold text-sm opacity-60 uppercase">avg ml/day</span>
                      </div>
                    </div>
                    <div className="p-4 bg-green-100 text-green-600 rounded-2xl">
                      <TrendingUp size={28} />
                    </div>
                  </div>

                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-glass-accent)" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="var(--color-glass-accent)" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.2)" />
                        <XAxis 
                          dataKey="name" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: 'var(--color-glass-text)', fontSize: 12, fontWeight: 600 }}
                        />
                        <YAxis hide />
                        <Tooltip 
                          contentStyle={{ 
                            background: 'rgba(255, 255, 255, 0.8)', 
                            backdropFilter: 'blur(10px)',
                            borderRadius: '20px', 
                            border: '1px solid rgba(255,255,255,0.4)', 
                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                          }}
                          itemStyle={{ color: 'var(--color-glass-heading)', fontWeight: 800 }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="amount" 
                          stroke="var(--color-glass-accent)" 
                          strokeWidth={4}
                          fillOpacity={1} 
                          fill="url(#colorAmt)" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-xl font-black text-glass-heading tracking-tight">Health Awareness</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="p-6 bg-glass-accent text-white rounded-[32px] shadow-xl shadow-sky-500/20">
                      <p className="text-sm font-medium leading-relaxed italic">
                        "Drinking water before meals can boost metabolism by 24-30% and help with weight control."
                      </p>
                    </div>
                    <div className="p-6 glass-card rounded-[32px] text-glass-text text-sm leading-relaxed">
                      <p className="font-black text-glass-heading mb-1 text-base">Brain Power</p>
                      Your brain is 75% water. Even mild dehydration can impair energy levels and focus.
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {view === 'settings' && (
              <motion.div 
                key="settings"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-10"
              >
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setView('main')}
                    className="p-3 text-glass-text glass-card rounded-2xl shadow-sm transition-all"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <h2 className="text-3xl font-black text-glass-heading tracking-tight">Preferences</h2>
                </div>

                <div className="grid grid-cols-1 gap-8">
                  <section className="glass-card p-10 rounded-[40px] shadow-sm space-y-6 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <Droplet className="text-glass-accent" size={24} fill="currentColor" />
                      <h3 className="text-xl font-black text-glass-heading">Daily Water Goal</h3>
                    </div>
                    <div className="flex items-center justify-center gap-8">
                      <button 
                        onClick={() => setSettings(p => ({ ...p, dailyGoal: Math.max(500, p.dailyGoal - 100) }))}
                        className="w-14 h-14 glass-card rounded-2xl flex items-center justify-center text-glass-text hover:bg-white/40 transition-all font-bold text-2xl"
                      >
                        -
                      </button>
                      <div className="flex flex-col">
                        <span className="text-5xl font-black text-glass-heading">{settings.dailyGoal}</span>
                        <span className="text-xs font-black text-glass-text uppercase tracking-widest opacity-60">Milliliters</span>
                      </div>
                      <button 
                        onClick={() => setSettings(p => ({ ...p, dailyGoal: p.dailyGoal + 100 }))}
                        className="w-14 h-14 bg-glass-accent text-white rounded-2xl flex items-center justify-center shadow-lg shadow-sky-500/20 hover:scale-110 active:scale-95 transition-all font-bold text-2xl"
                      >
                        +
                      </button>
                    </div>
                    <p className="text-[10px] text-glass-text font-bold uppercase tracking-widest opacity-60">Personalized target based on your needs.</p>
                  </section>

                  <section className="glass-card p-10 rounded-[40px] shadow-sm space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Bell className="text-glass-accent" size={24} />
                        <h3 className="text-xl font-black text-glass-heading">Smart Reminders</h3>
                      </div>
                      <button 
                        onClick={() => setSettings(p => ({ ...p, notificationsEnabled: !p.notificationsEnabled }))}
                        className={cn(
                          "w-16 h-8 rounded-full transition-all relative",
                          settings.notificationsEnabled ? "bg-glass-accent shadow-lg shadow-sky-400/30" : "bg-white/30"
                        )}
                      >
                        <div className={cn(
                          "absolute top-1 w-6 h-6 rounded-full bg-white transition-all shadow-sm",
                          settings.notificationsEnabled ? "left-9" : "left-1"
                        )} />
                      </button>
                    </div>
                    
                    {settings.notificationsEnabled && (
                      <div className="space-y-6 pt-4">
                        <div className="flex justify-between items-end">
                          <p className="text-sm font-black text-glass-heading uppercase tracking-widest">Interval</p>
                          <p className="text-3xl font-black text-glass-accent">{settings.reminderInterval} <span className="text-xs uppercase">min</span></p>
                        </div>
                        <input 
                          type="range" 
                          min="15" 
                          max="180" 
                          step="15"
                          value={settings.reminderInterval}
                          onChange={(e) => setSettings(p => ({ ...p, reminderInterval: parseInt(e.target.value) }))}
                          className="w-full h-3 bg-white/30 rounded-full appearance-none cursor-pointer accent-glass-accent"
                        />
                      </div>
                    )}
                  </section>

                  <button 
                    onClick={() => {
                      if (confirm('Permanently delete all logs?')) {
                        setLogs([]);
                        alert('Data cleared.');
                      }
                    }}
                    className="w-full py-6 text-red-500 font-black text-sm uppercase tracking-[0.2em] glass-card hover:bg-red-50/30 transition-all rounded-[40px]"
                  >
                    Factory Reset Utility
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Global CSS for wave and layout adjustments */}
      <style>{`
        @keyframes wave {
          0% { transform: translateX(-50%); }
          50% { transform: translateX(-25%); }
          100% { transform: translateX(-50%); }
        }
        
        /* Modern Scrollbar for glass container */
        ::-webkit-scrollbar {
          width: 8px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(3, 105, 161, 0.1);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(3, 105, 161, 0.2);
        }
      `}</style>
    </div>
  );
}
