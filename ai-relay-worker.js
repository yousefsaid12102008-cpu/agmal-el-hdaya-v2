/* وسيط Cloudflare Workers AI — Llama مجاني للمساعد الذكي
   ------------------------------------------------------------
   إزاي تنشره (مجاني بالكامل، بدون كارت):
   1) اعمل حساب على https://dash.cloudflare.com/sign-up (إيميل + باسورد، مفيش بيانات دفع).
   2) من القائمة: Workers & Pages → Create → Worker → سميه agmal-ai → Deploy.
   3) Edit code → امسح اللي موجود → الصق محتوى الملف ده كله → Deploy.
   4) Settings → Bindings → Add binding → نوعها Workers AI → اسم المتغير: AI → Save/Deploy.
   5) انسخ رابط الـ Worker (شكله https://agmal-ai.<اسمك>.workers.dev) وحطه في إعدادات المساعد جوه التطبيق.
   مفيش أي مفتاح ولا سر في الملف ده، ولا في المستودع.
   الحد المجاني: 10,000 neuron في اليوم (حوالي 400-1000 سؤال يومياً حسب الموديل).
   ------------------------------------------------------------ */
const DEFAULT_ORIGINS = [
  'https://yousefsaid12102008-cpu.github.io',
  'http://localhost:8080',
  'http://127.0.0.1:8080'
];
const MODELS = new Set([
  '@cf/meta/llama-3.1-8b-instruct',
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-3.2-3b-instruct',
  '@cf/meta/llama-3.2-1b-instruct'
]);
const DEFAULT_MODEL = '@cf/meta/llama-3.1-8b-instruct';
const MAX_MESSAGES = 10;
const MAX_CHARS = 12000;
const MAX_TOKENS = 600;

function cleanMessages(input) {
  if (!Array.isArray(input)) return null;
  const out = [];
  for (const m of input.slice(-MAX_MESSAGES)) {
    if (!m || typeof m !== 'object') continue;
    const role = m.role === 'system' || m.role === 'assistant' ? m.role : 'user';
    const content = typeof m.content === 'string' ? m.content.slice(0, 4000) : '';
    if (!content.trim()) continue;
    out.push({ role, content });
  }
  if (!out.length) return null;
  if (out.reduce((s, m) => s + m.content.length, 0) > MAX_CHARS) return null;
  if (!out.some((m) => m.role === 'user')) return null;
  return out;
}

export default {
  async fetch(request, env) {
    const allowed = (env && env.ALLOWED_ORIGINS ? String(env.ALLOWED_ORIGINS).split(',') : DEFAULT_ORIGINS)
      .map((s) => s.trim()).filter(Boolean);
    const origin = request.headers.get('Origin') || '';
    const ok = allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': ok ? origin : allowed[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin'
    };
    const json = (body, status) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method === 'GET') return json({ ok: true, service: 'agmal-ai-relay' }, 200);
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    if (!ok) return json({ error: 'origin not allowed' }, 403);
    if (!env || !env.AI) return json({ error: 'Workers AI binding (AI) مش مربوط بالـ Worker' }, 500);

    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
    const messages = cleanMessages(body && body.messages);
    if (!messages) return json({ error: 'messages غير صالحة' }, 400);
    const model = MODELS.has(body && body.model) ? body.model : DEFAULT_MODEL;

    try {
      const res = await env.AI.run(model, {
        messages,
        max_tokens: Math.min(Number(body && body.max_tokens) || MAX_TOKENS, MAX_TOKENS),
        temperature: 0.2
      });
      const text = (res && (res.response || (res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content))) || '';
      if (!text.trim()) return json({ error: 'رد فاضي من الموديل' }, 502);
      return json({ text: String(text).trim(), model }, 200);
    } catch (e) {
      const msg = String((e && e.message) || e);
      const quota = /neurons|quota|limit|exceed/i.test(msg);
      return json({ error: quota ? 'الحد اليومي المجاني خلص، جرّب بكرة' : 'خطأ من Workers AI: ' + msg }, 502);
    }
  }
};
