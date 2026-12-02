/* 乐乐学习舱 v2 · Phase 0：壳 / 今日任务 / 星星余额 / 添加任务 */
'use strict';
(() => {
  const OLD_KEY = 'lc_cockpit_v1';
  const KEY = 'lc_v2_preview';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => dayKey(new Date());
  const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function seed() {
    const d = today();
    const tasks = [
      ['语文', '朗读并背诵《答谢中书书》', 'recite', 1],
      ['数学', '完成课本 P78 习题 1—3', 'homework', 1],
      ['英语', '背诵 Unit 5 单词 20 个', 'words', 1],
      ['物理', '整理光的折射笔记', 'read', 1],
      ['习惯', '跳绳 300 个', 'habit', 1]
    ].map((x, i) => ({ id: 'v2_t' + i, subject: x[0], title: x[1], type: x[2], stars: x[3], done: false, date: d, createdAt: Date.now(), updatedAt: Date.now() }));
    return { v: 1, profile: { nick: '乐乐', grade: '初二上' }, role: 'student', tasks, examGoals: [], mastery: [
      { id: 'v2_m1', subject: '语文', title: '《三峡》· 郦道元', detail: '自三峡七百里中，两岸连山，略无阙处。', known: true },
      { id: 'v2_m2', subject: '语文', title: '《答谢中书书》· 陶弘景', detail: '山川之美，古来共谈。高峰入云，清流见底。', known: false },
      { id: 'v2_m3', subject: '数学', title: '全等三角形判定', detail: 'SSS、SAS、ASA、AAS、HL，注意对应关系。', known: true },
      { id: 'v2_m4', subject: '数学', title: '勾股定理', detail: '直角三角形中，a² + b² = c²。', known: false },
      { id: 'v2_m5', subject: '英语', title: 'environment', detail: '/ɪnˈvaɪrənmənt/ n. 环境', known: false },
      { id: 'v2_m6', subject: '物理', title: '光的反射定律', detail: '三线共面、两线分居、反射角等于入射角。', known: false }
    ], rewards: [['r1', '奶茶一杯', '🧋', 15, '零食'], ['r2', '30 分钟游戏时间', '🎮', 20, '游戏'], ['r3', '一包薯片', '🍟', 10, '零食'], ['r4', '一场电影', '🎬', 50, '出行'], ['r5', '一本课外书', '📚', 25, '文具'], ['r6', '1 小时游戏时间', '🕹️', 35, '游戏']].map(x => ({ id: x[0], name: x[1], icon: x[2], cost: x[3], cat: x[4] })), redemptions: [], log: [], chat: [], chatMem: [], settings: { starGoal: 200 }, meta: { demo: false, parentPin: '', requireApproval: false, updatedAt: Date.now() }, _del: {} };
  }
  function load() {
    try {
      const v2 = localStorage.getItem(KEY);
      if (v2) return normalize(JSON.parse(v2));
      const old = localStorage.getItem(OLD_KEY);
      if (old) {
        const s = JSON.parse(old);
        if (s && Array.isArray(s.tasks)) { const c = normalize(s); localStorage.setItem(KEY, JSON.stringify(c)); return c; }
      }
    } catch (e) { }
    return seed();
  }
  function normalize(s) {
    s = s && typeof s === 'object' ? s : seed();
    s.tasks = Array.isArray(s.tasks) ? s.tasks : [];
    s.examGoals = Array.isArray(s.examGoals) ? s.examGoals : [];
    s.mastery = Array.isArray(s.mastery) ? s.mastery : [];
    s.log = Array.isArray(s.log) ? s.log : [];
    s.redemptions = Array.isArray(s.redemptions) ? s.redemptions : [];
    s.rewards = Array.isArray(s.rewards) ? s.rewards : [];
    s.redemptions.forEach(x => { if (x && x.status !== 'pending' && x.status !== 'done') x.status = 'done'; });
    s.chat = Array.isArray(s.chat) ? s.chat : [];
    s.meta = s.meta && typeof s.meta === 'object' ? s.meta : {};
    s.role = s.role === 'parent' ? 'parent' : 'student';
    s.meta.requireApproval = !!s.meta.requireApproval;
    if (s.role === 'parent' && sessionStorage.getItem('v2_parent_ok') !== '1') s.role = 'student';
    s.tasks.forEach(t => {
      if (!t || typeof t !== 'object') return;
      t.done = !!t.done;
      t.stars = Math.max(1, Math.round(num(t.stars, 1)));
      t.awardSeq = Math.max(0, Math.round(num(t.awardSeq, 0)));
      if (t.done && t.awardedStars == null) t.awardedStars = t.stars;
    });
    return s;
  }
  let state = load();
  const ui = { page: 'today', viewDate: today(), rewardCat: '全部', calY: new Date().getFullYear(), calM: new Date().getMonth() };

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('保存失败，请导出备份'); } }
  function totals() {
    let earned = 0, used = 0;
    state.log.forEach(e => { const d = num(e.delta); if (d > 0) earned += d; else used -= d; });
    return { earned, used, balance: earned - used };
  }
  function todayStars() {
    const k = today(); let sum = 0;
    state.log.forEach(e => { if (dayKey(new Date(num(e.ts))) !== k) return; if (e.delta > 0) sum += e.delta; else if (e.kind === 'undo' || e.kind === 'exam') sum += e.delta; });
    return Math.max(0, sum);
  }
  function changeStars(delta, reason, kind, ref) {
    if (!delta) return;
    const e = { id: uid('lg'), ts: Date.now(), delta: Math.round(delta), reason, kind, ref };
    state.log.unshift(e); save();
  }
  function hashPin(pin) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('lc_pin_v1:' + pin)).then(buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join(''));
  }
  function openRole() {
    const m = $('#modal'), parent = state.role === 'parent';
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>切换身份</b><button data-close>×</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--muted)">学生完成任务，家长布置/确认。</p>
      <label class="check"><input id="v2approval" type="checkbox"${state.meta.requireApproval ? ' checked' : ''}${parent ? '' : ' disabled'}> 完成需家长确认</label></div>
      <div class="modal-foot"><button class="btn ghost" data-close>取消</button><button class="btn primary" data-act="set-role" data-role="${parent ? 'student' : 'parent'}">${parent ? '切到学生端' : '进入家长端'}</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  function setRole(role) {
    if (role === 'student') {
      state.role = 'student'; sessionStorage.removeItem('v2_parent_ok'); save(); closeModal(); render(); toast('已切到学生端'); return;
    }
    if (state.meta.parentPin) openPinEntry();
    else openPinSet();
  }
  function openPinSet() {
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>设置家长 PIN</b><button data-close>×</button></div><div class="modal-body"><label>4–6 位数字</label><input id="v2pin1" type="password" inputmode="numeric" maxlength="6"><input id="v2pin2" type="password" inputmode="numeric" maxlength="6" placeholder="再输一次"></div><div class="modal-foot"><button class="btn ghost" data-close>取消</button><button class="btn primary" data-act="save-pin">保存</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false'); setTimeout(() => $('#v2pin1')?.focus(), 50);
  }
  function savePin() {
    const a = ($('#v2pin1')?.value || '').trim(), b = ($('#v2pin2')?.value || '').trim();
    if (!/^\d{4,6}$/.test(a)) { toast('PIN 要 4–6 位数字'); return; }
    if (a !== b) { toast('两次输入不一致'); return; }
    hashPin(a).then(h => {
      state.meta.parentPin = h; state.meta.parentPinAt = Date.now(); state.role = 'parent'; sessionStorage.setItem('v2_parent_ok', '1');
      save(); closeModal(); render(); toast('已进入家长端');
    });
  }
  function openPinEntry() {
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>输入家长 PIN</b><button data-close>×</button></div><div class="modal-body"><input id="v2pin" type="password" inputmode="numeric" maxlength="6" placeholder="家长 PIN"></div><div class="modal-foot"><button class="btn ghost" data-close>取消</button><button class="btn primary" data-act="verify-pin">进入</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false'); setTimeout(() => $('#v2pin')?.focus(), 50);
  }
  function verifyPin() {
    const pin = ($('#v2pin')?.value || '').trim();
    hashPin(pin).then(h => {
      if (h !== state.meta.parentPin) { toast('PIN 不对'); return; }
      state.role = 'parent'; sessionStorage.setItem('v2_parent_ok', '1'); save(); closeModal(); render(); toast('已进入家长端');
    });
  }
  function tasksForToday() { return state.tasks.filter(t => (t.date || today()) === today()); }
  function viewTasks() { return state.tasks.filter(t => (t.date || today()) === ui.viewDate); }
  function findTask(id) { return state.tasks.find(t => t.id === id); }
  function rollTasks() {
    const k = today(); let changed = false;
    state.tasks.forEach(t => {
      if (!t.date) { t.date = k; changed = true; }
      if (!t.done && t.date < k) { t.carriedFrom = t.carriedFrom || t.date; t.date = k; t.updatedAt = Date.now(); changed = true; }
    });
    if (changed) save();
  }
  function ensureRepeat() {
    const k = today(), wd = new Date().getDay(); let changed = false;
    state.tasks.filter(t => t.repeat && !t.repeatOf && t.date <= k).forEach(t => {
      if (!Array.isArray(t.repeat.days) || !t.repeat.days.includes(wd)) return;
      if (t.date === k || state.tasks.some(x => x.id === t.id + '@' + k)) return;
      const c = { ...t, id: t.id + '@' + k, date: k, done: false, repeatOf: t.id, createdAt: Date.now(), updatedAt: Date.now() };
      delete c.repeat; delete c.doneAt; delete c.awardedStars; delete c.awardSeq; delete c.carriedFrom;
      state.tasks.push(c); changed = true;
    });
    if (changed) { state.tasks.forEach(t => { if (t.repeat && Array.isArray(t.repeat.days)) t.repeat.days = [...new Set(t.repeat.days.map(Number).filter(d => d >= 0 && d <= 6))]; }); save(); }
  }

  function taskHTML(t) {
    return `<div class="task${t.done ? ' done' : ''}">
      <button class="tick" data-act="toggle" data-id="${esc(t.id)}" aria-label="${t.done ? '撤销完成' : '完成任务'}" aria-pressed="${t.done}">✓</button>
      <button class="task-main" data-act="edit" data-id="${esc(t.id)}" aria-label="编辑 ${esc(t.title)}"><span class="task-title">${esc(t.title)}</span>
        <span class="task-meta"><span class="tag">${esc(t.subject || '其他')}</span>${t.repeat ? '<span>重复</span>' : ''}${t.repeatOf ? '<span>周期</span>' : ''}${t.carriedFrom ? '<span>结转</span>' : ''}${t.pendingApproval ? '<span>待确认</span>' : ''}</span></button>
      <span class="pill">${t.pendingApproval ? '待确认' : t.done ? '已完成' : '+' + t.stars + ' ★'}</span>
      ${t.pendingApproval && state.role === 'parent' ? `<button class="btn primary sm" data-act="approve" data-id="${esc(t.id)}">确认</button><button class="btn ghost sm" data-act="reject" data-id="${esc(t.id)}">退回</button>` : ''}
      ${t.type === 'timer' ? `<button class="btn ghost sm" data-act="timer" data-id="${esc(t.id)}">计时</button>` : ''}
      ${['recite', 'dictation', 'words'].includes(t.type) ? `<button class="btn ghost sm" data-act="practice" data-id="${esc(t.id)}">练习</button>` : ''}
    </div>`;
  }
  function todayHTML() {
    const view = ui.viewDate, isToday = view === today(), tasks = viewTasks(), done = tasks.filter(t => t.done), open = tasks.filter(t => !t.done);
    const title = isToday ? '今天要做' : view > today() ? '提前布置' : '历史任务';
    return `<div class="head"><div><h1>${title}</h1><p>${view} · ${isToday ? '完成一个就加星' : '只能完成今天的任务'}</p></div>
      <div class="head-actions"><input id="v2date" type="date" value="${view}" aria-label="查看日期"><button class="btn ghost sm" data-act="today">今天</button><button class="btn primary" data-act="add">+ 添加</button></div></div>
      <div class="stats"><div class="stat"><b>${tasks.length}</b><span>当日任务</span></div><div class="stat"><b>${done.length}</b><span>已完成</span></div><div class="stat gold"><b>${todayStars()}</b><span>今日获得 ★</span></div></div>
      <div class="list">${open.length ? open.map(taskHTML).join('') : `<div class="empty"><b>${isToday ? '今天的任务都完成了' : '这天没有待办'}</b>${isToday ? '可以休息一下。' : '可以换一天看看。'}</div>`}</div>
      <div class="done-head"><span>已完成 ${done.length}</span><button class="btn ghost sm" data-act="add">+ 再加一条</button></div>
      <div class="list">${done.length ? done.map(taskHTML).join('') : '<div class="empty">还没有完成记录</div>'}</div>`;
  }
  const rt = { timer: null, recorder: null, stream: null, chunks: [], audioUrl: '', recording: false };
  function masteryHTML() {
    const list = state.mastery || [], subjects = [...new Set(list.map(m => m.subject))];
    return `<div class="head"><div><h1>初二必掌握</h1><p>点一下标记掌握，可以朗读</p></div></div>` +
      (subjects.length ? subjects.map(s => {
        const items = list.filter(m => m.subject === s), known = items.filter(m => m.known).length;
        return `<div class="done-head"><span>${esc(s)} · ${known}/${items.length}</span></div><div class="list">${items.map(m => `<div class="task"><div class="task-main"><span class="task-title">${esc(m.title)}</span><span class="task-meta">${esc(m.detail || '')}</span></div><button class="btn ghost sm" data-act="speak" data-text="${esc(m.title + '。' + (m.detail || ''))}">朗读</button><button class="btn ${m.known ? 'ghost' : 'primary'} sm" data-act="mastery" data-id="${esc(m.id)}">${m.known ? '已掌握' : '标记掌握'}</button></div>`).join('')}</div>`;
      }).join('') : '<div class="placeholder"><h2>还没有必掌握内容</h2><p>旧版数据里会带过来。</p></div>');
  }
  function toggleMastery(id) {
    const m = (state.mastery || []).find(x => x.id === id); if (!m) return;
    m.known = !m.known; m.updatedAt = Date.now(); save(); render();
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('当前浏览器不支持朗读'); return; }
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = /[a-zA-Z]/.test(text) ? 'en-US' : 'zh-CN'; speechSynthesis.speak(u); toast('正在朗读'); } catch (e) { toast('朗读失败'); }
  }
  function practiceText(t) {
    if (t.type === 'dictation' && Array.isArray(t.pairs) && t.pairs.length) return t.pairs.map(p => Array.isArray(p) ? p[0] : p).join('，');
    return t.passage || t.title || '';
  }
  function openPractice(id) {
    const t = findTask(id); if (!t) return;
    const text = practiceText(t);
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>${esc(t.title)}</b><button data-close>×</button></div>
      <div class="modal-body"><div class="practice-text">${esc(text)}</div>
      <div class="practice-actions"><button class="btn ghost" data-act="practice-speak" data-text="${esc(text)}">🔊 朗读</button><button class="btn primary" data-act="record-toggle">开始录音</button></div>
      <audio id="v2audio" controls hidden style="width:100%"></audio><p id="v2recState" class="form-note" style="margin:0">录音只在本机播放，不会上传。</p></div>
      <div class="modal-foot"><button class="btn ghost" data-close>关闭</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  function toggleRecord() {
    if (rt.recording) { stopRecording(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('当前浏览器不支持录音，先朗读吧'); return; }
    const btn = $('[data-act="record-toggle"]');
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      rt.stream = stream; rt.chunks = []; rt.audioUrl = '';
      rt.recorder = new MediaRecorder(stream);
      rt.recorder.ondataavailable = e => { if (e.data && e.data.size) rt.chunks.push(e.data); };
      rt.recorder.onstop = () => {
        if (rt.stream) rt.stream.getTracks().forEach(t => t.stop());
        rt.stream = null; rt.recording = false;
        if (rt.audioUrl) URL.revokeObjectURL(rt.audioUrl);
        rt.audioUrl = rt.chunks.length ? URL.createObjectURL(new Blob(rt.chunks, { type: 'audio/webm' })) : '';
        const a = $('#v2audio'); if (a && rt.audioUrl) { a.src = rt.audioUrl; a.hidden = false; }
        const b = $('[data-act="record-toggle"]'); if (b) b.textContent = rt.audioUrl ? '重新录音' : '开始录音';
        const s = $('#v2recState'); if (s) s.textContent = rt.audioUrl ? '录好了，点播放听一遍。' : '没有录到声音。';
      };
      rt.recorder.start(); rt.recording = true;
      if (btn) btn.textContent = '停止录音';
      const s = $('#v2recState'); if (s) s.textContent = '正在录音…';
    }).catch(() => toast('没有麦克风权限，先朗读吧'));
  }
  function stopRecording() {
    if (rt.recorder && rt.recording) { rt.recorder.stop(); rt.recording = false; }
  }
  function cleanupMedia() {
    if (rt.recorder && rt.recording) { try { rt.recorder.stop(); } catch (e) { } }
    rt.recording = false; rt.recorder = null;
    if (rt.stream) { try { rt.stream.getTracks().forEach(t => t.stop()); } catch (e) { } rt.stream = null; }
    if (rt.audioUrl) { try { URL.revokeObjectURL(rt.audioUrl); } catch (e) { } rt.audioUrl = ''; }
  }
  function timerText(sec) { sec = Math.max(0, Math.round(sec)); return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }
  function openTimer(id) {
    const t = findTask(id); if (!t) return;
    if (rt.timer && rt.timer.handle) clearInterval(rt.timer.handle);
    rt.timer = { id, left: Math.max(30, num(t.seconds, 300)), on: false, handle: null };
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>${esc(t.title)}</b><button data-close>×</button></div>
      <div class="modal-body" style="text-align:center"><div id="v2clock" style="font-size:44px;font-weight:900;letter-spacing:2px;color:var(--primary-deep)">${timerText(rt.timer.left)}</div>
      <p style="margin:0;color:var(--muted);font-size:11px">计时结束后回来打勾</p></div>
      <div class="modal-foot"><button class="btn ghost" data-act="timer-reset">重置</button><button class="btn primary" data-act="timer-toggle">开始</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  function toggleTimer() {
    if (!rt.timer) return;
    if (rt.timer.on) {
      clearInterval(rt.timer.handle); rt.timer.on = false;
      const b = $('[data-act="timer-toggle"]'); if (b) b.textContent = '继续';
      return;
    }
    rt.timer.on = true;
    const b = $('[data-act="timer-toggle"]'); if (b) b.textContent = '暂停';
    rt.timer.handle = setInterval(() => {
      rt.timer.left--;
      const c = $('#v2clock'); if (c) c.textContent = timerText(rt.timer.left);
      if (rt.timer.left <= 0) {
        clearInterval(rt.timer.handle); rt.timer.on = false;
        if (b) b.textContent = '开始';
        toast('时间到，回来打勾吧');
      }
    }, 1000);
  }
  function resetTimer() {
    if (!rt.timer) return;
    clearInterval(rt.timer.handle); rt.timer.on = false;
    const t = findTask(rt.timer.id); rt.timer.left = Math.max(30, num(t && t.seconds, 300));
    const c = $('#v2clock'); if (c) c.textContent = timerText(rt.timer.left);
    const b = $('[data-act="timer-toggle"]'); if (b) b.textContent = '开始';
  }
  function starsHTML() {
    const t = totals(), y = ui.calY, m = ui.calM;
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    const byDay = {};
    state.log.forEach(e => { const d = new Date(num(e.ts)); if (d.getFullYear() === y && d.getMonth() === m) byDay[d.getDate()] = (byDay[d.getDate()] || 0) + (e.delta > 0 ? e.delta : 0); });
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span class="cal-empty"></span>';
    for (let d = 1; d <= days; d++) cells += `<span class="cal-day${byDay[d] ? ' has' : ''}"><b>${d}</b>${byDay[d] ? '<small>+' + byDay[d] + '</small>' : ''}</span>`;
    return `<div class="head"><div><h1>我的星星</h1><p>每一颗都是认真换来的</p></div></div>
      <div class="stats"><div class="stat"><b>${t.earned}</b><span>累计星星</span></div><div class="stat"><b>${t.used}</b><span>已用星星</span></div><div class="stat gold"><b>${t.balance}</b><span>剩余星星</span></div></div>
      <div class="card"><div class="cal-head"><button class="btn ghost sm" data-act="cal-prev">‹</button><b>${y}年${m + 1}月</b><button class="btn ghost sm" data-act="cal-next">›</button></div>
        <div class="cal-week">${'日一二三四五六'.split('').map(x => `<span>${x}</span>`).join('')}</div><div class="cal">${cells}</div></div>
      <div class="done-head"><span>最近流水</span></div>
      <div class="list">${state.log.length ? state.log.slice(0, 20).map(e => `<div class="task"><div class="task-main"><span class="task-title">${esc(e.reason || '星星调整')}</span><span class="task-meta">${new Date(num(e.ts)).toLocaleString('zh-CN')}</span></div><span class="pill" style="color:${e.delta > 0 ? 'var(--gold-deep)' : 'var(--primary-deep)'}">${e.delta > 0 ? '+' : ''}${e.delta} ★</span></div>`).join('') : '<div class="empty">还没有流水</div>'}</div>`;
  }
  function rewardHTML(r) {
    const can = totals().balance >= r.cost;
    return `<div class="reward"><span class="reward-ico">${esc(r.icon || '🎁')}</span><b>${esc(r.name)}</b><small>${esc(r.cat || '奖励')}</small><strong>${r.cost} ★</strong><button class="btn ${can ? 'primary' : 'ghost'} sm" data-act="redeem" data-id="${esc(r.id)}"${can ? '' : ' disabled'}>${can ? '兑换' : '还差 ' + (r.cost - totals().balance)}</button></div>`;
  }
  function rewardsHTML() {
    const cats = ['全部', ...new Set((state.rewards || []).map(r => r.cat || '其他'))];
    const list = (state.rewards || []).filter(r => ui.rewardCat === '全部' || (r.cat || '其他') === ui.rewardCat);
    const pending = (state.redemptions || []).filter(x => x.status === 'pending').length;
    return `<div class="head"><div><h1>我的要兑换</h1><p>${pending ? pending + ' 个待领取' : '兑换后找家长领取'}</p></div></div>
      <div class="cats">${cats.map(c => `<button class="btn ${ui.rewardCat === c ? 'primary' : 'ghost'} sm" data-act="rcat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="rewards">${list.length ? list.map(rewardHTML).join('') : '<div class="empty">这个分类还没有奖励</div>'}</div>
      <div class="done-head"><span>兑换记录</span></div>
      <div class="list">${(state.redemptions || []).length ? state.redemptions.slice(0, 10).map(x => `<div class="task${x.status === 'pending' ? ' pending' : ''}"><div class="task-main"><span class="task-title">${esc(x.name)}</span><span class="task-meta">${new Date(num(x.ts)).toLocaleDateString('zh-CN')} · ${x.status === 'pending' ? '待领取' : '已领取'}</span></div>${x.status === 'pending' && state.role === 'parent' ? `<button class="btn primary sm" data-act="fulfill" data-id="${esc(x.id)}">标记已领取</button>` : ''}<span class="pill">−${x.cost} ★</span></div>`).join('') : '<div class="empty">还没有兑换记录</div>'}</div>`;
  }
  function openRedeem(id) {
    const r = (state.rewards || []).find(x => x.id === id); if (!r) return;
    if (totals().balance < r.cost) { toast('星星不够'); return; }
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>兑换 ${esc(r.name)}</b><button data-close>×</button></div><div class="modal-body"><p style="margin:0;color:var(--muted)">消耗 <b>${r.cost} ★</b>，兑换后变成「待领取」，找家长领取。</p></div><div class="modal-foot"><button class="btn ghost" data-close>取消</button><button class="btn primary" data-act="confirm-redeem" data-id="${esc(id)}">确认兑换</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  function confirmRedeem(id) {
    const r = (state.rewards || []).find(x => x.id === id); if (!r) return;
    if (totals().balance < r.cost) { closeModal(); toast('星星不够'); return; }
    state.redemptions.unshift({ id: uid('rd'), ts: Date.now(), rewardId: r.id, name: r.name, icon: r.icon, cost: r.cost, status: 'pending' });
    changeStars(-r.cost, '兑换 · ' + r.name, 'reward'); closeModal(); render(); toast('已兑换，待领取');
  }
  function fulfillReward(id) {
    if (state.role !== 'parent') { toast('切到家长端才能确认领取'); return; }
    const x = (state.redemptions || []).find(r => r.id === id); if (!x || x.status !== 'pending') return;
    x.status = 'done'; x.fulfilledAt = Date.now(); save(); render(); toast('已标记领取');
  }
  function download(name, type, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
  }
  function openMore() {
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>更多</b><button data-close>×</button></div>
      <div class="modal-body tools"><button class="btn ghost" data-act="export-json">导出 JSON 备份</button>
      <button class="btn ghost" data-act="import-json">导入 JSON（覆盖）</button>
      <button class="btn ghost" data-act="open-csv">导出 CSV</button>
      <button class="btn ghost" data-act="report">家长周报</button>
      <button class="btn ghost" data-act="open-cloud">多端同步</button></div>
      <div class="modal-foot"><button class="btn ghost" data-close>关闭</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  function exportJSON() {
    download('乐乐学习舱v2备份_' + today() + '.json', 'application/json', JSON.stringify(state, null, 2));
    toast('已导出 JSON');
  }
  function importJSON() {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'application/json,.json';
    input.onchange = () => {
      const f = input.files && input.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const obj = JSON.parse(r.result);
          if (!obj || !Array.isArray(obj.tasks)) throw new Error('bad');
          if (!confirm('导入会覆盖当前 v2 数据，继续？')) return;
          state = normalize(obj); save(); closeModal(); render(); toast('已导入');
        } catch (e) { toast('备份内容不完整'); }
      };
      r.readAsText(f);
    };
    input.click();
  }
  function openCSV() {
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>导出 CSV</b><button data-close>×</button></div><div class="modal-body tools"><button class="btn ghost" data-act="csv" data-kind="tasks">任务清单</button><button class="btn ghost" data-act="csv" data-kind="log">星星流水</button><button class="btn ghost" data-act="csv" data-kind="redemptions">兑换记录</button></div><div class="modal-foot"><button class="btn ghost" data-close>关闭</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  function exportCSV(kind) {
    const rows = [];
    if (kind === 'tasks') {
      rows.push(['日期', '科目', '任务', '类型', '星星', '状态']);
      state.tasks.forEach(t => rows.push([t.date || '', t.subject || '', t.title || '', t.type || '', t.stars, t.done ? '已完成' : t.pendingApproval ? '待确认' : '未完成']));
    } else if (kind === 'log') {
      rows.push(['时间', '类型', '变动', '原因', 'ref']);
      state.log.forEach(e => rows.push([new Date(num(e.ts)).toLocaleString('zh-CN'), e.kind || '', e.delta, e.reason || '', e.ref || '']));
    } else {
      rows.push(['时间', '奖励', '星星', '状态']);
      state.redemptions.forEach(x => rows.push([new Date(num(x.ts)).toLocaleString('zh-CN'), x.name || '', x.cost, x.status === 'pending' ? '待领取' : '已领取']));
    }
    const csv = '\ufeff' + rows.map(r => r.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    download('乐乐学习舱v2_' + kind + '_' + today() + '.csv', 'text/csv;charset=utf-8', csv);
    toast('已导出 CSV');
  }
  function openReport() {
    const start = Date.now() - 7 * 86400000;
    const done = state.tasks.filter(t => t.done && num(t.doneAt) >= start);
    let earned = 0, used = 0;
    state.log.forEach(e => { if (num(e.ts) >= start) { if (e.delta > 0) earned += e.delta; else used -= e.delta; } });
    const sub = {}; done.forEach(t => { sub[t.subject || '其他'] = (sub[t.subject || '其他'] || 0) + 1; });
    const rows = Object.keys(sub).sort((a, b) => sub[b] - sub[a]).map(s => `<div class="report-row"><span>${esc(s)}</span><b>${sub[s]}</b></div>`).join('');
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>家长周报 · 最近 7 天</b><button data-close>×</button></div><div class="modal-body"><div class="stats"><div class="stat"><b>${done.length}</b><span>完成</span></div><div class="stat gold"><b>+${earned}</b><span>获得</span></div><div class="stat"><b>−${used}</b><span>使用</span></div></div><div class="done-head"><span>科目分布</span></div>${rows || '<div class="empty">这周还没有完成记录</div>'}</div><div class="modal-foot"><button class="btn ghost" data-close>关闭</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  const AI_URL = 'https://jiajia-study-d6gjyod13d77728d6-1483465315.ap-shanghai.app.tcloudbase.com/ai';
  function compress(file, max, q) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => { const img = new Image(); img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); resolve(c.toDataURL('image/jpeg', q)); }; img.onerror = reject; img.src = r.result; };
      r.onerror = reject; r.readAsDataURL(file);
    });
  }
  async function prepareImages(files) {
    files = (files || []).filter(f => /^image\//.test(f.type || '')).slice(0, 3);
    if (!files.length) throw new Error('no image');
    if (files.length === 1) { const full = await compress(files[0], 900, 0.7); return { full, thumb: await compress(files[0], 300, 0.55), name: files[0].name || '作业照片' }; }
    const urls = await Promise.all(files.map(f => compress(f, 800, 0.62)));
    const imgs = await Promise.all(urls.map(u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; })));
    const w = 800, hs = imgs.map(i => Math.round(i.height * w / i.width)), h = Math.min(4000, hs.reduce((a, b) => a + b, 0));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    let y = 0; imgs.forEach((im, i) => { if (y < h) { const hh = Math.min(hs[i], h - y); ctx.drawImage(im, 0, y, w, hh); y += hh; } });
    return { full: c.toDataURL('image/jpeg', 0.68), thumb: c.toDataURL('image/jpeg', 0.5), name: files.length + ' 页作业' };
  }
  function chatPreviewHTML() {
    return rt.chatImage ? `<div class="chat-img-card"><img src="${esc(rt.chatImage.thumb)}" alt="待发送"><span>${esc(rt.chatImage.name)}</span><button data-act="chat-crop" class="btn ghost sm">裁剪</button><button data-act="chat-rotate" class="btn ghost sm">旋转</button><button data-act="chat-remove" class="btn ghost sm">×</button></div>` : '';
  }
  function chatHTML() {
    return `<div class="chat-shell"><div class="chat-msgs" id="v2msgs">${(state.chat || []).slice(-80).map(m => `<div class="chat-msg${m.role === 'u' ? ' me' : ''}">${esc(m.text || (m.img ? '（作业照片）' : ''))}${m.img ? `<img src="${esc(m.img)}" alt="作业">` : ''}</div>`).join('')}</div>
      <div id="v2chatprev">${chatPreviewHTML()}</div>
      <div class="chat-bar"><button class="btn ghost sm" data-act="chat-image">📷</button><input id="v2chatinput" placeholder="和小搭说点什么…" maxlength="500"><button class="btn primary sm" data-act="chat-send">发送</button></div></div>`;
  }
  function openChat() {
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>小搭</b><button data-close>×</button></div><div class="modal-body">${chatHTML()}</div><div class="modal-foot"><button class="btn ghost" data-close>关闭</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false'); setTimeout(scrollChat, 60);
  }
  function scrollChat() { const b = $('#v2msgs'); if (b) b.scrollTop = b.scrollHeight; }
  function refreshChat() {
    const b = $('#v2msgs');
    if (b) { b.innerHTML = (state.chat || []).slice(-80).map(m => `<div class="chat-msg${m.role === 'u' ? ' me' : ''}">${esc(m.text || '')}${m.img ? `<img src="${esc(m.img)}" alt="作业">` : ''}</div>`).join(''); scrollChat(); }
    const p = $('#v2chatprev'); if (p) p.innerHTML = chatPreviewHTML();
  }
  function aiReply(text, image) {
    const token = localStorage.getItem('lc_tok') || '';
    if (!token) return Promise.resolve('我现在没有 AI 口令，读不了图片里的字。家长可以在旧版「更多 → AI 口令」设置。');
    const prompt = '你是「小搭」，初二学生的同龄学习搭档。用微信口气，1-3 句话，只给思路和第一步，不给最终答案，不评判。' + (text ? '\n他说：' + text : '') + (image ? '\n他发了一张作业照片。' : '');
    return fetch(AI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, prompt, image: image || '', kbq: '' }) }).then(r => r.json()).then(j => (j && j.ok && j.text) ? String(j.text).replace(/\s+/g, ' ').trim().slice(0, 800) : '在线分析暂时没成功，稍后再试。').catch(() => '网络不太好，稍后再试。');
  }
  function sendChat() {
    const inp = $('#v2chatinput'), text = (inp?.value || '').trim(), img = rt.chatImage;
    if (!text && !img) return;
    state.chat.push({ id: uid('c'), ts: Date.now(), role: 'u', text: text || '（发了张作业照片）', img: img ? img.thumb : '' });
    if (state.chat.length > 300) state.chat = state.chat.slice(-300);
    rt.chatImage = null; if (inp) inp.value = '';
    save(); refreshChat(); toast('小搭正在想…');
    const pending = { id: uid('c'), ts: Date.now(), role: 'a', text: '…' };
    state.chat.push(pending); save(); refreshChat();
    aiReply(text, img ? img.full : '').then(reply => {
      pending.text = reply; pending.pending = false; save(); refreshChat();
    });
  }
  function pickChatImage() {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.multiple = true;
    input.onchange = () => { const files = [...(input.files || [])]; if (!files.length) return; toast('正在压缩…'); prepareImages(files).then(img => { rt.chatImage = img; openChat(); }).catch(() => toast('图片处理失败')); };
    input.click();
  }
  function rotateChat() {
    if (!rt.chatImage) return;
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.height; c.height = im.width; const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(Math.PI / 2); x.drawImage(im, -im.width / 2, -im.height / 2); rt.chatImage.full = c.toDataURL('image/jpeg', 0.72); const t = document.createElement('canvas'); t.width = 300; t.height = Math.round(300 * c.height / c.width); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); rt.chatImage.thumb = t.toDataURL('image/jpeg', 0.55); openChat(); };
    im.src = rt.chatImage.full;
  }
  function cropChat() {
    if (!rt.chatImage) return;
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = Math.round(im.height * 0.55); c.getContext('2d').drawImage(im, 0, 0); rt.chatImage.full = c.toDataURL('image/jpeg', 0.74); const t = document.createElement('canvas'); t.width = 300; t.height = Math.round(300 * c.height / c.width); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); rt.chatImage.thumb = t.toDataURL('image/jpeg', 0.55); openChat(); toast('已裁剪上半页'); };
    im.src = rt.chatImage.full;
  }
  const CLOUD = 'https://jiajia-study-d6gjyod13d77728d6.api.tcloudbasegateway.com/v1/rdb/rest/study_data';
  const CKEY = 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjNhNjk3Y2I2LWRjMDMtNGFkMi04ZGQ2LTFkMWNjNjZhNGQ5MSJ9.eyJpc3MiOiJodHRwczovL2ppYWppYS1zdHVkeS1kNmdqeW9kMTNkNzc3MjhkNi5hcC1zaGFuZ2hhaS50Y2ItYXBpLnRlbmNlbnRjbG91ZGFwaS5jb20iLCJzdWIiOiJhbm9uIiwiYXVkIjoiamlhamlhLXN0dWR5LWQ2Z2p5b2QxM2Q3NzcyOGQ2IiwiZXhwIjo0MDkyNTI4NDk2LCJpYXQiOjE3ODg4NDUyOTYsIm5vbmNlIjoiODhqMEJEQV9Tci1qTVNMT1BhVWFBZyIsImF0X2hhc2giOiI4OGowQkRBX1NyLWpNU0xPUGFVYUFnIiwibmFtZSI6IkFub255bW91cyIsInNjb3BlIjoiYW5vbnltb3VzIiwicHJvamVjdF9pZCI6ImppYWppYS1zdHVkeS1kNmdqeW9kMTNkNzc3MjhkNiIsIm1ldGEiOnsicGxhdGZvcm0iOiJQdWJsaXNoYWJsZUtleSJ9LCJyb2xlIjoiYW5vbiIsImlzX2Fub255bW91cyI6dHJ1ZSwiYXBwX21ldGFkYXRhIjp7InByb3ZpZGVyIjoiYW5vbnltb3VzIiwicHJvdmlkZXJzIjpbImFub255bW91cyJdfSwidXNlcl9tZXRhZGF0YSI6eyJuYW1lIjoiQW5vbnltb3VzIn0sInVzZXJfdHlwZSI6IiIsImNsaWVudF90eXBlIjoiY2xpZW50X3VzZXIiLCJpc19zeXN0ZW1fYWRtaW4iOmZhbHNlfQ.Mp-ZotDDKuzD-fXrSi9TvnFQLh_HhZqfy3ZHON4TWnhbuG6y2atGQSk6fjYMJqNX3QYajY5ZaQ3gAcrLYUF_Sx3CFRj3Ugeask5lKlWFnlEkn7PpY9joBFcSP7-TXeNwssT4FoiuqlzoEetJw8pQFtTo8iB3vOYLBsWAw5O3uNPysNWRN9YKA3RXSvcqQOOMMWXjmVEJsuTLzK_w0VmuahW_RyXIvJk_mpnZ-PeAA21uWhGJws5spytiKEyG9OXen4_SeICfTUYBxLncReGrluLxRU9nyDnPTyq3aKemz0I5AbPJdngwsRtxk3W17Os6OxvUBwbWfGbeJOwFn74O8Q';
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let cloudBusy = false;
  const cloudOn = () => !!(state.meta && state.meta.cloudEnabled && state.meta.syncCode);
  const codeId = code => { let h = 2166136261; for (const c of code.replace(/[^A-Z0-9]/g, '')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return String(100000000 + ((h >>> 0) % 900000000)); };
  const normCode = raw => { let s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (s.startsWith('LC')) s = s.slice(2); return s.length === 12 && [...s].every(c => ALPHA.includes(c)) ? 'LC-' + s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8) : ''; };
  function newCode() { const a = new Uint32Array(12); crypto.getRandomValues(a); const s = [...a].map(x => ALPHA[x % ALPHA.length]).join(''); return 'LC-' + s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8); }
  function cloudHeaders(extra = {}) { return { Authorization: 'Bearer ' + CKEY, Accept: 'application/json', ...extra }; }
  function cloudKey(code, id) {
    const raw = new TextEncoder().encode(code.replace(/[^A-Z0-9]/g, '')), salt = new TextEncoder().encode('lc-sync-v1|' + id);
    return crypto.subtle.importKey('raw', raw, 'PBKDF2', false, ['deriveKey']).then(b => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
  }
  const b64 = u => btoa(String.fromCharCode(...u));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function encryptState(data, code, id) { const key = await cloudKey(code, id), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data))); return { enc: 1, iv: b64(iv), ct: b64(new Uint8Array(ct)) }; }
  async function decryptState(data, code, id) { if (!data || !data.enc) return data; const key = await cloudKey(code, id); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(data.iv) }, key, unb64(data.ct)))); }
  function deviceName() { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : '本机'; }
  function ensureV2Device() {
    if (!state.meta.deviceId) state.meta.deviceId = uid('dev');
    if (!Array.isArray(state.meta.devices)) state.meta.devices = [];
    const d = state.meta.devices.find(x => x.id === state.meta.deviceId);
    if (d) d.lastSeen = Date.now(); else state.meta.devices.push({ id: state.meta.deviceId, name: deviceName(), lastSeen: Date.now() });
  }
  async function cloudPull() {
    if (!cloudOn() || cloudBusy) return false;
    cloudBusy = true;
    try {
      const r = await fetch(CLOUD + '?id=eq.' + codeId(state.meta.syncCode) + '&select=id,data,updated_at', { headers: cloudHeaders(), cache: 'no-store' });
      const arr = await r.json(); const row = arr && arr[0]; if (!row || !row.data) { toast('云端还没有数据，先上传一次'); return false; }
      const remote = await decryptState(row.data, state.meta.syncCode, codeId(state.meta.syncCode));
      if (remote && num(remote.meta && remote.meta.updatedAt) > num(state.meta.updatedAt)) { state = normalize(remote); ensureV2Device(); save(); render(); toast('已拉取云端数据'); } else toast('本机已是最新');
      return true;
    } catch (e) { toast('拉取失败，可能同步码不对'); return false; } finally { cloudBusy = false; }
  }
  async function cloudPush() {
    if (!cloudOn() || cloudBusy) return false;
    cloudBusy = true;
    try {
      ensureV2Device(); state.meta.updatedAt = Date.now(); save();
      const id = codeId(state.meta.syncCode), body = await encryptState(state, state.meta.syncCode, id);
      const r = await fetch(CLOUD + '?id=eq.' + id, { headers: cloudHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }) });
      const arr = r.ok ? await r.json() : [];
      if (arr && arr[0]) {
        await fetch(CLOUD + '?id=eq.' + id, { method: 'PATCH', headers: cloudHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ data: body, updated_at: new Date().toISOString() }) });
      } else {
        await fetch(CLOUD, { method: 'POST', headers: cloudHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ id: Number(id), data: body, updated_at: new Date().toISOString() }) });
      }
      toast('已上传到云端'); return true;
    } catch (e) { toast('上传失败，稍后再试'); return false; } finally { cloudBusy = false; }
  }
  function openCloud() {
    const on = cloudOn(), code = on ? state.meta.syncCode : '';
    const devs = (state.meta.devices || []).map(d => `<div class="cloud-dev">${esc(d.name)}${d.id === state.meta.deviceId ? '（本机）' : ''}</div>`).join('');
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>多端同步</b><button data-close>×</button></div><div class="modal-body">
      ${on ? `<div class="code-box">${esc(code)}<button class="btn ghost sm" data-act="cloud-copy">复制</button></div><div class="devs">${devs || '只有本机'}</div>` : `<label>已有家庭同步码</label><input id="v2code" placeholder="LC-XXXX-XXXX-XXXX"><p class="form-note">没有码就点「新建同步」。数据会加密上传。</p>`}
      </div><div class="modal-foot">${on ? '<button class="btn ghost" data-act="cloud-reset">重置码</button><button class="btn ghost" data-act="cloud-off">关闭</button><button class="btn ghost" data-act="cloud-pull">拉取</button><button class="btn primary" data-act="cloud-push">上传</button>' : '<button class="btn ghost" data-close>取消</button><button class="btn ghost" data-act="cloud-join">加入</button><button class="btn primary" data-act="cloud-new">新建同步</button>'}</div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  function cloudNew() {
    state.meta.syncCode = newCode(); state.meta.syncId = codeId(state.meta.syncCode); state.meta.syncEnc = true; state.meta.cloudEnabled = true; ensureV2Device(); save(); openCloud(); toast('已新建加密同步');
  }
  function cloudJoin() {
    const code = normCode($('#v2code')?.value || ''); if (!code) { toast('同步码格式不对'); return; }
    state.meta.syncCode = code; state.meta.syncId = codeId(code); state.meta.syncEnc = true; state.meta.cloudEnabled = true; ensureV2Device(); save(); openCloud(); cloudPull();
  }
  function cloudOff() { state.meta.cloudEnabled = false; save(); closeModal(); toast('已关闭同步'); }
  function cloudReset() { state.meta.syncCode = newCode(); state.meta.syncId = codeId(state.meta.syncCode); state.meta.devices = []; ensureV2Device(); save(); openCloud(); toast('已重置，旧设备需重新加入'); }
  function placeholder(page, title, text) {
    return `<div class="head"><div><h1>${esc(title)}</h1><p>v2 预览 · 正在迁移</p></div></div><div class="placeholder"><h2>${esc(title)}</h2><p>${esc(text)}</p><p>旧版 <a href="../index.html">返回稳定版</a></p></div>`;
  }
  function render() {
    const page = ui.page;
    $('#balance').textContent = totals().balance;
    $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.page === page));
    const rb = $('#roleBtn'); if (rb) rb.textContent = state.role === 'parent' ? '切到学生端' : '切换家长端';
    const map = {
      today: todayHTML,
      exam: examHTML,
      mastery: masteryHTML,
      stars: starsHTML,
      rewards: rewardsHTML
    };
    $('#page').innerHTML = (map[page] || map.today)();
  }
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function toggle(id) {
    if (state.role === 'parent') { toast('家长端不能代打卡'); return; }
    if (ui.viewDate !== today()) { toast('只能完成今天的任务'); return; }
    const t = findTask(id); if (!t) return;
    if (t.pendingApproval) { toast('已经提交，等家长确认'); return; }
    if (state.meta.requireApproval && !t.done) {
      t.pendingApproval = true; t.submittedAt = Date.now(); t.updatedAt = Date.now(); save(); render(); toast('已提交，等家长确认'); return;
    }
    if (t.done) {
      t.done = false;
      changeStars(-num(t.awardedStars, t.stars), '撤销 · ' + t.title, 'undo', 'task-undo:' + t.id + ':' + num(t.awardSeq, 0));
      delete t.awardedStars; delete t.doneAt; t.updatedAt = Date.now();
    } else {
      t.done = true; t.doneAt = Date.now(); t.awardedStars = t.stars; t.awardSeq = num(t.awardSeq, 0) + 1; t.updatedAt = Date.now();
      changeStars(t.stars, '完成 · ' + t.title, 'task', 'task:' + t.id + ':' + t.awardSeq);
      toast('+' + t.stars + ' 颗星星');
    }
    save(); render();
  }
  function approveTask(id) {
    if (state.role !== 'parent') { toast('切到家长端才能确认'); return; }
    const t = findTask(id); if (!t || !t.pendingApproval) return;
    t.pendingApproval = false; t.done = true; t.doneAt = Date.now(); t.awardedStars = t.stars; t.awardSeq = num(t.awardSeq, 0) + 1; t.updatedAt = Date.now();
    changeStars(t.stars, '完成 · ' + t.title, 'task', 'task:' + t.id + ':' + t.awardSeq);
    save(); render(); toast('已确认 +' + t.stars);
  }
  function rejectTask(id) {
    if (state.role !== 'parent') return;
    const t = findTask(id); if (!t) return;
    t.pendingApproval = false; delete t.submittedAt; t.updatedAt = Date.now(); save(); render(); toast('已退回');
  }
  function examHTML() {
    const gs = state.examGoals || [], done = gs.filter(g => g.done);
    return `<div class="head"><div><h1>考试赚星星</h1><p>达成目标后家长确认发星</p></div><button class="btn primary" data-act="add-exam">+ 添加目标</button></div>
      <div class="stats"><div class="stat"><b>${gs.length}</b><span>目标总数</span></div><div class="stat"><b>${done.length}</b><span>已达成</span></div><div class="stat gold"><b>${done.reduce((n, g) => n + num(g.awardedStars, g.stars), 0)}</b><span>获得星星</span></div></div>
      <div class="list">${gs.length ? gs.map(g => `<div class="task${g.done ? ' done' : ''}"><span class="tick">${g.done ? '✓' : ''}</span><button class="task-main" data-act="edit-exam" data-id="${esc(g.id)}"><span class="task-title">${esc(g.title)}</span><span class="task-meta"><span class="tag">${esc(g.subject || '考试')}</span><span>目标 ${g.target} 分</span></span></button><button class="btn ${g.done ? 'ghost' : 'primary'} sm" data-act="mark-exam" data-id="${esc(g.id)}">${g.done ? '撤销' : '标记达成 +' + g.stars}</button></div>`).join('') : '<div class="empty"><b>还没有考试目标</b>添加一个吧。</div>'}</div>`;
  }
  function openExam(id) {
    const g = id ? (state.examGoals || []).find(x => x.id === id) : null;
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>${g ? '编辑考试目标' : '添加考试目标'}</b><button data-close>×</button></div>
      <div class="modal-body"><label for="v2etitle">目标名称</label><input id="v2etitle" value="${g ? esc(g.title) : '期末数学目标'}">
      <div class="row2"><div><label for="v2esub">科目</label><input id="v2esub" value="${g ? esc(g.subject) : '数学'}"></div><div><label for="v2etarget">目标分</label><input id="v2etarget" type="number" value="${g ? g.target : 90}"></div></div>
      <label for="v2estars">奖励星星</label><input id="v2estars" type="number" min="1" max="20" value="${g ? g.stars : 5}"></div>
      <div class="modal-foot">${g ? '<button class="btn ghost" data-act="del-exam" data-id="' + esc(g.id) + '">删除</button>' : ''}<button class="btn ghost" data-close>取消</button><button class="btn primary" data-act="save-exam" data-id="${g ? esc(g.id) : ''}">保存</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  }
  function saveExam(id) {
    const title = ($('#v2etitle')?.value || '').trim(); if (!title) { toast('写一个目标名'); return; }
    const g = id ? state.examGoals.find(x => x.id === id) : { id: uid('e'), done: false };
    g.title = title; g.subject = ($('#v2esub')?.value || '考试').trim(); g.target = Math.max(0, num($('#v2etarget')?.value, 90));
    g.stars = Math.max(1, num($('#v2estars')?.value, 5)); g.updatedAt = Date.now();
    if (!id) state.examGoals.push(g);
    save(); closeModal(); render(); toast('已保存');
  }
  function markExam(id) {
    const g = (state.examGoals || []).find(x => x.id === id); if (!g) return;
    if (g.done) {
      changeStars(-num(g.awardedStars, g.stars), '撤销考试奖励 · ' + g.title, 'exam', 'exam-undo:' + g.id + ':' + num(g.awardSeq, 0));
      g.done = false; delete g.awardedStars; delete g.doneAt;
    } else {
      g.done = true; g.doneAt = Date.now(); g.awardedStars = g.stars; g.awardSeq = num(g.awardSeq, 0) + 1;
      changeStars(g.stars, '达成考试目标 · ' + g.title, 'exam', 'exam:' + g.id + ':' + g.awardSeq);
      toast('+' + g.stars + ' 颗星星');
    }
    g.updatedAt = Date.now(); save(); render();
  }
  function delExam(id) {
    if (!confirm('删除这个目标？')) return;
    state.examGoals = (state.examGoals || []).filter(g => g.id !== id);
    save(); closeModal(); render();
  }
  function openTask(id) {
    const t = id ? findTask(id) : null;
    const days = t && t.repeat ? t.repeat.days : [];
    const subs = ['语文', '数学', '英语', '物理', '道法', '历史', '习惯', '阅读'];
    const m = $('#modal');
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><b>${t ? '编辑任务' : '添加任务'}</b><button data-close aria-label="关闭">×</button></div>
      <div class="modal-body"><label for="v2title">任务</label><input id="v2title" value="${t ? esc(t.title) : ''}" placeholder="例如：背诵《三峡》">
      <div class="row2"><div><label for="v2subject">科目</label><select id="v2subject">${subs.map(s => `<option${t && t.subject === s ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
      <div><label for="v2stars">星星</label><input id="v2stars" type="number" min="1" max="20" value="${t ? t.stars : 1}"></div></div>
      <div class="row2"><div><label for="v2type">类型</label><select id="v2type">${[['habit', '普通打卡'], ['timer', '计时'], ['recite', '背诵'], ['dictation', '听写'], ['words', '单词'], ['read', '复习']].map(x => `<option value="${x[0]}"${t && t.type === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></div>
      <div><label for="v2minutes">分钟</label><input id="v2minutes" type="number" min="1" max="120" value="${t && t.seconds ? Math.round(t.seconds / 60) : 5}"></div></div>
      <label for="v2taskdate">日期</label><input id="v2taskdate" type="date" value="${t ? t.date || today() : ui.viewDate}">
      <label>重复（不勾=单次）</label><div class="days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" name="v2day" value="${d}"${days.includes(d) ? ' checked' : ''}><span>${'一二三四五六日'[d === 0 ? 6 : d - 1]}</span></label>`).join('')}</div></div>
      <div class="modal-foot">${t ? '<button class="btn ghost" data-act="del-task" data-id="' + esc(t.id) + '">删除</button>' : ''}<button class="btn ghost" data-close>取消</button><button class="btn primary" data-act="save-task" data-id="${t ? esc(t.id) : ''}">保存</button></div></div>`;
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false'); setTimeout(() => $('#v2title')?.focus(), 50);
  }
  function openAdd() { openTask(null); }
  function saveTask(id) {
    const title = ($('#v2title')?.value || '').trim();
    if (!title) { toast('先写任务标题'); $('#v2title')?.focus(); return; }
    const date = $('#v2taskdate')?.value || ui.viewDate;
    const days = $$('input[name="v2day"]:checked').map(x => +x.value);
    const t = id ? findTask(id) : { id: uid('t'), done: false, createdAt: Date.now() };
    if (!t) return;
    t.title = title; t.subject = $('#v2subject')?.value || '习惯'; t.stars = Math.max(1, Math.round(num($('#v2stars')?.value, 1)));
    t.type = $('#v2type')?.value || 'habit';
    t.seconds = t.type === 'timer' || t.type === 'recite' ? Math.max(60, num($('#v2minutes')?.value, 5) * 60) : undefined;
    t.date = date; t.updatedAt = Date.now();
    if (days.length) t.repeat = { days }; else delete t.repeat;
    if (!id) state.tasks.unshift(t);
    save(); closeModal(); ui.viewDate = date; render(); toast(id ? '已保存' : '已添加');
  }
  function deleteTask(id) {
    const i = state.tasks.findIndex(t => t.id === id); if (i < 0) return;
    if (!confirm('删除这条任务？')) return;
    state.tasks.splice(i, 1); save(); closeModal(); render(); toast('已删除');
  }
  function closeModal() { if (rt.timer && rt.timer.handle) clearInterval(rt.timer.handle); rt.timer = null; cleanupMedia(); const m = $('#modal'); m.classList.remove('on'); m.setAttribute('aria-hidden', 'true'); m.innerHTML = ''; }

  document.addEventListener('click', e => {
    const nav = e.target.closest('#nav button');
    if (nav) { ui.page = nav.dataset.page; render(); return; }
    const a = e.target.closest('[data-act]');
    if (a) {
      const act = a.dataset.act;
      if (act === 'toggle') toggle(a.dataset.id);
      else if (act === 'add') openAdd();
      else if (act === 'edit') openTask(a.dataset.id);
      else if (act === 'del-task') deleteTask(a.dataset.id);
      else if (act === 'save-task') saveTask(a.dataset.id || '');
      else if (act === 'today') { ui.viewDate = today(); render(); }
      else if (act === 'add-exam') openExam(null);
      else if (act === 'edit-exam') openExam(a.dataset.id);
      else if (act === 'save-exam') saveExam(a.dataset.id || '');
      else if (act === 'mark-exam') markExam(a.dataset.id);
      else if (act === 'del-exam') delExam(a.dataset.id);
      else if (act === 'mastery') toggleMastery(a.dataset.id);
      else if (act === 'speak') speak(a.dataset.text || '');
      else if (act === 'timer') openTimer(a.dataset.id);
      else if (act === 'timer-toggle') toggleTimer();
      else if (act === 'timer-reset') resetTimer();
      else if (act === 'practice') openPractice(a.dataset.id);
      else if (act === 'practice-speak') speak(a.dataset.text || '');
      else if (act === 'record-toggle') toggleRecord();
      else if (act === 'save-pin') savePin();
      else if (act === 'verify-pin') verifyPin();
      else if (act === 'export-json') exportJSON();
      else if (act === 'import-json') importJSON();
      else if (act === 'open-csv') openCSV();
      else if (act === 'csv') exportCSV(a.dataset.kind);
      else if (act === 'report') openReport();
      else if (act === 'open-cloud') openCloud();
      else if (act === 'cloud-new') cloudNew();
      else if (act === 'cloud-join') cloudJoin();
      else if (act === 'cloud-off') cloudOff();
      else if (act === 'cloud-reset') cloudReset();
      else if (act === 'cloud-pull') cloudPull();
      else if (act === 'cloud-push') cloudPush();
      else if (act === 'cloud-copy') { navigator.clipboard?.writeText(state.meta.syncCode); toast('同步码已复制'); }
      else if (act === 'chat-image') pickChatImage();
      else if (act === 'chat-send') sendChat();
      else if (act === 'chat-crop') cropChat();
      else if (act === 'chat-rotate') rotateChat();
      else if (act === 'chat-remove') { rt.chatImage = null; refreshChat(); }
      else if (act === 'approve') approveTask(a.dataset.id);
      else if (act === 'reject') rejectTask(a.dataset.id);
      else if (act === 'cal-prev') { ui.calM--; if (ui.calM < 0) { ui.calM = 11; ui.calY--; } render(); }
      else if (act === 'cal-next') { ui.calM++; if (ui.calM > 11) { ui.calM = 0; ui.calY++; } render(); }
      else if (act === 'rcat') { ui.rewardCat = a.dataset.cat || '全部'; render(); }
      else if (act === 'redeem') openRedeem(a.dataset.id);
      else if (act === 'confirm-redeem') confirmRedeem(a.dataset.id);
      else if (act === 'fulfill') fulfillReward(a.dataset.id);
      else if (act === 'set-role') { const r = a.dataset.role; if (r === 'student') setRole('student'); else setRole('parent'); }
      return;
    }
    if (e.target.closest('[data-close]')) closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Enter' && e.target.id === 'v2chatinput') { e.preventDefault(); sendChat(); }
  });
  $('#roleBtn')?.addEventListener('click', openRole);
  $('#moreBtn')?.addEventListener('click', openMore);
  $('#chatFab')?.addEventListener('click', openChat);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('change', e => {
    if (e.target.id === 'v2date' && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { ui.viewDate = e.target.value; render(); }
    if (e.target.id === 'v2approval' && state.role === 'parent') { state.meta.requireApproval = e.target.checked; save(); toast(e.target.checked ? '已开启家长确认' : '已关闭家长确认'); }
  });
  rollTasks();
  ensureRepeat();
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(() => { });
  render();
})();
