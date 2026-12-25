(function () {
  const E = window.LockIn;

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // App state
  let activeTab = 'home';
  let homeWeekOffset = 0;
  let homeSelectedDayKey = E.todayKey();
  let schedDateKey = E.todayKey();
  let schedView = 'day';
  let taskFilter = 'all';
  let archiveSubTab = 'completed';
  let archiveFilter = 'all';
  let didAutoScrollTimeline = false;

  // Carousel state
  let carouselIdx = 0;
  let carouselCount = 0;
  let carouselTimer = null;
  let carouselPauseUntil = 0;

  // Transition state
  let transitionToken = 0;
  let slideTimer = null;
  let revealTimer = null;

  // Modal state
  let editBlockId = null;
  let editTaskId = null;
  let editSlotId = null;
  let editSlotDateKey = E.todayKey();
  let editLogKey = null;
  let draftMilestones = [];
  let pickedTaskColor = E.SWATCHES[0];
  let activePocketRange = null;

  // =========================================================================
  // LIVE BACKGROUND EFFECTS ENGINE (Stars, Aurora, Fireflies, Rain, Snow, Cyber)
  // =========================================================================
  const BgFX = (function () {
    const canvas = document.getElementById('bgCanvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    let W = 0, H = 0, dpr = 1;
    let rafId = null;
    let currentMode = '';
    let t = 0;
    let particles = [];
    let ripples = [];
    let shooter = null;
    let nextShooterAt = 0;

    function resolveMode() {
      const s = E.state.settings || E.DEFAULT_SETTINGS;
      if (s.bgIntensity === 'off') return 'off';
      const fx = s.bgEffect || 'auto';
      if (fx !== 'auto') return fx;
      const th = s.theme || 'midnight';
      if (th === 'emerald') return 'aurora';
      if (th === 'sunset') return 'fireflies';
      if (th === 'nordic' || th === 'light') return 'snow';
      return 'stars';
    }

    function intensityMult() {
      const i = (E.state.settings && E.state.settings.bgIntensity) || 'subtle';
      if (i === 'off') return 0;
      return i === 'vivid' ? 1.0 : 0.56;
    }

    function getAccents() {
      const s = E.state.settings || E.DEFAULT_SETTINGS;
      const obj = E.ACCENTS.find((a) => a.hex === s.accent) || E.ACCENTS[0];
      return { c1: obj.hex, c2: obj.hex2, isLight: s.theme === 'light' };
    }

    function resize() {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed(mode) {
      particles = [];
      ripples = [];
      shooter = null;
      nextShooterAt = performance.now() + 3500;
      if (!W || !H) resize();

      if (mode === 'stars') {
        for (let i = 0; i < 88; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            r: 0.6 + Math.random() * 1.5,
            phase: Math.random() * Math.PI * 2,
            spd: 0.015 + Math.random() * 0.03,
            tint: i % 7 === 0 ? 1 : (i % 9 === 0 ? 2 : 0)
          });
        }
      } else if (mode === 'fireflies') {
        for (let i = 0; i < 34; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            r: 1.8 + Math.random() * 2.8,
            vy: 0.25 + Math.random() * 0.45,
            phase: Math.random() * Math.PI * 2,
            sway: 0.3 + Math.random() * 0.6,
            warm: Math.random() > 0.35
          });
        }
      } else if (mode === 'rain') {
        for (let i = 0; i < 64; i++) {
          particles.push({
            x: Math.random() * (W + 80),
            y: Math.random() * H,
            len: 12 + Math.random() * 18,
            vy: 8 + Math.random() * 6,
            a: 0.16 + Math.random() * 0.28
          });
        }
      } else if (mode === 'snow') {
        for (let i = 0; i < 56; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            r: 1.2 + Math.random() * 2.4,
            vy: 0.45 + Math.random() * 0.9,
            phase: Math.random() * Math.PI * 2,
            a: 0.3 + Math.random() * 0.5
          });
        }
      } else if (mode === 'cyber') {
        for (let i = 0; i < 22; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            len: 35 + Math.random() * 75,
            vy: 1.4 + Math.random() * 2.2,
            alt: i % 2 === 0
          });
        }
      }
    }

    function drawStars(mult, acc, now) {
      particles.forEach((p) => {
        p.phase += p.spd;
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(p.phase));
        const alpha = tw * mult * 0.85;
        ctx.fillStyle = p.tint === 1
          ? E.hexToRgba(acc.c2, alpha)
          : p.tint === 2
            ? E.hexToRgba(acc.c1, alpha)
            : (acc.isLight ? `rgba(30,41,59,${alpha * 0.55})` : `rgba(244,248,255,${alpha})`);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!shooter && now > nextShooterAt) {
        shooter = {
          x: W * (0.2 + Math.random() * 0.7),
          y: H * (0.06 + Math.random() * 0.28),
          vx: -8 - Math.random() * 4,
          vy: 4 + Math.random() * 3,
          life: 1
        };
        nextShooterAt = now + 8000 + Math.random() * 6000;
      }
      if (shooter) {
        const g = ctx.createLinearGradient(shooter.x, shooter.y, shooter.x - shooter.vx * 7, shooter.y - shooter.vy * 7);
        const headCol = acc.isLight ? `rgba(99,102,241,${shooter.life * mult})` : `rgba(255,255,255,${shooter.life * mult})`;
        g.addColorStop(0, headCol);
        g.addColorStop(1, 'transparent');
        ctx.strokeStyle = g;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(shooter.x, shooter.y);
        ctx.lineTo(shooter.x - shooter.vx * 7, shooter.y - shooter.vy * 7);
        ctx.stroke();
        shooter.x += shooter.vx;
        shooter.y += shooter.vy;
        shooter.life -= 0.032;
        if (shooter.life <= 0) shooter = null;
      }
    }

    function drawAurora(mult, acc) {
      const ribbons = [
        { yBase: H * 0.22, amp: 34, freq: 0.006, spd: 0.012, col: acc.c1, h: H * 0.28 },
        { yBase: H * 0.34, amp: 28, freq: 0.008, spd: -0.009, col: acc.c2, h: H * 0.26 },
        { yBase: H * 0.78, amp: 24, freq: 0.007, spd: 0.01, col: acc.c2, h: H * 0.22 }
      ];
      ribbons.forEach((rb, idx) => {
        const grad = ctx.createLinearGradient(0, rb.yBase - rb.h * 0.5, 0, rb.yBase + rb.h * 0.6);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.45, E.hexToRgba(rb.col, 0.22 * mult));
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, rb.yBase + rb.h);
        for (let x = 0; x <= W + 24; x += 24) {
          const y = rb.yBase + Math.sin(x * rb.freq + t * rb.spd * 60 + idx * 2) * rb.amp;
          ctx.lineTo(x, y - rb.h * 0.35);
        }
        ctx.lineTo(W, rb.yBase + rb.h);
        ctx.closePath();
        ctx.fill();
      });
    }

    function drawFireflies(mult, acc) {
      particles.forEach((p) => {
        p.y -= p.vy;
        p.phase += 0.025;
        p.x += Math.sin(p.phase) * p.sway;
        if (p.y < -15) { p.y = H + 15; p.x = Math.random() * W; }
        const pulse = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(p.phase * 1.4));
        const col = p.warm ? '#fbbf24' : acc.c2;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.5);
        g.addColorStop(0, E.hexToRgba(col, 0.85 * pulse * mult));
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawRain(mult, acc) {
      ctx.lineWidth = 1.1;
      particles.forEach((p) => {
        p.x -= p.vy * 0.16;
        p.y += p.vy;
        if (p.y > H + 20) {
          if (Math.random() < 0.16) {
            ripples.push({ x: p.x, y: H * (0.72 + Math.random() * 0.25), r: 2, a: 0.45 * mult });
          }
          p.y = -20;
          p.x = Math.random() * (W + 80);
        }
        ctx.strokeStyle = E.hexToRgba(acc.c2, p.a * mult);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.len * 0.16, p.y - p.len);
        ctx.stroke();
      });

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        ctx.strokeStyle = E.hexToRgba(acc.c2, rp.a);
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r * 1.8, rp.r * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        rp.r += 0.7;
        rp.a -= 0.014;
        if (rp.a <= 0) ripples.splice(i, 1);
      }
    }

    function drawSnow(mult, acc) {
      particles.forEach((p) => {
        p.y += p.vy;
        p.phase += 0.02;
        p.x += Math.sin(p.phase) * 0.45;
        if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
        ctx.fillStyle = acc.isLight
          ? E.hexToRgba(acc.c1, p.a * 0.52 * mult)
          : `rgba(241,245,255,${p.a * 0.72 * mult})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawCyber(mult, acc) {
      // Subtle horizon perspective grid near bottom (shines right behind glass dock)
      const horizonY = H * 0.56;
      ctx.strokeStyle = E.hexToRgba(acc.c1, 0.18 * mult);
      ctx.lineWidth = 1;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * 18, horizonY);
        ctx.lineTo(W / 2 + i * 88, H);
        ctx.stroke();
      }
      const offset = (t * 0.7) % 1;
      for (let j = 0; j < 10; j++) {
        const prog = Math.pow((j + offset) / 10, 2);
        const y = horizonY + prog * (H - horizonY);
        ctx.strokeStyle = E.hexToRgba(acc.c2, prog * 0.24 * mult);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      // Subtle falling digital streaks
      particles.forEach((p) => {
        p.y += p.vy;
        if (p.y - p.len > H) { p.y = -10; p.x = Math.random() * W; }
        const g = ctx.createLinearGradient(p.x, p.y - p.len, p.x, p.y);
        g.addColorStop(0, 'transparent');
        g.addColorStop(1, E.hexToRgba(p.alt ? acc.c2 : acc.c1, 0.34 * mult));
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.len);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      });
    }

    function loop(now) {
      if (!ctx || document.hidden) { rafId = null; return; }
      const mode = resolveMode();
      const mult = intensityMult();
      if (mode === 'off' || mult === 0) {
        ctx.clearRect(0, 0, W, H);
        rafId = null;
        return;
      }
      if (mode !== currentMode) {
        currentMode = mode;
        seed(mode);
      }
      ctx.clearRect(0, 0, W, H);
      t += 0.016;
      const acc = getAccents();

      if (mode === 'stars') drawStars(mult, acc, now);
      else if (mode === 'aurora') drawAurora(mult, acc);
      else if (mode === 'fireflies') drawFireflies(mult, acc);
      else if (mode === 'rain') drawRain(mult, acc);
      else if (mode === 'snow') drawSnow(mult, acc);
      else if (mode === 'cyber') drawCyber(mult, acc);

      rafId = requestAnimationFrame(loop);
    }

    function refresh() {
      if (!ctx) return;
      const mode = resolveMode();
      if (mode === 'off') {
        currentMode = 'off';
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        ctx.clearRect(0, 0, W, H);
        return;
      }
      if (mode !== currentMode) {
        currentMode = mode;
        seed(mode);
      }
      if (!rafId && !document.hidden) rafId = requestAnimationFrame(loop);
    }

    window.addEventListener('resize', () => { resize(); seed(currentMode); });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh();
      else if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    });

    resize();
    return { refresh };
  })();

  // =========================================================================
  // APPEARANCE, HAPTICS, SOUND & TOAST
  // =========================================================================
  function applySettingsToDOM() {
    const s = E.state.settings || E.DEFAULT_SETTINGS;
    const root = document.documentElement;
    root.setAttribute('data-theme', s.theme || 'midnight');
    root.setAttribute('data-font', s.font || 'system');
    root.setAttribute('data-size', s.size || 'md');
    root.setAttribute('data-motion', s.motion === false ? 'off' : 'on');

    const accObj = E.ACCENTS.find((a) => a.hex === s.accent) || E.ACCENTS[0];
    root.style.setProperty('--accent', accObj.hex);
    root.style.setProperty('--accent-2', accObj.hex2);
    root.style.setProperty('--accent-soft', E.hexToRgba(accObj.hex, s.theme === 'light' ? 0.14 : 0.2));

    const themeObj = E.THEMES.find((t) => t.id === s.theme) || E.THEMES[0];
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', themeObj.meta);

    BgFX.refresh();
  }

  function haptic(force = false) {
    if (!force && (!E.state.settings || !E.state.settings.haptics)) return;
    try {
      const lbl = document.getElementById('hapticLabel');
      if (lbl) lbl.click();
    } catch {}
  }

  let audioCtx = null;
  function playPopSound() {
    if (!E.state.settings || !E.state.settings.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {}
  }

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
    toastTimer = setTimeout(() => el.classList.remove('show'), 3300);
  }

  function burst(el, color = '#34d399') {
    if (!E.state.settings || E.state.settings.sparkles === false) return;
    if (!el || !el.getBoundingClientRect) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = [color, '#22d3ee', '#a78bfa', '#fbbf24'];
    for (let i = 0; i < 8; i++) {
      const sp = document.createElement('span');
      const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
      const dist = 18 + Math.random() * 18;
      sp.className = 'spark';
      sp.style.left = `${cx - 3}px`;
      sp.style.top = `${cy - 3}px`;
      sp.style.background = colors[i % colors.length];
      sp.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      sp.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 600);
    }
  }

  function flashInputs(ids) {
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('input-flash');
      void el.offsetWidth;
      el.classList.add('input-flash');
    });
  }

  function toggleSlotDone(seg, sourceEl) {
    haptic();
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
      playPopSound();
      if (sourceEl) burst(sourceEl, seg.task.color || '#34d399');
      renderAll();
      toast(`Logged ${E.fmtDur(planned)}`, 'Edit min', () => openLogModal(seg.logKey));
    }
  }

  // BACKUP REMINDER & EXPORT
  function renderBackupStatus() {
    const b = E.getBackupStatus();
    const dot = document.getElementById('settingsDot');
    if (dot) dot.style.display = b.needsReminder ? 'block' : 'none';

    const line = document.getElementById('backupStatusLine');
    if (line) {
      const sinceTxt = b.daysSince === 0 ? 'Today' : `${b.daysSince}d ago`;
      const leftTxt = b.daysLeft > 0 ? `${b.daysLeft}d left` : b.daysLeft === 0 ? 'Due today' : `Overdue ${Math.abs(b.daysLeft)}d`;
      line.textContent = `Last backup: ${sinceTxt} (${E.fmtShortDate(b.lastAt)}) · ${leftTxt}`;
      line.style.color = b.needsReminder ? 'var(--amber)' : '';
    }
  }

  function performExportBackup() {
    const blob = new Blob([JSON.stringify(E.state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lockin-backup-${E.todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);

    E.state.lastBackupAt = E.todayKey();
    E.state.backupDismissedOn = '';
    E.save();
    closeModal('backupModal');
    renderBackupStatus();
    haptic();
    toast('Backup saved! Next reminder in 7 days.');
  }

  function maybeShowBackupPopup() {
    const b = E.getBackupStatus();
    if (!b.needsReminder) return;
    if (E.state.backupDismissedOn === E.todayKey()) return;
    const msg = b.daysLeft > 0
      ? `Only ${b.daysLeft} day${b.daysLeft === 1 ? '' : 's'} left on your weekly backup cycle (last saved ${b.daysSince}d ago). Save a quick JSON copy to Files/iCloud Drive so your schedule is always safe.`
      : b.daysLeft === 0
        ? `Your 7-day backup is due today (last saved ${b.daysSince}d ago). Save a JSON copy so you never lose your progress.`
        : `Your weekly backup is overdue by ${Math.abs(b.daysLeft)}d. Save a JSON copy to Files/iCloud Drive now.`;
    document.getElementById('backupModalSub').textContent = msg;
    openModal('backupModal');
  }

  // HEADER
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
    renderBackupStatus();
  }

  // HOME DEADLINE WIDGET CAROUSEL
  function startCarouselAuto() {
    clearInterval(carouselTimer);
    if (carouselCount <= 1) return;
    carouselTimer = setInterval(() => {
      if (activeTab !== 'home') return;
      if (Date.now() < carouselPauseUntil) return;
      const track = document.getElementById('dlCarousel');
      if (!track || !track.clientWidth) return;
      carouselIdx = (carouselIdx + 1) % carouselCount;
      track.scrollTo({ left: carouselIdx * (track.clientWidth + 10), behavior: 'smooth' });
      updateCarouselDots();
    }, 4200);
  }

  function updateCarouselDots() {
    document.querySelectorAll('#dlDots .dl-dot').forEach((d, i) => {
      d.classList.toggle('active', i === carouselIdx);
    });
  }

  function renderDeadlineCarousel() {
    const track = document.getElementById('dlCarousel');
    const dotsEl = document.getElementById('dlDots');
    const items = E.state.tasks
      .filter((t) => t.kind === 'longterm' && !t.archived && t.deadline)
      .sort((a, b) => E.dayDiff(E.todayKey(), a.deadline) - E.dayDiff(E.todayKey(), b.deadline));

    if (!items.length) {
      carouselCount = 0;
      dotsEl.innerHTML = '';
      track.innerHTML = `
        <div class="dl-widget-slide" id="dlEmptySlide" style="background:linear-gradient(135deg,rgba(29,35,58,0.75),rgba(20,24,38,0.75))">
          <div class="dlw-top">
            <div>
              <div class="dlw-kicker">Deadline Widget</div>
              <div class="dlw-title">Add a Long-Term Goal</div>
              <div class="dlw-dates">Swipeable countdown cards live right here.</div>
            </div>
            <div class="dlw-count"><div class="dlw-days">+</div></div>
          </div>
        </div>
      `;
      document.getElementById('dlEmptySlide').onclick = () => switchTab('longterm');
      clearInterval(carouselTimer);
      return;
    }

    carouselCount = items.length;
    if (carouselIdx >= carouselCount) carouselIdx = 0;

    track.innerHTML = items.map((t) => {
      const dl = E.deadlineMeta(t);
      const ms = t.milestones || [];
      const msDone = ms.filter((m) => m.done).length;
      const bg = `linear-gradient(135deg, ${E.hexToRgba(t.color, 0.42)} 0%, rgba(18, 23, 38, 0.72) 88%)`;
      const numTxt = dl.leftDays < 0 ? `${Math.abs(dl.leftDays)}d` : dl.leftDays === 0 ? '0d' : `${dl.leftDays}d`;
      const lblTxt = dl.leftDays < 0 ? 'Overdue' : dl.leftDays === 0 ? 'Today!' : 'Left';
      return `
        <div class="dl-widget-slide" data-go-lt="${E.esc(t.id)}" style="background:${bg};border-color:${E.hexToRgba(t.color, 0.5)}">
          <div class="dlw-top">
            <div style="min-width:0;">
              <div class="dlw-kicker">Long-Term Deadline</div>
              <div class="dlw-title">${E.esc(t.title)}</div>
              <div class="dlw-dates">${dl.labelLeft}${ms.length ? ` · ${msDone}/${ms.length} steps` : ''}</div>
            </div>
            <div class="dlw-count">
              <div class="dlw-days" style="color:${dl.color}">${numTxt}</div>
              <div class="dlw-left-lbl">${lblTxt}</div>
            </div>
          </div>
          <div class="dlw-bar-wrap">
            <div class="dlw-bar"><span style="width:${dl.pct.toFixed(1)}%;background:${dl.color}"></span></div>
            <div class="dlw-foot"><span>${Math.round(dl.pct)}% elapsed</span><span>${dl.labelRight}</span></div>
          </div>
        </div>
      `;
    }).join('');

    dotsEl.innerHTML = items.length > 1
      ? items.map((_, i) => `<button class="dl-dot ${i === carouselIdx ? 'active' : ''}" data-dot="${i}" type="button" aria-label="Slide ${i + 1}"></button>`).join('')
      : '';

    track.querySelectorAll('[data-go-lt]').forEach((sl) => {
      sl.onclick = () => switchTab('longterm');
    });
    dotsEl.querySelectorAll('[data-dot]').forEach((dot) => {
      dot.onclick = () => {
        haptic();
        carouselIdx = Number(dot.dataset.dot);
        carouselPauseUntil = Date.now() + 7000;
        track.scrollTo({ left: carouselIdx * (track.clientWidth + 10), behavior: 'smooth' });
        updateCarouselDots();
      };
    });

    track.onscroll = () => {
      if (!track.clientWidth) return;
      const idx = Math.round(track.scrollLeft / (track.clientWidth + 10));
      if (idx !== carouselIdx && idx >= 0 && idx < carouselCount) {
        carouselIdx = idx;
        carouselPauseUntil = Date.now() + 7000;
        updateCarouselDots();
      }
    };
    track.ontouchstart = () => { carouselPauseUntil = Date.now() + 8000; };

    startCarouselAuto();
  }

  // HOME
  function renderHome() {
    renderDeadlineCarousel();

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
        <div style="min-width:0;">
          <div class="live-tag">● Active Assigned Task</div>
          <div class="live-title">${E.esc(activeSlot.task.title)}</div>
          <div class="live-meta">${E.fmtTime(E.toHHMM(activeSlot.startMin))}–${E.fmtTime(E.toHHMM(activeSlot.endMin))} · ${E.fmtDur(activeSlot.endMin - nowMin)} left</div>
        </div>
        <button class="btn btn-primary btn-sm" id="homeCheckActive" type="button">${activeSlot.log && activeSlot.log.done ? 'Done ✓' : 'Tick Done'}</button>
      `;
      const btn = document.getElementById('homeCheckActive');
      btn.onclick = () => toggleSlotDone(activeSlot, btn);
    } else if (activeFixed) {
      const st = E.BLOCK_STYLES[activeFixed.block.style] || E.BLOCK_STYLES.school;
      liveEl.innerHTML = `
        <div style="min-width:0;">
          <div class="live-tag" style="color:${st.color}">● Fixed Block</div>
          <div class="live-title">${E.esc(activeFixed.block.title)}</div>
          <div class="live-meta">${E.fmtTime(E.toHHMM(activeFixed.startMin))}–${E.fmtTime(E.toHHMM(activeFixed.endMin))} · ${E.fmtDur(activeFixed.endMin - nowMin)} left</div>
        </div>
        <button class="btn btn-sm" id="homePeekSched" type="button">Calendar</button>
      `;
      document.getElementById('homePeekSched').onclick = () => switchTab('schedule');
    } else if (nextPocket) {
      const isNow = nowMin >= nextPocket.startMin;
      const start = Math.max(nowMin, nextPocket.startMin);
      liveEl.innerHTML = `
        <div style="min-width:0;">
          <div class="live-tag pocket">● ${isNow ? 'Open Pocket Now' : `Next Pocket in ${E.fmtDur(nextPocket.startMin - nowMin)}`}</div>
          <div class="live-title">${E.fmtDur(nextPocket.endMin - start)} free window</div>
          <div class="live-meta">${E.fmtTime(E.toHHMM(nextPocket.startMin))} – ${E.fmtTime(E.toHHMM(nextPocket.endMin))}</div>
        </div>
        <button class="btn btn-primary btn-sm" id="homeSlotNow" type="button">Assign</button>
      `;
      document.getElementById('homeSlotNow').onclick = () => {
        haptic();
        openSlotModal(null, tk, E.toHHMM(nextPocket.startMin), E.toHHMM(nextPocket.endMin));
      };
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
      col.onclick = () => { haptic(); homeSelectedDayKey = col.dataset.dk; renderHome(); };
    });

    const selStat = dayStats.find((x) => x.dk === homeSelectedDayKey) || dayStats[0];
    document.getElementById('homeChartTip').innerHTML = `
      <span><strong>${E.DOW_SHORT[E.dowOf(selStat.dk)]}, ${E.fmtShortDate(selStat.dk)}</strong>: ${E.fmtDur(selStat.actualMin)} actual · ${E.fmtDur(selStat.plannedMin)} plan</span>
      <button class="btn btn-sm" id="jumpDayBtn" type="button">View Day</button>
    `;
    document.getElementById('jumpDayBtn').onclick = () => {
      schedDateKey = selStat.dk;
      schedView = 'day';
      switchTab('schedule');
    };

    const goalTasks = E.state.tasks.filter((t) => (t.kind === 'longterm' || t.kind === 'permanent') && !t.archived);
    const goalsEl = document.getElementById('homeGoalsList');
    if (!goalTasks.length) {
      goalsEl.innerHTML = `<div class="muted">No ongoing goals yet.</div>`;
    } else {
      goalsEl.innerHTML = goalTasks.map((t) => {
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
            <button class="chk-box ${done ? 'checked' : ''}" data-htog="${E.esc(s.logKey)}" type="button">${done ? '✓' : ''}</button>
            <div class="chk-info">
              <div class="chk-title">${E.esc(s.task.title)}${s.isOverride ? ' · <span style="color:var(--accent-2);font-size:10px;">edited</span>' : ''}</div>
              <div class="chk-meta">${E.fmtTime(E.toHHMM(s.startMin))}–${E.fmtTime(E.toHHMM(s.endMin))} · ${E.fmtDur(s.endMin - s.startMin)}${s.slot.repeat !== 'none' ? ' · ↻' : ''}</div>
            </div>
            ${done ? `<button class="edit-min-pill" data-hlog="${E.esc(s.logKey)}" type="button">${E.fmtDur(s.log.actualMin)} · edit</button>` : ''}
          </div>
        `;
      }).join('');
      todayEl.querySelectorAll('[data-htog]').forEach((btn) => {
        btn.onclick = () => {
          const seg = todaySlots.find((x) => x.logKey === btn.dataset.htog);
          if (seg) toggleSlotDone(seg, btn);
        };
      });
      todayEl.querySelectorAll('[data-hlog]').forEach((btn) => {
        btn.onclick = () => openLogModal(btn.dataset.hlog);
      });
    }
  }

  // TAB 0: TASKS
  function renderTasks() {
    document.getElementById('taskFilterSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.tf === taskFilter);
    });
    const habits = E.state.tasks.filter((t) => t.kind === 'permanent' && !t.archived);
    const todos = E.state.tasks.filter((t) => t.kind === 'temporary' && !t.archived && !t.done);
    const archivedCount = E.state.tasks.filter((t) => E.isTaskArchived(t)).length;
    const weekKeys = E.getWeekKeys(0);

    let html = '';
    if (taskFilter === 'all' || taskFilter === 'temporary') {
      html += `<div class="section-lbl"><span>To-Do List</span><span>${todos.length} open</span></div>`;
      html += todos.length ? todos.map((t) => renderTaskCard(t, weekKeys)).join('') : `<div class="empty-box">Inbox zero! Tap <strong>+ Task</strong> to add a to-do.</div>`;
    }
    if (taskFilter === 'all' || taskFilter === 'permanent') {
      html += `<div class="section-lbl"><span>Ongoing Habits</span><span>${habits.length}</span></div>`;
      html += habits.length ? habits.map((t) => renderTaskCard(t, weekKeys)).join('') : `<div class="empty-box">No habits yet (e.g. School Work).</div>`;
    }

    document.getElementById('tasksContainer').innerHTML = html;
    bindTaskCardEvents(document.getElementById('tasksContainer'));

    const archLink = document.getElementById('tasksArchiveLink');
    if (archivedCount > 0) {
      archLink.style.display = 'flex';
      archLink.innerHTML = `<span>${archivedCount} completed / archived item${archivedCount > 1 ? 's' : ''}</span><span>View Archive &rsaquo;</span>`;
      archLink.onclick = () => { archiveSubTab = 'completed'; switchTab('archive'); };
    } else {
      archLink.style.display = 'none';
    }
  }

  // TAB 1: LONG-TERM
  function renderLongTerm() {
    const goals = E.state.tasks
      .filter((t) => t.kind === 'longterm' && !t.archived)
      .sort((a, b) => {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return E.dayDiff(E.todayKey(), a.deadline) - E.dayDiff(E.todayKey(), b.deadline);
      });
    const weekKeys = E.getWeekKeys(0);
    const el = document.getElementById('longtermContainer');
    if (!goals.length) {
      el.innerHTML = `<div class="empty-box">No long-term goals yet.<br/>Tap <strong>+ Goal</strong> to add big deadlines like exams or uni apps!</div>`;
      return;
    }
    el.innerHTML = goals.map((t) => renderTaskCard(t, weekKeys, true)).join('');
    bindTaskCardEvents(el);
  }

  function renderTaskCard(t, weekKeys, isLtView = false) {
    const dl = E.deadlineMeta(t);
    let weekHtml = '';
    if ((t.kind === 'permanent' || t.kind === 'longterm') && t.weeklyGoalMin) {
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

    const ms = t.milestones || [];
    const msHtml = (t.kind === 'longterm' && ms.length) ? `
      <div class="ms-list">
        ${ms.map((m) => `
          <div class="ms-row ${m.done ? 'done' : ''}" data-mstog="${E.esc(t.id)}__${E.esc(m.id)}">
            <span class="ms-chk ${m.done ? 'checked' : ''}">${m.done ? '✓' : ''}</span>
            <span>${E.esc(m.title)}</span>
          </div>
        `).join('')}
      </div>
    ` : '';

    const kindBadge = t.kind === 'longterm'
      ? `<span class="kind-pill kind-lt">Goal</span>`
      : t.kind === 'permanent'
        ? `<span class="kind-pill kind-perm">Habit</span>`
        : `<span class="kind-pill kind-temp">To-Do</span>`;

    const slotCount = E.state.slots.filter((s) => s.taskId === t.id).length;

    return `
      <div class="task-card" style="border-left-color:${t.color}">
        <div class="t-top">
          ${t.kind === 'temporary'
            ? `<button class="chk-box ${t.done ? 'checked' : ''}" data-tchk="${E.esc(t.id)}" type="button">${t.done ? '✓' : ''}</button>`
            : `<span class="dot" style="background:${t.color};margin-top:6px;width:10px;height:10px;"></span>`}
          <div class="t-body" data-tedit="${E.esc(t.id)}">
            <div class="t-title-row">
              <span class="t-title">${E.esc(t.title)}</span>
              ${kindBadge}
            </div>
            <div class="t-meta">
              ${(t.kind === 'permanent' || t.kind === 'longterm') ? `Target ${E.fmtHrsCompact(t.weeklyGoalMin || 0)}/wk` : `Est. ${E.fmtDur(t.estMin || 30)}`}
              ${slotCount ? ` · ${slotCount} slot${slotCount > 1 ? 's' : ''}` : ''}
              ${t.note ? ` · ${E.esc(t.note)}` : ''}
            </div>
          </div>
        </div>
        ${dlHtml}
        ${weekHtml}
        ${msHtml}
        <div class="t-actions">
          <div class="t-actions-left">
            <button class="btn btn-ghost btn-sm" data-tedit="${E.esc(t.id)}" type="button">Edit</button>
            ${(isLtView || t.kind === 'permanent') ? `<button class="btn btn-ghost btn-sm" data-tarch="${E.esc(t.id)}" type="button">Archive</button>` : ''}
          </div>
          <button class="btn btn-sm" style="border-color:${E.hexToRgba(t.color, 0.5)};color:var(--text);" data-tslot="${E.esc(t.id)}" type="button">+ Slot</button>
        </div>
      </div>
    `;
  }

  function bindTaskCardEvents(root) {
    root.querySelectorAll('[data-tchk]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const t = E.state.tasks.find((x) => x.id === btn.dataset.tchk);
        if (!t || t.kind !== 'temporary') return;
        haptic();
        playPopSound();
        t.done = true;
        t.doneAt = E.todayKey();
        t.archived = true;
        t.archivedAt = E.todayKey();
        E.save();
        burst(btn, t.color || '#34d399');
        setTimeout(() => {
          renderAll();
          toast('Done → moved to Archive', 'View', () => { archiveSubTab = 'completed'; switchTab('archive'); });
        }, 200);
      };
    });
    root.querySelectorAll('[data-tarch]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const t = E.state.tasks.find((x) => x.id === btn.dataset.tarch);
        if (!t) return;
        haptic();
        t.archived = true;
        t.archivedAt = E.todayKey();
        E.save();
        burst(btn, t.color || '#34d399');
        renderAll();
        toast('Moved to Archive', 'Undo', () => {
          t.archived = false;
          t.archivedAt = '';
          E.save();
          renderAll();
        });
      };
    });
    root.querySelectorAll('[data-mstog]').forEach((row) => {
      row.onclick = (e) => {
        e.stopPropagation();
        const [tid, mid] = row.dataset.mstog.split('__');
        const t = E.state.tasks.find((x) => x.id === tid);
        const m = t && (t.milestones || []).find((x) => x.id === mid);
        if (!m) return;
        m.done = !m.done;
        E.save();
        haptic();
        if (m.done) {
          playPopSound();
          burst(row.querySelector('.ms-chk'), t.color || '#34d399');
        }
        renderAll();
      };
    });
    root.querySelectorAll('[data-tedit]').forEach((el) => {
      el.onclick = () => { haptic(); openTaskModal(el.dataset.tedit); };
    });
    root.querySelectorAll('[data-tslot]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        haptic();
        openSlotModal(null, E.todayKey(), '', '', false, btn.dataset.tslot);
      };
    });
  }

  // TAB 3: SCHEDULE
  function renderSchedule() {
    document.getElementById('schedViewSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.sv === schedView);
    });
    const tk = E.todayKey();
    const weekKeys = E.getWeekKeys(Math.round(E.dayDiff(E.mondayOf(tk), E.mondayOf(schedDateKey)) / 7));

    document.getElementById('schedDateLbl').textContent = schedView === 'day'
      ? `${E.DOW_SHORT[E.dowOf(schedDateKey)]}, ${E.fmtShortDate(schedDateKey)}`
      : `${E.fmtShortDate(weekKeys[0])}–${E.fmtShortDate(weekKeys[6])}`;

    const strip = document.getElementById('schedDayStrip');
    strip.style.display = schedView === 'day' ? 'grid' : 'none';
    strip.innerHTML = weekKeys.map((dk) => `
      <button class="day-btn ${dk === tk ? 'is-today' : ''} ${dk === schedDateKey ? 'selected' : ''}" data-dk="${dk}" type="button">
        <span class="dw">${E.DOW_LABELS[E.dowOf(dk)]}</span>
        <span class="dn">${E.parseKey(dk).getDate()}</span>
      </button>
    `).join('');
    strip.querySelectorAll('.day-btn').forEach((btn) => {
      btn.onclick = () => { haptic(); schedDateKey = btn.dataset.dk; renderSchedule(); };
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
             style="top:${top}px;height:${height}px;background:${st.bg};border-left-color:${st.color};color:var(--text)"
             data-bid="${E.esc(f.block.id)}">
          <div class="ev-row">
            <span class="ev-title">${E.esc(f.block.title)}${f.cont ? ' (cont.)' : ''}</span>
            <span class="ev-badge">${f.block.type === 'permanent' ? 'Perm' : 'Temp'}</span>
          </div>
          <div class="ev-sub">${E.fmtTime(E.toHHMM(f.startMin))}–${E.fmtTime(E.toHHMM(f.endMin))} · ${E.fmtDur(dur)}</div>
        </div>
      `;
    });
    slots.forEach((s) => {
      const done = !!(s.log && s.log.done);
      const dur = s.endMin - s.startMin;
      const top = (s.startMin / 60) * E.HOUR_PX + 1;
      const height = Math.max(18, (dur / 60) * E.HOUR_PX - 2);
      const flags = `${s.slot.repeat !== 'none' ? ' ↻' : ''}${s.isOverride ? ' •' : ''}`;
      html += `
        <div class="ev ev-slot ${height < 38 ? 'compact' : ''} ${done ? 'done' : ''}"
             style="top:${top}px;height:${height}px;border-color:${s.task.color};background:${E.hexToRgba(s.task.color, 0.2)}"
             data-sid="${E.esc(s.slot.id)}">
          <button class="ev-chk ${done ? 'checked' : ''}" data-schk="${E.esc(s.logKey)}" type="button">${done ? '✓' : ''}</button>
          <div class="ev-slot-body">
            <div class="ev-title">${E.esc(s.task.title)}${flags}</div>
            <div class="ev-sub">${E.fmtTime(E.toHHMM(s.startMin))}–${E.fmtTime(E.toHHMM(s.endMin))} · ${done ? `${E.fmtDur(s.log.actualMin)} logged` : E.fmtDur(dur)}</div>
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
      el.onclick = () => {
        haptic();
        openSlotModal(null, schedDateKey, E.toHHMM(Number(el.dataset.ps)), E.toHHMM(Number(el.dataset.pe)), true);
      };
    });
    canvas.querySelectorAll('[data-bid]').forEach((el) => {
      el.onclick = () => { haptic(); openBlockModal(el.dataset.bid); };
    });
    canvas.querySelectorAll('[data-schk]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const seg = slots.find((x) => x.logKey === btn.dataset.schk);
        if (seg) toggleSlotDone(seg, btn);
      };
    });
    canvas.querySelectorAll('[data-sid]').forEach((el) => {
      el.onclick = () => { haptic(); openSlotModal(el.dataset.sid, schedDateKey); };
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
      <button class="${dk === tk ? 'is-today' : ''} ${dk === schedDateKey ? 'selected' : ''}" data-wkd="${dk}" type="button">
        <span>${E.DOW_LABELS[E.dowOf(dk)]}</span>
        <span style="font-size:12px;">${E.parseKey(dk).getDate()}</span>
      </button>
    `).join('');
    head.querySelectorAll('[data-wkd]').forEach((b) => {
      b.onclick = () => { haptic(); schedDateKey = b.dataset.wkd; schedView = 'day'; renderSchedule(); };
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
        inner += `<div class="wk-ev" style="top:${top}px;height:${h}px;background:${st.bg};border-left:2px solid ${st.color};color:var(--text)">${E.esc(f.block.title.slice(0, 6))}</div>`;
      });
      E.getSlotSegments(dk).forEach((s) => {
        const top = (s.startMin / 60) * E.WK_HOUR_PX;
        const h = Math.max(7, ((s.endMin - s.startMin) / 60) * E.WK_HOUR_PX - 1);
        const done = !!(s.log && s.log.done);
        inner += `<div class="wk-ev" style="top:${top}px;height:${h}px;background:${E.hexToRgba(s.task.color, done ? 0.42 : 0.25)};border:1px solid ${s.task.color};color:var(--text)">${E.esc(s.task.title.slice(0, 6))}</div>`;
      });
      return `<div class="wk-col" data-wkc="${dk}">${inner}</div>`;
    }).join('');

    const grid = document.getElementById('weekGrid');
    grid.innerHTML = timesHtml + colsHtml;
    grid.querySelectorAll('[data-wkc]').forEach((col) => {
      col.onclick = () => { haptic(); schedDateKey = col.dataset.wkc; schedView = 'day'; renderSchedule(); };
    });
    document.getElementById('weekScroll').scrollTop = 6 * E.WK_HOUR_PX;
  }

  // TAB 4: ARCHIVE & UPDATES LIBRARY
  function renderArchive() {
    document.getElementById('archiveSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.as === archiveSubTab);
    });
    const controls = document.getElementById('archControls');
    const container = document.getElementById('archiveContainer');
    const badge = document.getElementById('archiveCountBadge');

    if (archiveSubTab === 'updates') {
      controls.style.display = 'none';
      badge.textContent = `${E.CHANGELOG.length} versions`;
      container.innerHTML = E.CHANGELOG.map((rel) => `
        <div class="changelog-card ${rel.latest ? 'latest' : ''}">
          <div class="cl-head">
            <div class="cl-ver">${E.esc(rel.version)} ${rel.latest ? `<span class="ver-pill">Current</span>` : ''}</div>
            <span class="muted">${E.esc(rel.date)}</span>
          </div>
          <div style="font-size:13px;font-weight:700;margin-bottom:6px;">${E.esc(rel.title)}</div>
          <ul class="cl-list">${rel.notes.map((n) => `<li>${E.esc(n)}</li>`).join('')}</ul>
        </div>
      `).join('');
      return;
    }

    controls.style.display = 'block';
    document.getElementById('archFilterSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.af === archiveFilter);
    });

    const q = (document.getElementById('archSearch').value || '').trim().toLowerCase();
    const archived = E.state.tasks
      .filter((t) => E.isTaskArchived(t))
      .filter((t) => archiveFilter === 'all' || t.kind === archiveFilter)
      .filter((t) => !q || t.title.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q))
      .sort((a, b) => (b.archivedAt || b.doneAt || '').localeCompare(a.archivedAt || a.doneAt || ''));

    badge.textContent = `${archived.length} item${archived.length === 1 ? '' : 's'}`;

    if (!archived.length) {
      container.innerHTML = `<div class="empty-box">Nothing archived yet.<br/>Finished to-dos and archived goals appear here automatically.</div>`;
      return;
    }

    container.innerHTML = archived.map((t) => {
      const dl = E.deadlineMeta(t);
      const loggedMin = E.getTotalLoggedMin(t.id);
      const ms = t.milestones || [];
      const msTxt = ms.length ? ` · ${ms.filter((m) => m.done).length}/${ms.length} steps` : '';
      const when = t.archivedAt || t.doneAt ? `Archived ${E.fmtShortDate(t.archivedAt || t.doneAt)}` : 'Archived';
      const kindLbl = t.kind === 'longterm' ? 'Long-Term' : t.kind === 'permanent' ? 'Habit' : 'To-Do';
      return `
        <div class="arch-card" style="border-left-color:${t.color || '#34d399'}">
          <div class="arch-top">
            <div>
              <div class="arch-title">${E.esc(t.title)}</div>
              <div class="arch-meta">${when}${loggedMin ? ` · ${E.fmtDur(loggedMin)} logged` : ''}${msTxt}${dl ? ` · ${dl.labelRight}` : ''}</div>
            </div>
            <span class="kind-pill ${t.kind === 'longterm' ? 'kind-lt' : t.kind === 'permanent' ? 'kind-perm' : 'kind-temp'}">${kindLbl}</span>
          </div>
          <div class="arch-actions">
            <button class="btn btn-sm" data-restore="${E.esc(t.id)}" type="button">Restore</button>
            <button class="btn btn-danger btn-sm" data-perm-del="${E.esc(t.id)}" type="button">Delete</button>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-restore]').forEach((btn) => {
      btn.onclick = () => {
        const t = E.state.tasks.find((x) => x.id === btn.dataset.restore);
        if (!t) return;
        haptic();
        t.archived = false;
        t.archivedAt = '';
        if (t.kind === 'temporary') { t.done = false; t.doneAt = ''; }
        E.save();
        renderAll();
        toast(`Restored "${t.title}"`);
      };
    });
    container.querySelectorAll('[data-perm-del]').forEach((btn) => {
      btn.onclick = () => {
        if (!confirm('Permanently delete this archived item?')) return;
        const id = btn.dataset.permDel;
        E.state.tasks = E.state.tasks.filter((x) => x.id !== id);
        E.state.slots = E.state.slots.filter((s) => s.taskId !== id);
        E.save();
        haptic();
        renderAll();
        toast('Deleted permanently');
      };
    });
  }

  // MODALS: TIME BLOCK
  function buildDowChips(containerId, selectedArr) {
    const el = document.getElementById(containerId);
    el.innerHTML = E.MON_FIRST.map((dow) => `<button type="button" class="dow-chip ${selectedArr.includes(dow) ? 'on' : ''}" data-dow="${dow}">${E.DOW_LABELS[dow]}</button>`).join('');
    el.querySelectorAll('.dow-chip').forEach((c) => { c.onclick = () => { haptic(); c.classList.toggle('on'); }; });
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

  document.getElementById('addBlockBtn').onclick = () => { haptic(); openBlockModal(null); };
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
    haptic();
    closeModal('blockModal');
    renderAll();
  };
  document.getElementById('blkDelBtn').onclick = () => {
    E.state.blocks = E.state.blocks.filter((x) => x.id !== editBlockId);
    E.save();
    haptic();
    closeModal('blockModal');
    renderAll();
    toast('Block deleted');
  };

  // TASK / LONG-TERM MODAL
  function renderSwatches() {
    const el = document.getElementById('tskSwatches');
    el.innerHTML = E.SWATCHES.map((hex) => `<button type="button" class="swatch ${pickedTaskColor === hex ? 'on' : ''}" style="background:${hex}" data-hex="${hex}"></button>`).join('');
    el.querySelectorAll('.swatch').forEach((b) => { b.onclick = () => { haptic(); pickedTaskColor = b.dataset.hex; renderSwatches(); }; });
  }
  function renderDraftMilestones() {
    const el = document.getElementById('tskMilestonesList');
    el.innerHTML = draftMilestones.map((m, idx) => `
      <div class="ms-edit-item">
        <span>${m.done ? '✓ ' : ''}${E.esc(m.title)}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-msdel="${idx}" style="padding:2px 6px;color:var(--red);">✕</button>
      </div>
    `).join('');
    el.querySelectorAll('[data-msdel]').forEach((b) => {
      b.onclick = () => { haptic(); draftMilestones.splice(Number(b.dataset.msdel), 1); renderDraftMilestones(); };
    });
  }
  document.getElementById('tskMsAddBtn').onclick = () => {
    const inp = document.getElementById('tskMsInput');
    const txt = inp.value.trim();
    if (!txt) return;
    haptic();
    draftMilestones.push({ id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, title: txt, done: false });
    inp.value = '';
    renderDraftMilestones();
  };

  function syncTaskKindUI() {
    const k = document.getElementById('tskKind').value;
    const isGoalLike = k === 'permanent' || k === 'longterm';
    document.getElementById('tskGoalWrap').style.display = isGoalLike ? 'block' : 'none';
    document.getElementById('tskEstWrap').style.display = isGoalLike ? 'none' : 'block';
    document.getElementById('tskMilestonesWrap').style.display = k === 'longterm' ? 'block' : 'none';
  }
  document.getElementById('tskKind').onchange = syncTaskKindUI;

  function openTaskModal(taskId, defaultKind = 'temporary') {
    editTaskId = taskId || null;
    const delBtn = document.getElementById('tskDelBtn');
    const archBtn = document.getElementById('tskArchBtn');
    if (editTaskId) {
      const t = E.state.tasks.find((x) => x.id === editTaskId);
      if (!t) return;
      document.getElementById('taskModalTitle').textContent = t.kind === 'longterm' ? 'Edit Long-Term Goal' : 'Edit Task';
      document.getElementById('tskKind').value = t.kind;
      document.getElementById('tskTitle').value = t.title;
      document.getElementById('tskGoalHrs').value = ((t.weeklyGoalMin || 120) / 60).toFixed(1).replace(/\.0$/, '');
      document.getElementById('tskEstMin').value = t.estMin || 45;
      document.getElementById('tskCreated').value = t.createdAt || E.todayKey();
      document.getElementById('tskDeadline').value = t.deadline || '';
      document.getElementById('tskNote').value = t.note || '';
      pickedTaskColor = t.color || E.SWATCHES[0];
      draftMilestones = (t.milestones || []).map((m) => ({ ...m }));
      delBtn.style.display = 'inline-flex';
      archBtn.style.display = 'inline-flex';
    } else {
      document.getElementById('taskModalTitle').textContent = defaultKind === 'longterm' ? 'New Long-Term Goal' : 'New Task';
      document.getElementById('tskKind').value = defaultKind;
      document.getElementById('tskTitle').value = '';
      document.getElementById('tskGoalHrs').value = defaultKind === 'longterm' ? '5' : '2';
      document.getElementById('tskEstMin').value = '45';
      document.getElementById('tskCreated').value = E.todayKey();
      document.getElementById('tskDeadline').value = '';
      document.getElementById('tskNote').value = '';
      pickedTaskColor = defaultKind === 'longterm' ? '#a78bfa' : E.SWATCHES[1];
      draftMilestones = [];
      delBtn.style.display = 'none';
      archBtn.style.display = 'none';
    }
    document.getElementById('tskMsInput').value = '';
    renderSwatches();
    renderDraftMilestones();
    syncTaskKindUI();
    openModal('taskModal');
  }

  document.getElementById('addTaskBtn').onclick = () => { haptic(); openTaskModal(null, taskFilter === 'permanent' ? 'permanent' : 'temporary'); };
  document.getElementById('addLtBtn').onclick = () => { haptic(); openTaskModal(null, 'longterm'); };

  document.getElementById('tskSaveBtn').onclick = () => {
    const kind = document.getElementById('tskKind').value;
    const title = document.getElementById('tskTitle').value.trim();
    const createdAt = document.getElementById('tskCreated').value || E.todayKey();
    const deadline = document.getElementById('tskDeadline').value;
    const note = document.getElementById('tskNote').value.trim();
    const estMin = Math.max(5, Number(document.getElementById('tskEstMin').value) || 45);
    const weeklyGoalMin = Math.max(30, Math.round((Number(document.getElementById('tskGoalHrs').value) || 2) * 60));

    if (!title) return toast('Enter a title');
    const payload = {
      kind, title, createdAt, deadline, note, color: pickedTaskColor,
      estMin, weeklyGoalMin, milestones: kind === 'longterm' ? draftMilestones : []
    };
    if (editTaskId) {
      const t = E.state.tasks.find((x) => x.id === editTaskId);
      if (t) Object.assign(t, payload);
      toast('Saved!');
    } else {
      E.state.tasks.push({ id: `t_${Date.now()}`, done: false, doneAt: '', archived: false, archivedAt: '', ...payload });
      toast(kind === 'longterm' ? 'Goal added!' : 'Task created!');
    }
    E.save();
    haptic();
    closeModal('taskModal');
    renderAll();
  };
  document.getElementById('tskArchBtn').onclick = () => {
    const t = E.state.tasks.find((x) => x.id === editTaskId);
    if (!t) return;
    t.archived = true;
    t.archivedAt = E.todayKey();
    E.save();
    haptic();
    closeModal('taskModal');
    renderAll();
    toast('Moved to Archive');
  };
  document.getElementById('tskDelBtn').onclick = () => {
    E.state.tasks = E.state.tasks.filter((x) => x.id !== editTaskId);
    E.state.slots = E.state.slots.filter((s) => s.taskId !== editTaskId);
    E.save();
    haptic();
    closeModal('taskModal');
    renderAll();
    toast('Deleted');
  };

  // SLOT MODAL
  function syncSlotRepeatUI() {
    const sl = editSlotId ? E.state.slots.find((x) => x.id === editSlotId) : null;
    const isEditingRepeating = !!(sl && sl.repeat !== 'none');
    const scope = isEditingRepeating ? document.getElementById('slotScopeSel').value : 'all';

    const showRepeatControls = !isEditingRepeating || scope === 'all';
    document.getElementById('slotDate').disabled = isEditingRepeating && scope === 'one';
    document.getElementById('slotRepeatField').style.display = showRepeatControls ? 'block' : 'none';

    const rep = document.getElementById('slotRepeat').value;
    document.getElementById('slotDaysWrap').style.display = (showRepeatControls && rep === 'weekdays') ? 'block' : 'none';
    document.getElementById('slotEndDateWrap').style.display = (showRepeatControls && rep !== 'none') ? 'block' : 'none';
  }
  document.getElementById('slotRepeat').onchange = syncSlotRepeatUI;
  document.getElementById('slotScopeSel').onchange = () => {
    const sl = editSlotId ? E.state.slots.find((x) => x.id === editSlotId) : null;
    if (sl && sl.repeat !== 'none') {
      const scope = document.getElementById('slotScopeSel').value;
      const ov = (E.state.slotOverrides || {})[`${sl.id}__${editSlotDateKey}`];
      if (scope === 'one') {
        document.getElementById('slotDate').value = editSlotDateKey;
        document.getElementById('slotTaskSel').value = (ov && ov.taskId) || sl.taskId;
        document.getElementById('slotStart').value = (ov && ov.start) || sl.start;
        document.getElementById('slotEnd').value = (ov && ov.end) || sl.end;
      } else {
        document.getElementById('slotDate').value = sl.startDate;
        document.getElementById('slotTaskSel').value = sl.taskId;
        document.getElementById('slotStart').value = sl.start;
        document.getElementById('slotEnd').value = sl.end;
      }
      highlightMatchingPocketChip();
    }
    syncSlotRepeatUI();
  };

  function highlightMatchingPocketChip() {
    const sVal = document.getElementById('slotStart').value;
    const eVal = document.getElementById('slotEnd').value;
    const sMin = E.toMin(sVal);
    const eMin = E.toMin(eVal);
    document.querySelectorAll('#slotPocketPicks .p-chip').forEach((btn) => {
      const ps = E.toMin(btn.dataset.pkS);
      const pe = E.toMin(btn.dataset.pkE);
      const inside = sVal && eVal && sMin >= ps && eMin <= pe && eMin > sMin;
      btn.classList.toggle('active', inside);
      const raw = btn.dataset.rawLabel;
      btn.textContent = inside ? `✓ ${raw}` : raw;
    });
  }

  function applyPocketFill(ps, pe, shouldFlash = true) {
    activePocketRange = { s: ps, e: pe };
    const task = E.state.tasks.find((t) => t.id === document.getElementById('slotTaskSel').value);
    const pStart = E.toMin(ps);
    const pEnd = E.toMin(pe);
    const dur = task && task.estMin ? Math.min(pEnd - pStart, task.estMin) : pEnd - pStart;
    document.getElementById('slotStart').value = ps;
    document.getElementById('slotEnd').value = E.toHHMM(pStart + Math.max(10, dur));
    highlightMatchingPocketChip();
    renderSmartSuggest();
    if (shouldFlash) flashInputs(['slotStart', 'slotEnd']);
  }

  function renderSmartSuggest() {
    const box = document.getElementById('smartSuggestBox');
    if (editSlotId) { box.style.display = 'none'; return; }

    const dk = document.getElementById('slotDate').value || E.todayKey();
    const pockets = E.computeOpenPockets(dk, true);
    const pStart = activePocketRange ? E.toMin(activePocketRange.s) : (pockets[0] ? pockets[0].startMin : E.toMin(document.getElementById('slotStart').value));
    const pEnd = activePocketRange ? E.toMin(activePocketRange.e) : (pockets[0] ? pockets[0].endMin : E.toMin(document.getElementById('slotEnd').value));

    const sug = E.suggestTaskForPocket(dk, pStart, pEnd);
    if (!sug) { box.style.display = 'none'; return; }

    box.style.display = 'flex';
    box.innerHTML = `
      <div style="min-width:0;">
        <div class="ss-title">✨ Smart Pick: ${E.esc(sug.task.title)}</div>
        <div class="ss-sub">${E.esc(sug.reason)}</div>
      </div>
      <button class="btn btn-primary btn-sm" id="applySuggestBtn" type="button">Use</button>
    `;
    document.getElementById('applySuggestBtn').onclick = () => {
      haptic();
      document.getElementById('slotTaskSel').value = sug.task.id;
      const baseS = activePocketRange ? activePocketRange.s : E.toHHMM(pStart);
      const baseE = activePocketRange ? activePocketRange.e : E.toHHMM(pEnd);
      applyPocketFill(baseS, baseE, true);
      flashInputs(['slotTaskSel']);
    };
  }

  function renderSlotPocketPicks() {
    const dk = document.getElementById('slotDate').value || E.todayKey();
    const pockets = E.computeOpenPockets(dk, true);
    const el = document.getElementById('slotPocketPicks');
    if (!pockets.length) {
      el.innerHTML = `<span class="muted">No open pockets left on this day.</span>`;
      return;
    }
    el.innerHTML = pockets.map((p) => {
      const ps = E.toHHMM(p.startMin);
      const pe = E.toHHMM(p.endMin);
      const lbl = `${E.fmtTime(ps)}–${E.fmtTime(pe)} (${E.fmtDur(p.endMin - p.startMin)})`;
      return `<button type="button" class="p-chip" data-pk-s="${ps}" data-pk-e="${pe}" data-raw-label="${lbl}">${lbl}</button>`;
    }).join('');
    el.querySelectorAll('.p-chip').forEach((btn) => {
      btn.onclick = () => { haptic(); applyPocketFill(btn.dataset.pkS, btn.dataset.pkE, true); };
    });
    highlightMatchingPocketChip();
  }

  document.getElementById('slotDate').onchange = () => {
    activePocketRange = null;
    renderSlotPocketPicks();
    renderSmartSuggest();
  };
  document.getElementById('slotStart').oninput = highlightMatchingPocketChip;
  document.getElementById('slotEnd').oninput = highlightMatchingPocketChip;
  document.getElementById('slotTaskSel').onchange = () => {
    if (activePocketRange) applyPocketFill(activePocketRange.s, activePocketRange.e, true);
  };

  function openSlotModal(slotId, dateKey, preStart, preEnd, fromPocket = false, preTaskId = '') {
    const assignable = E.state.tasks.filter((t) => !t.archived);
    if (!assignable.length && !slotId) {
      if (fromPocket) return openBlockModal(null, preStart, preEnd);
      toast('Create a task or goal first!');
      return openTaskModal(null, 'temporary');
    }
    editSlotId = slotId || null;
    editSlotDateKey = dateKey || E.todayKey();
    activePocketRange = null;

    const sel = document.getElementById('slotTaskSel');
    sel.innerHTML = assignable.map((t) => {
      const k = t.kind === 'longterm' ? 'Goal' : t.kind === 'permanent' ? 'Habit' : 'To-Do';
      return `<option value="${E.esc(t.id)}">${E.esc(t.title)} (${k})</option>`;
    }).join('');

    const delBtn = document.getElementById('slotDelBtn');
    const altBtn = document.getElementById('slotAddBlockAltBtn');
    const scopeWrap = document.getElementById('slotScopeWrap');
    const ovNote = document.getElementById('slotOverrideNote');

    if (editSlotId) {
      const sl = E.state.slots.find((x) => x.id === editSlotId);
      if (!sl) return;
      document.getElementById('slotModalTitle').textContent = 'Edit Assignment';
      const isRep = sl.repeat && sl.repeat !== 'none';
      const ovKey = `${sl.id}__${editSlotDateKey}`;
      const ov = (E.state.slotOverrides || {})[ovKey];

      if (isRep) {
        scopeWrap.style.display = 'block';
        const scopeSel = document.getElementById('slotScopeSel');
        scopeSel.options[0].textContent = `Just this day (${E.fmtShortDate(editSlotDateKey)})`;
        scopeSel.value = 'one';
        ovNote.style.display = ov ? 'flex' : 'none';
        document.getElementById('slotClearOverrideBtn').onclick = () => {
          delete E.state.slotOverrides[ovKey];
          E.save();
          haptic();
          closeModal('slotModal');
          renderAll();
          toast('Day override cleared');
        };
      } else {
        scopeWrap.style.display = 'none';
        ovNote.style.display = 'none';
      }

      sel.value = (isRep && ov && ov.taskId) ? ov.taskId : sl.taskId;
      document.getElementById('slotDate').value = isRep ? editSlotDateKey : sl.startDate;
      document.getElementById('slotStart').value = (isRep && ov && ov.start) ? ov.start : sl.start;
      document.getElementById('slotEnd').value = (isRep && ov && ov.end) ? ov.end : sl.end;
      document.getElementById('slotRepeat').value = sl.repeat || 'none';
      document.getElementById('slotEndDate').value = sl.endDate || '';
      buildDowChips('slotDowChips', sl.days || [E.dowOf(sl.startDate)]);
      delBtn.style.display = 'inline-flex';
      altBtn.style.display = 'none';
    } else {
      scopeWrap.style.display = 'none';
      ovNote.style.display = 'none';
      document.getElementById('slotModalTitle').textContent = 'Assign to Time Pocket';
      if (preTaskId && assignable.some((t) => t.id === preTaskId)) sel.value = preTaskId;
      const dk = editSlotDateKey;
      document.getElementById('slotDate').value = dk;
      document.getElementById('slotRepeat').value = 'none';
      document.getElementById('slotEndDate').value = '';
      buildDowChips('slotDowChips', [E.dowOf(dk)]);
      delBtn.style.display = 'none';
      altBtn.style.display = fromPocket ? 'inline-flex' : 'none';
      altBtn.onclick = () => {
        closeModal('slotModal');
        openBlockModal(null, document.getElementById('slotStart').value, preEnd || document.getElementById('slotEnd').value);
      };

      if (preStart && preEnd) {
        applyPocketFill(preStart, preEnd, false);
      } else {
        const pockets = E.computeOpenPockets(dk, true);
        if (pockets.length) applyPocketFill(E.toHHMM(pockets[0].startMin), E.toHHMM(pockets[0].endMin), false);
        else {
          document.getElementById('slotStart').value = '18:00';
          document.getElementById('slotEnd').value = '19:00';
        }
      }
    }

    renderSlotPocketPicks();
    renderSmartSuggest();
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
    if (!start || !end || E.toMin(end) <= E.toMin(start)) return toast('End time must be after start');

    const existing = editSlotId ? E.state.slots.find((x) => x.id === editSlotId) : null;
    const scope = (existing && existing.repeat !== 'none') ? document.getElementById('slotScopeSel').value : 'all';

    if (existing && existing.repeat !== 'none' && scope === 'one') {
      if (!E.state.slotOverrides) E.state.slotOverrides = {};
      E.state.slotOverrides[`${existing.id}__${editSlotDateKey}`] = { taskId, start, end };
      E.save();
      haptic();
      closeModal('slotModal');
      renderAll();
      toast(`Updated for ${E.fmtShortDate(editSlotDateKey)} only`);
      return;
    }

    if (!startDate) return toast('Pick a start date');
    if (repeat === 'weekdays' && !days.length) return toast('Pick at least 1 weekday');

    const payload = { taskId, startDate, start, end, repeat, days: repeat === 'weekdays' ? days : [], endDate: repeat === 'none' ? '' : endDate };
    if (existing) {
      Object.assign(existing, payload);
      toast('Assignment updated');
    } else {
      E.state.slots.push({ id: `s_${Date.now()}`, ...payload });
      toast('Assigned to pocket!');
    }
    E.save();
    haptic();
    closeModal('slotModal');
    renderAll();
  };

  document.getElementById('slotDelBtn').onclick = () => {
    const existing = editSlotId ? E.state.slots.find((x) => x.id === editSlotId) : null;
    if (!existing) return;
    const scope = (existing.repeat !== 'none') ? document.getElementById('slotScopeSel').value : 'all';

    if (existing.repeat !== 'none' && scope === 'one') {
      if (!E.state.slotOverrides) E.state.slotOverrides = {};
      E.state.slotOverrides[`${existing.id}__${editSlotDateKey}`] = { skipped: true };
      toast(`Skipped ${E.fmtShortDate(editSlotDateKey)}`);
    } else {
      E.state.slots = E.state.slots.filter((x) => x.id !== editSlotId);
      if (E.state.slotOverrides) {
        Object.keys(E.state.slotOverrides).forEach((k) => {
          if (k.startsWith(`${editSlotId}__`)) delete E.state.slotOverrides[k];
        });
      }
      toast('Assignment removed');
    }
    E.save();
    haptic();
    closeModal('slotModal');
    renderAll();
  };

  // LOG MODAL
  function openLogModal(logKey) {
    const log = E.state.logs[logKey];
    if (!log) return;
    editLogKey = logKey;
    const task = E.state.tasks.find((t) => t.id === log.taskId);
    document.getElementById('logModalSub').textContent = `${task ? task.title : 'Task'} · Planned ${E.fmtDur(log.plannedMin)} on ${E.fmtShortDate(log.date)}`;
    document.getElementById('logMinInput').value = log.actualMin;
    document.getElementById('logResetPlannedBtn').onclick = () => { haptic(); document.getElementById('logMinInput').value = log.plannedMin; };
    openModal('logModal');
  }
  document.getElementById('logSaveBtn').onclick = () => {
    const log = E.state.logs[editLogKey];
    if (!log) return;
    log.actualMin = Math.max(0, Number(document.getElementById('logMinInput').value) || 0);
    E.save();
    haptic();
    closeModal('logModal');
    renderAll();
    toast(`Updated to ${E.fmtDur(log.actualMin)}`);
  };

  // SETTINGS MODAL
  function renderSettingsModal() {
    const s = E.state.settings || E.DEFAULT_SETTINGS;

    const tg = document.getElementById('themeGrid');
    tg.innerHTML = E.THEMES.map((t) => `
      <button type="button" class="theme-tile ${s.theme === t.id ? 'active' : ''}" data-thm="${t.id}">
        <span class="theme-preview" style="background:${t.preview}"></span>
        <span>${t.label}</span>
      </button>
    `).join('');
    tg.querySelectorAll('[data-thm]').forEach((btn) => {
      btn.onclick = () => {
        haptic();
        E.state.settings.theme = btn.dataset.thm;
        E.save();
        applySettingsToDOM();
        renderSettingsModal();
        renderAll();
      };
    });

    const ac = document.getElementById('accentSwatches');
    ac.innerHTML = E.ACCENTS.map((a) => `
      <button type="button" class="swatch ${s.accent === a.hex ? 'on' : ''}" style="background:linear-gradient(135deg,${a.hex},${a.hex2})" data-acc="${a.hex}"></button>
    `).join('');
    ac.querySelectorAll('[data-acc]').forEach((btn) => {
      btn.onclick = () => {
        haptic();
        E.state.settings.accent = btn.dataset.acc;
        E.save();
        applySettingsToDOM();
        renderSettingsModal();
        renderAll();
      };
    });

    const fxGrid = document.getElementById('bgFxGrid');
    fxGrid.innerHTML = E.BG_EFFECTS.map((f) => `
      <button type="button" class="fx-pill ${(s.bgEffect || 'auto') === f.id ? 'active' : ''}" data-fx="${f.id}">
        <span>${f.icon}</span><span>${f.label}</span>
      </button>
    `).join('');
    fxGrid.querySelectorAll('[data-fx]').forEach((btn) => {
      btn.onclick = () => {
        haptic();
        E.state.settings.bgEffect = btn.dataset.fx;
        if (E.state.settings.bgIntensity === 'off') E.state.settings.bgIntensity = 'subtle';
        E.save();
        applySettingsToDOM();
        renderSettingsModal();
      };
    });

    document.getElementById('setBgIntSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.int === (s.bgIntensity || 'subtle'));
    });

    document.getElementById('setFontSel').value = s.font || 'system';
    document.getElementById('setSizeSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.sz === (s.size || 'md'));
    });
    document.getElementById('setTimeFmtSeg').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.tfmt === (s.timeFormat || '12h'));
    });

    document.getElementById('swHaptics').classList.toggle('on', s.haptics !== false);
    document.getElementById('swSound').classList.toggle('on', !!s.sound);
    document.getElementById('swSpark').classList.toggle('on', s.sparkles !== false);
    document.getElementById('swMotion').classList.toggle('on', s.motion !== false);

    document.getElementById('setCdLabel').value = E.state.countdownLabel || 'Goal';
    document.getElementById('setCdDate').value = E.state.countdownDate || '';
    renderBackupStatus();
  }

  document.getElementById('setBgIntSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      haptic();
      E.state.settings.bgIntensity = b.dataset.int;
      E.save();
      applySettingsToDOM();
      renderSettingsModal();
    };
  });

  document.getElementById('setFontSel').onchange = (e) => {
    haptic();
    E.state.settings.font = e.target.value;
    E.save();
    applySettingsToDOM();
  };
  document.getElementById('setSizeSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      haptic();
      E.state.settings.size = b.dataset.sz;
      E.save();
      applySettingsToDOM();
      renderSettingsModal();
    };
  });
  document.getElementById('setTimeFmtSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      haptic();
      E.state.settings.timeFormat = b.dataset.tfmt;
      E.save();
      renderSettingsModal();
      renderAll();
    };
  });

  document.getElementById('testHapticBtn').onclick = (e) => {
    e.stopPropagation();
    haptic(true);
    toast('Taptic pulse sent!');
  };
  document.getElementById('togHapticsRow').onclick = () => {
    E.state.settings.haptics = !E.state.settings.haptics;
    E.save();
    if (E.state.settings.haptics) haptic(true);
    renderSettingsModal();
  };
  document.getElementById('togSoundRow').onclick = () => {
    E.state.settings.sound = !E.state.settings.sound;
    E.save();
    haptic();
    if (E.state.settings.sound) playPopSound();
    renderSettingsModal();
  };
  document.getElementById('togSparkRow').onclick = () => {
    E.state.settings.sparkles = !(E.state.settings.sparkles !== false);
    E.save();
    haptic();
    if (E.state.settings.sparkles) burst(document.getElementById('swSpark'));
    renderSettingsModal();
  };
  document.getElementById('togMotionRow').onclick = () => {
    E.state.settings.motion = !(E.state.settings.motion !== false);
    E.save();
    haptic();
    applySettingsToDOM();
    renderSettingsModal();
  };

  document.getElementById('settingsBtn').onclick = () => { haptic(); renderSettingsModal(); openModal('settingsModal'); };
  document.getElementById('countdownPill').onclick = () => { haptic(); renderSettingsModal(); openModal('settingsModal'); };
  document.getElementById('saveCdBtn').onclick = () => {
    E.state.countdownLabel = document.getElementById('setCdLabel').value.trim() || 'Goal';
    E.state.countdownDate = document.getElementById('setCdDate').value;
    E.save();
    haptic();
    renderHeader();
    toast('Countdown updated');
  };

  document.getElementById('exportBtn').onclick = performExportBackup;
  document.getElementById('backupSaveNowBtn').onclick = performExportBackup;
  document.getElementById('backupLaterBtn').onclick = () => {
    E.state.backupDismissedOn = E.todayKey();
    E.save();
    haptic();
    closeModal('backupModal');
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
        applySettingsToDOM();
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
    applySettingsToDOM();
    closeModal('settingsModal');
    renderAll();
    toast('Sample routine restored');
  };
  document.getElementById('clearAllBtn').onclick = () => {
    if (!confirm('Erase everything and reset the app to blank?')) return;
    E.replaceState(E.blankState());
    applySettingsToDOM();
    closeModal('settingsModal');
    renderAll();
    toast('App reset!');
  };

  // MODALS
  function openModal(id) { document.getElementById(id).classList.add('open'); }
  function closeModal(id) { document.getElementById(id).classList.remove('open'); }
  document.querySelectorAll('.modal-bg').forEach((bg) => {
    bg.addEventListener('click', (e) => { if (e.target === bg) closeModal(bg.id); });
  });
  document.querySelectorAll('[data-close]').forEach((b) => {
    b.onclick = () => { haptic(); closeModal(b.dataset.close); };
  });

  // TWO-STAGE SLIDING TAB SWITCH
  function switchTab(nextTab) {
    if (nextTab === activeTab) return;
    haptic();
    const prevTab = activeTab;
    const oldIdx = E.TAB_ORDER.indexOf(prevTab);
    const newIdx = E.TAB_ORDER.indexOf(nextTab);
    const dir = newIdx > oldIdx ? 1 : -1;

    activeTab = nextTab;
    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === nextTab);
    });

    const token = ++transitionToken;
    clearTimeout(slideTimer);
    clearTimeout(revealTimer);
    document.querySelectorAll('.view').forEach((v) => {
      v.classList.remove('active', 'leaving', 'entering', 'content-tucked', 'content-reveal');
      v.style.transition = '';
      v.style.transform = '';
      v.style.opacity = '';
    });

    const oldEl = document.getElementById(`view-${prevTab}`);
    const newEl = document.getElementById(`view-${nextTab}`);
    renderTab(nextTab);

    const appScroll = document.querySelector('.app');
    if (appScroll) appScroll.scrollTop = 0;

    if (E.state.settings && E.state.settings.motion === false) {
      newEl.classList.add('active');
      if (nextTab === 'schedule' && schedView === 'day' && !didAutoScrollTimeline) {
        didAutoScrollTimeline = true;
        const hr = schedDateKey === E.todayKey() ? Math.max(0, new Date().getHours() - 1.5) : 6;
        document.getElementById('timelineShell').scrollTop = hr * E.HOUR_PX;
      }
      return;
    }

    oldEl.classList.add('active', 'leaving');
    newEl.classList.add('active', 'entering', 'content-tucked');

    oldEl.style.transform = 'translateX(0)';
    oldEl.style.opacity = '1';
    newEl.style.transform = `translateX(${dir * 100}%)`;
    void newEl.offsetWidth;

    requestAnimationFrame(() => {
      if (token !== transitionToken) return;
      oldEl.style.transition = 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease';
      newEl.style.transition = 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)';
      oldEl.style.transform = `translateX(${-dir * 100}%)`;
      oldEl.style.opacity = '0.55';
      newEl.style.transform = 'translateX(0)';
    });

    slideTimer = setTimeout(() => {
      if (token !== transitionToken) return;
      document.querySelectorAll('.view').forEach((v) => {
        if (v !== newEl) {
          v.classList.remove('active', 'leaving', 'entering', 'content-tucked', 'content-reveal');
          v.style.transition = '';
          v.style.transform = '';
          v.style.opacity = '';
        }
      });

      newEl.classList.remove('entering', 'content-tucked');
      newEl.classList.add('active', 'content-reveal');
      newEl.style.transition = '';
      newEl.style.transform = '';

      if (nextTab === 'schedule' && schedView === 'day' && !didAutoScrollTimeline) {
        didAutoScrollTimeline = true;
        const hr = schedDateKey === E.todayKey() ? Math.max(0, new Date().getHours() - 1.5) : 6;
        document.getElementById('timelineShell').scrollTop = hr * E.HOUR_PX;
      }

      revealTimer = setTimeout(() => {
        if (token !== transitionToken) return;
        newEl.classList.remove('content-reveal');
      }, 280);
    }, 255);
  }

  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.onclick = () => switchTab(b.dataset.tab);
  });

  // Other listeners
  document.getElementById('homePrevWk').onclick = () => { haptic(); homeWeekOffset--; renderHome(); };
  document.getElementById('homeNextWk').onclick = () => { haptic(); homeWeekOffset++; renderHome(); };
  document.getElementById('homeGoTasks').onclick = () => switchTab('longterm');
  document.getElementById('homeGoSched').onclick = () => switchTab('schedule');

  document.getElementById('schedPrev').onclick = () => { haptic(); schedDateKey = E.addDays(schedDateKey, schedView === 'day' ? -1 : -7); renderSchedule(); };
  document.getElementById('schedNext').onclick = () => { haptic(); schedDateKey = E.addDays(schedDateKey, schedView === 'day' ? 1 : 7); renderSchedule(); };
  document.getElementById('schedViewSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { haptic(); schedView = b.dataset.sv; renderSchedule(); };
  });

  document.getElementById('taskFilterSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { haptic(); taskFilter = b.dataset.tf; renderTasks(); };
  });

  document.getElementById('archiveSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { haptic(); archiveSubTab = b.dataset.as; renderArchive(); };
  });
  document.getElementById('archFilterSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { haptic(); archiveFilter = b.dataset.af; renderArchive(); };
  });
  document.getElementById('archSearch').oninput = () => renderArchive();

  function renderTab(tab) {
    if (tab === 'home') renderHome();
    if (tab === 'tasks') renderTasks();
    if (tab === 'longterm') renderLongTerm();
    if (tab === 'schedule') renderSchedule();
    if (tab === 'archive') renderArchive();
  }

  function renderAll() {
    renderHeader();
    renderTab(activeTab);
  }

  applySettingsToDOM();
  renderAll();
  setTimeout(maybeShowBackupPopup, 750);

  setInterval(() => {
    renderHeader();
    if (activeTab === 'home') renderHome();
    if (activeTab === 'schedule' && schedView === 'day' && schedDateKey === E.todayKey()) renderDayTimeline();
  }, 60000);
})();