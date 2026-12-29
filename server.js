
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data.json");

const defaults = {
  title: "GALATAMA AZKA",
  duration: 3600,
  remaining: 3600,
  running: false,
  players: [],
  events: [],
  settings: { Forgotten: 10, Secret: 2, Mythic: 1, Mutasi: 1, Shiny: 1, Big: 1, secretNames: [], forgottenNames: [] },
  seen: []
};
let state = structuredClone(defaults);
try {
  if (fs.existsSync(DATA_FILE)) state = { ...state, ...JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) };
} catch (e) { console.error("Gagal membaca data.json:", e.message); }

function save() {
  try { fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2)); }
  catch (e) { console.error("Gagal menyimpan data:", e.message); }
}
function publicState() {
  return { ...state, seen: undefined };
}
function broadcast() { io.emit("state", publicState()); }
function addEvent(text, type="info") {
  state.events.unshift({ id: Date.now() + Math.random(), text, type, at: new Date().toISOString() });
  state.events = state.events.slice(0, 100);
}
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/api/state", (req,res) => res.json(publicState()));

app.post("/api/player", (req,res) => {
  const { username, displayName, avatar="" } = req.body || {};
  if (!username || !displayName) return res.status(400).json({error:"Username dan display name wajib diisi."});
  const clean = String(username).trim().replace(/^@/,"");
  if (state.players.some(p => p.username.toLowerCase() === clean.toLowerCase()))
    return res.status(409).json({error:"Username itu sudah terdaftar."});
  const p = { id: clean.toLowerCase(), username: clean, displayName: String(displayName).trim(), points:0, catches:0, secret:0, forgotten:0, avatar:String(avatar||""), joinedAt:Date.now() };
  state.players.push(p); addEvent(`${p.displayName} (@${p.username}) masuk ke galatama.`, "join"); save(); broadcast(); res.json(p);
});
app.delete("/api/player/:id", (req,res) => {
  state.players = state.players.filter(p => p.id !== req.params.id);
  save(); broadcast(); res.json({ok:true});
});
app.post("/api/score", (req,res) => {
  const { id, points=1, label="Poin manual" } = req.body || {};
  const p = state.players.find(x => x.id === id);
  if (!p) return res.status(404).json({error:"Peserta tidak ditemukan."});
  const n = Math.max(0, Math.min(1000, Number(points)||0));
  p.points += n; p.catches += 1;
  addEvent(`${p.displayName} (@${p.username}) +${n} poin — ${label}`, "score");
  save(); broadcast(); res.json(p);
});
app.post("/api/event", (req,res) => {
  const { username, displayName, fish, rarity, points, fingerprint } = req.body || {};
  if (fingerprint && state.seen.includes(fingerprint)) return res.json({duplicate:true});
  const key = String(username||"").trim().replace(/^@/,"").toLowerCase();
  const p = state.players.find(x => x.username.toLowerCase() === key || x.displayName.toLowerCase() === String(displayName||username||"").trim().toLowerCase());
  if (!p) return res.status(404).json({error:"Chat terbaca, tetapi nama belum cocok dengan peserta."});
  const n = Math.max(0, Number(points)||0);
  p.points += n; p.catches += 1;
  if (String(rarity).toLowerCase() === "secret") p.secret += 1;
  if (String(rarity).toLowerCase() === "forgotten") p.forgotten += 1;
  if (fingerprint) { state.seen.push(fingerprint); state.seen = state.seen.slice(-500); }
  addEvent(`${p.displayName} (@${p.username}) mendapat ${fish||"ikan"} [${rarity||"Catch"}] +${n} poin`, "catch");
  save(); broadcast(); res.json({ok:true, player:p});
});
app.post("/api/timer", (req,res) => {
  const { action, seconds } = req.body || {};
  if (action === "set") { state.duration = Math.max(0, Number(seconds)||0); state.remaining = state.duration; state.running = false; }
  if (action === "start") state.running = true;
  if (action === "pause") state.running = false;
  if (action === "reset") { state.running = false; state.remaining = state.duration; }
  save(); broadcast(); res.json({ok:true});
});
app.post("/api/reset", (req,res) => {
  const { what } = req.body || {};
  if (what === "scores") state.players.forEach(p => { p.points=0; p.catches=0; p.secret=0; p.forgotten=0; });
  else if (what === "all") { state.players=[]; state.events=[]; state.seen=[]; state.running=false; state.remaining=state.duration; }
  save(); broadcast(); res.json({ok:true});
});
app.post("/api/settings", (req,res) => {
  state.settings = { ...state.settings, ...(req.body||{}) };
  save(); broadcast(); res.json({ok:true});
});
app.post("/api/refresh-avatars", async (req,res) => {
  const results = [];
  for (const p of state.players) {
    try {
      const r = await fetch("https://users.roblox.com/v1/usernames/users", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({usernames:[p.username], excludeBannedUsers:true})
      });
      const data = await r.json();
      const u = data.data && data.data[0];
      if (!u) { results.push({username:p.username, ok:false}); continue; }
      const t = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${u.id}&size=150x150&format=Png&isCircular=true`);
      const td = await t.json();
      p.avatar = td.data?.[0]?.imageUrl || p.avatar || "";
      p.displayName = u.displayName || p.displayName;
      results.push({username:p.username, ok:!!p.avatar});
    } catch(e) { results.push({username:p.username, ok:false}); }
  }
  save(); broadcast(); res.json({ok:true, results});
});
app.post("/api/lookup", async (req,res) => {
  const username = String(req.body.username||"").trim().replace(/^@/,"");
  if (!username) return res.status(400).json({error:"Masukkan username Roblox."});
  try {
    const r = await fetch("https://users.roblox.com/v1/usernames/users", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({usernames:[username], excludeBannedUsers:true})
    });
    const data = await r.json();
    const u = data.data && data.data[0];
    if (!u) return res.status(404).json({error:"Username Roblox tidak ditemukan."});
    let avatar = "";
    try {
      const t = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${u.id}&size=150x150&format=Png&isCircular=true`);
      const td = await t.json(); avatar = td.data?.[0]?.imageUrl || "";
    } catch {}
    res.json({id:u.id, username:u.name, displayName:u.displayName, avatar});
  } catch(e) { res.status(502).json({error:"Layanan profil Roblox sedang tidak bisa dihubungi."}); }
});
io.on("connection", socket => socket.emit("state", publicState()));
setInterval(() => {
  if (state.running && state.remaining > 0) {
    state.remaining = Math.max(0, state.remaining - 1);
    if (state.remaining === 0) { state.running = false; addEvent("Waktu galatama selesai!", "finish"); }
    save(); broadcast();
  }
}, 1000);

app.get("/overlay", (req,res) => res.sendFile(path.join(__dirname,"public","overlay.html")));
app.get("*", (req,res) => res.sendFile(path.join(__dirname,"public","index.html")));
server.listen(PORT, () => console.log(`GALATAMA AZKA berjalan di port ${PORT}`));
