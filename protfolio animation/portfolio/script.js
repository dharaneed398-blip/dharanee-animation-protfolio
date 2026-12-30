// ---------- Helpers and data ----------
const $ = (id) => document.getElementById(id);
const h = (t, p = {}, ...k) => { const e = document.createElement(t); Object.assign(e, p); k.flat().forEach((x) => e.append(x)); return e; };

const KEY = "portfolio-edits-v1";
const DEF = window.SITE_DEFAULT;
let S = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
const fresh = () => ({ base: DEF.rev, social: { ...DEF.social }, skills: JSON.parse(JSON.stringify(DEF.skills)), certs: JSON.parse(JSON.stringify(DEF.certs)), projects: JSON.parse(JSON.stringify(DEF.projects)), files: {} });
if (!S || S.base !== DEF.rev) S = fresh();
S.files = S.files || {};
S.social = S.social || { ...DEF.social };
Object.keys(DEF.social).forEach((k) => { if (!S.social[k]) S.social[k] = DEF.social[k]; });
const RES = "Dharaneedharan_A_Resume.pdf";
const src = (p) => S.files[p] || (window.IMG && IMG[p]) || p;

let tt;
function toast(m) { const t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 5000); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Browser storage is full. Export your files now."); } }

function toBlob(uri) {
  const [head, b64] = uri.split(",");
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: head.match(/:(.*?);/)[1] });
}
async function saveFile(name, x) {
  const blob = typeof x === "string" ? toBlob(x) : x;
  try {
    const dl = window.claude && (await window.claude.use("downloads"));
    if (dl) { await dl.save({ filename: name, data: blob }); return; }
  } catch (e) { return; }
  const a = h("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
}

function delBtn(fn) {
  const b = h("button", { type: "button", className: "del ed", textContent: "×", title: "Remove" });
  b.setAttribute("aria-label", "Remove");
  let armed = false;
  b.onclick = (e) => {
    e.stopPropagation();
    if (!armed) {
      armed = true; b.textContent = "Delete?"; b.classList.add("arm");
      setTimeout(() => { armed = false; b.textContent = "×"; b.classList.remove("arm"); }, 2500);
      return;
    }
    fn();
  };
  return b;
}

function chips(host, cats, onPick) {
  [["all", "All", null], ...Object.entries(cats).map(([k, [l, c]]) => [k, l, c])].forEach(([k, l, c]) => {
    const b = h("button", { type: "button", textContent: l });
    b.setAttribute("aria-pressed", String(k === "all"));
    if (c) b.style.setProperty("--c", c);
    b.onclick = () => {
      host.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      onPick(k);
    };
    host.appendChild(b);
  });
}

// ---------- Pages (hash routing) ----------
function setOwner(on) {
  document.body.classList.toggle("editing", on);
  $("editbar").hidden = !on;
  try { if (on) localStorage.setItem("portfolio-owner", "1"); else localStorage.removeItem("portfolio-owner"); } catch (e) { /* ignore */ }
}
const addTile = (t, fn) => h("button", { type: "button", className: "addtile", onclick: fn }, h("b", { textContent: "+" }), t);
const ROUTES = ["home", "about", "certificates", "projects", "documents"];
const mark = (r) => document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.r === r));
function route() {
  const hash = (location.hash || "#home").slice(1);
  if (hash === "edit") {
    setOwner(true);
    location.replace("#about"); return;
  }
  if (hash === "contact") { mark("contact"); $("contact").scrollIntoView(); return; }
  let r = ROUTES.includes(hash) ? hash : "home";
  if (r !== "documents" && vkey) lockVault();
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === "v-" + r));
  mark(r);
  window.scrollTo(0, 0);
  if (r === "documents") prepareLock();
}
window.addEventListener("hashchange", route);

// ---------- Photo ----------
function makeCutout(uri) {
  return new Promise((ok, no) => {
    const im = new Image();
    im.onerror = no;
    im.onload = () => {
      const k = Math.min(1, 800 / Math.max(im.width, im.height)), w = Math.round(im.width * k), hh = Math.round(im.height * k);
      const c = h("canvas", { width: w, height: hh }), x = c.getContext("2d");
      x.drawImage(im, 0, 0, w, hh);
      const d = x.getImageData(0, 0, w, hh), p = d.data, seen = new Uint8Array(w * hh), st = [];
      const push = (i) => { if (!seen[i] && p[i * 4] > 232 && p[i * 4 + 1] > 232 && p[i * 4 + 2] > 232) { seen[i] = 1; st.push(i); } };
      for (let a = 0; a < w; a++) push(a);
      for (let b = 0; b < hh; b++) { push(b * w); push(b * w + w - 1); }
      while (st.length) { const i = st.pop(), px = i % w; if (px > 0) push(i - 1); if (px < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * (hh - 1)) push(i + w); }
      for (let i = 0; i < w * hh; i++) if (seen[i]) p[i * 4 + 3] = 0;
      x.putImageData(d, 0, 0); ok(c.toDataURL("image/png"));
    };
    im.src = uri;
  });
}
function renderPhoto() {
  document.querySelectorAll("[data-photo]").forEach((i) => { i.src = src("photo.jpg"); });
  const hi = document.querySelector("[data-hero]"); if (!hi) return;
  if (S.files["photo.jpg"]) makeCutout(S.files["photo.jpg"]).then((u) => { hi.src = u; }).catch(() => { hi.src = src("photo.jpg"); });
  else hi.src = src("photo-cutout.webp");
}

