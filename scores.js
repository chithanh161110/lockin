(function () {
  const E = window.LockIn;

  let activeChildSel = {};  // groupId -> 'parent' or childName
  let selectedDotInfo = {}; // groupId -> entry object
  let editingGroupId = null;
  let editingEntryId = null;

  function getGroups() {
    if (!Array.isArray(E.state.scoreGroups)) {
      E.state.scoreGroups = [];
    }
    return E.state.scoreGroups;
  }

  // Draw the Shooting Star SVG trajectory
  function renderShootingStarSvg(group, childKey) {
    const isChild = childKey && childKey !== 'parent';
    const maxScore = isChild ? (group.childMax || group.max || 10) : (group.max || 10);

    // Filter valid entries that have this score
    const entries = (group.entries || [])
      .map((e) => {
        const val = isChild ? (e.children ? e.children[childKey] : undefined) : e.score;
        return { ...e, val: typeof val === 'number' ? val : (Number(val) || 0) };
      })
      .filter((e) => typeof e.val === 'number' && !isNaN(e.val))
      .sort((a, b) => a.date.localeCompare(b.date));

    if (!entries.length) {
      return `
        <div class="ss-stage" style="text-align:center;padding:32px 10px;">
          <div style="font-size:24px;opacity:0.4;">✦</div>
          <div class="muted" style="margin-top:6px;font-size:12px;">No scores logged yet for ${E.esc(isChild ? childKey : 'Overall')}.</div>
        </div>
      `;
    }

    const svgW = 320;
    const svgH = 150;
    const padX = 28;
    const padTop = 22;
    const padBtm = 26;
    const plotW = svgW - padX * 2;
    const plotH = svgH - padTop - padBtm;

    const points = entries.map((e, idx) => {
      const x = entries.length === 1
        ? svgW / 2
        : padX + (idx / (entries.length - 1)) * plotW;
      const normY = Math.max(0, Math.min(1, e.val / maxScore));
      const y = padTop + (1 - normY) * plotH;
      return { x, y, entry: e, idx };
    });

    // Build SVG path
    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cpX = (prev.x + curr.x) / 2;
      pathD += ` C ${cpX} ${prev.y}, ${cpX} ${curr.y}, ${curr.x} ${curr.y}`;
    }

    const lastPt = points[points.length - 1];
    const gradId = `ssBeam_${group.id}_${isChild ? childKey.replace(/\s+/g, '_') : 'p'}`;

    return `
      <div class="ss-stage">
        <svg class="ss-svg" viewBox="0 0 ${svgW} ${svgH}">
          <defs>
            <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.12" />
              <stop offset="65%" stop-color="var(--accent-2)" stop-opacity="0.65" />
              <stop offset="100%" stop-color="#ffffff" stop-opacity="0.95" />
            </linearGradient>
            <radialGradient id="starBloom" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9" />
              <stop offset="40%" stop-color="var(--accent-2)" stop-opacity="0.5" />
              <stop offset="100%" stop-color="var(--accent-2)" stop-opacity="0" />
            </radialGradient>
          </defs>

          <!-- Horizontal guideline grid -->
          <line x1="${padX}" y1="${padTop}" x2="${svgW - padX}" y2="${padTop}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="3,3" />
          <line x1="${padX}" y1="${padTop + plotH * 0.5}" x2="${svgW - padX}" y2="${padTop + plotH * 0.5}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3,3" />
          <line x1="${padX}" y1="${padTop + plotH}" x2="${svgW - padX}" y2="${padTop + plotH}" stroke="rgba(255,255,255,0.08)" />

          <!-- Max and Min score labels -->
          <text x="${padX - 4}" y="${padTop + 4}" fill="var(--dim)" font-size="9" font-weight="700" text-anchor="end">${maxScore}</text>
          <text x="${padX - 4}" y="${padTop + plotH + 3}" fill="var(--dim)" font-size="9" font-weight="700" text-anchor="end">0</text>

          <!-- Glowing trajectory tail line -->
          ${points.length > 1 ? `
            <path d="${pathD}" fill="none" stroke="url(#${gradId})" stroke-width="3" stroke-linecap="round" />
            <path d="${pathD}" fill="none" stroke="var(--accent-2)" stroke-width="6" stroke-linecap="round" opacity="0.25" />
          ` : ''}

          <!-- Past score points (stardust dots) -->
          ${points.map((pt, idx) => {
            const isLatest = idx === points.length - 1;
            if (isLatest) return '';
            return `
              <circle cx="${pt.x}" cy="${pt.y}" r="3.5" fill="var(--accent)" stroke="#ffffff" stroke-width="1.2"
                      style="cursor:pointer;" data-sdot="${group.id}__${pt.entry.id}" />
            `;
          }).join('')}

          <!-- Latest Score = Glowing Shooting Star Head -->
          <circle cx="${lastPt.x}" cy="${lastPt.y}" r="16" fill="url(#starBloom)" style="cursor:pointer;" data-sdot="${group.id}__${lastPt.entry.id}" />
          <path d="M ${lastPt.x} ${lastPt.y - 8} Q ${lastPt.x + 2} ${lastPt.y - 2} ${lastPt.x + 8} ${lastPt.y} Q ${lastPt.x + 2} ${lastPt.y + 2} ${lastPt.x} ${lastPt.y + 8} Q ${lastPt.x - 2} ${lastPt.y + 2} ${lastPt.x - 8} ${lastPt.y} Q ${lastPt.x - 2} ${lastPt.y - 2} ${lastPt.x} ${lastPt.y - 8} Z"
                fill="#ffffff" style="cursor:pointer;" data-sdot="${group.id}__${lastPt.entry.id}" />
          
          <!-- Latest score value badge -->
          <text x="${lastPt.x}" y="${Math.max(14, lastPt.y - 12)}" fill="#ffffff" font-size="11" font-weight="900" text-anchor="middle"
                filter="drop-shadow(0 2px 4px rgba(0,0,0,0.8))">${lastPt.entry.val}</text>
        </svg>
      </div>
    `;
  }

  function renderGroupCard(g) {
    const childKey = activeChildSel[g.id] || 'parent';
    const entries = g.entries || [];
    const archivedRuns = g.archivedRuns || [];
    const children = g.children || [];

    const isChild = childKey !== 'parent';
    const curVal = (entry) => isChild ? (entry.children ? entry.children[childKey] : 0) : entry.score;

    let deltaTxt = '';
    if (entries.length >= 2) {
      const vLast = curVal(entries[entries.length - 1]);
      const vPrev = curVal(entries[entries.length - 2]);
      if (typeof vLast === 'number' && typeof vPrev === 'number') {
        const diff = Math.round((vLast - vPrev) * 10) / 10;
        deltaTxt = diff >= 0 ? `▲ +${diff}` : `▼ ${diff}`;
      }
    }

    const selEntry = selectedDotInfo[g.id] || (entries.length ? entries[entries.length - 1] : null);
    const detailHtml = selEntry ? `
      <div class="ss-detail">
        <div>
          <strong>${E.fmtShortDate(selEntry.date)}</strong>: 
          <span style="color:#ffffff;font-weight:800;">${curVal(selEntry) !== undefined ? curVal(selEntry) : '--'}</span>
          ${selEntry.note ? ` · <span class="muted">${E.esc(selEntry.note)}</span>` : ''}
        </div>
        <div style="display:flex;gap:4px;">
          <button class="btn btn-ghost btn-sm" data-edit-entry="${g.id}__${selEntry.id}" type="button" style="padding:2px 6px;">Edit</button>
        </div>
      </div>
    ` : '';

    return `
      <div class="sg-card">
        <div class="sg-head">
          <div>
            <div class="sg-title">${E.esc(g.name)}</div>
            <div class="sg-sub">${entries.length} test${entries.length === 1 ? '' : 's'} logged ${deltaTxt ? `· <span style="color:var(--accent-2);font-weight:700;">${deltaTxt}</span>` : ''}</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-sm" data-add-score="${g.id}" type="button">+ Score</button>
            <button class="btn btn-ghost btn-sm" data-del-group="${g.id}" type="button" style="color:var(--red);padding:6px 8px;">✕</button>
          </div>
        </div>

        <!-- Subject Chips: Parent/Overall + Children (e.g. Listening, Reading...) -->
        ${children.length ? `
          <div class="filter-pills" style="margin-bottom:6px;">
            <button class="${childKey === 'parent' ? 'active' : ''}" data-sel-child="${g.id}__parent" type="button">Overall</button>
            ${children.map((c) => `
              <button class="${childKey === c ? 'active' : ''}" data-sel-child="${g.id}__${E.esc(c)}" type="button">${E.esc(c)}</button>
            `).join('')}
          </div>
        ` : ''}

        <!-- Shooting Star Graph -->
        ${renderShootingStarSvg(g, childKey)}

        <!-- Inspector for clicked dot -->
        ${detailHtml}

        <!-- Actions: Archive Run -->
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
          <button class="btn btn-ghost btn-sm" data-archive-run="${g.id}" type="button" ${entries.length < 2 ? 'style="opacity:0.4;"' : ''}>
            Archive Run ↻
          </button>
          <span class="muted" style="font-size:11px;">Max: ${isChild ? (g.childMax || g.max) : g.max}</span>
        </div>

        <!-- Past Archived Runs shelf -->
        ${archivedRuns.length ? `
          <div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;">
            <div class="muted" style="font-size:11px;font-weight:700;margin-bottom:4px;">PAST RUNS (${archivedRuns.length})</div>
            ${archivedRuns.map((r) => `
              <div class="past-run-card">
                <div>
                  <strong>${E.esc(r.title || 'Season')}</strong>: ${r.startScore} → ${r.endScore}
                  <div class="muted" style="font-size:10px;">${r.count} tests · Archived ${E.fmtShortDate(r.date)}</div>
                </div>
                <button class="btn btn-ghost btn-sm" data-restore-run="${g.id}__${r.id}" type="button" style="padding:2px 6px;">Restore</button>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderArchiveScoresTab() {
    const container = document.getElementById('archiveContainer');
    const groups = getGroups();

    if (!groups.length) {
      container.innerHTML = `
        <div class="empty-box" style="margin-top:10px;">
          No Score Groups created yet.<br/>
          Track your mock scores (IELTS, SAT, or Custom) as a Shooting Star beam!
          <div style="margin-top:12px;">
            <button class="btn btn-primary btn-sm" id="emptyAddGroupBtn" type="button">+ Create Score Group</button>
          </div>
        </div>
      `;
      document.getElementById('emptyAddGroupBtn').onclick = openGroupModal;
      return;
    }

    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 2px 10px;">
        <span class="muted" style="font-size:12px;">Shooting Star Score Scrapbook</span>
        <button class="btn btn-primary btn-sm" id="headerAddGroupBtn" type="button">+ New Group</button>
      </div>
      <div id="scoreGroupsList">${groups.map(renderGroupCard).join('')}</div>
    `;

    document.getElementById('headerAddGroupBtn').onclick = openGroupModal;

    // Subject chip switching
    container.querySelectorAll('[data-sel-child]').forEach((btn) => {
      btn.onclick = () => {
        const [gid, key] = btn.dataset.selChild.split('__');
        activeChildSel[gid] = key;
        delete selectedDotInfo[gid];
        renderArchiveScoresTab();
      };
    });

    // Stardust dot inspection
    container.querySelectorAll('[data-sdot]').forEach((el) => {
      el.onclick = () => {
        const [gid, eid] = el.dataset.sdot.split('__');
        const g = groups.find((x) => x.id === gid);
        const e = g && (g.entries || []).find((x) => x.id === eid);
        if (e) {
          selectedDotInfo[gid] = e;
          renderArchiveScoresTab();
        }
      };
    });

    // Add score button
    container.querySelectorAll('[data-add-score]').forEach((btn) => {
      btn.onclick = () => openScoreEntryModal(btn.dataset.addScore);
    });

    // Edit score button
    container.querySelectorAll('[data-edit-entry]').forEach((btn) => {
      btn.onclick = () => {
        const [gid, eid] = btn.dataset.editEntry.split('__');
        openScoreEntryModal(gid, eid);
      };
    });

    // Delete score group
    container.querySelectorAll('[data-del-group]').forEach((btn) => {
      btn.onclick = () => {
        if (!confirm('Delete this entire Score Group?')) return;
        E.state.scoreGroups = E.state.scoreGroups.filter((g) => g.id !== btn.dataset.delGroup);
        E.save();
        renderArchiveScoresTab();
      };
    });

    // Archive current run
    container.querySelectorAll('[data-archive-run]').forEach((btn) => {
      btn.onclick = () => {
        const gid = btn.dataset.archiveRun;
        const g = groups.find((x) => x.id === gid);
        if (!g || !g.entries || g.entries.length < 2) return;
        const startScore = g.entries[0].score;
        const endScore = g.entries[g.entries.length - 1].score;
        if (!Array.isArray(g.archivedRuns)) g.archivedRuns = [];
        g.archivedRuns.push({
          id: `run_${Date.now()}`,
          date: E.todayKey(),
          title: `Run #${g.archivedRuns.length + 1}`,
          count: g.entries.length,
          startScore,
          endScore,
          entries: [...g.entries]
        });
        g.entries = [];
        delete selectedDotInfo[gid];
        E.save();
        renderArchiveScoresTab();
      };
    });

    // Restore past run
    container.querySelectorAll('[data-restore-run]').forEach((btn) => {
      btn.onclick = () => {
        const [gid, rid] = btn.dataset.restoreRun.split('__');
        const g = groups.find((x) => x.id === gid);
        if (!g || !g.archivedRuns) return;
        const rIdx = g.archivedRuns.findIndex((x) => x.id === rid);
        if (rIdx < 0) return;
        const r = g.archivedRuns[rIdx];
        if (confirm(`Restore past run with ${r.count} scores? Current unarchived scores will merge.`)) {
          g.entries = [...(g.entries || []), ...r.entries];
          g.archivedRuns.splice(rIdx, 1);
          E.save();
          renderArchiveScoresTab();
        }
      };
    });
  }

  // GROUP MODAL
  function openGroupModal() {
    document.getElementById('sgNameInput').value = 'IELTS';
    document.getElementById('sgMaxInput').value = '9';
    document.getElementById('sgChildMaxInput').value = '9';
    document.getElementById('sgChildrenInput').value = 'Listening, Reading, Writing, Speaking';

    document.querySelectorAll('#sgPresetGrid .fx-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.sgp === 'ielts');
    });

    document.getElementById('scoreGroupModal').classList.add('open');
  }

  document.querySelectorAll('#sgPresetGrid .fx-pill').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#sgPresetGrid .fx-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const p = btn.dataset.sgp;
      if (p === 'ielts') {
        document.getElementById('sgNameInput').value = 'IELTS';
        document.getElementById('sgMaxInput').value = '9';
        document.getElementById('sgChildMaxInput').value = '9';
        document.getElementById('sgChildrenInput').value = 'Listening, Reading, Writing, Speaking';
      } else if (p === 'sat') {
        document.getElementById('sgNameInput').value = 'SAT';
        document.getElementById('sgMaxInput').value = '1600';
        document.getElementById('sgChildMaxInput').value = '800';
        document.getElementById('sgChildrenInput').value = 'Reading & Writing, Math';
      } else if (p === 'exam10') {
        document.getElementById('sgNameInput').value = 'Gifted Student Exam';
        document.getElementById('sgMaxInput').value = '10';
        document.getElementById('sgChildMaxInput').value = '10';
        document.getElementById('sgChildrenInput').value = 'Paper 1, Paper 2';
      } else {
        document.getElementById('sgNameInput').value = '';
        document.getElementById('sgMaxInput').value = '100';
        document.getElementById('sgChildMaxInput').value = '';
        document.getElementById('sgChildrenInput').value = '';
      }
    };
  });

  document.getElementById('sgSaveBtn').onclick = () => {
    const name = document.getElementById('sgNameInput').value.trim();
    const max = Number(document.getElementById('sgMaxInput').value) || 10;
    const childMax = Number(document.getElementById('sgChildMaxInput').value) || max;
    const rawKids = document.getElementById('sgChildrenInput').value;
    const children = rawKids
      ? rawKids.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    if (!name) return;

    if (!Array.isArray(E.state.scoreGroups)) E.state.scoreGroups = [];
    E.state.scoreGroups.push({
      id: `sg_${Date.now()}`,
      name,
      max,
      childMax,
      children,
      entries: [],
      archivedRuns: []
    });

    E.save();
    document.getElementById('scoreGroupModal').classList.remove('open');
    renderArchiveScoresTab();
  };

  // SCORE ENTRY MODAL
  function openScoreEntryModal(groupId, entryId = null) {
    editingGroupId = groupId;
    editingEntryId = entryId;

    const g = getGroups().find((x) => x.id === groupId);
    if (!g) return;

    const existing = entryId ? (g.entries || []).find((x) => x.id === entryId) : null;
    document.getElementById('seModalTitle').textContent = existing ? 'Edit Score' : `Log Score (${g.name})`;
    document.getElementById('seDateInput').value = existing ? existing.date : E.todayKey();
    document.getElementById('seNoteInput').value = existing ? (existing.note || '') : '';
    document.getElementById('seDelBtn').style.display = existing ? 'inline-flex' : 'none';

    const wrap = document.getElementById('seFieldsWrap');
    let fieldsHtml = `
      <div class="field">
        <label>Overall / Total Score (max ${g.max})</label>
        <input type="number" step="0.25" min="0" max="${g.max}" id="seParentScore" value="${existing ? existing.score : ''}" />
      </div>
    `;

    if (g.children && g.children.length) {
      fieldsHtml += `<div class="section-lbl" style="margin:8px 0 6px;"><span>Subject Scores</span><span>max ${g.childMax || g.max}</span></div>`;
      fieldsHtml += `<div class="row-2">`;
      g.children.forEach((c, idx) => {
        const val = existing && existing.children ? (existing.children[c] !== undefined ? existing.children[c] : '') : '';
        fieldsHtml += `
          <div class="field" style="margin-bottom:8px;">
            <label>${E.esc(c)}</label>
            <input type="number" step="0.25" min="0" max="${g.childMax || g.max}" class="se-child-input" data-kid="${E.esc(c)}" value="${val}" />
          </div>
        `;
      });
      fieldsHtml += `</div>`;
    }

    wrap.innerHTML = fieldsHtml;
    document.getElementById('scoreEntryModal').classList.add('open');
  }

  document.getElementById('seSaveBtn').onclick = () => {
    const g = getGroups().find((x) => x.id === editingGroupId);
    if (!g) return;

    const date = document.getElementById('seDateInput').value || E.todayKey();
    const parentScore = Number(document.getElementById('seParentScore').value);
    const note = document.getElementById('seNoteInput').value.trim();

    if (isNaN(parentScore)) return;

    const children = {};
    document.querySelectorAll('.se-child-input').forEach((inp) => {
      const v = Number(inp.value);
      if (!isNaN(v) && inp.value !== '') {
        children[inp.dataset.kid] = v;
      }
    });

    if (!Array.isArray(g.entries)) g.entries = [];

    if (editingEntryId) {
      const e = g.entries.find((x) => x.id === editingEntryId);
      if (e) {
        e.date = date;
        e.score = parentScore;
        e.children = children;
        e.note = note;
      }
    } else {
      const newEntry = {
        id: `se_${Date.now()}`,
        date,
        score: parentScore,
        children,
        note
      };
      g.entries.push(newEntry);
      selectedDotInfo[g.id] = newEntry;
    }

    E.save();
    E.evaluateBadges();
    document.getElementById('scoreEntryModal').classList.remove('open');
    renderArchiveScoresTab();
  };

  document.getElementById('seDelBtn').onclick = () => {
    const g = getGroups().find((x) => x.id === editingGroupId);
    if (!g || !editingEntryId) return;
    g.entries = (g.entries || []).filter((x) => x.id !== editingEntryId);
    delete selectedDotInfo[g.id];
    E.save();
    document.getElementById('scoreEntryModal').classList.remove('open');
    renderArchiveScoresTab();
  };

  window.LockInScores = {
    renderArchiveScoresTab,
    openScoreEntryModal
  };
})();