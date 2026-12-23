const { Resend } = require('resend');

const clip = (v, n) => String(v == null ? '' : v).replace(/\s+$/g, '').slice(0, n);
const esc = (v) => String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// light per-instance throttle: at most 3 submissions per IP per 10 minutes
const seen = new Map();
const throttled = (ip) => {
  const now = Date.now(), win = 10 * 60 * 1000;
  const hits = (seen.get(ip) || []).filter((t) => now - t < win);
  hits.push(now); seen.set(ip, hits);
  return hits.length > 3;
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const b = req.body && typeof req.body === 'object' ? req.body : {};
  // honeypot: bots fill the hidden field; pretend success and send nothing
  if (b.website) return res.status(200).json({ ok: true });

  const name = clip(b.name, 120), email = clip(b.email, 200), company = clip(b.company, 160), role = clip(b.role, 120),
    stage = clip(b.stage, 80), topic = clip(b.topic, 60), problem = clip(b.problem, 4000);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || problem.length < 20) {
    return res.status(400).json({ error: 'Name, a valid email and the problem statement are required' });
  }

  // counted only once the message is valid, so a mistyped email never locks a real visitor out
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || 'x').trim();
  if (throttled(ip)) return res.status(429).json({ error: 'Too many requests' });

  const lines = [
    ['Name', name], ['Email', email], ['Company', company], ['Role', role], ['Stage / size', stage], ['Interested in', topic],
  ].filter(([, v]) => v);

  let delivered = 0;

  // 1. Telegram DM to Justin (instant)
  const tok = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (tok && chat) {
    try {
      const text = 'New problem statement (thelaunchedge.com)\n\n' + lines.map(([k, v]) => `${k}: ${v}`).join('\n') + '\n\nProblem:\n' + problem;
      const r = await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text: text.slice(0, 4000), disable_web_page_preview: true }),
      });
      if (r.ok) delivered++; else console.error('Telegram status', r.status);
    } catch (err) { console.error('Telegram error', err && err.message); }
  }

  // 2. Email to Justin (record, reply-to the visitor)
  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const row = (k, v) => `<tr><td style="padding:10px 0;border-bottom:1px solid #E2DCCD;color:#5A5F5C;width:140px;vertical-align:top;">${k}</td><td style="padding:10px 0;border-bottom:1px solid #E2DCCD;">${esc(v)}</td></tr>`;
      const out = await resend.emails.send({
        from: 'The Launch Edge <onboarding@resend.dev>',
        to: 'justchewme@gmail.com',
        replyTo: email,
        subject: `Problem statement from ${name.slice(0, 80)}${company ? ' (' + company.slice(0, 60) + ')' : ''}`,
        html: `<div style="font-family:monospace;font-size:14px;color:#0F1714;max-width:600px;margin:0 auto;padding:32px;">
          <p style="font-size:20px;margin:0 0 24px;"><strong>New problem statement</strong></p>
          <table style="width:100%;border-collapse:collapse;">${lines.map(([k, v]) => row(k, v)).join('')}
          <tr><td style="padding:10px 0;color:#5A5F5C;vertical-align:top;">Problem</td><td style="padding:10px 0;white-space:pre-wrap;">${esc(problem)}</td></tr></table></div>`,
      });
      if (!out || !out.error) delivered++; else console.error('Resend error', out.error);
    } catch (err) { console.error('Resend error', err && err.message); }
  }

  return delivered ? res.status(200).json({ ok: true }) : res.status(500).json({ error: 'Failed to send' });
};