// ---------- Skills ----------
const CATS = {
  programming: { label: "Programming", color: "#2f6fed" },
  web: { label: "Web", color: "#f2781f" },
  tools: { label: "Tools", color: "#8a4fe0" },
  backend: { label: "Backend", color: "#d99a00" },
  hardware: { label: "Hardware & IoT", color: "#12a37f" },
  soft: { label: "Soft skills", color: "#e4457a" }
};
let skillFilter = "all";
const dlg = $("skill-dialog");
function openSkill(s) {
  const c = CATS[s.cat] || CATS.soft;
  dlg.style.setProperty("--c", c.color);
  $("sd-cat").textContent = c.label; $("sd-title").textContent = s.name;
  $("sd-level").textContent = s.level; $("sd-what").textContent = s.what; $("sd-use").textContent = s.use;
  dlg.showModal();
}
function renderSkills() {
  const g = $("skill-grid"); g.textContent = "";
  S.skills.forEach((s, i) => {
    if (skillFilter !== "all" && s.cat !== skillFilter) return;
    const b = h("button", { type: "button", className: "skill", textContent: s.name });
    b.style.setProperty("--c", (CATS[s.cat] || CATS.soft).color);
    b.onclick = () => openSkill(s);
    g.append(h("span", { className: "sk" }, b, delBtn(() => { S.skills.splice(i, 1); save(); renderSkills(); })));
  });
}
chips($("filters"), Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, [v.label, v.color]])), (k) => { skillFilter = k; renderSkills(); });
$("sd-close").onclick = () => dlg.close();
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

// ---------- Viewer (certificates and project screenshots) ----------
const cd = $("cert-dialog");
function view(o) {
  cd.style.setProperty("--c", o.color || "#1565c0");
  const im = $("cd-img"); im.hidden = !o.img; if (o.img) im.src = o.img; im.alt = o.title;
  $("cd-title").textContent = o.title; $("cd-meta").textContent = o.meta || "";
  const d = $("cd-dl"); d.hidden = !o.dl;
  d.onclick = null; d.removeAttribute("href"); d.removeAttribute("download");
  if (o.dl) {
    d.textContent = o.dl.label;
    if (o.dl.href) { d.href = o.dl.href; d.download = o.dl.name; }
    else d.onclick = (e) => { e.preventDefault(); saveFile(o.dl.name, o.dl.uri); };
  }
  const v = $("cd-verify"); v.hidden = !o.verify; if (o.verify) v.href = o.verify;
  cd.showModal();
}
$("cd-close").onclick = () => cd.close();
cd.addEventListener("click", (e) => { if (e.target === cd) cd.close(); });

// ---------- Certificates ----------
const CC = {
  course: ["Courses and credentials", "#1565c0"],
  event: ["Hackathons and events", "#e4572e"],
  work: ["Workshops and webinars", "#8a4fe0"],
  comm: ["Community", "#12a37f"]
};
let certFilter = "all";
function openCert([f, t, by, d, cat, verify, ext]) {
  const e = ext || "jpg", path = "certs/" + f + "." + e;
  const uri = S.files[path] || (window.IMG && IMG[path]);
  const o = { title: t, meta: by + (d ? ", " + d : ""), color: CC[cat][1], verify: verify || "" };
  if (e === "pdf") o.dl = { label: "Download PDF", name: f + ".pdf", uri, href: uri ? null : path };
  else {
    o.img = src(path);
    o.dl = uri ? { label: "Download image", name: f + ".jpg", uri } : { label: "Download PDF", name: f + ".pdf", href: "certs/" + f + ".pdf" };
  }
  view(o);
}
function renderCerts() {
  const g = $("cert-grid"); g.textContent = "";
  $("cert-count").textContent = S.certs.length;
  g.append(addTile("Add certificate", () => addCert()));
  S.certs.forEach((c, i) => {
    const [f, t, by, d, cat, , ext] = c;
    if (certFilter !== "all" && cat !== certFilter) return;
    const path = "certs/" + f + "." + (ext || "jpg");
    const pic = ext === "pdf" ? h("div", { className: "pdfbox", textContent: "📄" }) : h("img", { src: src(path), alt: "Certificate: " + t, loading: "lazy" });
    const card = h("button", { type: "button", className: "cc" }, pic, h("div", {}, h("b", { textContent: t }), h("small", { textContent: by + (d ? ", " + d : "") })));
    card.style.setProperty("--c", CC[cat][1]);
    card.onclick = () => openCert(c);
    g.append(h("div", { className: "cw" }, card, delBtn(() => { S.certs.splice(i, 1); save(); renderCerts(); })));
  });
}
chips($("cert-filters"), CC, (k) => { certFilter = k; renderCerts(); });

