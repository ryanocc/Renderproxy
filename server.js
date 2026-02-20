import express from "express";

const app = express();
const PORT = process.env.PORT || 10000; // Render uses env PORT; fallback is fine. [3](https://www.freecodecamp.org/news/how-to-deploy-nodejs-application-with-render/)[1](https://render.com/docs/web-services)

// 🔒 OPTIONAL: lock this down by setting ALLOWED_ORIGIN to your dashboard domain
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  next();
});

app.options("*", (req, res) => res.sendStatus(204));

app.get("/health", (req, res) => res.json({ ok: true }));

app.get("/proxy", async (req, res) => {
  const target = req.query.url;
  if (!target) return res.status(400).json({ error: "Missing ?url=" });

  try {
    const upstream = await fetch(target, {
      // You can forward auth headers if your feed needs it:
      // headers: { "Authorization": `Bearer ${process.env.FEED_TOKEN}` }
    });

    // Pass through status & content-type
    res.status(upstream.status);
    const ct = upstream.headers.get("content-type");
    if (ct) res.setHeader("content-type", ct);

    // Stream response body
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.send(buf);
  } catch (err) {
    res.status(502).json({ error: "Upstream fetch failed", details: String(err) });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Listening on ${PORT}`);
});
