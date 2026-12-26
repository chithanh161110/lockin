(function () {
  const E = window.LockIn;
  const canvas = document.getElementById('bgCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  let W = 0, H = 0, dpr = 1;
  let rafId = null;
  let currentMode = '';
  let t = 0;
  let particles = [];
  let ripples = [];
  let touchSparks = [];
  let shooter = null;
  let nextShooterAt = 0;

  // Meteor Shower Easter Egg state
  let meteors = [];
  let tapTimes = [];
  let lastShowerAt = 0;
  let onMeteorCb = null;
  let pointerStart = null;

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
    nextShooterAt = performance.now() + 3200;
    if (!W || !H) resize();

    if (mode === 'stars') {
      for (let i = 0; i < 92; i++) {
        particles.push({
          x: Math.random() * W, y: Math.random() * H,
          r: 0.6 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2,
          spd: 0.015 + Math.random() * 0.03, tint: i % 7 === 0 ? 1 : (i % 9 === 0 ? 2 : 0)
        });
      }
    } else if (mode === 'fireflies') {
      for (let i = 0; i < 34; i++) {
        particles.push({
          x: Math.random() * W, y: Math.random() * H, r: 1.8 + Math.random() * 2.8,
          vy: 0.25 + Math.random() * 0.45, phase: Math.random() * Math.PI * 2,
          sway: 0.3 + Math.random() * 0.6, warm: Math.random() > 0.35
        });
      }
    } else if (mode === 'rain') {
      for (let i = 0; i < 64; i++) {
        particles.push({
          x: Math.random() * (W + 80), y: Math.random() * H,
          len: 12 + Math.random() * 18, vy: 8 + Math.random() * 6, a: 0.16 + Math.random() * 0.28
        });
      }
    } else if (mode === 'snow') {
      for (let i = 0; i < 56; i++) {
        particles.push({
          x: Math.random() * W, y: Math.random() * H,
          r: 1.2 + Math.random() * 2.4, vy: 0.45 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2, a: 0.3 + Math.random() * 0.5
        });
      }
    } else if (mode === 'cyber') {
      for (let i = 0; i < 22; i++) {
        particles.push({
          x: Math.random() * W, y: Math.random() * H,
          len: 35 + Math.random() * 75, vy: 1.4 + Math.random() * 2.2, alt: i % 2 === 0
        });
      }
    }
  }

  function spawnTapEffect(x, y) {
    const mode = resolveMode();
    const acc = getAccents();
    if (mode === 'rain') {
      ripples.push({ x, y, r: 3, a: 0.65 });
      return;
    }
    if (mode === 'fireflies') {
      for (let i = 0; i < 4; i++) {
        touchSparks.push({
          x, y, vx: (Math.random() - 0.5) * 2.2, vy: -1 - Math.random() * 1.8,
          r: 1.8 + Math.random() * 1.5, a: 0.9, col: i % 2 ? '#fbbf24' : acc.c2
        });
      }
      return;
    }
    ripples.push({ x, y, r: 2, a: 0.45, col: acc.c2 });
    for (let i = 0; i < 3; i++) {
      const ang = Math.random() * Math.PI * 2;
      touchSparks.push({
        x, y, vx: Math.cos(ang) * 1.5, vy: Math.sin(ang) * 1.5,
        r: 1.5, a: 0.85, col: i === 0 ? '#ffffff' : acc.c1
      });
    }
    ensureLoop();
  }

  function triggerMeteorShower() {
    if (!W || !H) resize();
    const acc = getAccents();
    const colors = ['#ffffff', acc.c2, acc.c1, '#fbbf24', '#f472b6'];
    const now = performance.now();
    for (let i = 0; i < 24; i++) {
      meteors.push({
        delayAt: now + i * 95 + Math.random() * 80,
        x: W * (0.25 + Math.random() * 0.95),
        y: -20 - Math.random() * (H * 0.35),
        vx: -8 - Math.random() * 6,
        vy: 5.5 + Math.random() * 4.5,
        len: 55 + Math.random() * 75,
        w: 1.8 + Math.random() * 1.8,
        col: colors[i % colors.length],
        life: 1
      });
    }
    ensureLoop();
    if (typeof onMeteorCb === 'function') onMeteorCb();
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
        x: W * (0.2 + Math.random() * 0.7), y: H * (0.06 + Math.random() * 0.28),
        vx: -8 - Math.random() * 4, vy: 4 + Math.random() * 3, life: 1
      };
      nextShooterAt = now + 8000 + Math.random() * 6000;
    }
    if (shooter) {
      const g = ctx.createLinearGradient(shooter.x, shooter.y, shooter.x - shooter.vx * 7, shooter.y - shooter.vy * 7);
      g.addColorStop(0, acc.isLight ? `rgba(99,102,241,${shooter.life * mult})` : `rgba(255,255,255,${shooter.life * mult})`);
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
        if (Math.random() < 0.14) ripples.push({ x: p.x, y: H * (0.72 + Math.random() * 0.25), r: 2, a: 0.45 * mult });
        p.y = -20;
        p.x = Math.random() * (W + 80);
      }
      ctx.strokeStyle = E.hexToRgba(acc.c2, p.a * mult);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.len * 0.16, p.y - p.len);
      ctx.stroke();
    });
  }

  function drawSnow(mult, acc) {
    particles.forEach((p) => {
      p.y += p.vy;
      p.phase += 0.02;
      p.x += Math.sin(p.phase) * 0.45;
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
      ctx.fillStyle = acc.isLight ? E.hexToRgba(acc.c1, p.a * 0.52 * mult) : `rgba(241,245,255,${p.a * 0.72 * mult})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawCyber(mult, acc) {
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

  function drawInteractiveOverlays(acc, now) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      ctx.strokeStyle = E.hexToRgba(rp.col || acc.c2, rp.a);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r * 1.8, rp.r * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      rp.r += 0.85;
      rp.a -= 0.016;
      if (rp.a <= 0) ripples.splice(i, 1);
    }

    for (let i = touchSparks.length - 1; i >= 0; i--) {
      const sp = touchSparks[i];
      ctx.fillStyle = E.hexToRgba(sp.col || '#ffffff', sp.a);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.a -= 0.03;
      if (sp.a <= 0) touchSparks.splice(i, 1);
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      if (now < m.delayAt) continue;
      const tailX = m.x - m.vx * (m.len / 10);
      const tailY = m.y - m.vy * (m.len / 10);
      const g = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.25, E.hexToRgba(m.col, 0.9 * m.life));
      g.addColorStop(1, 'transparent');
      ctx.strokeStyle = g;
      ctx.lineWidth = m.w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.fillStyle = `rgba(255,255,255,${m.life})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.w * 1.15, 0, Math.PI * 2);
      ctx.fill();

      m.x += m.vx;
      m.y += m.vy;
      if (m.x < -120 || m.y > H + 120) meteors.splice(i, 1);
    }
  }

  function loop(now) {
    if (!ctx || document.hidden) { rafId = null; return; }
    const mode = resolveMode();
    const mult = intensityMult();
    const hasActiveFX = ripples.length || touchSparks.length || meteors.length;

    if ((mode === 'off' || mult === 0) && !hasActiveFX) {
      ctx.clearRect(0, 0, W, H);
      rafId = null;
      return;
    }

    if (mode !== currentMode) {
      currentMode = mode;
      if (mode !== 'off') seed(mode);
    }

    ctx.clearRect(0, 0, W, H);
    t += 0.016;
    const acc = getAccents();

    if (mult > 0 && mode !== 'off') {
      if (mode === 'stars') drawStars(mult, acc, now);
      else if (mode === 'aurora') drawAurora(mult, acc);
      else if (mode === 'fireflies') drawFireflies(mult, acc);
      else if (mode === 'rain') drawRain(mult, acc);
      else if (mode === 'snow') drawSnow(mult, acc);
      else if (mode === 'cyber') drawCyber(mult, acc);
    }

    drawInteractiveOverlays(acc, now);
    rafId = requestAnimationFrame(loop);
  }

  function ensureLoop() {
    if (!ctx) return;
    if (!rafId && !document.hidden) rafId = requestAnimationFrame(loop);
  }

  function refresh() {
    if (!ctx) return;
    const mode = resolveMode();
    if (mode === 'off' && !meteors.length && !ripples.length && !touchSparks.length) {
      currentMode = 'off';
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      ctx.clearRect(0, 0, W, H);
      return;
    }
    if (mode !== currentMode) {
      currentMode = mode;
      if (mode !== 'off') seed(mode);
    }
    ensureLoop();
  }

  // Global tap tracker for interactive sky ripples + secret 10-tap Meteor Shower
  document.addEventListener('pointerdown', (e) => {
    pointerStart = { x: e.clientX, y: e.clientY };
  }, { passive: true });

  document.addEventListener('pointerup', (e) => {
    if (!pointerStart) return;
    const dx = e.clientX - pointerStart.x;
    const dy = e.clientY - pointerStart.y;
    pointerStart = null;
    if (Math.hypot(dx, dy) > 14) return; // Ignore scrolling/dragging

    spawnTapEffect(e.clientX, e.clientY);

    const now = Date.now();
    tapTimes = tapTimes.filter((ts) => now - ts < 3500);
    tapTimes.push(now);

    if (tapTimes.length >= 10 && now - lastShowerAt > 4500) {
      tapTimes = [];
      lastShowerAt = now;
      triggerMeteorShower();
    }
  }, { passive: true });

  window.addEventListener('resize', () => { resize(); if (currentMode && currentMode !== 'off') seed(currentMode); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
    else if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  });

  resize();

  window.LockInSky = {
    refresh,
    triggerMeteorShower,
    setOnMeteorCallback(fn) { onMeteorCb = fn; }
  };
})();