// ---------- Projects ----------
function bindDemo() {
  const d = $("demo"); if (!d) return;
  const b = $("demo-btn"), s = $("demo-status");
  b.onclick = () => {
    const on = d.dataset.state === "on";
    d.dataset.state = on ? "off" : "on";
    b.setAttribute("aria-pressed", String(!on));
    s.textContent = on ? "Room is empty. Lights and fan are off." : "PIR sensor detected someone. Lights and fan are on.";
    b.textContent = on ? "Someone enters the room" : "Everyone leaves the room";
  };
}
function renderProjects() {
  const g = $("proj-grid"); g.textContent = "";
  g.append(addTile("Add project", () => addProj()));
  S.projects.forEach((p, i) => {
    const a = h("article", { className: "proj" });
    a.style.setProperty("--c", p.c || "#1565c0"); a.style.setProperty("--c2", p.c2 || "#0a2540");
    const imgs = p.imgs || [];
    const shot = (n) => () => view({ img: src(imgs[n]), title: p.t, meta: "Screenshot " + (n + 1) + " of " + imgs.length, color: p.c });
    const th = h("button", { type: "button", className: "thumb" });
    if (imgs.length) { th.append(h("img", { src: src(imgs[0]), alt: p.t + " screenshot" })); th.onclick = shot(0); }
    else { th.textContent = p.emoji || "🚀"; th.disabled = true; }
    a.append(th);
    if (imgs.length > 1) {
      const row = h("div", { className: "thumbs" });
      imgs.slice(1).forEach((m, j) => { const im = h("img", { src: src(m), alt: p.t + " screenshot " + (j + 2) }); im.onclick = shot(j + 1); row.append(im); });
      a.append(row);
    }
    const b = h("div", { className: "proj-b" }, h("h3", { textContent: p.t }));
    if (p.note) b.append(h("p", { className: "note", textContent: p.note }));
    b.append(h("p", { textContent: p.d }));
    if ((p.feat || []).length) b.append(h("ul", { className: "feat" }, p.feat.map((x) => h("li", { textContent: x }))));
    if ((p.tags || []).length) b.append(h("div", { className: "tags" }, p.tags.map((x) => h("span", { textContent: x }))));
    if (p.demo) b.append($("demo-tpl").content.cloneNode(true));
    if (p.link) b.append(h("a", { className: "btn b", href: p.link, target: "_blank", rel: "noopener", textContent: "Open live project" }));
    a.append(b, delBtn(() => { S.projects.splice(i, 1); save(); renderProjects(); }));
    g.append(a);
  });
  bindDemo();
}

// ---------- Edit mode: forms ----------
function askForm(title, fields) {
  return new Promise((res) => {
    const d = $("form-dialog"), box = $("fd-fields"), ins = {};
    $("fd-title").textContent = title; box.textContent = "";
    fields.forEach((f) => {
      let i;
      if (f.type === "select") i = h("select", {}, f.opts.map(([v, t]) => h("option", { value: v, textContent: t })));
      else if (f.type === "area") i = h("textarea", { rows: 3 });
      else i = h("input", { type: f.type || "text" });
      if (f.value) i.value = f.value;
      if (f.accept) i.accept = f.accept;
      if (f.multiple) i.multiple = true;
      ins[f.k] = i;
      box.append(h("label", {}, f.label, i));
    });
    const done = (v) => { d.close(); res(v); };
    $("fd-ok").onclick = () => {
      for (const f of fields) {
        if (f.req && !(f.type === "file" ? ins[f.k].files.length : ins[f.k].value.trim())) { toast("Please fill: " + f.label); return; }
      }
      const v = {};
      fields.forEach((f) => { v[f.k] = f.type === "file" ? [...ins[f.k].files] : ins[f.k].value.trim(); });
      done(v);
    };
    $("fd-cancel").onclick = () => done(null);
    d.showModal();
  });
}
function readFile(file, max) {
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onerror = no;
    r.onload = () => {
      if (file.type === "application/pdf") return ok({ uri: r.result, ext: "pdf" });
      const im = new Image();
      im.onerror = no;
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = h("canvas", { width: Math.round(im.width * k), height: Math.round(im.height * k) });
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        ok({ uri: c.toDataURL("image/jpeg", 0.82), ext: "jpg" });
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
const httpsOnly = (u) => (u && u.startsWith("https://") ? u : "");

$("add-skill").onclick = async () => {
  const v = await askForm("Add a skill", [
    { k: "name", label: "Skill name", req: 1 },
    { k: "cat", label: "Category", type: "select", opts: Object.entries(CATS).map(([k, c]) => [k, c.label]) },
    { k: "level", label: "Level (for example Basics)", req: 1 },
    { k: "what", label: "What it is", type: "area", req: 1 },
    { k: "use", label: "Where I use it", type: "area", req: 1 }
  ]);
  if (!v) return;
  S.skills.push({ name: v.name, cat: v.cat, level: v.level, what: v.what, use: v.use });
  save(); renderSkills();
};
const addCert = async () => {
  const v = await askForm("Add a certificate", [
    { k: "t", label: "Title", req: 1 },
    { k: "by", label: "Issued by", req: 1 },
    { k: "d", label: "Date (for example Dec 2026)" },
    { k: "cat", label: "Category", type: "select", opts: Object.entries(CC).map(([k, c]) => [k, c[0]]) },
    { k: "v", label: "Verify link (optional, starts with https://)" },
    { k: "f", label: "Certificate image or PDF", type: "file", accept: "image/*,application/pdf", req: 1 }
  ]);
  if (!v) return;
  try {
    const r = await readFile(v.f[0], 1000), id = "u" + Date.now();
    S.files["certs/" + id + "." + r.ext] = r.uri;
    S.certs.unshift([id, v.t, v.by, v.d, v.cat, httpsOnly(v.v), r.ext]);
    save(); certFilter = "all"; renderCerts(); setOwner(true); toast("Added. Use Export files for GitHub (bottom bar) to put it on your website.");
  } catch (e) { toast("Could not read that file."); }
};
$("add-cert").onclick = addCert;
const addProj = async () => {
  const v = await askForm("Add a project", [
    { k: "t", label: "Project name", req: 1 },
    { k: "d", label: "Short description", type: "area", req: 1 },
    { k: "feat", label: "Features (one per line)", type: "area" },
    { k: "tags", label: "Tags (separated by commas)" },
    { k: "link", label: "Live link (starts with https://)" },
    { k: "imgs", label: "Screenshots (images)", type: "file", accept: "image/*", multiple: true }
  ]);
  if (!v) return;
  try {
    const id = "p" + Date.now(), imgs = [];
    for (const [n, f] of v.imgs.entries()) {
      const r = await readFile(f, 1100), path = "projects/" + id + "-" + (n + 1) + ".jpg";
      S.files[path] = r.uri; imgs.push(path);
    }
    S.projects.push({ id, t: v.t, d: v.d, tags: v.tags.split(",").map((x) => x.trim()).filter(Boolean), link: httpsOnly(v.link), imgs, feat: v.feat.split("\n").map((x) => x.trim()).filter(Boolean), note: "", c: "#1565c0", c2: "#0a2540", emoji: "🚀" });
    save(); renderProjects(); setOwner(true); toast("Added. Use Export files for GitHub (bottom bar) to put it on your website.");
  } catch (e) { toast("Could not read an image."); }
};
$("add-proj").onclick = addProj;
document.querySelectorAll(".js-photo").forEach((b) => { b.onclick = () => $("photo-in").click(); });
$("photo-in").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try { S.files["photo.jpg"] = (await readFile(f, 700)).uri; save(); renderPhoto(); } catch (x) { toast("Could not read that image."); }
  e.target.value = "";
};

// ---------- Edit bar ----------
function loadJSZip() {
  return window.JSZip ? Promise.resolve() : new Promise((ok, no) => {
    document.head.append(h("script", { src: "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js", onload: ok, onerror: no }));
  });
}
$("ex-export").onclick = async () => {
  try {
    await loadJSZip();
    const z = new JSZip();
    z.file("data.js", "window.SITE_DEFAULT = " + JSON.stringify({ rev: (DEF.rev || 1) + 1, social: S.social, skills: S.skills, certs: S.certs, projects: S.projects }, null, 1) + ";\n");
    Object.entries(S.files).forEach(([p, u]) => z.file(p, u.split(",")[1], { base64: true }));
    await saveFile("portfolio-update.zip", await z.generateAsync({ type: "blob" }));
    toast("Saved. Extract it and upload everything into your GitHub repo, replacing data.js.");
  } catch (e) { toast("Could not make the zip. Check your internet and try again."); }
};
let resetArmed = false;
$("ex-reset").onclick = () => {
  if (!resetArmed) { resetArmed = true; $("ex-reset").textContent = "Click again to reset"; setTimeout(() => { resetArmed = false; $("ex-reset").textContent = "Reset my edits"; }, 3000); return; }
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  S = fresh();
  renderAll(); toast("Back to the published version.");
};
$("ex-done").onclick = () => setOwner(false);


// ---------- Private documents vault (encrypted, this browser only) ----------
const DOC_SLOTS = [["Aadhaar card", "🪪", "#1565c0"], ["PAN card", "💳", "#f2a900"], ["Voter ID", "🗳️", "#d99a00"], ["Driving licence", "🚗", "#12a37f"], ["APAAR ID", "🎓", "#8a4fe0"], ["10th marksheet", "📘", "#e4457a"], ["11th marksheet", "📙", "#f2781f"], ["12th marksheet", "📗", "#2f6fed"]];
let vkey = null, docs = [];
const PEOPLE0 = ["Me", "Parents", "Sibling"];
let people = [...PEOPLE0], who = "Me";
const enc = new TextEncoder(), dec = new TextDecoder();
const idb = () => new Promise((ok, no) => {
  const r = indexedDB.open("portfolio-vault", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("kv");
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const kv = async (mode, fn) => {
  const db = await idb();
  return new Promise((ok, no) => { const t = db.transaction("kv", mode); const r = fn(t.objectStore("kv")); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); });
};
const kvGet = (k) => kv("readonly", (s) => s.get(k));
const kvSet = (k, v) => kv("readwrite", (s) => s.put(v, k));
const kvDel = (k) => kv("readwrite", (s) => s.delete(k));
const kvKeys = () => kv("readonly", (s) => s.getAllKeys());
async function pinKey(pin, salt) {
  const km = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 200000, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv, data: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(obj))) };
}
async function unseal(key, rec) { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: rec.iv }, key, rec.data))); }

