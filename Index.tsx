import React, { useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAppData } from '@/hooks/useAppData';
import { useTheme } from '@/hooks/useTheme';
import { FocusArea } from '@/lib/types';
import AuthPage from '@/pages/AuthPage';
import MonthlyScreen from '@/components/MonthlyScreen';
import WeeklyScreen from '@/components/WeeklyScreen';
import DailyScreen from '@/components/DailyScreen';
import HabitsScreen from '@/components/HabitsScreen';
import NotesScreen from '@/components/NotesScreen';
import FocusModal from '@/components/FocusModal';
import HabitModal from '@/components/HabitModal';

type Screen = 'monthly' | 'weekly' | 'daily' | 'habits' | 'notes';

const NAV_ITEMS: { key: Screen; icon: string; label: string }[] = [
  { key: 'monthly', icon: '◎', label: 'Monthly' },
  { key: 'weekly', icon: '▦', label: 'Weekly' },
  { key: 'daily', icon: '◷', label: 'Daily' },
  { key: 'habits', icon: '◈', label: 'Habits' },
  { key: 'notes', icon: '◻', label: 'Notes' },
];

export default function Index() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme();
  const { getMonth, updateMonth, loaded } = useAppData();

  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [currentWeek, setCurrentWeek] = useState(0);
  const [currentDay, setCurrentDay] = useState(now.getDate() - 1);
  const [screen, setScreen] = useState<Screen>('monthly');

  const [focusModalOpen, setFocusModalOpen] = useState(false);
  const [editingFocusIdx, setEditingFocusIdx] = useState<number | undefined>();
  const [habitModalOpen, setHabitModalOpen] = useState(false);

  // Show loading while auth is resolving
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    );
  }

  // Show auth page if not logged in
  if (!user) {
    return <AuthPage />;
  }

  // Show loading while data loads from cloud
  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground text-sm">Syncing your data...</div>
      </div>
    );
  }

  const monthData = getMonth(currentMonth, currentYear);
  const onUpdate = (updater: Parameters<typeof updateMonth>[2]) => updateMonth(currentMonth, currentYear, updater);

  const changeMonth = (dir: number) => {
    let m = currentMonth + dir;
    let y = currentYear;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setCurrentMonth(m);
    setCurrentYear(y);
  };

  const changeWeek = (dir: number) => {
    setCurrentWeek(w => Math.max(0, Math.min(3, w + dir)));
  };

  const openFocusModal = (idx?: number) => {
    setEditingFocusIdx(idx);
    setFocusModalOpen(true);
  };

  const saveFocus = (focus: FocusArea) => {
    onUpdate(m => {
      const focuses = [...m.focuses];
      if (editingFocusIdx !== undefined) {
        focuses[editingFocusIdx] = focus;
      } else {
        focuses.push(focus);
      }
      return { ...m, focuses };
    });
  };

  const saveHabit = (name: string, target: number) => {
    onUpdate(m => ({
      ...m,
      habits: {
        ...m.habits,
        list: [...(m.habits?.list || []), { name, target }],
      },
    }));
  };

  return (
    <div className="flex flex-col min-h-screen max-w-[480px] mx-auto bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 pt-4 sticky top-0 bg-background z-50">
        <span className="text-lg font-semibold tracking-tight text-foreground">intentional</span>
        <div className="flex gap-2 items-center">
          <button
            onClick={toggleTheme}
            className="w-9 h-9 border border-border rounded-lg bg-secondary flex items-center justify-center text-muted-foreground text-base cursor-pointer hover:bg-accent"
            title="Toggle theme"
          >
            {isDark ? '☾' : '☀'}
          </button>
          <button
            onClick={signOut}
            className="w-9 h-9 border border-border rounded-lg bg-secondary flex items-center justify-center text-muted-foreground text-xs cursor-pointer hover:bg-accent"
            title="Sign out"
          >
            ⏻
          </button>
        </div>
      </div>

      {/* Screen content */}
      {screen === 'monthly' && (
        <MonthlyScreen
          month={currentMonth} year={currentYear} data={monthData}
          currentWeek={currentWeek} onChangeMonth={changeMonth}
          onUpdate={onUpdate} onOpenFocusModal={openFocusModal}
        />
      )}
      {screen === 'weekly' && (
        <WeeklyScreen
          month={currentMonth} year={currentYear} data={monthData}
          currentWeek={currentWeek} onChangeWeek={changeWeek} onUpdate={onUpdate}
        />
      )}
      {screen === 'daily' && (
        <DailyScreen
          month={currentMonth} year={currentYear} data={monthData}
          currentDay={currentDay} onSelectDay={setCurrentDay} onUpdate={onUpdate}
        />
      )}
      {screen === 'habits' && (
        <HabitsScreen
          month={currentMonth} year={currentYear} data={monthData}
          onUpdate={onUpdate} onOpenHabitModal={() => setHabitModalOpen(true)}
        />
      )}
      {screen === 'notes' && (
        <NotesScreen data={monthData} onUpdate={onUpdate} />
      )}

      {/* Bottom nav */}
      <nav className="flex bg-background border-t border-border pb-5 pt-2 sticky bottom-0">
        {NAV_ITEMS.map(item => (
          <button
            key={item.key}
            onClick={() => setScreen(item.key)}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 border-0 bg-transparent cursor-pointer text-[10px] transition-colors
              ${screen === item.key ? 'text-foreground' : 'text-muted-foreground'}`}
          >
            <span className={`text-xl leading-none ${screen === item.key ? 'scale-110' : ''} transition-transform`}>
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <FocusModal
        open={focusModalOpen}
        editingFocus={editingFocusIdx !== undefined ? monthData.focuses[editingFocusIdx] : undefined}
        onClose={() => setFocusModalOpen(false)}
        onSave={saveFocus}
      />
      <HabitModal
        open={habitModalOpen}
        onClose={() => setHabitModalOpen(false)}
        onSave={saveHabit}
      />
    </div>
  );
}
