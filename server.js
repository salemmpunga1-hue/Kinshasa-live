// Serveur minimal : sert la page + diffuse les positions des chauffeurs en temps réel.
// ATTENTION : aucune authentification. À ajouter avant toute vente.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const drivers = new Map();

const server = http.createServer((req, res) => {
  fs.readFile(path.join(__dirname, "index.html"), (err, data) => {
    if (err) { res.writeHead(500); return res.end("Erreur serveur"); }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
wss.on("connection", (ws) => {
  let id = null;
  ws.on("message", (raw) => {
    try {
      const d = JSON.parse(raw);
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
  wss.clients.forEach((c) => { if (c.readyState === 1) c.send(msg); });
}, 1000);

server.listen(process.env.PORT || 3000, () => console.log("Kinshasa Live prêt sur le port " + (process.env.PORT || 3000)));