function lockVault() { vkey = null; docs = []; people = [...PEOPLE0]; who = "Me"; $("doc-grid").textContent = ""; $("vault-main").hidden = true; $("vault-lock").hidden = false; }
async function prepareLock() {
  if (vkey) return;
  lockVault();
  try {
    if (!(window.crypto && crypto.subtle && window.indexedDB)) throw new Error("no storage");
    const meta = await kvGet("meta");
    $("vl-title").textContent = meta ? "Enter your PIN" : "Create your PIN";
    $("vl-hint").textContent = meta ? "Your documents are locked." : "Choose a PIN you will remember. It locks everything you save here. There is no way to recover it.";
    $("vl-pin2").hidden = !!meta; $("vl-go").textContent = meta ? "Unlock" : "Create vault";
  } catch (e) { toast("Private storage is not available in this browser."); }
}
$("vl-go").onclick = async () => {
  const pin = $("vl-pin").value;
  if (pin.length < 6) { toast("The PIN needs at least 6 characters."); return; }
  try {
    const meta = await kvGet("meta");
    if (!meta) {
      if (pin !== $("vl-pin2").value) { toast("The two PINs do not match."); return; }
      const salt = crypto.getRandomValues(new Uint8Array(16)), key = await pinKey(pin, salt);
      await kvSet("meta", { salt, check: await seal(key, "ok") });
      vkey = key; docs = [];
    } else {
      const key = await pinKey(pin, meta.salt);
      try { await unseal(key, meta.check); } catch (e) { toast("Wrong PIN."); return; }
      vkey = key; docs = [];
      for (const k of await kvKeys()) if (String(k).startsWith("d:")) { const d = await unseal(vkey, await kvGet(k)); d.id = k; docs.push(d); }
      const pr = await kvGet("people"); if (pr) people = await unseal(vkey, pr);
    }
    $("vl-pin").value = ""; $("vl-pin2").value = "";
    $("vault-lock").hidden = true; $("vault-main").hidden = false; renderWho(); renderDocs();
  } catch (e) { toast("Something went wrong. Please try again."); }
};
let vReset = false;
$("vl-reset").onclick = async () => {
  if (!vReset) { vReset = true; $("vl-reset").textContent = "Click again to erase everything in the vault"; setTimeout(() => { vReset = false; $("vl-reset").textContent = "Forgot PIN? Erase the vault and start again"; }, 3500); return; }
  try { for (const k of await kvKeys()) await kvDel(k); toast("Vault erased. Create a new PIN."); prepareLock(); } catch (e) { toast("Could not erase the vault."); }
};
$("vl-lock").onclick = () => prepareLock().then(lockVault).then(prepareLock);

