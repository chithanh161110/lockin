(function () {
  const STORAGE_KEY_V4 = 'lockin_v4_state';
  const STORAGE_KEY_V3 = 'lockin_v3_state';
  const STORAGE_KEY_V2 = 'lockin_v2_state';
  const BACKUP_CYCLE_DAYS = 7;

  const DEFAULT_SETTINGS = {
    theme: 'midnight',
    accent: '#7c5cff',
    font: 'system',
    size: 'md',
    timeFormat: '12h',
    bgEffect: 'auto',
    bgIntensity: 'subtle',
    haptics: true,
    sound: false,
    sparkles: true,
    motion: true
  };

  const THEMES = [
    { id: 'midnight', label: 'Midnight', meta: '#070910', preview: 'linear-gradient(135deg,#070910,#1e2540)' },
    { id: 'oled',     label: 'OLED',     meta: '#000000', preview: 'linear-gradient(135deg,#000000,#18181f)' },
    { id: 'emerald',  label: 'Emerald',  meta: '#050e0c', preview: 'linear-gradient(135deg,#050e0c,#173a31)' },
    { id: 'sunset',   label: 'Sunset',   meta: '#110913', preview: 'linear-gradient(135deg,#110913,#47213a)' },
    { id: 'nordic',   label: 'Nordic',   meta: '#09101d', preview: 'linear-gradient(135deg,#09101d,#1f365c)' },
    { id: 'light',    label: 'Light',    meta: '#edf1f9', preview: 'linear-gradient(135deg,#ffffff,#dce3f2)' }
  ];

  const ACCENTS = [
    { hex: '#7c5cff', hex2: '#22d3ee' },
    { hex: '#06b6d4', hex2: '#34d399' },
    { hex: '#10b981', hex2: '#22d3ee' },
    { hex: '#f43f5e', hex2: '#fb923c' },
    { hex: '#f59e0b', hex2: '#f472b6' },
    { hex: '#3b82f6', hex2: '#a78bfa' }
  ];

  const BG_EFFECTS = [
    { id: 'auto',      icon: '🎨', label: 'Auto' },
    { id: 'stars',     icon: '✨', label: 'Stars' },
    { id: 'aurora',    icon: '🌌', label: 'Aurora' },
    { id: 'fireflies', icon: '🔥', label: 'Fireflies' },
    { id: 'rain',      icon: '🌧️', label: 'Rain' },
    { id: 'snow',      icon: '❄️', label: 'Snow' },
    { id: 'cyber',     icon: '🌐', label: 'Cyber' }
  ];

  const CHANGELOG = [
    {
      version: 'v0.4.2',
      date: 'Dec 25, 2026',
      latest: true,
      title: 'Gamification Overhaul Part 2 — Live Skies & Glass Dock',
      notes: [
        'Added 6 live animated background effects (Stars + shooting stars, Aurora, Fireflies, Rain, Snow/Dust, Cyber Grid) plus Auto-Match Theme.',
        'Added Background Intensity control (Off · Subtle · Vivid) with auto-pause when hidden.',
        'Upgraded the 5-tab bottom bar into a floating frosted-glass dock so background effects shine right through.',
        'Added subtle translucent glass blur across cards, checklists, timeline & sheets.'
      ]
    },
    {
      version: 'v0.4',
      date: 'Dec 25, 2026',
      latest: false,
      title: 'Settings Overhaul, Haptics, Smart Suggest & Backups',
      notes: [
        'Redesigned Settings with 6 themes (incl. OLED & Light), accent colors, fonts, text size & gamification toggles.',
        'Added iOS 18 native switch haptic taps (+ Test button) and optional Web Audio sound pops.',
        'Added Edit "Just this day" vs "All repeating weeks" overrides on repeating slots.',
        'Added Smart Pocket Suggest ranking tasks by deadline urgency & weekly goal deficit.',
        'Added live 12h / 24h time format toggle across the whole app.',
        'Added 7-day JSON backup reminder popup (triggers at ≤ 2 days left).'
      ]
    },
    {
      version: 'v0.3',
      date: 'Dec 25, 2026',
      latest: false,
      title: '5-Tab Gamified UI, Long-Term Widget & Archive',
      notes: [
        'Added Long-Term tab for big deadline goals with sub-milestones & archive support.',
        'Added auto-swiping iOS-style Deadline Widget carousel on Home.',
        'Added Archive tab for completed/archived tasks plus this Updates Library.',
        'Reordered bottom nav to Tasks · Long-Term · Home · Schedule · Archive with locked flex shell.',
        'Fixed XS Max date/time pill alignment, spam-stacking bug & active pocket autofill flash.'
      ]
    },
    {
      version: 'v0.2',
      date: 'Dec 25, 2026',
      latest: false,
      title: '3-Layer Scheduler & Multi-File PWA',
      notes: [
        'Separated Fixed Time Blocks, Auto-Generated Time Pockets & Task Pool.',
        'Added Home Planned vs Actual 7-day bar graph with weekly switching.',
        'Added Google Calendar-style Day/Week timeline with cross-midnight Sleep blocks.'
      ]
    },
    {
      version: 'v0.1',
      date: 'Dec 25, 2026',
      latest: false,
      title: 'Initial Alpha Prototype',
      notes: [
        'Single-file iOS web scheduler preloaded with weekday & weekend class blocks.'
      ]
    }
  ];

  const pad = (n) => String(n).padStart(2, '0');
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function parseKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(key, delta) {
    const d = parseKey(key);
    d.setDate(d.getDate() + delta);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function dayDiff(fromKey, toKey) {
    const [fy, fm, fd] = fromKey.split('-').map(Number);
    const [ty, tm, td] = toKey.split('-').map(Number);
    return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
  }
  function dowOf(key) { return parseKey(key).getDay(); }
  function mondayOf(key) {
    const dow = dowOf(key);
    return addDays(key, dow === 0 ? -6 : 1 - dow);
  }
  function fmtShortDate(key) {
    return parseKey(key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function toMin(hhmm) {
    const [h, m] = (hhmm || '00:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }
  function toHHMM(min) {
    const m = Math.max(0, Math.min(1439, Math.round(min)));
    return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  }
  function fmt12(hhmm) {
    const [h, m] = (hhmm || '00:00').split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    const hr = h % 12 === 0 ? 12 : h % 12;
    return m === 0 ? `${hr}${ap}` : `${hr}:${pad(m)}${ap}`;
  }
  function fmtDur(min) {
    const m = Math.max(0, Math.round(min));
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
  }
  function fmtHrsCompact(min) {
    const h = min / 60;
    return h % 1 === 0 ? `${h}h` : `${h.toFixed(1)}h`;
  }
  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  function hexToRgba(hex, a) {
    const h = (hex || '#7c5cff').replace('#', '');
    const r = parseInt(h.slice(0, 2), 16) || 124;
    const g = parseInt(h.slice(2, 4), 16) || 92;
    const b = parseInt(h.slice(4, 6), 16) || 255;
    return `rgba(${r},${g},${b},${a})`;
  }

  function buildSampleState() {
    const tk = todayKey();
    const startOfRoutine = addDays(tk, -7);
    const examEnd = '2027-03-01';
    return {
      countdownLabel: 'Gifted Exam',
      countdownDate: examEnd,
      settings: { ...DEFAULT_SETTINGS },
      lastBackupAt: tk,
      backupDismissedOn: '',
      slotOverrides: {},
      blocks: [
        { id: 'b_sleep',  title: 'Sleep', start: '23:00', end: '06:30', type: 'permanent', days: [0,1,2,3,4,5,6], style: 'sleep' },
        { id: 'b_sch1',   title: 'School (Morning)', start: '07:00', end: '12:00', type: 'permanent', days: [1,2,3,4,5], style: 'school' },
        { id: 'b_nap',    title: 'Noon Nap', start: '12:20', end: '13:20', type: 'permanent', days: [1,2,3,4,5], style: 'nap' },
        { id: 'b_sch2',   title: 'School (Afternoon)', start: '13:30', end: '15:30', type: 'permanent', days: [1,2,3,4,5], style: 'school' },
        { id: 'b_sis',    title: 'Pick up sis', start: '16:00', end: '16:30', type: 'permanent', days: [1,2,3,4,5], style: 'life' },
        { id: 'b_ex_mw',  title: 'Extra Class', start: '19:00', end: '21:30', type: 'permanent', days: [1,3], style: 'extra' },
        { id: 'b_ex_tt',  title: 'Extra Class', start: '17:15', end: '20:00', type: 'permanent', days: [2,4], style: 'extra' },
        { id: 'b_ex_sa',  title: 'Extra Class', start: '07:00', end: '11:00', type: 'permanent', days: [6], style: 'extra' },
        { id: 'b_nap_wk', title: 'Long Noon Nap', start: '12:30', end: '15:00', type: 'permanent', days: [0,6], style: 'nap' }
      ],
      tasks: [
        {
          id: 't_exam', title: 'Gifted Student Exam', kind: 'longterm', color: '#a78bfa',
          weeklyGoalMin: 600, estMin: 90, createdAt: tk, deadline: examEnd,
          done: false, archived: false, note: 'Main push before March.',
          milestones: [
            { id: 'm1', title: 'Finish core topic notes', done: false },
            { id: 'm2', title: 'Complete 5 timed mock papers', done: false },
            { id: 'm3', title: 'Review weak-spot mistake log', done: false }
          ]
        },
        {
          id: 't_uni', title: 'Uni & Abroad Research', kind: 'longterm', color: '#f472b6',
          weeklyGoalMin: 120, estMin: 60, createdAt: tk, deadline: '2027-01-31',
          done: false, archived: false, note: 'Scholarships, requirements & shortlist.',
          milestones: [
            { id: 'm4', title: 'Shortlist 6–8 target universities', done: false },
            { id: 'm5', title: 'Check scholarship & test deadlines', done: false }
          ]
        },
        {
          id: 't_hw', title: 'School Work', kind: 'permanent', color: '#22d3ee',
          weeklyGoalMin: 420, estMin: 60, createdAt: tk, deadline: '',
          done: false, archived: false, note: 'Daily homework & revision.', milestones: []
        },
        {
          id: 't_tmp1', title: 'Weekend math worksheet', kind: 'temporary', color: '#34d399',
          estMin: 45, createdAt: addDays(tk, -2), deadline: addDays(tk, 3),
          done: false, archived: false, note: 'Sample assignment — edit or delete.', milestones: []
        }
      ],
      slots: [
        { id: 's_mw_hw',  taskId: 't_hw',   start: '17:45', end: '18:45', repeat: 'weekdays', days: [1,3], startDate: startOfRoutine, endDate: '' },
        { id: 's_mw_ex',  taskId: 't_exam', start: '22:00', end: '22:45', repeat: 'weekdays', days: [1,3], startDate: startOfRoutine, endDate: examEnd },
        { id: 's_tt_ex',  taskId: 't_exam', start: '20:30', end: '21:45', repeat: 'weekdays', days: [2,4], startDate: startOfRoutine, endDate: examEnd },
        { id: 's_tt_hw',  taskId: 't_hw',   start: '21:45', end: '22:30', repeat: 'weekdays', days: [2,4], startDate: startOfRoutine, endDate: '' },
        { id: 's_f_ex',   taskId: 't_exam', start: '17:30', end: '19:00', repeat: 'weekdays', days: [5],   startDate: startOfRoutine, endDate: examEnd },
        { id: 's_f_hw',   taskId: 't_hw',   start: '20:00', end: '21:15', repeat: 'weekdays', days: [5],   startDate: startOfRoutine, endDate: '' },
        { id: 's_sa_ex',  taskId: 't_exam', start: '15:30', end: '18:00', repeat: 'weekdays', days: [6],   startDate: startOfRoutine, endDate: examEnd },
        { id: 's_sa_hw',  taskId: 't_hw',   start: '19:30', end: '21:00', repeat: 'weekdays', days: [6],   startDate: startOfRoutine, endDate: '' },
        { id: 's_sa_uni', taskId: 't_uni',  start: '21:00', end: '22:00', repeat: 'weekdays', days: [6],   startDate: startOfRoutine, endDate: '' },
        { id: 's_su_ex1', taskId: 't_exam', start: '09:00', end: '11:30', repeat: 'weekdays', days: [0],   startDate: startOfRoutine, endDate: examEnd },
        { id: 's_su_ex2', taskId: 't_exam', start: '15:30', end: '17:00', repeat: 'weekdays', days: [0],   startDate: startOfRoutine, endDate: examEnd },
        { id: 's_su_uni', taskId: 't_uni',  start: '17:00', end: '18:00', repeat: 'weekdays', days: [0],   startDate: startOfRoutine, endDate: '' },
        { id: 's_su_hw',  taskId: 't_hw',   start: '19:30', end: '21:00', repeat: 'weekdays', days: [0],   startDate: startOfRoutine, endDate: '' }
      ],
      logs: {}
    };
  }

  function blankState() {
    return {
      countdownLabel: 'Goal',
      countdownDate: addDays(todayKey(), 60),
      settings: { ...DEFAULT_SETTINGS },
      lastBackupAt: todayKey(),
      backupDismissedOn: '',
      slotOverrides: {},
      blocks: [], tasks: [], slots: [], logs: {}
    };
  }

  function normalizeState(parsed, fromV2) {
    if (!Array.isArray(parsed.blocks)) parsed.blocks = [];
    if (!Array.isArray(parsed.tasks)) parsed.tasks = [];
    if (!Array.isArray(parsed.slots)) parsed.slots = [];
    if (!parsed.logs || typeof parsed.logs !== 'object') parsed.logs = {};
    if (!parsed.slotOverrides || typeof parsed.slotOverrides !== 'object') parsed.slotOverrides = {};
    parsed.settings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };
    if (!parsed.lastBackupAt) parsed.lastBackupAt = todayKey();
    if (typeof parsed.backupDismissedOn !== 'string') parsed.backupDismissedOn = '';

    parsed.tasks.forEach((t) => {
      if (typeof t.archived !== 'boolean') t.archived = false;
      if (!Array.isArray(t.milestones)) t.milestones = [];
      if (fromV2 && t.kind === 'permanent' && t.deadline) t.kind = 'longterm';
      if (t.kind === 'temporary' && t.done && !t.archived) {
        t.archivedAt = t.archivedAt || t.doneAt || todayKey();
      }
    });
    return parsed;
  }

  function loadState() {
    try {
      const v4 = localStorage.getItem(STORAGE_KEY_V4);
      if (v4) return normalizeState(JSON.parse(v4), false);
      const v3 = localStorage.getItem(STORAGE_KEY_V3);
      if (v3) {
        const migrated = normalizeState(JSON.parse(v3), false);
        localStorage.setItem(STORAGE_KEY_V4, JSON.stringify(migrated));
        return migrated;
      }
      const v2 = localStorage.getItem(STORAGE_KEY_V2);
      if (v2) {
        const migrated = normalizeState(JSON.parse(v2), true);
        localStorage.setItem(STORAGE_KEY_V4, JSON.stringify(migrated));
        return migrated;
      }
      return buildSampleState();
    } catch {
      return buildSampleState();
    }
  }

  function blockAppliesOn(b, dateKey) {
    if (b.type === 'temporary') return b.date === dateKey;
    return Array.isArray(b.days) && b.days.includes(dowOf(dateKey));
  }

  function slotAppliesOn(sl, dateKey) {
    if (!sl.startDate || dateKey < sl.startDate) return false;
    if (sl.endDate && dateKey > sl.endDate) return false;
    const diff = dayDiff(sl.startDate, dateKey);
    if (sl.repeat === 'none') return dateKey === sl.startDate;
    if (sl.repeat === 'daily') return true;
    if (sl.repeat === 'weekdays') return Array.isArray(sl.days) && sl.days.includes(dowOf(dateKey));
    if (sl.repeat === 'weekly') return diff % 7 === 0;
    if (sl.repeat === 'biweekly') return diff % 14 === 0;
    return false;
  }

  function mergeIntervals(list) {
    if (!list.length) return [];
    const sorted = list.map((x) => [x.startMin, x.endMin]).sort((a, b) => a[0] - b[0]);
    const merged = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      const last = merged[merged.length - 1];
      if (sorted[i][0] <= last[1]) last[1] = Math.max(last[1], sorted[i][1]);
      else merged.push(sorted[i]);
    }
    return merged;
  }

  window.LockIn = {
    HOUR_PX: 64,
    WK_HOUR_PX: 44,
    BACKUP_CYCLE_DAYS,
    TAB_ORDER: ['tasks', 'longterm', 'home', 'schedule', 'archive'],
    MON_FIRST: [1, 2, 3, 4, 5, 6, 0],
    DOW_LABELS: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    DOW_SHORT: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    SWATCHES: ['#a78bfa', '#22d3ee', '#f472b6', '#34d399', '#fbbf24', '#fb923c', '#60a5fa', '#f87171'],
    BLOCK_STYLES: {
      school:   { color: '#60a5fa', bg: 'rgba(96, 165, 250, 0.18)', text: 'inherit' },
      extra:    { color: '#fb923c', bg: 'rgba(251, 146, 60, 0.18)', text: 'inherit' },
      sleep:    { color: '#818cf8', bg: 'rgba(99, 102, 241, 0.16)', text: 'inherit' },
      nap:      { color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.17)', text: 'inherit' },
      life:     { color: '#34d399', bg: 'rgba(52, 211, 153, 0.17)', text: 'inherit' },
      personal: { color: '#f472b6', bg: 'rgba(244, 114, 182, 0.18)', text: 'inherit' }
    },
    DEFAULT_SETTINGS,
    THEMES,
    ACCENTS,
    BG_EFFECTS,
    CHANGELOG,

    state: loadState(),
    save() {
      try { localStorage.setItem(STORAGE_KEY_V4, JSON.stringify(this.state)); } catch {}
    },
    replaceState(next) {
      this.state = normalizeState(next, false);
      this.save();
    },
    buildSampleState,
    blankState,

    pad, todayKey, parseKey, addDays, dayDiff, dowOf, mondayOf,
    fmtShortDate, toMin, toHHMM, fmt12, fmtDur, fmtHrsCompact, esc, hexToRgba,

    fmtTime(hhmm) {
      if (this.state.settings && this.state.settings.timeFormat === '24h') {
        const [h, m] = (hhmm || '00:00').split(':').map(Number);
        return `${pad(h || 0)}:${pad(m || 0)}`;
      }
      return fmt12(hhmm);
    },
    fmtHrLbl(h) {
      if (this.state.settings && this.state.settings.timeFormat === '24h') return pad(h);
      if (h === 0) return '12a';
      if (h === 12) return '12p';
      return h < 12 ? `${h}a` : `${h - 12}p`;
    },

    getBackupStatus() {
      const tk = todayKey();
      const last = this.state.lastBackupAt || tk;
      const daysSince = Math.max(0, dayDiff(last, tk));
      const daysLeft = BACKUP_CYCLE_DAYS - daysSince;
      return { lastAt: last, daysSince, daysLeft, needsReminder: daysLeft <= 2, overdue: daysLeft < 0 };
    },

    isTaskActive(t) {
      if (t.archived) return false;
      if (t.kind === 'temporary' && t.done) return false;
      return true;
    },

    isTaskArchived(t) {
      return !!t.archived || (t.kind === 'temporary' && !!t.done);
    },

    getTotalLoggedMin(taskId) {
      let sum = 0;
      Object.values(this.state.logs).forEach((l) => {
        if (l && l.done && l.taskId === taskId) sum += Number(l.actualMin) || 0;
      });
      return sum;
    },

    getFixedSegments(dateKey) {
      const segs = [];
      const prevKey = addDays(dateKey, -1);
      this.state.blocks.forEach((b) => {
        const s = toMin(b.start);
        const e = toMin(b.end);
        if (blockAppliesOn(b, dateKey)) {
          if (e > s) segs.push({ startMin: s, endMin: e, block: b, cont: false });
          else segs.push({ startMin: s, endMin: 1440, block: b, cont: false, overnight: true });
        }
        if (e <= s && blockAppliesOn(b, prevKey) && e > 0) {
          segs.push({ startMin: 0, endMin: e, block: b, cont: true });
        }
      });
      return segs.sort((a, b) => a.startMin - b.startMin);
    },

    getSlotSegments(dateKey) {
      const segs = [];
      const overrides = this.state.slotOverrides || {};
      this.state.slots.forEach((sl) => {
        if (!slotAppliesOn(sl, dateKey)) return;
        const ovKey = `${sl.id}__${dateKey}`;
        const ov = overrides[ovKey];
        if (ov && ov.skipped) return;

        const useTaskId = (ov && ov.taskId) ? ov.taskId : sl.taskId;
        const useStart = (ov && ov.start) ? ov.start : sl.start;
        const useEnd = (ov && ov.end) ? ov.end : sl.end;

        const task = this.state.tasks.find((t) => t.id === useTaskId && !t.archived);
        if (!task) return;
        const s = toMin(useStart);
        const e = toMin(useEnd);
        if (e <= s) return;
        segs.push({
          startMin: s,
          endMin: e,
          slot: sl,
          task,
          logKey: ovKey,
          log: this.state.logs[ovKey] || null,
          isOverride: !!ov
        });
      });
      return segs.sort((a, b) => a.startMin - b.startMin);
    },

    computeOpenPockets(dateKey, includeSlots = true) {
      const busy = [...this.getFixedSegments(dateKey)];
      if (includeSlots) busy.push(...this.getSlotSegments(dateKey));
      const merged = mergeIntervals(busy);
      const pockets = [];
      let cursor = 0;
      merged.forEach(([s, e]) => {
        if (s - cursor >= 10) pockets.push({ startMin: cursor, endMin: s });
        cursor = Math.max(cursor, e);
      });
      if (1440 - cursor >= 10) pockets.push({ startMin: cursor, endMin: 1440 });
      return pockets;
    },

    suggestTaskForPocket(dateKey, pocketStartMin, pocketEndMin) {
      const candidates = this.state.tasks.filter((t) => this.isTaskActive(t));
      if (!candidates.length) return null;

      const tk = todayKey();
      const weekKeys = this.getWeekKeys(Math.round(dayDiff(mondayOf(tk), mondayOf(dateKey)) / 7));
      const pocketDur = Math.max(10, pocketEndMin - pocketStartMin);

      let best = null;
      candidates.forEach((t) => {
        let score = 0;
        const reasons = [];

        if (t.deadline) {
          const left = dayDiff(tk, t.deadline);
          if (left < 0) { score += 120; reasons.push(`Overdue ${Math.abs(left)}d`); }
          else if (left === 0) { score += 100; reasons.push('Due today'); }
          else if (left <= 3) { score += 80; reasons.push(`${left}d left`); }
          else if (left <= 7) { score += 55; reasons.push(`${left}d left`); }
          else if (left <= 14) { score += 35; reasons.push(`${left}d left`); }
          else if (left <= 30) { score += 20; reasons.push(`${left}d left`); }
          else if (left <= 75) { score += 12; reasons.push(`${left}d left`); }
        }

        if ((t.kind === 'longterm' || t.kind === 'permanent') && t.weeklyGoalMin > 0) {
          let doneMin = 0;
          Object.values(this.state.logs).forEach((l) => {
            if (l && l.done && l.taskId === t.id && weekKeys.includes(l.date)) doneMin += Number(l.actualMin) || 0;
          });
          const deficit = t.weeklyGoalMin - doneMin;
          if (deficit > 0) {
            score += Math.round(Math.min(1, deficit / t.weeklyGoalMin) * 65);
            reasons.push(`${fmtHrsCompact(deficit)} behind wk goal`);
          }
        }

        if (t.kind === 'temporary' && t.estMin && t.estMin <= pocketDur) {
          score += 18;
          reasons.push(`fits in ${fmtDur(t.estMin)}`);
        }

        if (t.kind === 'longterm') score += 5;
        else if (t.kind === 'temporary') score += 3;
        else score += 1;

        const prefDur = t.estMin ? Math.min(pocketDur, Math.max(15, t.estMin)) : pocketDur;
        if (!best || score > best.score) {
          best = {
            task: t,
            score,
            fitMin: prefDur,
            reason: reasons.length ? reasons.slice(0, 2).join(' · ') : 'Active task ready to schedule'
          };
        }
      });

      return best;
    },

    getDayStats(dateKey) {
      const slots = this.getSlotSegments(dateKey);
      const plannedMin = slots.reduce((acc, s) => acc + (s.endMin - s.startMin), 0);
      let actualMin = 0;
      Object.values(this.state.logs).forEach((l) => {
        if (l && l.date === dateKey && l.done) actualMin += Number(l.actualMin) || 0;
      });
      return { plannedMin, actualMin, slotCount: slots.length };
    },

    getWeekKeys(weekOffset = 0) {
      const mon = addDays(mondayOf(todayKey()), weekOffset * 7);
      return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
    },

    deadlineMeta(task) {
      if (!task.deadline) return null;
      const tk = todayKey();
      const created = task.createdAt || tk;
      const totalDays = dayDiff(created, task.deadline);
      const leftDays = dayDiff(tk, task.deadline);
      const elapsedDays = dayDiff(created, tk);

      if (task.done || task.archived) {
        const doneDay = task.doneAt || task.archivedAt || tk;
        const margin = dayDiff(doneDay, task.deadline);
        return {
          pct: 100, color: '#34d399', leftDays,
          labelLeft: `${fmtShortDate(created)} → ${fmtShortDate(task.deadline)}`,
          labelRight: margin >= 0 ? `Done (${margin}d early)` : `Done (${Math.abs(margin)}d late)`
        };
      }
      if (leftDays < 0) {
        return { pct: 100, color: '#f87171', leftDays, labelLeft: `${fmtShortDate(created)} → ${fmtShortDate(task.deadline)}`, labelRight: `Overdue ${Math.abs(leftDays)}d` };
      }
      if (leftDays === 0) {
        return { pct: 100, color: '#f87171', leftDays, labelLeft: `${fmtShortDate(created)} → ${fmtShortDate(task.deadline)}`, labelRight: 'Due today!' };
      }
      const pctElapsed = totalDays <= 0 ? 0 : Math.max(0, Math.min(100, (elapsedDays / totalDays) * 100));
      const pctLeft = 100 - pctElapsed;
      let color = '#22d3ee';
      if (pctLeft <= 15 || leftDays <= 2) color = '#f87171';
      else if (pctLeft <= 40) color = '#fbbf24';
      return {
        pct: pctElapsed, color, leftDays,
        labelLeft: `${fmtShortDate(created)} → ${fmtShortDate(task.deadline)}`,
        labelRight: `${leftDays}d left`
      };
    }
  };
})();