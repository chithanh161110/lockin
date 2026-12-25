(function () {
  const E = window.LockIn;

  // Register offline service worker (only when served over http/https)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  let activeTab = 'home';
  let homeWeekOffset = 0;
  let homeSelectedDayKey = E.todayKey();
  let schedDateKey = E.todayKey();
  let schedView = 'day';
  let taskFilter = 'all';
  let didAutoScrollTimeline = false;

  let editBlockId = null;
  let editTaskId = null;
  let editSlotId = null;
  let editLogKey = null;
  let pickedTaskColor = E.SWATCHES[0];

  let toastTimer;
  function toast(msg, actLabel, actFn) {
    const el = document.getElementById('toast');
    document.getElementById('toastTxt').textContent = msg;
    const btn = document.getElementById('toastAct');
    if (actLabel && actFn) {
      btn.textContent = actLabel;
      btn.style.display = 'inline';
      btn.onclick = () => { el.classList.remove('show'); actFn(); };
    } else {
      btn.style.display = 'none';
    }
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function toggleSlotDone(seg) {
    if (seg.log && seg.log.done) {
      delete E.state.logs[seg.logKey];
      E.save();
      renderAll();
      toast('Unchecked');
    } else {
      const planned = seg.endMin - seg.startMin;
      E.state.logs[seg.logKey] = {
        slotId: seg.slot.id,
        taskId: seg.task.id,
        date: seg.logKey.split('__')[1],
        plannedMin: planned,
        actualMin: planned,
        done: true
      };
      E.save();
      renderAll();
      toast(`Logged ${E.fmtDur(planned)}`, 'Edit min', () => openLogModal(seg.logKey));
    }
  }

  function renderHeader() {
    const now = new Date();
    document.getElementById('todayLabel').textContent = now.toLocaleDateString(undefined, {
      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
    });
    document.getElementById('countdownLbl').textContent = E.state.countdownLabel || 'Goal';
    if (E.state.countdownDate) {
      const diff = E.dayDiff(E.todayKey(), E.state.countdownDate);
      document.getElementById('countdownDays').textContent = diff >= 0 ? `${diff}d` : 'Done';
    } else {
      document.getElementById('countdownDays').textContent = '—';
    }
  }

  // HOME
  function renderHome() {
    const tk = E.todayKey();
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();

    const liveEl = document.getElementById('homeLiveStrip');
    const todaySlots = E.getSlotSegments(tk);
    const todayFixed = E.getFixedSegments(tk);
    const openNowPockets = E.computeOpenPockets(tk, true);

    const activeSlot = todaySlots.find((s) => nowMin >= s.startMin && nowMin < s.endMin);
    const activeFixed = todayFixed.find((f) => nowMin >= f.startMin && nowMin < f.endMin);
    const nextPocket = openNowPockets.find((p) => p.endMin > nowMin);

    if (activeSlot) {
      liveEl.innerHTML = `
        <div>
          <div class="live-tag">● Active Assigned Task</div>
          <div class="live-title">${E.esc(activeSlot.task.title)}</div>
          <div class="live-meta">${E.fmt12(E.toHHMM(activeSlot.startMin))}–${E.fmt12(E.toHHMM(activeSlot.endMin))} · ${E.fmtDur(activeSlot.endMin - nowMin)} left</div>
        </div>
        <button class="btn btn-primary btn-sm" id="homeCheckActive">${activeSlot.log && activeSlot.log.done ? 'Done ✓' : 'Tick Done'}</button>
      `;
      document.getElementById('homeCheckActive').onclick = () => toggleSlotDone(activeSlot);
    } else if (activeFixed) {
      const st = E.BLOCK_STYLES[activeFixed.block.style] || E.BLOCK_STYLES.school;
      liveEl.innerHTML = `
        <div>
          <div class="live-tag" style="color:${st.color}">● Fixed Block</div>
          <div class="live-title">${E.esc(activeFixed.block.title)}</div>
          <div class="live-meta">${E.fmt12(E.toHHMM(activeFixed.startMin))}–${E.fmt12(E.toHHMM(activeFixed.endMin))} · ${E.fmtDur(activeFixed.endMin - nowMin)} left</div>
        </div>
        <button class="btn btn-sm" id="homePeekSched">Calendar</button>
      `;
      document.getElementById('homePeekSched').onclick = () => switchTab('schedule');
    } else if (nextPocket) {
      const isNow = nowMin >= nextPocket.startMin;
      const start = Math.max(nowMin, nextPocket.startMin);
      liveEl.innerHTML = `
        <div>
          <div class="live-tag pocket">● ${isNow ? 'Open Pocket Now' : `Next Pocket in ${E.fmtDur(nextPocket.startMin - nowMin)}`}</div>
          <div class="live-title">${E.fmtDur(nextPocket.endMin - start)} free window</div>
          <div class="live-meta">${E.fmt12(E.toHHMM(nextPocket.startMin))} – ${E.fmt12(E.toHHMM(nextPocket.endMin))}</div>
        </div>
        <button class="btn btn-primary btn-sm" id="homeSlotNow">Assign</button>
      `;
      document.getElementById('homeSlotNow').onclick = () => openSlotModal(null, tk, E.toHHMM(nextPocket.startMin), E.toHHMM(nextPocket.endMin));
    } else {
      liveEl.innerHTML = `<div><div class="live-tag">All Wrapped</div><div class="live-title">Rest up for tomorrow</div></div>`;
    }

    const weekKeys = E.getWeekKeys(homeWeekOffset);
    document.getElementById('homeWkRange').textContent = `${E.fmtShortDate(weekKeys[0])} – ${E.fmtShortDate(weekKeys[6])}`;

    const dayStats = weekKeys.map((dk) => ({ dk, ...E.getDayStats(dk) }));
    const totalPlanned = dayStats.reduce((a, x) => a + x.plannedMin, 0);
    const totalActual = dayStats.reduce((a, x) => a + x.actualMin, 0);
    const pct = totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 100) : 0;

    document.getElementById('homeActualBig').innerHTML = `${E.fmtHrsCompact(totalActual)} <small>/ ${E.fmtHrsCompact(totalPlanned)}</small>`;
    document.getElementById('homePctPill').textContent = `${pct}%`;

    const maxVal = Math.max(60, ...dayStats.map((x) => Math.max(x.plannedMin, x.actualMin)));
    if (!weekKeys.includes(homeSelectedDayKey)) homeSelectedDayKey = weekKeys.includes(tk) ? tk : weekKeys[0];

    const chart = document.getElementById('homeChart');
    chart.innerHTML = dayStats.map((ds) => {
      const pH = Math.round((ds.plannedMin / maxVal) * 100);
      const aH = Math.round((ds.actualMin / maxVal) * 100);
      return `
        <div class="chart-col ${ds.dk === tk ? 'is-today' : ''} ${ds.dk === homeSelectedDayKey ? 'active-col' : ''}" data-dk="${ds.dk}">
          <div class="bar-pair">
            <div class="g-bar planned" style="height:${ds.plannedMin ? Math.max(4, pH) : 2}%"></div>
            <div class="g-bar actual" style="height:${ds.actualMin ? Math.max(4, aH) : 2}%"></div>
          </div>
          <div class="chart-lbl">${E.DOW_LABELS[E.dowOf(ds.dk)]}</div>
        </div>
      `;
    }).join('');
    chart.querySelectorAll('.chart-col').forEach((col) => {
      col.onclick = () => { homeSelectedDayKey = col.dataset.dk; renderHome(); };
    });

    const selStat = dayStats.find((x) => x.dk === homeSelectedDayKey) || dayStats[0];
    document.getElementById('homeChartTip').innerHTML = `
      <span><strong>${E.DOW_SHORT[E.dowOf(selStat.dk)]}, ${E.fmtShortDate(selStat.dk)}</strong>: ${E.fmtDur(selStat.actualMin)} actual · ${E.fmtDur(selStat.plannedMin)} planned</span>
      <button class="btn btn-sm" id="jumpDayBtn">View Day</button>
    `;
    document.getElementById('jumpDayBtn').onclick = () => {
      schedDateKey = selStat.dk;
      schedView = 'day';
      switchTab('schedule');
    };

    const permTasks = E.state.tasks.filter((t) => t.kind === 'permanent');
    const goalsEl = document.getElementById('homeGoalsList');
    if (!permTasks.length) {
      goalsEl.innerHTML = `<div class="muted">No permanent goals yet. Add one in Tasks!</div>`;
    } else {
      goalsEl.innerHTML = permTasks.map((t) => {
        let actMin = 0;
        let planMin = 0;
        weekKeys.forEach((dk) => {
          E.getSlotSegments(dk).forEach((s) => { if (s.task.id === t.id) planMin += s.endMin - s.startMin; });
        });
        Object.values(E.state.logs).forEach((l) => {
          if (l && l.done && l.taskId === t.id && weekKeys.includes(l.date)) actMin += Number(l.actualMin) || 0;
        });
        const goal = t.weeklyGoalMin || 60;
        return `
          <div class="goal-row">
            <div class="goal-head">
              <span class="g-name"><i class="dot" style="background:${t.color}"></i>${E.esc(t.title)}</span>
              <span class="g-val">${E.fmtHrsCompact(actMin)} / ${E.fmtHrsCompact(goal)} (${E.fmtHrsCompact(planMin)} plan)</span>
            </div>
            <div class="track"><div class="fill" style="width:${Math.min(100, (actMin / goal) * 100).toFixed(1)}%;background:${t.color}"></div></div>
          </div>
        `;
      }).join('');
    }

    const todayEl = document.getElementById('homeTodayList');
    if (!todaySlots.length) {
      todayEl.innerHTML = `<div class="muted">No tasks slotted for today yet. Tap a pocket in Schedule!</div>`;
    } else {
      todayEl.innerHTML = todaySlots.map((s) => {
        const done = !!(s.log && s.log.done);
        return `
          <div class="chk-row ${done ? 'done' : ''}">
            <button class="chk-box ${done ? 'checked' : ''}" data-htog="${E.esc(s.logKey)}">${done ? '✓' : ''}</button>
            <div class="chk-info">
              <div class="chk-title">${E.esc(s.task.title)}</div>
              <div class="chk-meta">${E.fmt12(E.toHHMM(s.startMin))}–${E.fmt12(E.toHHMM(s.endMin))} · ${E.fmtDur(s.endMin - s.startMin)}${s.slot.repeat !== 'none' ? ' · ↻' : ''}</div>
            </div>
            ${done ? `<button class="edit-min-pill" data-hlog="${E.esc(s.logKey)}">${E.fmtDur(s.log.actualMin)} · edit</button>` : ''}
          </div>
        `;
      }).join('');
      todayEl.querySelectorAll('[data-htog]').forEach((btn) => {
        btn.onclick = () => {
          const seg = todaySlots.find((x) => x.logKey === btn.dataset.htog);
          if (seg) toggleSlotDone(seg);
        };
      });
      todayEl.querySelectorAll('[data-hlog]').forEach((btn) => {
        btn.onclick = () => openLogModal(btn.dataset.hlog);
      });
    }
  }

  // SCHEDULE
  function renderSchedule() {
    document.getElementById('schedViewSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.sv === schedView);
    });
    const tk = E.todayKey();
    const weekKeys = E.getWeekKeys(Math.round(E.dayDiff(E.mondayOf(tk), E.mondayOf(schedDateKey)) / 7));

    document.getElementById('schedDateLbl').textContent = schedView === 'day'
      ? `${E.DOW_SHORT[E.dowOf(schedDateKey)]}, ${E.fmtShortDate(schedDateKey)}`
      : `${E.fmtShortDate(weekKeys[0])} – ${E.fmtShortDate(weekKeys[6])}`;

    const strip = document.getElementById('schedDayStrip');
    strip.style.display = schedView === 'day' ? 'grid' : 'none';
    strip.innerHTML = weekKeys.map((dk) => `
      <button class="day-btn ${dk === tk ? 'is-today' : ''} ${dk === schedDateKey ? 'selected' : ''}" data-dk="${dk}">
        <span class="dw">${E.DOW_LABELS[E.dowOf(dk)]}</span>
        <span class="dn">${E.parseKey(dk).getDate()}</span>
      </button>
    `).join('');
    strip.querySelectorAll('.day-btn').forEach((btn) => {
      btn.onclick = () => { schedDateKey = btn.dataset.dk; renderSchedule(); };
    });

    document.getElementById('dayViewWrap').style.display = schedView === 'day' ? 'block' : 'none';
    document.getElementById('weekViewWrap').style.display = schedView === 'week' ? 'block' : 'none';

    if (schedView === 'day') renderDayTimeline();
    else renderWeekGrid(weekKeys);
  }

  function renderDayTimeline() {
    const canvas = document.getElementById('timelineCanvas');
    const fixed = E.getFixedSegments(schedDateKey);
    const slots = E.getSlotSegments(schedDateKey);
    const pockets = E.computeOpenPockets(schedDateKey, true);

    let html = '';
    for (let h = 0; h < 24; h++) {
      html += `<div class="hr-line" style="top:${h * E.HOUR_PX}px"><span class="hr-lbl">${E.fmtHrLbl(h)}</span></div>`;
    }

    pockets.forEach((p) => {
      const top = (p.startMin / 60) * E.HOUR_PX + 1;
      const height = Math.max(12, ((p.endMin - p.startMin) / 60) * E.HOUR_PX - 2);
      html += `<div class="ev ev-pocket" style="top:${top}px;height:${height}px" data-ps="${p.startMin}" data-pe="${p.endMin}"><div class="p-txt">+ Pocket · ${E.fmtDur(p.endMin - p.startMin)} free</div></div>`;
    });

    fixed.forEach((f) => {
      const st = E.BLOCK_STYLES[f.block.style] || E.BLOCK_STYLES.school;
      const dur = f.endMin - f.startMin;
      const top = (f.startMin / 60) * E.HOUR_PX + 1;
      const height = Math.max(16, (dur / 60) * E.HOUR_PX - 2);
      html += `
        <div class="ev ev-fixed ${f.block.style === 'sleep' ? 'sleep-ev' : ''} ${height < 36 ? 'compact' : ''}"
             style="top:${top}px;height:${height}px;background:${st.bg};border-left-color:${st.color};color:${st.text}"
             data-bid="${E.esc(f.block.id)}">
          <div class="ev-row">
            <span class="ev-title">${E.esc(f.block.title)}${f.cont ? ' (cont.)' : ''}</span>
            <span class="ev-badge">${f.block.type === 'permanent' ? 'Perm' : 'Temp'}</span>
          </div>
          <div class="ev-sub">${E.fmt12(E.toHHMM(f.startMin))}–${E.fmt12(E.toHHMM(f.endMin))} · ${E.fmtDur(dur)}</div>
        </div>
      `;
    });

    slots.forEach((s) => {
      const done = !!(s.log && s.log.done);
      const dur = s.endMin - s.startMin;
      const top = (s.startMin / 60) * E.HOUR_PX + 1;
      const height = Math.max(18, (dur / 60) * E.HOUR_PX - 2);
      html += `
        <div class="ev ev-slot ${height < 38 ? 'compact' : ''} ${done ? 'done' : ''}"
             style="top:${top}px;height:${height}px;border-color:${s.task.color};background:${E.hexToRgba(s.task.color, 0.2)}"
             data-sid="${E.esc(s.slot.id)}">
          <button class="ev-chk ${done ? 'checked' : ''}" data-schk="${E.esc(s.logKey)}" aria-label="Toggle">${done ? '✓' : ''}</button>
          <div class="ev-slot-body">
            <div class="ev-title">${E.esc(s.task.title)}${s.slot.repeat !== 'none' ? ' ↻' : ''}</div>
            <div class="ev-sub">${E.fmt12(E.toHHMM(s.startMin))}–${E.fmt12(E.toHHMM(s.endMin))} · ${done ? `${E.fmtDur(s.log.actualMin)} logged` : E.fmtDur(dur)}</div>
          </div>
        </div>
      `;
    });

    if (schedDateKey === E.todayKey()) {
      const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      html += `<div class="now-line" style="top:${(nowMin / 60) * E.HOUR_PX}px"></div>`;
    }

    canvas.innerHTML = html;

    canvas.querySelectorAll('[data-ps]').forEach((el) => {
      el.onclick = () => openSlotModal(null, schedDateKey, E.toHHMM(Number(el.dataset.ps)), E.toHHMM(Number(el.dataset.pe)), true);
    });
    canvas.querySelectorAll('[data-bid]').forEach((el) => {
      el.onclick = () => openBlockModal(el.dataset.bid);
    });
    canvas.querySelectorAll('[data-schk]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const seg = slots.find((x) => x.logKey === btn.dataset.schk);
        if (seg) toggleSlotDone(seg);
      };
    });
    canvas.querySelectorAll('[data-sid]').forEach((el) => {
      el.onclick = () => openSlotModal(el.dataset.sid, schedDateKey);
    });

    if (!didAutoScrollTimeline) {
      didAutoScrollTimeline = true;
      const scrollHr = schedDateKey === E.todayKey() ? Math.max(0, new Date().getHours() - 1.5) : 6;
      document.getElementById('timelineShell').scrollTop = scrollHr * E.HOUR_PX;
    }
  }

  function renderWeekGrid(weekKeys) {
    const tk = E.todayKey();
    const head = document.getElementById('weekHead');
    head.innerHTML = `<div></div>` + weekKeys.map((dk) => `
      <button class="${dk === tk ? 'is-today' : ''} ${dk === schedDateKey ? 'selected' : ''}" data-wkd="${dk}">
        <span>${E.DOW_LABELS[E.dowOf(dk)]}</span>
        <span style="font-size:12px;">${E.parseKey(dk).getDate()}</span>
      </button>
    `).join('');
    head.querySelectorAll('[data-wkd]').forEach((b) => {
      b.onclick = () => { schedDateKey = b.dataset.wkd; schedView = 'day'; renderSchedule(); };
    });

    let timesHtml = '<div class="wk-times">';
    for (let h = 1; h < 24; h++) timesHtml += `<div class="wk-t" style="top:${h * E.WK_HOUR_PX}px">${E.fmtHrLbl(h)}</div>`;
    timesHtml += '</div>';

    const colsHtml = weekKeys.map((dk) => {
      let inner = '';
      for (let h = 0; h < 24; h++) inner += `<div class="wk-hr" style="top:${h * E.WK_HOUR_PX}px"></div>`;
      E.getFixedSegments(dk).forEach((f) => {
        const st = E.BLOCK_STYLES[f.block.style] || E.BLOCK_STYLES.school;
        const top = (f.startMin / 60) * E.WK_HOUR_PX;
        const h = Math.max(6, ((f.endMin - f.startMin) / 60) * E.WK_HOUR_PX - 1);
        inner += `<div class="wk-ev" style="top:${top}px;height:${h}px;background:${st.bg};border-left:2px solid ${st.color};color:${st.text}">${E.esc(f.block.title.slice(0, 6))}</div>`;
      });
      E.getSlotSegments(dk).forEach((s) => {
        const top = (s.startMin / 60) * E.WK_HOUR_PX;
        const h = Math.max(7, ((s.endMin - s.startMin) / 60) * E.WK_HOUR_PX - 1);
        const done = !!(s.log && s.log.done);
        inner += `<div class="wk-ev" style="top:${top}px;height:${h}px;background:${E.hexToRgba(s.task.color, done ? 0.42 : 0.25)};border:1px solid ${s.task.color};color:#fff">${E.esc(s.task.title.slice(0, 6))}</div>`;
      });
      return `<div class="wk-col" data-wkc="${dk}">${inner}</div>`;
    }).join('');

    const grid = document.getElementById('weekGrid');
    grid.innerHTML = timesHtml + colsHtml;
    grid.querySelectorAll('[data-wkc]').forEach((col) => {
      col.onclick = () => { schedDateKey = col.dataset.wkc; schedView = 'day'; renderSchedule(); };
    });
    document.getElementById('weekScroll').scrollTop = 6 * E.WK_HOUR_PX;
  }

  // TASKS
  function renderTasks() {
    document.getElementById('taskFilterSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.tf === taskFilter);
    });
    const perms = E.state.tasks.filter((t) => t.kind === 'permanent');
    const tempsActive = E.state.tasks.filter((t) => t.kind === 'temporary' && !t.done);
    const tempsDone = E.state.tasks.filter((t) => t.kind === 'temporary' && t.done);
    const weekKeys = E.getWeekKeys(0);

    let html = '';
    if (taskFilter === 'all' || taskFilter === 'permanent') {
      html += `<div class="section-lbl"><span>Permanent / Ongoing</span><span>${perms.length}</span></div>`;
      html += perms.length ? perms.map((t) => renderTaskCard(t, weekKeys)).join('') : `<div class="empty-box">No permanent goals yet.</div>`;
    }
    if (taskFilter === 'all' || taskFilter === 'temporary') {
      html += `<div class="section-lbl"><span>Temporary / To-Do</span><span>${tempsActive.length} open</span></div>`;
      html += tempsActive.length ? tempsActive.map((t) => renderTaskCard(t, weekKeys)).join('') : `<div class="empty-box">Inbox zero! Tap <strong>+ Task</strong> to add one.</div>`;
      if (tempsDone.length) {
        html += `<div class="section-lbl"><span>Completed</span><span>${tempsDone.length}</span></div>`;
        html += tempsDone.map((t) => renderTaskCard(t, weekKeys)).join('');
      }
    }

    const container = document.getElementById('tasksContainer');
    container.innerHTML = html;

    container.querySelectorAll('[data-tchk]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const t = E.state.tasks.find((x) => x.id === btn.dataset.tchk);
        if (!t || t.kind !== 'temporary') return;
        t.done = !t.done;
        t.doneAt = t.done ? E.todayKey() : '';
        E.save();
        renderAll();
        toast(t.done ? 'Task checked off!' : 'Reopened task');
      };
    });
    container.querySelectorAll('[data-tedit]').forEach((el) => {
      el.onclick = () => openTaskModal(el.dataset.tedit);
    });
    container.querySelectorAll('[data-tslot]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        openSlotModal(null, E.todayKey(), '', '', false, btn.dataset.tslot);
      };
    });
  }

  function renderTaskCard(t, weekKeys) {
    const dl = E.deadlineMeta(t);
    let weekHtml = '';
    if (t.kind === 'permanent' && t.weeklyGoalMin) {
      let actMin = 0;
      Object.values(E.state.logs).forEach((l) => {
        if (l && l.done && l.taskId === t.id && weekKeys.includes(l.date)) actMin += Number(l.actualMin) || 0;
      });
      weekHtml = `
        <div class="deadline-box">
          <div class="dl-head"><span class="muted">This week</span><span style="color:${t.color}">${E.fmtHrsCompact(actMin)} / ${E.fmtHrsCompact(t.weeklyGoalMin)}</span></div>
          <div class="dl-track"><div class="dl-fill" style="width:${Math.min(100, (actMin / t.weeklyGoalMin) * 100).toFixed(1)}%;background:${t.color}"></div></div>
        </div>
      `;
    }
    const dlHtml = dl ? `
      <div class="deadline-box">
        <div class="dl-head"><span class="muted">${dl.labelLeft}</span><span style="color:${dl.color}">${dl.labelRight}</span></div>
        <div class="dl-track"><div class="dl-fill" style="width:${dl.pct.toFixed(1)}%;background:${dl.color}"></div></div>
      </div>
    ` : '';
    const slotCount = E.state.slots.filter((s) => s.taskId === t.id).length;

    return `
      <div class="task-card ${t.done ? 'done' : ''}" style="border-left-color:${t.color}">
        <div class="t-top">
          ${t.kind === 'temporary'
            ? `<button class="chk-box ${t.done ? 'checked' : ''}" data-tchk="${E.esc(t.id)}">${t.done ? '✓' : ''}</button>`
            : `<span class="dot" style="background:${t.color};margin-top:6px;width:10px;height:10px;"></span>`}
          <div class="t-body" data-tedit="${E.esc(t.id)}">
            <div class="t-title-row">
              <span class="t-title">${E.esc(t.title)}</span>
              <span class="kind-pill ${t.kind === 'permanent' ? 'kind-perm' : 'kind-temp'}">${t.kind === 'permanent' ? 'Perm' : 'Temp'}</span>
            </div>
            <div class="t-meta">
              ${t.kind === 'permanent' ? `Goal ${E.fmtHrsCompact(t.weeklyGoalMin || 0)}/wk` : `Est. ${E.fmtDur(t.estMin || 30)}`}
              ${slotCount ? ` · ${slotCount} slot${slotCount > 1 ? 's' : ''}` : ''}
              ${t.note ? ` · ${E.esc(t.note)}` : ''}
            </div>
          </div>
        </div>
        ${dlHtml}
        ${weekHtml}
        <div class="t-actions">
          <button class="btn btn-ghost btn-sm" data-tedit="${E.esc(t.id)}">Edit</button>
          <button class="btn btn-sm" style="border-color:${E.hexToRgba(t.color, 0.5)};color:#fff;" data-tslot="${E.esc(t.id)}">+ Slot into Pocket</button>
        </div>
      </div>
    `;
  }

  // MODALS
  function buildDowChips(containerId, selectedArr) {
    const el = document.getElementById(containerId);
    el.innerHTML = E.MON_FIRST.map((dow) => `<button type="button" class="dow-chip ${selectedArr.includes(dow) ? 'on' : ''}" data-dow="${dow}">${E.DOW_LABELS[dow]}</button>`).join('');
    el.querySelectorAll('.dow-chip').forEach((c) => { c.onclick = () => c.classList.toggle('on'); });
  }
  function readDowChips(containerId) {
    return [...document.getElementById(containerId).querySelectorAll('.dow-chip.on')].map((c) => Number(c.dataset.dow));
  }

  function syncBlockTypeUI() {
    const isPerm = document.getElementById('blkType').value === 'permanent';
    document.getElementById('blkDaysWrap').style.display = isPerm ? 'block' : 'none';
    document.getElementById('blkDateWrap').style.display = isPerm ? 'none' : 'block';
  }
  document.getElementById('blkType').onchange = syncBlockTypeUI;

  function openBlockModal(blockId, preStart, preEnd) {
    editBlockId = blockId || null;
    const delBtn = document.getElementById('blkDelBtn');
    if (editBlockId) {
      const b = E.state.blocks.find((x) => x.id === editBlockId);
      if (!b) return;
      document.getElementById('blockModalTitle').textContent = 'Edit Time Block';
      document.getElementById('blkTitle').value = b.title;
      document.getElementById('blkStart').value = b.start;
      document.getElementById('blkEnd').value = b.end;
      document.getElementById('blkType').value = b.type;
      document.getElementById('blkDate').value = b.date || schedDateKey;
      document.getElementById('blkStyle').value = b.style || 'school';
      document.getElementById('blkNote').value = b.note || '';
      buildDowChips('blkDowChips', b.days || []);
      delBtn.style.display = 'inline-flex';
    } else {
      document.getElementById('blockModalTitle').textContent = 'Add Time Block';
      document.getElementById('blkTitle').value = '';
      document.getElementById('blkStart').value = preStart || '18:00';
      document.getElementById('blkEnd').value = preEnd || '19:00';
      document.getElementById('blkType').value = 'permanent';
      document.getElementById('blkDate').value = schedDateKey;
      document.getElementById('blkStyle').value = 'personal';
      document.getElementById('blkNote').value = '';
      buildDowChips('blkDowChips', [E.dowOf(schedDateKey)]);
      delBtn.style.display = 'none';
    }
    syncBlockTypeUI();
    openModal('blockModal');
  }

  document.getElementById('addBlockBtn').onclick = () => openBlockModal(null);
  document.getElementById('blkSaveBtn').onclick = () => {
    const title = document.getElementById('blkTitle').value.trim();
    const start = document.getElementById('blkStart').value;
    const end = document.getElementById('blkEnd').value;
    const type = document.getElementById('blkType').value;
    const style = document.getElementById('blkStyle').value;
    const note = document.getElementById('blkNote').value.trim();
    const days = readDowChips('blkDowChips');
    const date = document.getElementById('blkDate').value;

    if (!title) return toast('Enter a block title');
    if (!start || !end) return toast('Pick start & end times');
    if (type === 'permanent' && !days.length) return toast('Select at least 1 weekday');
    if (type === 'temporary' && !date) return toast('Pick a date');

    const payload = { title, start, end, type, style, note, days: type === 'permanent' ? days : [], date: type === 'temporary' ? date : '' };
    if (editBlockId) {
      const b = E.state.blocks.find((x) => x.id === editBlockId);
      if (b) Object.assign(b, payload);
      toast('Block updated');
    } else {
      E.state.blocks.push({ id: `b_${Date.now()}`, ...payload });
      toast('Time block added');
    }
    E.save();
    closeModal('blockModal');
    renderAll();
  };
  document.getElementById('blkDelBtn').onclick = () => {
    E.state.blocks = E.state.blocks.filter((x) => x.id !== editBlockId);
    E.save();
    closeModal('blockModal');
    renderAll();
    toast('Block deleted');
  };

  function renderSwatches() {
    const el = document.getElementById('tskSwatches');
    el.innerHTML = E.SWATCHES.map((hex) => `<button type="button" class="swatch ${pickedTaskColor === hex ? 'on' : ''}" style="background:${hex}" data-hex="${hex}"></button>`).join('');
    el.querySelectorAll('.swatch').forEach((b) => { b.onclick = () => { pickedTaskColor = b.dataset.hex; renderSwatches(); }; });
  }
  function syncTaskKindUI() {
    const isPerm = document.getElementById('tskKind').value === 'permanent';
    document.getElementById('tskGoalWrap').style.display = isPerm ? 'block' : 'none';
    document.getElementById('tskEstWrap').style.display = isPerm ? 'none' : 'block';
  }
  document.getElementById('tskKind').onchange = syncTaskKindUI;

  function openTaskModal(taskId) {
    editTaskId = taskId || null;
    const delBtn = document.getElementById('tskDelBtn');
    if (editTaskId) {
      const t = E.state.tasks.find((x) => x.id === editTaskId);
      if (!t) return;
      document.getElementById('taskModalTitle').textContent = 'Edit Task';
      document.getElementById('tskKind').value = t.kind;
      document.getElementById('tskTitle').value = t.title;
      document.getElementById('tskGoalHrs').value = ((t.weeklyGoalMin || 120) / 60).toFixed(1).replace(/\.0$/, '');
      document.getElementById('tskEstMin').value = t.estMin || 45;
      document.getElementById('tskCreated').value = t.createdAt || E.todayKey();
      document.getElementById('tskDeadline').value = t.deadline || '';
      document.getElementById('tskNote').value = t.note || '';
      pickedTaskColor = t.color || E.SWATCHES[0];
      delBtn.style.display = 'inline-flex';
    } else {
      document.getElementById('taskModalTitle').textContent = 'New Task';
      document.getElementById('tskKind').value = taskFilter === 'permanent' ? 'permanent' : 'temporary';
      document.getElementById('tskTitle').value = '';
      document.getElementById('tskGoalHrs').value = '3';
      document.getElementById('tskEstMin').value = '45';
      document.getElementById('tskCreated').value = E.todayKey();
      document.getElementById('tskDeadline').value = '';
      document.getElementById('tskNote').value = '';
      pickedTaskColor = E.SWATCHES[0];
      delBtn.style.display = 'none';
    }
    renderSwatches();
    syncTaskKindUI();
    openModal('taskModal');
  }

  document.getElementById('addTaskBtn').onclick = () => openTaskModal(null);
  document.getElementById('tskSaveBtn').onclick = () => {
    const kind = document.getElementById('tskKind').value;
    const title = document.getElementById('tskTitle').value.trim();
    const createdAt = document.getElementById('tskCreated').value || E.todayKey();
    const deadline = document.getElementById('tskDeadline').value;
    const note = document.getElementById('tskNote').value.trim();
    const estMin = Math.max(5, Number(document.getElementById('tskEstMin').value) || 45);
    const weeklyGoalMin = Math.max(30, Math.round((Number(document.getElementById('tskGoalHrs').value) || 2) * 60));

    if (!title) return toast('Enter a task name');
    const payload = { kind, title, createdAt, deadline, note, color: pickedTaskColor, estMin, weeklyGoalMin };
    if (editTaskId) {
      const t = E.state.tasks.find((x) => x.id === editTaskId);
      if (t) Object.assign(t, payload);
      toast('Task updated');
    } else {
      E.state.tasks.push({ id: `t_${Date.now()}`, done: false, doneAt: '', ...payload });
      toast('Task created');
    }
    E.save();
    closeModal('taskModal');
    renderAll();
  };
  document.getElementById('tskDelBtn').onclick = () => {
    E.state.tasks = E.state.tasks.filter((x) => x.id !== editTaskId);
    E.state.slots = E.state.slots.filter((s) => s.taskId !== editTaskId);
    E.save();
    closeModal('taskModal');
    renderAll();
    toast('Task deleted');
  };

  function syncSlotRepeatUI() {
    const rep = document.getElementById('slotRepeat').value;
    document.getElementById('slotDaysWrap').style.display = rep === 'weekdays' ? 'block' : 'none';
    document.getElementById('slotEndDateWrap').style.display = rep === 'none' ? 'none' : 'block';
  }
  document.getElementById('slotRepeat').onchange = syncSlotRepeatUI;

  function renderSlotPocketPicks() {
    const dk = document.getElementById('slotDate').value || E.todayKey();
    const pockets = E.computeOpenPockets(dk, true);
    const el = document.getElementById('slotPocketPicks');
    if (!pockets.length) {
      el.innerHTML = `<span class="muted">No open pockets left on this day.</span>`;
      return;
    }
    el.innerHTML = pockets.map((p) => `
      <button type="button" class="p-chip" data-pk-s="${E.toHHMM(p.startMin)}" data-pk-e="${E.toHHMM(p.endMin)}">
        ${E.fmt12(E.toHHMM(p.startMin))}–${E.fmt12(E.toHHMM(p.endMin))} (${E.fmtDur(p.endMin - p.startMin)})
      </button>
    `).join('');
    el.querySelectorAll('.p-chip').forEach((btn) => {
      btn.onclick = () => {
        document.getElementById('slotStart').value = btn.dataset.pkS;
        const task = E.state.tasks.find((t) => t.id === document.getElementById('slotTaskSel').value);
        const pStart = E.toMin(btn.dataset.pkS);
        const pEnd = E.toMin(btn.dataset.pkE);
        document.getElementById('slotEnd').value = E.toHHMM(task && task.estMin ? Math.min(pEnd, pStart + task.estMin) : pEnd);
      };
    });
  }
  document.getElementById('slotDate').onchange = renderSlotPocketPicks;

  function openSlotModal(slotId, dateKey, preStart, preEnd, fromPocket = false, preTaskId = '') {
    if (!E.state.tasks.length && !slotId) {
      if (fromPocket) return openBlockModal(null, preStart, preEnd);
      toast('Create a task first!');
      return openTaskModal(null);
    }
    editSlotId = slotId || null;
    const sel = document.getElementById('slotTaskSel');
    sel.innerHTML = E.state.tasks.map((t) => `<option value="${E.esc(t.id)}">${E.esc(t.title)} (${t.kind === 'permanent' ? 'Perm' : 'Temp'})</option>`).join('');
    const delBtn = document.getElementById('slotDelBtn');
    const altBtn = document.getElementById('slotAddBlockAltBtn');

    if (editSlotId) {
      const sl = E.state.slots.find((x) => x.id === editSlotId);
      if (!sl) return;
      document.getElementById('slotModalTitle').textContent = 'Edit Assignment';
      sel.value = sl.taskId;
      document.getElementById('slotDate').value = sl.startDate;
      document.getElementById('slotStart').value = sl.start;
      document.getElementById('slotEnd').value = sl.end;
      document.getElementById('slotRepeat').value = sl.repeat || 'none';
      document.getElementById('slotEndDate').value = sl.endDate || '';
      buildDowChips('slotDowChips', sl.days || [E.dowOf(sl.startDate)]);
      delBtn.style.display = 'inline-flex';
      altBtn.style.display = 'none';
    } else {
      document.getElementById('slotModalTitle').textContent = 'Assign to Time Pocket';
      if (preTaskId && E.state.tasks.some((t) => t.id === preTaskId)) sel.value = preTaskId;
      const dk = dateKey || E.todayKey();
      document.getElementById('slotDate').value = dk;
      const task = E.state.tasks.find((t) => t.id === sel.value);
      if (preStart && preEnd) {
        const pS = E.toMin(preStart);
        const pE = E.toMin(preEnd);
        document.getElementById('slotStart').value = preStart;
        document.getElementById('slotEnd').value = E.toHHMM(task && task.estMin && pS + task.estMin < pE ? pS + task.estMin : pE);
      } else {
        const pockets = E.computeOpenPockets(dk, true);
        if (pockets.length) {
          const p = pockets[0];
          document.getElementById('slotStart').value = E.toHHMM(p.startMin);
          document.getElementById('slotEnd').value = E.toHHMM(task && task.estMin && p.startMin + task.estMin < p.endMin ? p.startMin + task.estMin : p.endMin);
        } else {
          document.getElementById('slotStart').value = '18:00';
          document.getElementById('slotEnd').value = '19:00';
        }
      }
      document.getElementById('slotRepeat').value = 'none';
      document.getElementById('slotEndDate').value = '';
      buildDowChips('slotDowChips', [E.dowOf(dk)]);
      delBtn.style.display = 'none';
      altBtn.style.display = fromPocket ? 'inline-flex' : 'none';
      altBtn.onclick = () => {
        closeModal('slotModal');
        openBlockModal(null, document.getElementById('slotStart').value, preEnd || document.getElementById('slotEnd').value);
      };
    }
    renderSlotPocketPicks();
    syncSlotRepeatUI();
    openModal('slotModal');
  }

  document.getElementById('slotSaveBtn').onclick = () => {
    const taskId = document.getElementById('slotTaskSel').value;
    const startDate = document.getElementById('slotDate').value;
    const start = document.getElementById('slotStart').value;
    const end = document.getElementById('slotEnd').value;
    const repeat = document.getElementById('slotRepeat').value;
    const days = readDowChips('slotDowChips');
    const endDate = document.getElementById('slotEndDate').value;

    if (!taskId) return toast('Pick a task');
    if (!startDate) return toast('Pick a start date');
    if (!start || !end || E.toMin(end) <= E.toMin(start)) return toast('End time must be after start');
    if (repeat === 'weekdays' && !days.length) return toast('Pick at least 1 weekday');

    const payload = { taskId, startDate, start, end, repeat, days: repeat === 'weekdays' ? days : [], endDate: repeat === 'none' ? '' : endDate };
    if (editSlotId) {
      const sl = E.state.slots.find((x) => x.id === editSlotId);
      if (sl) Object.assign(sl, payload);
      toast('Assignment updated');
    } else {
      E.state.slots.push({ id: `s_${Date.now()}`, ...payload });
      toast('Assigned to pocket!');
    }
    E.save();
    closeModal('slotModal');
    renderAll();
  };
  document.getElementById('slotDelBtn').onclick = () => {
    E.state.slots = E.state.slots.filter((x) => x.id !== editSlotId);
    E.save();
    closeModal('slotModal');
    renderAll();
    toast('Assignment removed');
  };

  function openLogModal(logKey) {
    const log = E.state.logs[logKey];
    if (!log) return;
    editLogKey = logKey;
    const task = E.state.tasks.find((t) => t.id === log.taskId);
    document.getElementById('logModalSub').textContent = `${task ? task.title : 'Task'} · Planned ${E.fmtDur(log.plannedMin)} on ${E.fmtShortDate(log.date)}`;
    document.getElementById('logMinInput').value = log.actualMin;
    document.getElementById('logResetPlannedBtn').onclick = () => { document.getElementById('logMinInput').value = log.plannedMin; };
    openModal('logModal');
  }
  document.getElementById('logSaveBtn').onclick = () => {
    const log = E.state.logs[editLogKey];
    if (!log) return;
    log.actualMin = Math.max(0, Number(document.getElementById('logMinInput').value) || 0);
    E.save();
    closeModal('logModal');
    renderAll();
    toast(`Updated to ${E.fmtDur(log.actualMin)}`);
  };

  // SETTINGS
  document.getElementById('settingsBtn').onclick = () => {
    document.getElementById('setCdLabel').value = E.state.countdownLabel || 'Goal';
    document.getElementById('setCdDate').value = E.state.countdownDate || '';
    openModal('settingsModal');
  };
  document.getElementById('countdownPill').onclick = () => document.getElementById('settingsBtn').click();

  document.getElementById('saveCdBtn').onclick = () => {
    E.state.countdownLabel = document.getElementById('setCdLabel').value.trim() || 'Goal';
    E.state.countdownDate = document.getElementById('setCdDate').value;
    E.save();
    renderHeader();
    toast('Countdown updated');
  };

  document.getElementById('exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify(E.state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lockin-v2-backup-${E.todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Backup exported');
  };

  document.getElementById('importBtn').onclick = () => document.getElementById('importFile').click();
  document.getElementById('importFile').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const p = JSON.parse(r.result);
        if (!Array.isArray(p.blocks) || !Array.isArray(p.tasks)) throw new Error();
        E.replaceState(p);
        closeModal('settingsModal');
        renderAll();
        toast('Backup imported!');
      } catch { toast('Invalid JSON file'); }
    };
    r.readAsText(file);
    e.target.value = '';
  };

  document.getElementById('resetSampleBtn').onclick = () => {
    if (!confirm('Restore sample routine and overwrite current data?')) return;
    E.replaceState(E.buildSampleState());
    closeModal('settingsModal');
    renderAll();
    toast('Sample routine restored');
  };
  document.getElementById('clearAllBtn').onclick = () => {
    if (!confirm('Erase everything and start with a blank scheduler?')) return;
    E.replaceState(E.blankState());
    closeModal('settingsModal');
    renderAll();
    toast('Blank slate ready!');
  };

  // NAV & MODAL WIRING
  function openModal(id) { document.getElementById(id).classList.add('open'); }
  function closeModal(id) { document.getElementById(id).classList.remove('open'); }
  document.querySelectorAll('.modal-bg').forEach((bg) => {
    bg.addEventListener('click', (e) => { if (e.target === bg) closeModal(bg.id); });
  });
  document.querySelectorAll('[data-close]').forEach((b) => {
    b.onclick = () => closeModal(b.dataset.close);
  });

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.getElementById(`view-${tab}`).classList.add('active');
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    renderAll();
  }
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.onclick = () => switchTab(b.dataset.tab);
  });

  document.getElementById('homePrevWk').onclick = () => { homeWeekOffset--; renderHome(); };
  document.getElementById('homeNextWk').onclick = () => { homeWeekOffset++; renderHome(); };
  document.getElementById('homeGoTasks').onclick = () => switchTab('tasks');
  document.getElementById('homeGoSched').onclick = () => switchTab('schedule');

  document.getElementById('schedPrev').onclick = () => {
    schedDateKey = E.addDays(schedDateKey, schedView === 'day' ? -1 : -7);
    renderSchedule();
  };
  document.getElementById('schedNext').onclick = () => {
    schedDateKey = E.addDays(schedDateKey, schedView === 'day' ? 1 : 7);
    renderSchedule();
  };
  document.getElementById('schedViewSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { schedView = b.dataset.sv; renderSchedule(); };
  });
  document.getElementById('taskFilterSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { taskFilter = b.dataset.tf; renderTasks(); };
  });

  function renderAll() {
    renderHeader();
    if (activeTab === 'home') renderHome();
    if (activeTab === 'schedule') renderSchedule();
    if (activeTab === 'tasks') renderTasks();
  }

  renderAll();
  setInterval(() => {
    renderHeader();
    if (activeTab === 'home') renderHome();
    if (activeTab === 'schedule' && schedView === 'day' && schedDateKey === E.todayKey()) renderDayTimeline();
  }, 60000);
})();