const mini = (t, fn) => h("button", { type: "button", className: "mini", textContent: t, onclick: fn });
function pickFiles() {
  return new Promise((res) => {
    const i = h("input", { type: "file", accept: "image/*,application/pdf", multiple: true });
    i.style.display = "none"; document.body.append(i);
    i.onchange = () => { res([...i.files]); i.remove(); };
    i.click();
  });
}
async function addDoc(label) {
  const files = await pickFiles();
  for (const f of files) {
    if (f.size > 8 * 1024 * 1024) { toast(f.name + " is bigger than 8 MB, skipped."); continue; }
    try {
      const uri = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
      const d = { owner: who, slot: label, name: f.name, type: f.type, size: f.size, uri }, id = "d:" + Date.now() + Math.random().toString(36).slice(2, 6);
      await kvSet(id, await seal(vkey, d)); d.id = id; docs.push(d);
    } catch (e) { toast("Could not save " + f.name); }
  }
  renderDocs();
}
function renderWho() {
  const t = $("who-tabs"); t.textContent = "";
  people.forEach((p) => {
    const b = h("button", { type: "button", textContent: p });
    b.setAttribute("aria-pressed", String(p === who));
    b.onclick = () => { who = p; renderWho(); renderDocs(); };
    t.append(b);
  });
  t.append(h("button", { type: "button", textContent: "+ Add person", onclick: async () => {
    const v = await askForm("Add a person", [{ k: "n", label: "Name or relation (for example Mother)", req: 1 }]);
    if (!v || people.includes(v.n)) return;
    people.push(v.n); who = v.n;
    try { await kvSet("people", await seal(vkey, people)); } catch (e) { toast("Could not save the new person."); }
    renderWho(); renderDocs();
  } }));
}
function renderDocs() {
  const g = $("doc-grid"); g.textContent = "";
  const own = docs.filter((d) => (d.owner || "Me") === who);
  const extra = [...new Set(own.map((d) => d.slot).filter((s) => !DOC_SLOTS.some((x) => x[0] === s)))];
  [...DOC_SLOTS.map((s) => s[0]), ...extra].forEach((label) => {
    const def = DOC_SLOTS.find((s) => s[0] === label) || [label, "📄", "#566274"];
    const card = h("div", { className: "dcard" }, h("h3", { textContent: def[1] + " " + label }));
    card.style.setProperty("--c", def[2]);
    const mine = own.filter((d) => d.slot === label);
    if (!mine.length) card.append(h("p", { className: "hint", textContent: "No file added yet." }));
    mine.forEach((d) => {
      const del = mini("Delete", async () => {
        if (del.textContent === "Delete") { del.textContent = "Sure?"; setTimeout(() => { del.textContent = "Delete"; }, 2500); return; }
        await kvDel(d.id); docs = docs.filter((x) => x !== d); renderDocs();
      });
      card.append(h("div", { className: "drow" }, h("span", { textContent: d.name + " (" + Math.max(1, Math.round(d.size / 1024)) + " KB)" }),
        mini("View", () => view({ img: d.type.startsWith("image/") ? d.uri : "", title: label, meta: d.name, color: def[2], dl: { label: "Download", name: d.name, uri: d.uri } })),
        mini("Download", () => saveFile(d.name, d.uri)), del));
    });
    card.append(h("button", { type: "button", className: "btn b", textContent: "+ Add file", onclick: () => addDoc(label) }));
    g.append(card);
  });
}
$("doc-other").onclick = async () => {
  const v = await askForm("Add another document", [{ k: "n", label: "Document name (for example Passport)", req: 1 }]);
  if (v) addDoc(v.n);
};

// ---------- Resume, footer, share ----------
document.querySelectorAll("[data-resume]").forEach((a) =>
  a.addEventListener("click", (e) => {
    const u = S.files[RES] || window.RESUME;
    if (u) { e.preventDefault(); saveFile(RES, u); }
  })
);
$("change-resume").onclick = () => $("resume-in").click();
$("resume-in").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (f.type !== "application/pdf") { toast("Please choose a PDF file."); e.target.value = ""; return; }
  try { S.files[RES] = (await readFile(f, 0)).uri; save(); toast("Resume changed. Export your files to publish it."); } catch (x) { toast("Could not read that file."); }
  e.target.value = "";
};

// ---------- Social links ----------
const SOC = [["linkedin", "LinkedIn"], ["instagram", "Instagram"], ["github", "GitHub"]];
function renderSocial() {
  const b = $("social"); b.textContent = "";
  SOC.forEach(([k, l]) => { if (S.social[k]) b.append(h("a", { className: "btn y", href: S.social[k], target: "_blank", rel: "noopener", textContent: l })); });
}
$("edit-social").onclick = async () => {
  const v = await askForm("Social links (leave empty to hide)", SOC.map(([k, l]) => ({ k, label: l + " link (starts with https://)", value: S.social[k] })));
  if (!v) return;
  if (SOC.some(([k]) => v[k] && !v[k].startsWith("https://"))) { toast("Links must start with https://"); return; }
  SOC.forEach(([k]) => { S.social[k] = v[k]; });
  save(); renderSocial();
};
$("edit-toggle").onclick = () => setOwner(true);
$("year").textContent = new Date().getFullYear();
$("wa-share").href = "https://wa.me/?text=" + encodeURIComponent("Have a look at my portfolio: " + (window.SHARE_URL || location.href));

