(function() {
 var G = window.GATE, LS = G.ls || "mathSelGateKey", te = new TextDecoder;
 var b64 = function(s) {
  return Uint8Array.from(atob(s), function(c) {
   return c.charCodeAt(0);
  });
 };
 var toB64 = function(u) {
  var s = "";
  u = new Uint8Array(u);
  for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
 };
 function store(k, v) {
  try {
   if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch (e) {}
 }
 function load(k) {
  try {
   return localStorage.getItem(k);
  } catch (e) {
   return null;
  }
 }
 var mem = null;
 function importKey(raw) {
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, [ "decrypt" ]);
 }
 async function derive(pw) {
  var base = await crypto.subtle.importKey("raw", (new TextEncoder).encode(pw), "PBKDF2", false, [ "deriveBits" ]);
  return crypto.subtle.deriveBits({
   name: "PBKDF2",
   salt: b64(G.salt),
   iterations: G.iter,
   hash: "SHA-256"
  }, base, 256);
 }
 async function getBlob(url) {
  var r = await fetch(url, {
   cache: "no-cache"
  });
  if (!r.ok) throw new Error("fetch");
  return new Uint8Array(await r.arrayBuffer());
 }
 async function decrypt(key, u8) {
  return crypto.subtle.decrypt({
   name: "AES-GCM",
   iv: u8.slice(0, 12)
  }, key, u8.slice(12));
 }
 async function currentKey() {
  var s = mem || load(LS);
  return s ? importKey(b64(s)) : null;
 }
 var GA = "G-F3LVW2NMM5";
 function withGA(h) {
  var t = '<script async src="https://www.googletagmanager.com/gtag/js?id=' + GA + '"><\/script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","' + GA + '");<\/script>';
  var m = /<head[^>]*>/i.exec(h);
  return m ? h.slice(0, m.index + m[0].length) + t + h.slice(m.index + m[0].length) : t + h;
 }
 function show(html) {
  document.open();
  document.write(withGA(html));
  document.close();
 }
 async function open(key) {
  return te.decode(await decrypt(key, await getBlob(G.blob)));
 }
 (async function start() {
  var f = document.getElementById("gf"), p = document.getElementById("gp"), m = document.getElementById("gm");
  function ask() {
   var l = document.getElementById("gl");
   if (l) l.remove();
   f.style.display = "";
   p.focus();
  }
  if (!window.crypto || !crypto.subtle) {
   ask();
   m.textContent = "這個瀏覽器無法開啟，請改用 Chrome、Safari 或 Edge 的最新版本。";
   return;
  }
  var saved = await currentKey().catch(function() {
   return null;
  });
  if (saved) {
   try {
    show(await open(saved));
    return;
   } catch (x) {
    store(LS, null);
    mem = null;
   }
  }
  ask();
  f.addEventListener("submit", async function(e) {
   e.preventDefault();
   if (!p.value) return;
   m.textContent = "";
   var bt = f.querySelector("button");
   bt.disabled = true;
   bt.textContent = "確認中…";
   try {
    var raw = await derive(p.value.trim()), key = await importKey(raw), html = await open(key);
    var s = toB64(raw);
    store(LS, s);
    mem = s;
    show(html);
   } catch (x) {
    m.textContent = "密碼不對，請再試一次。";
    bt.disabled = false;
    bt.textContent = "進入";
    p.select();
   }
  });
 })();
})();
