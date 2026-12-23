/*!
 * Chip v2 chat widget (self-contained: plain JavaScript + CSS, no libraries).
 * Pilot for replacing the PayMeGPT Chip on cookiedoughdigital.com.
 *
 * Settings come from the <script> tag that loads this file:
 *   <script src=".../chip-v2.js" defer
 *           data-endpoint="https://script.google.com/macros/s/.../exec"
 *           data-booking-url="https://calendar.google.com/calendar/appointments/..."
 *           data-avatar=".../media/chip/chip-avatar-120.webp"
 *           data-privacy="/privacy/"></script>
 * If data-endpoint is empty, the widget runs in DEMO mode: it answers with a
 * fixed note and never contacts any server.
 */
(function () {
  'use strict';
  if (window.__chipV2Loaded) return;
  window.__chipV2Loaded = true;

  var script = document.currentScript || document.querySelector('script[src*="chip-v2"]');
  var ds = (script && script.dataset) || {};
  // ---- constants (overridden by the data- attributes above) ----
  var ENDPOINT_URL = ds.endpoint || '';
  var BOOKING_URL = ds.bookingUrl || '';
  var AVATAR_URL = ds.avatar || '';
  var PRIVACY_URL = ds.privacy || '/privacy/';
  var MAX_CHARS = 1000;

  var WELCOME = "Hi, I'm Chip, Cookie Dough Digital's AI assistant. Tell me what you need, or pick a button below.";
  var STARTERS = ['What do you offer?', 'See prices', 'Free Site Health Check', 'Book a free call', 'Talk to a person'];
  var CONTACT_FALLBACK = 'call or text 843-603-3134, or email cookiedoughdigital@gmail.com';

  var DEMO = !ENDPOINT_URL;
  var bookingReady = function (u) { return /^https:\/\//.test(u || ''); };

  // session id: random, kept for this browser tab session only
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

  var history = []; // [{role, content}]
  var busy = false;

  // ---------------- DOM ----------------
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text) n.textContent = text;
    return n;
  }

  var launcher = el('button', { type: 'button', class: 'chip2-launch', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': 'chip2-panel', 'aria-label': "Chat with Chip, Cookie Dough Digital's AI assistant" });
  if (AVATAR_URL) { var li = el('img', { src: AVATAR_URL, width: '60', height: '60', alt: '' }); launcher.appendChild(li); }
  launcher.appendChild(el('span', { class: 'chip2-label' }, 'Chat with Chip'));

  var panel = el('div', { class: 'chip2-panel', id: 'chip2-panel', role: 'dialog', 'aria-label': 'Chat with Chip', hidden: '' });
  var head = el('div', { class: 'chip2-head' });
  head.appendChild(el('span', { class: 'chip2-title' }, 'Chip'));
  var bookBtn = el('a', { class: 'chip2-book', target: '_blank', rel: 'noopener noreferrer' }, 'Book a call');
  if (bookingReady(BOOKING_URL)) bookBtn.href = BOOKING_URL; else { bookBtn.href = '#'; bookBtn.setAttribute('aria-disabled', 'true'); bookBtn.title = 'Booking page link not set yet'; }
  head.appendChild(bookBtn);
  var closeBtn = el('button', { type: 'button', class: 'chip2-close', 'aria-label': 'Close chat' }, '\u00d7');
  head.appendChild(closeBtn);
  panel.appendChild(head);

  var log = el('div', { class: 'chip2-log', role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions' });
  panel.appendChild(log);

  var form = el('form', { class: 'chip2-form', autocomplete: 'off' });
  // Honeypot: hidden from people and screen readers; bots that fill every field give themselves away.
  var hp = el('input', { type: 'text', name: 'website_url', class: 'chip2-hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
  form.appendChild(hp);
  var input = el('input', { type: 'text', class: 'chip2-input', placeholder: 'Type a message...', 'aria-label': 'Type a message', maxlength: String(MAX_CHARS) });
  form.appendChild(input);
  var send = el('button', { type: 'submit', class: 'chip2-send', 'aria-label': 'Send message' }, '\u2191');
  form.appendChild(send);
  panel.appendChild(form);
  panel.appendChild(el('p', { class: 'chip2-foot' }, DEMO ? 'Test version of Chip (demo mode: not connected)' : 'Chip is an AI assistant. Please do not share passwords or payment details.'));

  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  // ---------------- rendering ----------------
  function linkify(container, text) {
    // Safe: text is inserted as text nodes only; only http(s) URLs become links.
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
    if (role === 'bot' && AVATAR_URL) row.appendChild(el('img', { class: 'chip2-avatar', src: AVATAR_URL, width: '32', height: '32', alt: '' }));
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

  // ---------------- network ----------------
  function sendMessage(text) {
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
    // text/plain keeps this a "simple" request, so the browser does not send a CORS preflight,
    // which Apps Script web apps cannot answer.
    fetch(ENDPOINT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        setTyping(false);
        var reply = (data && data.reply) ? String(data.reply) : 'Sorry, something went wrong. Please ' + CONTACT_FALLBACK + '.';
        if (data && bookingReady(data.bookingUrl)) BOOKING_URL = data.bookingUrl;
        if (bookingReady(BOOKING_URL)) { bookBtn.href = BOOKING_URL; bookBtn.removeAttribute('aria-disabled'); bookBtn.removeAttribute('title'); }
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

  // ---------------- open / close ----------------
  var started = false;
  function open() {
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    launcher.hidden = true;
    if (!started) { started = true; addMsg('bot', WELCOME); showStarters(); }
    setTimeout(function () { input.focus(); }, 50);
  }
  function close() {
    panel.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus();
  }
  launcher.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); sendMessage(input.value); });
  bookBtn.addEventListener('click', function (e) { if (!bookingReady(BOOKING_URL)) e.preventDefault(); });

  // expose for tests
  window.ChipV2 = { open: open, close: close, send: sendMessage, demo: DEMO };
})();