// ---------- 3D hero: dots gather into the name and photo, then it tilts in 3D ----------
(function hero3d() {
  const el = $("hero3d"), st = $("stage"), cv = $("dust");
  if (!el) return;
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = cv.getContext && cv.getContext("2d");
  let tx = 0, ty = 0, cx = 0, cy = 0, active = false, W = 0, H = 0, D = 1, P = [], TP = [], phase = "wait", t0 = 0;
  const ready = () => { el.classList.add("ready"); if (phase !== "done") phase = "done"; };
  if (reduce || !ctx) ready(); else { el.classList.add("intro"); setTimeout(ready, 9000); }

  el.addEventListener("pointermove", (e) => {
    if (!el.classList.contains("ready")) return;
    const r = el.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; active = true;
  });
  el.addEventListener("pointerleave", () => { active = false; });

  function size() {
    const r = cv.getBoundingClientRect();
    D = Math.min(2, window.devicePixelRatio || 1);
    W = cv.width = Math.max(1, Math.round(r.width * D)); H = cv.height = Math.max(1, Math.round(r.height * D));
    P = Array.from({ length: Math.round((W * H) / 26000) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.6 + 0.4) * D, v: (Math.random() * 0.25 + 0.05) * D, a: Math.random() * 0.5 + 0.15, p: Math.random() * 6 }));
  }
  function grab(c, rect, hr, step, color, fadeY, out) {
    const cw = c.width, chh = c.height, d = c.getContext("2d").getImageData(0, 0, cw, chh).data;
    for (let y = 0; y < chh; y += step) for (let x = 0; x < cw; x += step) {
      const i = (y * cw + x) * 4;
      if (d[i + 3] < 140) continue;
      if (fadeY && y > fadeY * chh && Math.random() < (y / chh - fadeY) / (1 - fadeY)) continue;
      out.push({ tx: (rect.left - hr.left + x) * D, ty: (rect.top - hr.top + y) * D, c: color || "rgb(" + d[i] + "," + d[i + 1] + "," + d[i + 2] + ")" });
    }
  }
  async function build() {
    phase = "build";
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const img = el.querySelector(".l-person");
      try { if (img.decode) await img.decode(); } catch (e) { /* ignore */ }
      size();
      const hr = el.getBoundingClientRect(), T = [];
      const nm = el.querySelector(".l-name span"), nr = nm.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(nm).fontSize) * (nr.width / (nm.offsetWidth || 1));
      const oc = h("canvas", { width: Math.ceil(nr.width), height: Math.ceil(nr.height) }), o = oc.getContext("2d");
      o.font = '800 ' + fs + 'px "Bricolage Grotesque", "Segoe UI", sans-serif';
      o.textAlign = "center"; o.textBaseline = "middle"; o.fillStyle = "#fff";
      if ("letterSpacing" in o) o.letterSpacing = -0.02 * fs + "px";
      o.fillText(nm.textContent.toUpperCase(), oc.width / 2, oc.height / 2);
      grab(oc, nr, hr, 3, "#dbe7ff", 0, T);
      const nText = T.length;
      try {
        const ir = img.getBoundingClientRect(), ratio = img.naturalWidth / (img.naturalHeight || 1);
        let dw = ir.width, dh = ir.height, dx = 0, dy = 0;
        if (dw / dh > ratio) { dw = dh * ratio; dx = (ir.width - dw) / 2; } else { dh = dw / ratio; dy = (ir.height - dh) / 2; }
        const pc = h("canvas", { width: Math.ceil(ir.width), height: Math.ceil(ir.height) });
        pc.getContext("2d").drawImage(img, dx, dy, dw, dh);
        const goal = window.innerWidth < 700 ? 3000 : 5200, step = Math.max(3, Math.round(Math.sqrt((ir.width * ir.height * 0.55) / goal)));
        grab(pc, ir, hr, step, null, 0.8, T);
        T.slice(nText).forEach((q) => { q.r = step * D * 0.8; });
      } catch (e) { /* the photo could not be read (for example opened from a file), the name still gathers */ }
      T.forEach((q, i) => {
        q.r = q.r || 1.7 * D;
        q.sx = Math.random() * W; q.sy = H * (0.3 + Math.random() * 0.9);
        q.d = Math.random() * 0.9; q.u = 1.9 + Math.random() * 0.8; q.p = Math.random() * 6;
      });
      TP = T; t0 = performance.now(); phase = "gather";
    } catch (e) { ready(); }
  }
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  function frame(t) {
    if (el.offsetParent && ctx) {
      if (phase === "wait") build();
      if (W < 2) size();
      if (phase === "done" || phase === "gather") {
        if (phase === "done") {
          if (!active) { tx = Math.sin(t / 1700) * 0.55; ty = Math.cos(t / 2300) * 0.25; }
          cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
          st.style.setProperty("--ry", cx * 14 + "deg"); st.style.setProperty("--rx", -cy * 9 + "deg");
          st.style.setProperty("--px", cx.toFixed(3)); st.style.setProperty("--py", cy.toFixed(3));
        }
        ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#cfe0ff";
        P.forEach((q) => {
          q.y -= q.v; q.x += Math.sin(t / 2000 + q.p) * 0.3;
          if (q.y < -5) { q.y = H + 5; q.x = Math.random() * W; }
          ctx.globalAlpha = q.a * (0.6 + 0.4 * Math.sin(t / 900 + q.p));
          ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.fill();
        });
        if (phase === "gather") {
          const s = (t - t0) / 1000, fade = s < 3.3 ? 1 : Math.max(0, 1 - (s - 3.3) / 1.1);
          if (s > 3.3 && !el.classList.contains("ready")) el.classList.add("ready");
          TP.forEach((q) => {
            const k = ease(Math.min(1, Math.max(0, (s - q.d) / q.u))), sw = (1 - k) * 22 * D;
            ctx.globalAlpha = fade * (0.3 + 0.7 * k); ctx.fillStyle = q.c;
            ctx.beginPath(); ctx.arc(q.sx + (q.tx - q.sx) * k + Math.sin(s * 3 + q.p) * sw, q.sy + (q.ty - q.sy) * k + Math.cos(s * 2.4 + q.p) * sw, q.r * 0.55, 0, 6.283); ctx.fill();
          });
          if (fade <= 0) { TP = []; phase = "done"; }
        }
      }
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  size(); window.addEventListener("resize", size);
  requestAnimationFrame(frame);
})();

