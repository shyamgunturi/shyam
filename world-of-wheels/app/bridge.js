// World of Wheels — personal desktop bridge.
// Runs when the app is opened as a file on this computer (not inside Claude).
// Provides: embedded data, Google Gemini AI (text + images) with the user's own key,
// browser voice in/out, downloads, and live real photos from Wikipedia / Wikimedia Commons.
(function(){
  if (window.claude && window.claude.use) return;           // inside Claude: nothing to do
  window.WOW_LOCAL = true;
  const KEY = 'wow:gkey';
  const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const err = (code, message) => Object.assign(new Error(message), { code });

  // ---------- embedded data instead of fetch('data/...') ----------
  const realFetch = window.fetch.bind(window);
  window.fetch = function (url, opts) {
    const u = String(url);
    const D = window.WOW_DATA || {};
    const map = { 'data/vehicles.json': D.vehicles, 'data/supercars.json': D.supercars, 'data/photos.json': D.photos };
    if (u in map) return Promise.resolve(new Response(JSON.stringify(map[u]), { headers: { 'Content-Type': 'application/json' } }));
    return realFetch(url, opts);
  };

  // ---------- Google Gemini ----------
  const API = 'https://generativelanguage.googleapis.com/v1beta';
  let models = null;
  async function listModels() {
    if (models) return models;
    const k = getKey(); if (!k) throw err('no_key', 'Add your Google AI key in Settings');
    const r = await realFetch(`${API}/models?pageSize=300&key=${encodeURIComponent(k)}`);
    if (r.status === 400 || r.status === 403) throw err('bad_key', 'Google did not accept the key');
    if (!r.ok) throw err('net', 'Could not reach Google AI');
    const j = await r.json();
    models = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
    return models;
  }
  const ver = n => { const m = n.match(/gemini-(\d+)(?:\.(\d+))?/); return m ? (+m[1]) * 10 + (+(m[2] || 0)) : 0; };
  async function pickText() {
    const ms = await listModels();
    const c = ms.filter(n => /^gemini-[\d.]+-flash/.test(n) && !/image|lite|tts|live|audio|embedding|thinking-exp/.test(n));
    c.sort((a, b) => ver(b) - ver(a) || (/preview|exp/.test(a) ? 1 : 0) - (/preview|exp/.test(b) ? 1 : 0));
    return c[0] || ms.find(n => /gemini/.test(n) && !/image/.test(n));
  }
  async function pickImage() {
    const ms = await listModels();
    const pref = localStorage.getItem('wow:gimgq') === 'pro';
    const c = ms.filter(n => /image/.test(n) && /gemini/.test(n) && !/lite/.test(n));
    c.sort((a, b) => (pref ? ((/pro/.test(b) ? 1 : 0) - (/pro/.test(a) ? 1 : 0)) : ((/flash/.test(b) ? 1 : 0) - (/flash/.test(a) ? 1 : 0))) || ver(b) - ver(a));
    return c[0];
  }
  async function generate(model, body) {
    const k = getKey(); if (!k) throw err('no_key', 'Add your Google AI key in Settings');
    const r = await realFetch(`${API}/models/${model}:generateContent?key=${encodeURIComponent(k)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.status === 429) { const t = await r.text(); throw err('rate_limited', 'Quota: ' + t.slice(0, 200)); }
    if (r.status === 400 || r.status === 403) { const t = await r.text(); throw err(/billing|quota|FAILED_PRECONDITION/i.test(t) ? 'billing' : 'bad_key', t.slice(0, 300)); }
    if (!r.ok) throw err('net', 'Google AI error ' + r.status);
    return r.json();
  }
  const toContents = input => (typeof input === 'string' ? [{ role: 'user', content: input }] : input)
    .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content) }] }));
  async function textOnce(input, json) {
    const model = await pickText();
    const j = await generate(model, { contents: toContents(input), generationConfig: json ? { responseMimeType: 'application/json', temperature: .4 } : { temperature: .7 } });
    return ((j.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  }
  const parseJSON = t => { try { return JSON.parse(t); } catch (e) { const m = t.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; } };

  // sample(): Claude-compatible interface the app already uses, powered by Gemini.
  async function sample(input, opts = {}) {
    if (opts.tools && opts.tools.length) {
      const list = opts.tools.map(t => `- ${t.name}: ${t.description} Arguments: ${JSON.stringify((t.inputSchema || {}).properties || {})}`).join('\n');
      const msgs = (typeof input === 'string' ? [{ role: 'user', content: input }] : input.slice());
      const last = msgs[msgs.length - 1];
      last.content += `\n\nYou can act in the app. Tools:\n${list}\nReply with ONLY a JSON object: {"actions":[{"tool":"name","args":{...}}],"reply":"what you say to the person (plain text, 1-3 sentences)"}. Use an empty actions list if no action is needed.`;
      const plan = parseJSON(await textOnce(msgs, true)) || {};
      const results = [];
      for (const a of (plan.actions || []).slice(0, 4)) {
        const t = opts.tools.find(x => x.name === a.tool); if (!t) continue;
        try { results.push({ tool: a.tool, ok: true, result: await t.execute(a.args || {}) }); }
        catch (e) { results.push({ tool: a.tool, ok: false, error: String(e.message || e) }); }
      }
      let reply = String(plan.reply || 'Done.');
      if (results.some(r => !r.ok)) reply += ' (' + results.filter(r => !r.ok).map(r => r.error).join('; ').slice(0, 200) + ')';
      if (opts.onText) opts.onText({ text: reply });
      return { text: reply, truncated: false };
    }
    const text = await textOnce(input, false);
    if (opts.onText) opts.onText({ text });
    return { text, truncated: false };
  }
  sample.json = async (input) => { const v = parseJSON(await textOnce(input, true)); if (!v) throw err('parse', 'AI returned no JSON'); return v; };
  sample.limits = async () => ({ images: false });

  // ---------- Gemini images (cached in IndexedDB) ----------
  const idb = new Promise(res => { try { const q = indexedDB.open('wow-images', 1); q.onupgradeneeded = () => q.result.createObjectStore('img'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch (e) { res(null); } });
  const iget = async k => { const d = await idb; if (!d) return null; return new Promise(r => { const t = d.transaction('img').objectStore('img').get(k); t.onsuccess = () => r(t.result || null); t.onerror = () => r(null); }); };
  const iput = async (k, v) => { const d = await idb; if (!d) return; d.transaction('img', 'readwrite').objectStore('img').put(v, k); };
  const usage = () => { try { return JSON.parse(localStorage.getItem('wow:gusage') || '{"n":0}'); } catch (e) { return { n: 0 }; } };
  window.WOW_AI = {
    hasKey: () => !!getKey(),
    setKey: k => { try { localStorage.setItem(KEY, k.trim()); } catch (e) {} models = null; },
    clearKey: () => { try { localStorage.removeItem(KEY); } catch (e) {} models = null; },
    usage,
    async test() { models = null; const t = await pickText(), i = await pickImage(); return { text: t, image: i || null }; },
    async image(prompt, aspect) {
      const ck = (aspect || '') + '|' + prompt; const hit = await iget(ck); if (hit) return hit;
      const model = await pickImage(); if (!model) throw err('no_image_model', 'Your Google AI key has no image model available');
      const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['IMAGE'] } };
      if (aspect) body.generationConfig.imageConfig = { aspectRatio: aspect };
      let j; try { j = await generate(model, body); } catch (e) { if (aspect && e.code !== 'no_key') { delete body.generationConfig.imageConfig; j = await generate(model, body); } else throw e; }
      const part = ((j.candidates || [])[0]?.content?.parts || []).find(p => p.inlineData || p.inline_data);
      if (!part) throw err('blocked', 'Google AI did not return an image for that request');
      const d = part.inlineData || part.inline_data; const url = `data:${d.mimeType || d.mime_type || 'image/png'};base64,${d.data}`;
      await iput(ck, url); const u = usage(); u.n = (u.n || 0) + 1; localStorage.setItem('wow:gusage', JSON.stringify(u));
      return url;
    }
  };

  // ---------- voice: browser speech ----------
  const tts = window.speechSynthesis ? (() => { let cb = () => {}; return {
    speak: text => new Promise((res, rej) => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text)); const v = speechSynthesis.getVoices().find(v => /en-GB/.test(v.lang) && /Natural|Online|Google/.test(v.name)) || speechSynthesis.getVoices().find(v => /^en/.test(v.lang)); if (v) u.voice = v; u.rate = 1.03; u.onstart = () => cb({ state: 'speaking' }); u.onend = () => { cb({ state: 'idle', reason: 'completed' }); res(); }; u.onerror = e => { cb({ state: 'idle', reason: 'error' }); rej(e); }; speechSynthesis.speak(u); }),
    stop: () => { speechSynthesis.cancel(); cb({ state: 'idle', reason: 'viewer_stopped' }); }, onState: f => { cb = f; } }; })() : null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const dictation = SR ? (() => { let rec = null, part = () => {}, fin = () => {}, st = () => {}, done = null; return {
    start() { return new Promise((res, rej) => { rec = new SR(); rec.lang = 'en-GB'; rec.interimResults = true; rec.continuous = true;
      rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; (r.isFinal ? fin : part)({ text: r[0].transcript }); } };
      rec.onstart = () => { st({ state: 'listening' }); res(); }; rec.onerror = e => { st({ state: 'idle', reason: e.error }); if (e.error === 'not-allowed') rej(err('not_granted', 'Microphone blocked')); };
      rec.onend = () => { st({ state: 'idle', reason: 'stopped' }); if (done) { done(); done = null; } }; rec.start(); }); },
    stop() { return new Promise(r => { if (!rec) return r(); done = r; rec.stop(); }); },
    onPartial: f => { part = f; }, onFinal: f => { fin = f; }, onState: f => { st = f; } }; })() : null;
  const downloads = { async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } };
  window.claude = { use: async name => ({ sample: getKey() ? sample : null, tts, dictation, downloads }[name] || null) };
  // When the key is added later, AXL needs a fresh lookup
  window.WOW_AI.sample = sample;

  // ---------- live real photos (Wikipedia / Wikimedia Commons) ----------
  const WP = 'https://en.wikipedia.org/w/api.php?format=json&origin=*&';
  const CM = 'https://commons.wikimedia.org/w/api.php?format=json&origin=*&';
  const freeLic = l => /^(CC BY|CC0|Public domain|PD)/i.test(l || '');
  const strip = h => (new DOMParser().parseFromString(h || '', 'text/html').body.textContent || '').trim().slice(0, 80);
  const pcache = {}, tcache = {};
  // Best article for a vehicle name, then its free-licensed photos (lead image first).
  window.WOW_PHOTOS = {
    async find(q, hint) {
      const key = q + '|' + (hint || ''); if (tcache[key] !== undefined) return tcache[key];
      const s = await realFetch(WP + 'action=query&list=search&srlimit=5&srsearch=' + encodeURIComponent(q + ' ' + (hint || 'vehicle'))).then(r => r.json()).catch(() => null);
      const hits = (s && s.query && s.query.search) || [];
      const words = q.toLowerCase().replace(/[()]/g, '').split(/\s+/).filter(w => w.length > 1);
      const best = hits.find(h => words.every(w => h.title.toLowerCase().includes(w))) || hits.find(h => words.filter(w => h.title.toLowerCase().includes(w)).length >= Math.max(1, words.length - 1)) || null;
      return (tcache[key] = best ? best.title : null);
    },
    async summary(q, hint) {
      const t = await this.find(q, hint); if (!t) return null;
      const j = await realFetch(WP + 'action=query&redirects=1&prop=extracts&exintro=1&explaintext=1&exsentences=4&titles=' + encodeURIComponent(t)).then(r => r.json()).catch(() => null);
      const pg = j && Object.values(j.query.pages)[0]; return pg && pg.extract ? { title: t, text: pg.extract.replace(/\s*\([^)]*listen[^)]*\)/g, '').trim(), url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_')) } : null;
    },
    async gallery(q, n = 8) {
      if (pcache[q]) return pcache[q];
      const bt = await this.find(q); if (!bt) return (pcache[q] = []);
      const best = { title: bt };
      const im = await realFetch(WP + 'action=query&prop=pageimages|images&piprop=name&imlimit=60&titles=' + encodeURIComponent(best.title)).then(r => r.json()).catch(() => null);
      const pg = im && Object.values(im.query.pages)[0]; if (!pg) return (pcache[q] = []);
      let files = (pg.images || []).map(x => x.title).filter(t => /\.(jpe?g)$/i.test(t) && !/logo|icon|map|diagram|badge|emblem|flag|interior|engine bay/i.test(t));
      if (pg.pageimage && /\.(jpe?g)$/i.test(pg.pageimage)) { const lead = 'File:' + pg.pageimage.replace(/_/g, ' '); files = [lead].concat(files.filter(f => f.replace(/_/g, ' ') !== lead)); }
      files = files.slice(0, 24); if (!files.length) return (pcache[q] = []);
      const info = await realFetch(CM + 'action=query&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1600&titles=' + encodeURIComponent(files.join('|'))).then(r => r.json()).catch(() => null);
      const pages = info ? Object.values(info.query.pages) : [];
      const out = [];
      for (const f of files) { const p = pages.find(p => p.title.replace(/_/g, ' ') === f.replace(/_/g, ' ')); const ii = p && p.imageinfo && p.imageinfo[0]; if (!ii) continue; const e = ii.extmetadata || {};
        const lic = (e.LicenseShortName || {}).value || ''; if (!freeLic(lic) || ii.width < 900 || ii.width < ii.height) continue;
        out.push({ src: ii.thumburl, page: ii.descriptionurl, lic, by: strip((e.Artist || {}).value), name: best.title }); if (out.length >= n) break; }
      return (pcache[q] = out);
    },
    // Free-licensed photos from Wikimedia Commons for a search (wallpapers)
    async commons(q, n = 12, portrait) {
      const j = await realFetch(CM + 'action=query&generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap') + '&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1200').then(r => r.json()).catch(() => null);
      const pages = j && j.query ? Object.values(j.query.pages).sort((a, b) => a.index - b.index) : [];
      const out = [];
      for (const p of pages) { const ii = p.imageinfo && p.imageinfo[0]; if (!ii) continue; const e = ii.extmetadata || {}; const lic = (e.LicenseShortName || {}).value || '';
        if (!freeLic(lic) || ii.width < 1600 || (portrait ? ii.height < ii.width * .9 : ii.width < ii.height * 1.2) || /logo|map|diagram|interior|engine/i.test(p.title)) continue;
        out.push({ src: ii.thumburl, full: ii.url, page: ii.descriptionurl, lic, by: strip((e.Artist || {}).value), name: p.title.replace(/^File:|\.[a-z]+$/gi, '').replace(/[_-]+/g, ' ').slice(0, 60) });
        if (out.length >= n) break; }
      return out;
    },
    // Thumbnails for many exact titles at once (brand model lists)
    async thumbs(titles) {
      const out = {}; const list = titles.slice();
      for (let i = 0; i < list.length; i += 45) {
        const ch = list.slice(i, i + 45);
        const j = await realFetch(WP + 'action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=480&titles=' + encodeURIComponent(ch.join('|'))).then(r => r.json()).catch(() => null);
        if (!j || !j.query) continue; const norm = {}; (j.query.normalized || []).concat(j.query.redirects || []).forEach(n => norm[n.from] = n.to);
        const pages = Object.values(j.query.pages || {});
        ch.forEach(t => { let k = t; for (let g = 0; g < 3 && norm[k]; g++) k = norm[k]; const p = pages.find(p => p.title === k); if (p && p.thumbnail && !/\.svg|logo/i.test(p.thumbnail.source)) out[t] = p.thumbnail.source; });
      }
      return out;
    }
  };
})();
