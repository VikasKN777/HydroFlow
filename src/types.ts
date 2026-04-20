/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LogEntry {
  id: string;
  amount: number; // in ml
  timestamp: number;
}

export interface DailyGoal {
  date: string; // YYYY-MM-DD
  goal: number; // in ml
}

export interface UserSettings {
  dailyGoal: number; // default goal in ml
  reminderInterval: number; // in minutes
  notificationsEnabled: boolean;
}

export const DEFAULT_GOAL = 2000; // 2L
export const DRINK_SIZES = [
  { label: 'Small Cup', amount: 200, icon: 'Droplet' },
  { label: 'Medium Glass', amount: 300, icon: 'GlassWater' },
  { label: 'Large Bottle', amount: 500, icon: 'Beer' }, // Using Beer since Bottle is missing from base lucide sometimes, but let's check lucide
  { label: 'Custom', amount: 0, icon: 'Plus' },
];
