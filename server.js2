// Serveur : sert la page + diffuse les positions des chauffeurs en temps réel.
// Accès protégé par un code (variable d'environnement ACCESS_CODE, définie sur Render).
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { WebSocketServer } = require("ws");

const CODE = process.env.ACCESS_CODE || "";
const drivers = new Map();
const fails = new Map();

function codeOk(c) {
  if (!CODE || typeof c !== "string") return false;
  const a = Buffer.from(c), b = Buffer.from(CODE);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const server = http.createServer((req, res) => {
  fs.readFile(path.join(__dirname, "index.html"), (err, data) => {
    if (err) { res.writeHead(500); return res.end("Erreur serveur"); }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
wss.on("connection", (ws, req) => {
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  let id = null;
  ws.authed = false;
  ws.on("message", (raw) => {
    try {
      const d = JSON.parse(raw);
      if (!ws.authed) {
        if (d.type !== "auth") return;
        let f = fails.get(ip) || { n: 0, t: Date.now() };
        if (Date.now() - f.t > 600000) f = { n: 0, t: Date.now() };
        if (f.n >= 10) { ws.send(JSON.stringify({ type: "auth", ok: false, blocked: true })); return ws.close(); }
        if (codeOk(d.code)) { ws.authed = true; ws.send(JSON.stringify({ type: "auth", ok: true })); }
        else { f.n++; fails.set(ip, f); ws.send(JSON.stringify({ type: "auth", ok: false })); }
        return;
      }
      if (d.type === "pos" && typeof d.id === "string" && Number.isFinite(d.lat) && Number.isFinite(d.lng)) {
        id = d.id.slice(0, 40);
        drivers.set(id, { id, lat: d.lat, lng: d.lng, heading: Number(d.heading) || 0, t: Date.now() });
      }
    } catch (e) {}
  });
  ws.on("close", () => { if (id) drivers.delete(id); });
});

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of drivers) if (now - v.t > 30000) drivers.delete(k);
  const msg = JSON.stringify({ type: "drivers", list: [...drivers.values()] });
  wss.clients.forEach((c) => { if (c.readyState === 1 && c.authed) c.send(msg); });
}, 1000);

server.listen(process.env.PORT || 3000, () => console.log("Kinshasa Live prêt"));