// ---------- Portfolio assistant ----------
const askLog = $("ask-log"), askBox = $("ask-box");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PK = { examprep: ["examprep", "exam prep", "exam hub", "prep hub"], ner: ["ner", "logistics", "accessibility", "north east", "northeast", "sih26002", "connect ai"], agro: ["agro", "borewell", "farm", "irrigation", "motor"], classroom: ["classroom", "power saver"] };
const ALIAS = { "c language": "C Programming", "c programming": "C Programming", js: "JavaScript", "vs code": "VS Code", vscode: "VS Code", ir: "IR Sensors", pir: "PIR Sensors", relay: "Relay Modules", esp: "ESP32" };
const STOP = new Set(["certificate", "certificates", "certification", "certifications", "show", "tell", "have", "does", "what", "which", "list", "his", "her", "any", "about", "with", "did", "you", "the", "and", "for", "are", "got", "has", "many", "how", "name", "names", "your", "can", "give", "him", "dharaneedharan", "badge", "badges"]);

function askReply(q) {
  const t = " " + q.toLowerCase().replace(/[^a-z0-9+#. ]/g, " ").replace(/\s+/g, " ") + " ";
  const has = (...ws) => ws.some((w) => (w.length > 4 ? t.includes(w) : t.includes(" " + w + " ")));
  const L = {
    projects: ["Open Projects", "#projects"], certs: ["Open Certificates", "#certificates"], about: ["Open About", "#about"], contact: ["Contact section", "#contact"], resume: ["Download resume", "resume"]
  };
  const list = (a) => a.join(", ");
  const prFind = () => S.projects.find((p) => (PK[p.id] || p.t.toLowerCase().split(/\W+/).filter((w) => w.length > 3)).some((k) => t.includes(k.includes(" ") || k.length > 4 ? k : " " + k + " ")));

  if (has("aadhaar", "aadhar", "pan card", "voter", "licence", "license", "marksheet", "apaar", "digilocker", "password", "pin"))
    return { t: "The Documents page is a private vault that is stored only in the owner’s own browser. I can’t see or share anything in it." };
  if (has("hi", "hello", "hey", "hii", "vanakkam", "good morning", "good evening", "good afternoon"))
    return { t: "Hi! I’m the portfolio assistant. Ask me about Dharaneedharan’s projects, skills, certificates, hackathons, resume or how to contact him.", l: [L.projects, L.certs] };
  if (has("thanks", "thank", "nandri", "thx")) return { t: "You’re welcome! Ask me anything else about the portfolio." };
  if (has("bye", "goodbye")) return { t: "Bye! Thanks for visiting the portfolio." };
  if (has("help", "what can you do", "options")) return { t: "I can answer questions about the projects, skills, certificates, hackathons, NCC, education, resume and contact details on this site." };

  const certWords = has("certificate", "certification", "badge", "course", "workshop", "webinar", "award");
  const tokens = t.split(" ").filter((w) => w.length >= 3 && !STOP.has(w));
  if (has("hackathon", "smart india", "sih", "fusion", "srishti")) {
    const ev = S.certs.filter((c) => c[4] === "event");
    return { t: "Hackathons and events: " + list(ev.map((c) => c[1])) + ". At the Smart India Hackathon 2026 internal round he presented NER-Connect AI, a smart logistics and accessibility platform.", l: [L.certs, L.projects] };
  }
  if (certWords || !(has("project", "skill") || prFind())) {
    const hits = S.certs.map((c) => {
      const txt = (c[1] + " " + c[2] + " " + c[3] + " " + CC[c[4]][0]).toLowerCase();
      return [c, tokens.filter((w) => (w.length > 3 ? txt.includes(w) : new RegExp("(^|[^a-z0-9])" + esc(w) + "($|[^a-z0-9])").test(txt))).length];
    }).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
    if (hits.length && hits.length < S.certs.length && (certWords || hits.length <= 6)) {
      const top = hits.slice(0, 6).map((x) => x[0]);
      return { t: "Yes. Matching certificates: " + list(top.map((c) => c[1] + " (" + c[2] + ")")) + ".", l: [L.certs] };
    }
  }
  if (certWords) {
    const counts = Object.entries(CC).map(([k, v]) => S.certs.filter((c) => c[4] === k).length + " " + v[0].toLowerCase());
    return { t: "There are " + S.certs.length + " certificates: " + list(counts) + ". Highlights include " + list(S.certs.slice(0, 4).map((c) => c[1] + " (" + c[2] + ")")) + ".", l: [L.certs] };
  }

  const pr = prFind();
  if (pr) {
    const l = [];
    if (pr.link) l.push(["Open live project", pr.link]);
    l.push(L.projects);
    return { t: pr.t + ": " + pr.d + (pr.feat && pr.feat.length ? " Features: " + list(pr.feat.slice(0, 4)) + "." : "") + (pr.note ? " Note: " + pr.note : ""), l };
  }
  const sk = (() => {
    for (const [a, n] of Object.entries(ALIAS)) if (t.includes(" " + a + " ")) { const s = S.skills.find((x) => x.name === n); if (s) return s; }
    return S.skills.find((s) => t.includes(" " + s.name.toLowerCase() + " "));
  })();
  if (sk) return { t: sk.name + " (" + sk.level + "): " + sk.what + " " + sk.use, l: [L.about] };

  if (has("project", "built", "build", "made", "work")) return { t: "Projects: " + list(S.projects.map((p) => p.t)) + ". Ask about any of them for features and live links.", l: [L.projects] };
  if (has("skill", "technolog", "tools", "tech stack", "programming", "know")) {
    const g = Object.values(CATS).map((c) => c.label + ": " + list(S.skills.filter((s) => (CATS[s.cat] || {}).label === c.label).map((s) => s.name))).filter((x) => !x.endsWith(": "));
    return { t: g.join(". ") + ".", l: [L.about] };
  }
  if (has("resume", "cv", "biodata")) return { t: "You can download the one-page resume as a PDF.", l: [L.resume] };
  if (has("contact", "email", "mail", "phone", "number", "call", "reach", "hire", "whatsapp")) {
    const so = Object.entries(S.social).filter((x) => x[1]).map((x) => x[0]);
    return { t: "Email: dharaneed398@gmail.com. Phone: +91 70100 56869. Based in Coimbatore, Tamil Nadu. Also on " + list(so) + ".", l: [L.contact] };
  }
  if (has("linkedin", "instagram", "insta", "github", "social")) {
    const l = Object.entries(S.social).filter((x) => x[1]).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), v]);
    return { t: "Here are the social profiles.", l };
  }
  if (has("ncc", "navy", "cadet")) return { t: "Dharaneedharan was selected for the NCC Navy Wing and takes part in its training and activities. It builds discipline, teamwork and leadership." };
  if (has("college", "education", "study", "studying", "kpr", "university", "degree")) return { t: "He is a first-year undergraduate in Artificial Intelligence and Data Science at KPR Institute of Engineering and Technology, Coimbatore.", l: [L.about] };
  if (has("goal", "career", "future", "aim", "dream", "data scientist", "ambition")) return { t: "His goal is to become a Data Scientist, with interests in AI, Machine Learning, IoT and full stack development." };
  if (has("where", "location", "live", "city", "trichy", "coimbatore", "from")) return { t: "He is from Trichy, Tamil Nadu, and studies in Coimbatore." };
  if (has("language", "tamil", "english", "speak")) return { t: "He speaks Tamil and English." };
  if (has("who", "about", "yourself", "introduce", "name")) return { t: "Dharaneedharan A is a first-year AI & Data Science undergraduate at KPRIET, Coimbatore, from Trichy. He builds IoT, AI and web projects, is in the NCC Navy Wing, and wants to become a Data Scientist.", l: [L.about, L.projects] };
  return { t: "I’m not sure about that one. I can answer about projects, skills, certificates, hackathons, NCC, education, resume and contact details.", l: [L.contact] };
}
function askAdd(who, text, links) {
  const m = h("div", { className: "msg " + who }, h("span", { textContent: text }));
  if (links && links.length) {
    const r = h("div", { className: "msg-links" });
    links.forEach(([lab, href]) => {
      if (href === "resume") r.append(h("button", { type: "button", className: "mini", textContent: lab, onclick: () => document.querySelector("[data-resume]").click() }));
      else if (href.startsWith("#")) r.append(h("a", { className: "mini", href, textContent: lab }));
      else r.append(h("a", { className: "mini", href, target: "_blank", rel: "noopener", textContent: lab }));
    });
    m.append(r);
  }
  askLog.append(m); askLog.scrollTop = askLog.scrollHeight;
}
function askSend(q) {
  q = (q || "").trim(); if (!q) return;
  askAdd("u", q); $("ask-q").value = "";
  const r = askReply(q);
  setTimeout(() => askAdd("a", r.t, r.l), 350);
}
function askOpen(on) {
  askBox.hidden = !on; $("ask-fab").hidden = on;
  if (on) { if (!askLog.children.length) askAdd("a", "Hi! I’m the portfolio assistant. Ask me about the projects, skills, certificates, resume or contact details.", [["Projects", "#projects"], ["Certificates", "#certificates"]]); $("ask-q").focus(); }
}
$("ask-fab").onclick = () => askOpen(true);
$("ask-x").onclick = () => askOpen(false);
$("hero-ask").onclick = () => askOpen(true);
$("ask-go").onclick = () => askSend($("ask-q").value);
$("ask-q").addEventListener("keydown", (e) => { if (e.key === "Enter") askSend($("ask-q").value); });
[["Projects", "What projects has he built?"], ["Skills", "What are his skills?"], ["Certificates", "Which certificates does he have?"], ["Hackathons", "Which hackathons did he join?"], ["Resume", "Where is the resume?"], ["Contact", "How can I contact him?"]].forEach(([l, q]) =>
  $("ask-chips").append(h("button", { type: "button", className: "mini", textContent: l, onclick: () => askSend(q) })));

function renderAll() { renderSocial(); renderPhoto(); renderSkills(); renderCerts(); renderProjects(); }
renderAll();
try { if (localStorage.getItem("portfolio-owner") === "1") setOwner(true); } catch (e) { /* ignore */ }
route();
