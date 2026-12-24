/*!
 * Chip v2 chat widget, sitewide version (CLD-14). Plain JavaScript, no libraries.
 * Replaces the PayMeGPT Chip bubble and the inline Chip on /services/chatbots/.
 *
 * Loaded with "defer". On load it only wires the existing launcher button (#chip-launch)
 * or the inline "Start chat" button (#chip-start). The chat panel and its styles are
 * built when the browser is idle, or straight away on the first click, whichever is first.
 * No network call is made until the visitor sends a message.
 *
 * Settings come from the <script> tag:
 *   data-endpoint, data-booking-url, data-avatar, data-privacy
 */
(function () {
  'use strict';
  if (window.__chipV2Loaded) return;
  window.__chipV2Loaded = true;

  var script = document.currentScript || document.querySelector('script[src*="chip-v2"]');
  var ds = (script && script.dataset) || {};
  var ENDPOINT_URL = ds.endpoint || '';
  var BOOKING_URL = ds.bookingUrl || '';
  var AVATAR_URL = ds.avatar || '';
  var PRIVACY_URL = ds.privacy || '/privacy/';
  var MAX_CHARS = 1000;

  var WELCOME = "Hi, I'm Chip, Cookie Dough Digital's AI assistant. Tell me what you need, or pick a button below.";
  var STARTERS = ['What do you offer?', 'See prices', 'Free Site Health Check', 'Book a free call', 'Talk to a person'];
  var CONTACT_FALLBACK = 'call or text 843-603-3134, or email cookiedoughdigital@gmail.com';
  var CSS = ".chip2-launch{position:fixed;right:20px;bottom:20px;z-index:60;display:flex;align-items:center;gap:10px;padding:0 16px 0 0;height:60px;border:0;border-radius:30px;background:#1F3D2F;color:#F3F0EA;font:700 15px 'Nunito Sans',system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(31,61,47,.35)}.chip2-launch img{width:60px;height:60px;border-radius:50%;border:2px solid #CD7641;object-fit:cover;display:block}.chip2-launch:focus-visible{outline:3px solid #CD7641;outline-offset:3px}.chip2-launch[hidden]{display:none}@media(max-width:820px){.chip2-label{display:none}.chip2-launch{padding:0;width:60px}}body.nav-open .chip2-launch{display:none !important}.chip2-panel{position:fixed;right:20px;bottom:20px;z-index:61;width:380px;max-width:calc(100vw - 24px);height:600px;max-height:calc(100vh - 40px);display:flex;flex-direction:column;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.25);font:15px/1.45 'Nunito Sans',system-ui,sans-serif;color:#1F3D2F}.chip2-panel[hidden]{display:none}.chip2-head{display:flex;align-items:center;gap:8px;background:#1F3D2F;color:#fff;padding:10px 12px;min-height:52px}.chip2-title{flex:1;text-align:center;font-weight:700;font-size:16px;padding-left:40px}.chip2-book{background:#fff;color:#1F3D2F;text-decoration:none;font-weight:700;font-size:13px;padding:6px 10px;border-radius:8px;white-space:nowrap}.chip2-book[aria-disabled=\"true\"]{opacity:.6;cursor:not-allowed}.chip2-book:focus-visible,.chip2-close:focus-visible,.chip2-chip:focus-visible,.chip2-send:focus-visible,.chip2-input:focus-visible{outline:3px solid #CD7641;outline-offset:2px}.chip2-close{background:#1F3D2F;color:#fff;border:0;font-size:26px;line-height:1;cursor:pointer;width:36px;height:36px;border-radius:50%}.chip2-log{flex:1;overflow-y:auto;padding:14px 12px;background:#fff}.chip2-row{display:flex;gap:8px;margin:0 0 12px;align-items:flex-start}.chip2-user{justify-content:flex-end}.chip2-avatar{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:none}.chip2-bubble{max-width:80%;padding:10px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere}.chip2-bot .chip2-bubble{background:#F3F4F6;color:#1F2937}.chip2-user .chip2-bubble{background:#1F3D2F;color:#fff}.chip2-bubble a{color:inherit;text-decoration:underline}.chip2-typing .chip2-bubble{font-style:italic;opacity:.75}.chip2-starters{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:4px 0 12px 40px}.chip2-chip{background:#1F3D2F;color:#fff;border:0;border-radius:8px;padding:8px 12px;font:600 14px 'Nunito Sans',system-ui,sans-serif;cursor:pointer}.chip2-form{display:flex;gap:8px;align-items:center;padding:10px 12px;border-top:1px solid #E5E7EB;position:relative}.chip2-hp{position:absolute;left:-10000px;width:1px;height:1px;opacity:0}.chip2-input{flex:1;border:0;background:#F3F4F6;border-radius:22px;padding:11px 16px;font:inherit;color:#1F2937;min-width:0}.chip2-send{width:40px;height:40px;border-radius:50%;border:0;background:#1F3D2F;color:#fff;font-size:20px;cursor:pointer;flex:none}.chip2-send:disabled{opacity:.5;cursor:progress}.chip2-foot{margin:0;padding:0 12px 8px;font-size:11px;color:#56665A;text-align:center}@media(max-width:520px){.chip2-panel{right:0;bottom:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0}}@media (prefers-reduced-motion:reduce){.chip2-panel,.chip2-launch{transition:none}}.chip2-panel.chip2-inline{position:static;width:100%;max-width:none;height:600px;max-height:none;border-radius:0;box-shadow:none;flex:1}.chip2-panel.chip2-inline .chip2-close{display:none}@media(max-width:820px){.chip2-panel.chip2-inline{height:max(480px,70vh)}}@media(max-width:520px){.chip2-panel.chip2-inline{width:100%;max-width:none;height:max(480px,70vh);max-height:none;border-radius:0}}";

  var DEMO = !ENDPOINT_URL;
  var bookingReady = function (u) { return /^https:\/\//.test(u || ''); };

  var launchBtn = document.getElementById('chip-launch');
  var inlineWrap = document.getElementById('chip-inline');
  var startBtn = document.getElementById('chip-start');
  var INLINE = !!(inlineWrap && startBtn);
  if (!INLINE && !launchBtn) return;

  function sessionId() {
    try {
      var s = sessionStorage.getItem('chipV2Session');
      if (s) return s;
      var a = new Uint8Array(16); crypto.getRandomValues(a);
      s = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      sessionStorage.setItem('chipV2Session', s);
      return s;
    } catch (e) { return 'nosession' + Math.random().toString(36).slice(2, 12); }
  }

  var history = [];
  var busy = false;
  var built = false;
  var pendingOpen = false;
  var panel, log, form, hp, input, send, bookBtn, closeBtn, launcher;

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text) n.textContent = text;
    return n;
  }

  function build() {
    if (built) return;
    built = true;
    if (!document.getElementById('chip2-style')) {
      var st = el('style', { id: 'chip2-style' });
      st.appendChild(document.createTextNode(CSS));
      document.head.appendChild(st);
    }
    launcher = INLINE ? null : launchBtn;

    panel = el('div', { class: 'chip2-panel' + (INLINE ? ' chip2-inline' : ''), id: 'chip2-panel', role: 'dialog', 'aria-label': 'Chat with Chip' });
    panel.hidden = true;
    if (!INLINE) panel.setAttribute('aria-modal', 'false');
    var head = el('div', { class: 'chip2-head' });
    head.appendChild(el('span', { class: 'chip2-title' }, 'Chip'));
    bookBtn = el('a', { class: 'chip2-book', target: '_blank', rel: 'noopener noreferrer' }, 'Book a call');
    if (bookingReady(BOOKING_URL)) bookBtn.href = BOOKING_URL; else { bookBtn.removeAttribute('target'); bookBtn.setAttribute('role', 'link'); bookBtn.setAttribute('aria-disabled', 'true'); }
    head.appendChild(bookBtn);
    closeBtn = el('button', { type: 'button', class: 'chip2-close', 'aria-label': 'Close chat' }, '\u00d7');
    head.appendChild(closeBtn);
    panel.appendChild(head);

    log = el('div', { class: 'chip2-log', role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions' });
    panel.appendChild(log);

    form = el('form', { class: 'chip2-form', autocomplete: 'off' });
    hp = el('input', { type: 'text', name: 'website_url', class: 'chip2-hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    form.appendChild(hp);
    input = el('input', { type: 'text', class: 'chip2-input', placeholder: 'Type a message...', 'aria-label': 'Type a message', maxlength: String(MAX_CHARS) });
    form.appendChild(input);
    send = el('button', { type: 'submit', class: 'chip2-send', 'aria-label': 'Send message' }, '\u2191');
    form.appendChild(send);
    panel.appendChild(form);
    panel.appendChild(el('p', { class: 'chip2-foot' }, DEMO ? 'Test version of Chip (demo mode: not connected)' : 'Chip is an AI assistant. Please do not share passwords or payment details.'));

    if (INLINE) inlineWrap.appendChild(panel); else document.body.appendChild(panel);

    closeBtn.addEventListener('click', close);
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !INLINE) close(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); sendMessage(input.value); });

    if (pendingOpen) { pendingOpen = false; open(); }
  }

  function linkify(container, text) {
    var re = /(https?:\/\/[^\s<>"']+)/g;
    var last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) container.appendChild(document.createTextNode(text.slice(last, m.index)));
      var url = m[0].replace(/[).,;:!?]+$/, '');
      var a = el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, url);
      container.appendChild(a);
      if (url.length < m[0].length) container.appendChild(document.createTextNode(m[0].slice(url.length)));
      last = m.index + m[0].length;
    }
    if (last < text.length) container.appendChild(document.createTextNode(text.slice(last)));
  }

  function addMsg(role, text) {
    var row = el('div', { class: 'chip2-row chip2-' + role });
    if (role === 'bot' && AVATAR_URL) row.appendChild(el('img', { class: 'chip2-avatar', src: AVATAR_URL, width: '32', height: '32', alt: '', loading: 'lazy', decoding: 'async' }));
    var bubble = el('div', { class: 'chip2-bubble' });
    if (role === 'bot') linkify(bubble, text); else bubble.textContent = text;
    row.appendChild(bubble);
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  var startersEl = null;
  function showStarters() {
    startersEl = el('div', { class: 'chip2-starters', role: 'group', 'aria-label': 'Suggested questions' });
    STARTERS.forEach(function (s) {
      var b = el('button', { type: 'button', class: 'chip2-chip' }, s);
      b.addEventListener('click', function () {
        if (s === 'Book a free call' && bookingReady(BOOKING_URL)) {
          addMsg('user', s);
          addMsg('bot', 'You can pick a time for your free 60-minute call on our booking page: ' + BOOKING_URL + '\nOr tell me your question and I can pass your details to Gary.');
          history.push({ role: 'user', content: s });
          history.push({ role: 'assistant', content: 'Shared the booking page link.' });
          hideStarters();
          return;
        }
        sendMessage(s);
      });
      startersEl.appendChild(b);
    });
    log.appendChild(startersEl);
  }
  function hideStarters() { if (startersEl) { startersEl.remove(); startersEl = null; } }

  var typingEl = null;
  function setTyping(on) {
    if (on && !typingEl) { typingEl = addMsg('bot', 'Chip is thinking...'); typingEl.classList.add('chip2-typing'); }
    if (!on && typingEl) { typingEl.remove(); typingEl = null; }
  }

  function sendMessage(text) {
    if (!built) build();
    text = (text || '').trim();
    if (!text || busy) return;
    if (text.length > MAX_CHARS) { addMsg('bot', 'That message is a bit long for me. Could you shorten it?'); return; }
    hideStarters();
    addMsg('user', text);
    input.value = '';
    busy = true; send.disabled = true;
    setTyping(true);

    if (DEMO) {
      setTimeout(function () {
        setTyping(false);
        addMsg('bot', 'This is the test version of Chip and it is not connected to its brain yet. Please ' + CONTACT_FALLBACK + '.');
        busy = false; send.disabled = false;
      }, 400);
      history.push({ role: 'user', content: text });
      return;
    }

    var payload = { session: sessionId(), message: text, history: history.slice(-20), page: location.pathname, website_url: hp.value };
    fetch(ENDPOINT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        setTyping(false);
        var reply = (data && data.reply) ? String(data.reply) : 'Sorry, something went wrong. Please ' + CONTACT_FALLBACK + '.';
        if (data && bookingReady(data.bookingUrl)) BOOKING_URL = data.bookingUrl;
        if (bookingReady(BOOKING_URL)) { bookBtn.href = BOOKING_URL; bookBtn.setAttribute('target', '_blank'); bookBtn.removeAttribute('aria-disabled'); }
        addMsg('bot', reply);
        history.push({ role: 'user', content: text });
        history.push({ role: 'assistant', content: reply });
      })
      .catch(function () {
        setTyping(false);
        addMsg('bot', 'Sorry, I could not connect just now. Please ' + CONTACT_FALLBACK + '.');
      })
      .then(function () { busy = false; send.disabled = false; input.focus(); });
  }

  var started = false;
  function open() {
    if (!built) { pendingOpen = true; build(); return; }
    if (INLINE) {
      panel.hidden = false;
      var poster = document.getElementById('chip-poster');
      if (poster) poster.remove();
    } else {
      panel.hidden = false;
      launcher.setAttribute('aria-expanded', 'true');
      launcher.hidden = true;
    }
    if (!started) { started = true; addMsg('bot', WELCOME); showStarters(); }
    setTimeout(function () { input.focus(); }, 50);
  }
  function close() {
    if (!built || INLINE) return;
    panel.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus();
  }

  // Wire the existing button right away (tiny), so an early click is never lost.
  var trigger = INLINE ? startBtn : launchBtn;
  if (!INLINE) {
    launchBtn.setAttribute('aria-haspopup', 'dialog');
    launchBtn.setAttribute('aria-expanded', 'false');
    launchBtn.setAttribute('aria-controls', 'chip2-panel');
  }
  trigger.addEventListener('click', open);

  // Build the (hidden) panel when the browser is idle.
  if ('requestIdleCallback' in window) requestIdleCallback(function () { build(); }, { timeout: 4000 });
  else setTimeout(build, 2000);

  window.ChipV2 = { open: open, close: close, send: sendMessage, demo: DEMO, build: build };
})();
