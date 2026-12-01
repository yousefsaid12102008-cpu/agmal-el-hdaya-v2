/* المساعد الذكي — طبقة المحركات (قابلة للتبديل)
   المحركات: rules (بدون إنترنت) · webllm (Llama على الجهاز) · cloudflare (Workers AI) · openrouter (مفتاحك)
   مفيش أي مفتاح أو سر في الملف ده. الإعدادات بتتخزن في المتصفح بس (localStorage). */
(function(root, factory){
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.AGAI = api;
})(typeof window !== 'undefined' ? window : null, function(){
  'use strict';

  const CFG_KEY = 'agmal-ai-cfg';
  const MODELS = {
    cfFast: '@cf/meta/llama-3.2-3b-instruct',
    cfSmart: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    cfSmall: '@cf/meta/llama-3.2-3b-instruct',
    openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
    webllm: 'Llama-3.2-1B-Instruct-q4f16_1-MLC'
  };

  /* ---------- helpers ---------- */
  const tsMs = t => { if(!t) return 0; if(t.__ts) return t.__ts.seconds*1e3; if(t.seconds) return t.seconds*1e3; if(typeof t==='number') return t; const d=Date.parse(t); return isNaN(d)?0:d; };
  const money2 = m => { const v=Number(m||0); return (v<0?'-':'')+(Math.abs(v)/100).toFixed(2)+' ج.م'; };
  const nm = s => String(s||'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\u064B-\u0652]/g,'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).toLowerCase().trim();
  const dayStart = (off=0, now) => { const d = new Date(now||Date.now()); d.setHours(0,0,0,0); return d.getTime()-off*864e5; };
  const monthStart = now => { const d=new Date(now||Date.now()); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
  const sumIn = (rows, from, f) => rows.filter(r=>tsMs(r.data.at)>=from).reduce((s,r)=>s+Number(f(r.data)||0),0);
  const findBy = (list, key, q) => { const n=nm(q); if(!n) return []; return list.filter(r=>nm(r.data[key]).includes(n)||n.includes(nm(r.data[key]))); };
  const STOP = new Set('كام كم مين ايه ما هو هل عند عليه عليها دين ديون مديونيه مخزون رصيد سعر الباقي باقي عميل العميل منتج المنتج في من عن بتاع بتاعه صنف الصنف كده ايه؟'.split(/\s+/));
  const strip = q => nm(q).split(/\s+/).filter(w=>w && !STOP.has(w)).join(' ');

  /* ---------- محرك القواعد (بدون إنترنت) ---------- */
  function answerRules(q, D, now, rnd){
    if(!D) return 'البيانات لسه بتتحمل، جرّب تاني بعد لحظة.';
    const n = nm(q);
    if(/ناقص|يخلص|خلص|نواقص|حد ادني|low/.test(n)){
      const r = D.pr.filter(p=>Number(p.data.minStock)>0 && (D.qty[p.id]||0)<=Number(p.data.minStock));
      return r.length ? 'أصناف وصلت للحد الأدنى:\n'+r.map(p=>'• '+p.data.name+': '+(D.qty[p.id]||0)+' (الحد '+p.data.minStock+')').join('\n')
                      : 'مفيش أصناف تحت الحد الأدنى. (الحد الأدنى بيتحسب للأصناف اللي ليها حد أدنى متحدد.)';
    }
    if(/مبيعات|بعنا|بيع|ايراد|sales/.test(n)){
      const t=sumIn(D.sa, dayStart(0,now), d=>d.total), w=sumIn(D.sa, dayStart(6,now), d=>d.total), m=sumIn(D.sa, monthStart(now), d=>d.total);
      const c=D.sa.filter(r=>tsMs(r.data.at)>=dayStart(0,now)).length;
      return 'مبيعات النهارده: '+money2(t)+' ('+c+' فاتورة)\nآخر 7 أيام: '+money2(w)+'\nالشهر ده: '+money2(m)+'\n(الفواتير الملغية مش محسوبة)';
    }
    if(/مصروف|مصاريف|expense/.test(n)){
      const m0=monthStart(now), cat={}; let tot=0;
      for(const r of D.ex){ if(tsMs(r.data.at)<m0) continue; const a=Number(r.data.amount||0); tot+=a; const k=r.data.category||'أخرى'; cat[k]=(cat[k]||0)+a; }
      return 'مصروفات الشهر ده: '+money2(tot)+(Object.keys(cat).length?'\n'+Object.entries(cat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'• '+k+': '+money2(v)).join('\n'):'');
    }
    if(/خزين|خزن|حساب|رصيد النقد|فلوس|cash/.test(n) && !/عميل|دين/.test(n)){
      return 'أرصدة الحسابات:\n'+D.ac.map(a=>'• '+a.data.name+': '+money2(a.data.balance)).join('\n')+'\nالإجمالي: '+money2(D.ac.reduce((s,a)=>s+Number(a.data.balance||0),0));
    }
    if(/دين|ديون|مديون|عليه|عليها|متاخر|متأخر|debt/.test(n)){
      const s=strip(q); const hit=s?findBy(D.cu,'name',s):[];
      if(hit.length) return hit.slice(0,5).map(r=>'• '+r.data.name+': '+(Number(r.data.due)>0?'عليه '+money2(r.data.due):'مفيش عليه دين')).join('\n');
      const o=D.cu.filter(r=>Number(r.data.due)>0).sort((a,b)=>b.data.due-a.data.due);
      return 'إجمالي الديون: '+money2(o.reduce((x,r)=>x+Number(r.data.due),0))+' على '+o.length+' عميل\n'+o.slice(0,10).map(r=>'• '+r.data.name+': '+money2(r.data.due)).join('\n');
    }
    const s=strip(q);
    const ph=s?findBy(D.pr,'name',s):[];
    if(ph.length) return ph.slice(0,6).map(p=>'• '+p.data.name+': المتاح '+(D.qty[p.id]||0)+' | السعر '+money2(p.data.price)).join('\n');
    const ch=s?findBy(D.cu,'name',s):[];
    if(ch.length) return ch.slice(0,5).map(r=>'• '+r.data.name+': '+(Number(r.data.due)>0?'عليه '+money2(r.data.due):'مفيش عليه دين')).join('\n');
    const small=smallTalk(q, now, rnd);
    if(small) return small;
    return 'مش فاهم قصدك بالظبط. اسألني عن المتجر: "ديون العملاء"، "مبيعات النهارده"، "ايه الناقص في المخزون"، "مصروفات الشهر"، "رصيد الخزينة"، أو "مخزون <اسم صنف>". ولو عايز المساعد يرد على أي كلام تاني، فعّل Llama من الإعدادات ⚙.';
  }

  /* ---------- دردشة بسيطة (محرك القواعد) ---------- */
  const CHAT = {
    greet: ['أهلاً بيك يا بشمهندس', 'أهلاً! تحت أمرك.', 'أهلاً يا بشمهندس، نورت.', 'أهلاً بيك، ايه اللي تحتاجه؟'],
    how: ['الحمد لله تمام، شغال معاك. انت أخبارك؟', 'كله تمام الحمد لله، مستعد لأي سؤال.', 'بخير — ايه اللي في دماغك؟', 'تمام، تحت أمرك.'],
    thanks: ['العفو، تحت أمرك في أي وقت.', 'ولا يهمك يا بشمهندس.', 'أي خدمة.'],
    bye: ['تحت أمرك، لو احتجت أي حاجة أنا هنا.', 'سلام، يوم سعيد.', 'في رعاية الله.'],
    who: ['أنا مساعد أجمل الهدايا — جوه التطبيق، بجاوب على أسئلة المتجر وأي كلام تاني.'],
    cap: ['بجاوب على أسئلة المتجر (مبيعات، ديون، مخزون، مصروفات، خزينة) من بيانات التطبيق، وأي كلام أو سؤال تاني. أنا للقراءة فقط، مش بعدّل بيانات.'],
    ok: ['تمام.', 'ماشي.', 'تحت أمرك.']
  };
  function smallTalk(q, now, rnd){
    const n = nm(q);
    if(!n || n.split(/\s+/).length > 7) return null;
    const pick = a => a[Math.floor((rnd ? rnd() : Math.random()) * a.length)];
    if(/^(ازيك|ازايك|عامل ايه|اخبارك|ايه الاخبار|ازيك يا|صباح الخير|صباح الفل|مساء الخير|مساء الفل|اهلا|اهلين|هاي|هلا|مرحبا|السلام عليكم)/.test(n)) return /صباح|مساء/.test(n) ? pick(['صباح الفل يا بشمهندس', 'مساء الخير يا بشمهندس']) : pick(CHAT.greet);
    if(/^(الحمد لله|تمام|ماشي|اوك|اوكي|طيب)$/.test(n)) return pick(CHAT.ok);
    if(/شكرا|متشكر|تسلم|ميرسي|thanks/.test(n)) return pick(CHAT.thanks);
    if(/^(باي|سلام|مع السلامه|اشوفك|يلا باي|goodbye)/.test(n)) return pick(CHAT.bye);
    if(/(انت|اسمك) (مين|ايه)|انت مين|اسمك ايه|مين انت/.test(n)) return pick(CHAT.who);
    if(/بتعمل ايه|تقدر تعمل ايه|بتساعد في ايه|وظيفتك/.test(n)) return pick(CHAT.cap);
    if(/الساعه كام|الوقت كام|كام الساعه/.test(n)){ const d=new Date(now||Date.now()); return 'الساعة دلوقتي '+d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'}); }
    if(/النهارده كام|تاريخ النهارده|اليوم كام/.test(n)){ const d=new Date(now||Date.now()); return 'النهارده '+d.toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'}); }
    return null;
  }

  /* ---------- ملخص بيانات المتجر للـ LLM ---------- */
  function buildContext(D, question, now){
    if(!D) return '';
    const L=[];
    const d=new Date(now||Date.now());
    L.push('تاريخ النهارده: '+d.toISOString().slice(0,10));
    const t=sumIn(D.sa, dayStart(0,now), r=>r.total), w=sumIn(D.sa, dayStart(6,now), r=>r.total), m=sumIn(D.sa, monthStart(now), r=>r.total);
    const cnt=D.sa.filter(r=>tsMs(r.data.at)>=dayStart(0,now)).length;
    L.push('مبيعات: النهارده '+money2(t)+' ('+cnt+' فاتورة) | آخر 7 أيام '+money2(w)+' | الشهر '+money2(m)+' (الفواتير الملغية مستبعدة)');
    const cat={}; let exTot=0;
    for(const r of D.ex){ if(tsMs(r.data.at)<monthStart(now)) continue; const a=Number(r.data.amount||0); exTot+=a; const k=r.data.category||'أخرى'; cat[k]=(cat[k]||0)+a; }
    L.push('مصروفات الشهر: '+money2(exTot)+(Object.keys(cat).length?' ('+Object.entries(cat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+': '+money2(v)).join('، ')+')':''));
    L.push('أرصدة الخزينة: '+(D.ac.length?D.ac.map(a=>a.data.name+': '+money2(a.data.balance)).join('، ')+' | الإجمالي '+money2(D.ac.reduce((s,a)=>s+Number(a.data.balance||0),0)):'لا يوجد'));
    const debtors=D.cu.filter(r=>Number(r.data.due)>0).sort((a,b)=>b.data.due-a.data.due);
    L.push('ديون العملاء: الإجمالي '+money2(debtors.reduce((s,r)=>s+Number(r.data.due),0))+' على '+debtors.length+' عميل');
    if(debtors.length) L.push('أكبر المديونين: '+debtors.slice(0,8).map(r=>r.data.name+' '+money2(r.data.due)).join('، '));
    const low=D.pr.filter(p=>Number(p.data.minStock)>0 && (D.qty[p.id]||0)<=Number(p.data.minStock));
    if(low.length) L.push('أصناف تحت الحد الأدنى ('+low.length+'): '+low.slice(0,10).map(p=>p.data.name+' '+(D.qty[p.id]||0)+'/'+p.data.minStock).join('، '));
    else L.push('مفيش أصناف تحت الحد الأدنى');
    L.push('عدد الأصناف النشطة: '+D.pr.length+' | عدد العملاء: '+D.cu.length);
    const s=strip(question||'');
    if(s){
      const ph=findBy(D.pr,'name',s).slice(0,6);
      if(ph.length) L.push('أصناف مطابقة للسؤال: '+ph.map(p=>p.data.name+' | المتاح '+(D.qty[p.id]||0)+' | السعر '+money2(p.data.price)).join('، '));
      const ch=findBy(D.cu,'name',s).slice(0,6);
      if(ch.length) L.push('عملاء مطابقين للسؤال: '+ch.map(r=>r.data.name+' | عليه '+money2(r.data.due)).join('، '));
    }
    return L.join('\n');
  }

  function buildMessages(opts){
    const system = opts.system || [
      'أنت "مساعد أجمل الهدايا" — مساعد شخصي شغال جوه تطبيق مكتبة أجمل الهدايا، وبتتكلم مع صاحب المكتبة (بشمهندس يوسف).',
      '',
      'الأسلوب:',
      '- مصري عامي طبيعي، ودود ومختصر. من سطر لـ 4 سطور إلا لو طلب تفصيل.',
      '- غيّر صياغتك كل مرة. ممنوع تبدأ كل رد بنفس الجملة أو ترد بجملة محفوظة، وممنوع تكرر نفس الافتتاحية.',
      '- لو سلّم عليك، رد بتحية طبيعية مختلفة. لو سأل "ازيك" رد عادي كإنسان وسأله عن حاله.',
      '- لو السؤال مش واضح، اسأل توضيح بدل ما تخترع.',
      '',
      'شغلك:',
      '1) أسئلة المتجر (مبيعات، ديون، مخزون، مصروفات، خزينة): استخدم الأرقام اللي في "بيانات المتجر" اللي تحت بس. لو الرقم مش موجود فيها، قول إنه مش متاح عندك وما تخترعش أرقام. المبالغ بالجنيه المصري.',
      '2) أي كلام أو سؤال تاني (دردشة، نصايح، معلومات عامة، أفكار تسويق أو تنظيم شغل): رد عادي من معرفتك. لو المعلومة متغيرة مع الوقت (أسعار، مواعيد، أخبار، قوانين) قول إنك مش متأكد وإننا لازم نتأكد من مصدر.',
      '3) انت للقراءة فقط: ممنوع تقول إنك عدّلت أو هتعدّل أي بيانات، وممنوع تدّي أوامر تنفيذية. لو طلب منك تعديل، قول له يعمله من الشاشة المختصة.',
      '4) ما تطلبش من المستخدم باسوردات أو أرقام كروت أو أي بيانات سرية.',
      '5) لو سأل عن نفسك: انت مساعد التطبيق، مش ChatGPT، وبتشتغل بموديل Llama.',
      '6) ما تألفش وقائع: ممنوع تقول حاجة عن الجو أو الطقس أو الموسم أو التاريخ أو اللي حصل النهارده إلا لو موجودة في "بيانات المتجر". في الدردشة العادية اتكلم بشكل عام، من غير ما تفترض حاجة عن يومه أو عن المكتبة.'
    ].join('\n');
    const ctx = opts.context || '';
    const msgs = [{role:'system', content: system}];
    const hist = (opts.history||[]).slice(-6);
    for(const h of hist) if(h && h.role && h.content) msgs.push({role:h.role==='user'?'user':'assistant', content:String(h.content).slice(0,2000)});
    msgs.push({role:'user', content: (ctx? 'بيانات المتجر:\n'+ctx+'\n\n':'')+'السؤال: '+(opts.question||'')});
    return msgs;
  }

  /* ---------- المحركات ---------- */
  const PROVIDERS = {
    rules: {
      id:'rules', name:'محرك القواعد · بدون إنترنت', kind:'local',
      desc:'شغّال دايماً، بدون إنترنت وبدون أي حساب. بيفهم الأسئلة المعتادة بس.',
      async status(){ return {ready:true, why:''}; },
      async chat(o){ return answerRules(o.question, o.shop, o.now); }
    },
    webllm: {
      id:'webllm', name:'Llama · محلي على الجهاز', kind:'local',
      desc:'الموديل بيشتغل جوه الموبايل، مفيش بيانات بتطلع بره. أول مرة بينزّل ~900 ميجا وبعدها بيبقى محفوظ. محتاج متصفح بيدعم WebGPU (Chrome حديث).',
      async status(){
        if(typeof navigator==='undefined' || !navigator.gpu) return {ready:false, why:'المتصفح ده مش بيدعم WebGPU'};
        if(gpuOk===null){
          try{ const ad = await navigator.gpu.requestAdapter(); gpuOk = !!ad; }catch(e){ gpuOk = false; }
        }
        if(!gpuOk) return {ready:false, why:'WebGPU مش متاح على الجهاز ده'};
        return {ready:true, why:''};
      },
      async chat(o){
        const engine = await getEngine(o.onProgress);
        const out = await engine.chat.completions.create({messages:o.messages, temperature:0.2, max_tokens:500});
        return out && out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content;
      }
    },
    cloudflare: {
      id:'cloudflare', name:'Llama · Cloudflare', kind:'cloud',
      desc:'أقوى وأسرع خيار وبيشتغل على أي موبايل. محتاج حساب Cloudflare مجاني (بدون كارت) ورابط الوسيط (Worker) مرة واحدة. الأسئلة وملخص بيانات المتجر بتبعت لسيرفرات Cloudflare.',
      async status(cfg){
        if(!cfg || !cfg.relayUrl) return {ready:false, why:'محتاج رابط الـ Worker في الإعدادات'};
        if(!/^https:\/\/[^\s]+$/i.test(cfg.relayUrl)) return {ready:false, why:'رابط الـ Worker لازم يبدأ بـ https://'};
        return {ready:true, why:''};
      },
      async chat(o){
        const r = await fetch(o.cfg.relayUrl, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({messages:o.messages, model:o.cfg.cfModel||MODELS.cfSmart})});
        let j={}; try{ j = await r.json(); }catch(e){}
        if(!r.ok) throw new Error(j.error || ('http '+r.status));
        if(!j.text) throw new Error('رد فاضي من السيرفر');
        return j.text;
      }
    },
    openrouter: {
      id:'openrouter', name:'OpenRouter · مفتاحك', kind:'cloud',
      desc:'حد مجاني 50 سؤال في اليوم. محتاج مفتاح OpenRouter مجاني تحطه هنا؛ المفتاح بيتخزن على الجهاز بس. البيانات بتروح لطرف تالت.',
      async status(cfg){
        if(!cfg || !cfg.orKey) return {ready:false, why:'محتاج مفتاح OpenRouter في الإعدادات'};
        return {ready:true, why:''};
      },
      async chat(o){
        const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer '+o.cfg.orKey}, body: JSON.stringify({model:MODELS.openrouter, messages:o.messages, temperature:0.2, max_tokens:500})});
        let j={}; try{ j = await r.json(); }catch(e){}
        if(!r.ok) throw new Error((j.error && (j.error.message||j.error.code)) || ('http '+r.status));
        const t = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if(!t) throw new Error('رد فاضي');
        return t;
      }
    }
  };

  let enginePromise = null, engineCb = null, gpuOk = null;
  async function getEngine(onProgress){
    if(onProgress) engineCb = onProgress;
    if(enginePromise) return enginePromise;
    enginePromise = (async()=>{
      const mod = await import('https://esm.run/@mlc-ai/web-llm');
      return await mod.CreateMLCEngine(MODELS.webllm, {initProgressCallback: p => { if(engineCb) engineCb(p); }});
    })();
    enginePromise.catch(()=>{ enginePromise = null; });
    return enginePromise;
  }

  /* ---------- الإعدادات ---------- */
  const DEFAULT_RELAY = 'https://agmal-ai.yousefsaid12102008.workers.dev/';
  const DEFAULT_CFG = {provider:'auto', relayUrl:DEFAULT_RELAY, orKey:'', cfModel:MODELS.cfSmart};
  function loadCfg(){
    try{ const raw = (typeof localStorage!=='undefined') && localStorage.getItem(CFG_KEY); const o = raw?JSON.parse(raw):{}; const c = Object.assign({}, DEFAULT_CFG, o||{}); if(!String(c.relayUrl||'').trim()) c.relayUrl = DEFAULT_RELAY; return c; }catch(e){ return Object.assign({}, DEFAULT_CFG); }
  }
  function saveCfg(cfg){
    const clean = {provider:cfg.provider||'auto', relayUrl:String(cfg.relayUrl||'').trim(), orKey:String(cfg.orKey||'').trim(), cfModel:cfg.cfModel||MODELS.cfSmart};
    try{ localStorage.setItem(CFG_KEY, JSON.stringify(clean)); }catch(e){}
    return clean;
  }
  function providerOrder(cfg){
    const c = cfg || loadCfg();
    if(c.provider && c.provider!=='auto' && PROVIDERS[c.provider]) return c.provider==='rules' ? ['rules'] : [c.provider, 'rules'];
    return ['cloudflare','rules']; // webllm (900 ميجا) بس لو اتختار يدوي
  }

  /* ---------- ask ---------- */
  const TIMEOUTS = {cloudflare:30000, openrouter:30000, webllm:240000, rules:15000};
  function withTimeout(promise, ms, label){
    let t;
    const timeout = new Promise((_,rej)=>{ t = setTimeout(()=>rej(new Error('استغرق وقت طويل ('+Math.round(ms/1000)+' ثانية)')), ms); });
    return Promise.race([promise, timeout]).finally(()=>clearTimeout(t));
  }
  async function ask(o){
    const cfg = o.cfg || loadCfg();
    const shop = o.shop || null;
    const question = o.question || '';
    const context = o.context != null ? o.context : buildContext(shop, question, o.now);
    const messages = o.messages || buildMessages({context, question, history:o.history, system:o.system});
    const tried = [];
    for(const id of providerOrder(cfg)){
      const p = PROVIDERS[id]; if(!p) continue;
      let st; try{ st = await p.status(cfg); }catch(e){ st = {ready:false, why:String(e.message||e)}; }
      if(!st.ready){ tried.push({id, skipped:st.why}); continue; }
      try{
        const text = await withTimeout(p.chat({cfg, messages, question, shop, context, history:o.history, onProgress:o.onProgress, now:o.now}), TIMEOUTS[id]||30000, p.name);
        if(text && String(text).trim()) return {text:String(text).trim(), provider:id, providerName:p.name, tried};
        tried.push({id, skipped:'رد فاضي'});
      }catch(e){
        tried.push({id, error:String((e&&e.message)||e)});
      }
    }
    return {text:'تعذر الوصول للمحرك. جرّب تاني أو اختار "محرك القواعد" من الإعدادات.', provider:null, providerName:'', tried};
  }

  async function testProvider(cfg){
    const c = cfg || loadCfg();
    const id = (providerOrder(c).filter(x=>x!=='rules')[0]) || 'rules';
    const p = PROVIDERS[id];
    let st; try{ st = await p.status(c); }catch(e){ st = {ready:false, why:String(e.message||e)}; }
    if(!st.ready) return {ok:false, provider:id, providerName:p.name, error:st.why};
    try{
      const messages = buildMessages({question:'قول تمام في كلمة واحدة', context:''});
      const text = await withTimeout(p.chat({cfg:c, messages, question:'قول تمام', shop:null, context:''}), TIMEOUTS[id]||30000, p.name);
      const out = String(text||'').trim();
      if(!out) return {ok:false, provider:id, providerName:p.name, error:'رد فاضي'};
      return {ok:true, provider:id, providerName:p.name, text:out};
    }catch(e){ return {ok:false, provider:id, providerName:p.name, error:String((e&&e.message)||e)}; }
  }

  return {CFG_KEY, MODELS, DEFAULT_CFG, DEFAULT_RELAY, TIMEOUTS, PROVIDERS, testProvider, answerRules, buildContext, buildMessages, providerOrder, loadCfg, saveCfg, ask, getEngine, _helpers:{tsMs, money2, nm, strip, dayStart, monthStart, sumIn, findBy}};
});
