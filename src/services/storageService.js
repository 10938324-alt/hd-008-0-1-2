import { dailyTasks } from '../data/catalog';
import { getDateKey, getWeekKey } from '../domain/dateRules';
import { normalizeProfile } from '../domain/growthRules';

const STORAGE_KEY = 'community-growth-system-v1';

function generateInviteCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function createInitialState() {
  const now = new Date();
  return {
    currentUserId: 'user-1',
    activeProfileId: 'user-1',
    dateKey: getDateKey(now),
    weekKey: getWeekKey(now),
    dailyTasks: createDailyTaskState(),
    profiles: [
      createProfile({
        id: 'user-1',
        nickname: '当前用户',
        exp: 0,
        avatar: '',
        inviteCode: 'ABC12345',
        invitations: [
          { inviteeId: 'user-2', inviteeNickname: '林小满', invitedAt: new Date(now.getTime() - 86400000 * 10).toISOString(), rewarded: true },
          { inviteeId: 'user-3', inviteeNickname: '社区阿哲', invitedAt: new Date(now.getTime() - 86400000 * 5).toISOString(), rewarded: true },
        ],
        stats: {
          completedTasks: 0,
          signInStreak: 0,
          bestSignInStreak: 0,
          totalSignIns: 0,
        },
      }),
      createProfile({
        id: 'user-2',
        nickname: '林小满',
        exp: 740,
        avatar: '',
        weeklyExp: 180,
        lastActiveAt: new Date(now.getTime() - 3600000).toISOString(),
        inviteCode: 'LMN67890',
        invitedBy: 'ABC12345',
        stats: {
          completedTasks: 16,
          signInStreak: 5,
          bestSignInStreak: 8,
          totalSignIns: 18,
        },
      }),
      createProfile({
        id: 'user-3',
        nickname: '社区阿哲',
        exp: 1380,
        avatar: '',
        weeklyExp: 260,
        lastActiveAt: new Date(now.getTime() - 7200000).toISOString(),
        inviteCode: 'XYZ24680',
        invitedBy: 'ABC12345',
        stats: {
          completedTasks: 28,
          signInStreak: 3,
          bestSignInStreak: 12,
          totalSignIns: 32,
        },
      }),
      createProfile({
        id: 'user-4',
        nickname: '晚风记录员',
        exp: 2320,
        avatar: '',
        weeklyExp: 90,
        lastActiveAt: new Date(now.getTime() - 10800000).toISOString(),
        inviteCode: 'PQR13579',
        stats: {
          completedTasks: 45,
          signInStreak: 1,
          bestSignInStreak: 15,
          totalSignIns: 53,
        },
      }),
    ],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return normalizeState(JSON.parse(raw));
  } catch (error) {
    console.warn('读取社区成长系统数据失败，已使用初始数据。', error);
    return createInitialState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearState() {
  localStorage.removeItem(STORAGE_KEY);
}

export function createDailyTaskState() {
  return dailyTasks.map((task) => ({
    id: task.id,
    progress: 0,
    claimed: false,
  }));
}

export function createProfile(payload = {}) {
  return normalizeProfile({
    id: payload.id || crypto.randomUUID(),
    nickname: payload.nickname || '新成员',
    avatar: payload.avatar || '',
    exp: Number(payload.exp || 0),
    weeklyExp: Number(payload.weeklyExp || 0),
    lastSignInDate: payload.lastSignInDate || '',
    lastActiveAt: payload.lastActiveAt || new Date().toISOString(),
    inviteCode: payload.inviteCode || generateInviteCode(),
    invitedBy: payload.invitedBy || '',
    invitations: Array.isArray(payload.invitations) ? payload.invitations : [],
    stats: {
      completedTasks: Number(payload.stats?.completedTasks || 0),
      signInStreak: Number(payload.stats?.signInStreak || 0),
      bestSignInStreak: Number(payload.stats?.bestSignInStreak || 0),
      totalSignIns: Number(payload.stats?.totalSignIns || 0),
    },
  });
}

function normalizeState(state) {
  const initialState = createInitialState();
  return {
    ...initialState,
    ...state,
    dailyTasks: normalizeDailyTasks(state.dailyTasks),
    profiles: Array.isArray(state.profiles) && state.profiles.length
      ? state.profiles.map((profile) => createProfile(profile))
      : initialState.profiles,
  };
}

function normalizeDailyTasks(tasks = []) {
  return dailyTasks.map((task) => {
    const saved = tasks.find((entry) => entry.id === task.id);
    return {
      id: task.id,
      progress: Math.min(task.goal, Math.max(0, Number(saved?.progress || 0))),
      claimed: Boolean(saved?.claimed),
    };
  });
}
