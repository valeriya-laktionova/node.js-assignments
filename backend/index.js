require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs").promises;
const fsSync = require("fs");
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const WebSocket = require("ws");
const { sequelize, Article } = require("./models");

const app = express();
app.use(cors());
app.use(express.json());

const UPLOAD_DIR = path.join(__dirname, "uploads");
async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true }).catch(() => {});
}
app.use("/uploads", express.static(UPLOAD_DIR));

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const dir = path.join(UPLOAD_DIR, req.params.id);
    await ensureDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "application/pdf",
      "image/jpg",
      "image/webp",
    ];
    if (!allowed.includes(file.mimetype))
      return cb(new Error("Invalid file type"));
    cb(null, true);
  },
  limits: { fileSize: 10 * 1024 * 1024 },
});

const server = require("http").createServer(app);
const wss = new WebSocket.Server({ server, path: "/ws" });
function broadcast(payload) {
  const data = JSON.stringify(payload);
  wss.clients.forEach((c) => {
    if (c.readyState === WebSocket.OPEN) c.send(data);
  });
}
wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "connected" }));
});

app.get("/articles", async (req, res) => {
  try {
    const list = await Article.findAll({
      attributes: ["id", "title", "createdAt"],
      order: [["createdAt", "DESC"]],
    });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: "Failed to read articles" });
  }
});

app.get("/articles/:id", async (req, res) => {
  try {
    const art = await Article.findByPk(req.params.id);
    if (!art) return res.status(404).json({ error: "Article not found" });
    res.json(art);
  } catch (err) {
    res.status(500).json({ error: "Failed to read article" });
  }
});

app.post("/articles", async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !title.trim())
      return res.status(400).json({ error: "Title is required" });
    if (!content || !content.trim())
      return res.status(400).json({ error: "Content is required" });
    const art = await Article.create({
      title: title.trim(),
      content,
      attachments: [],
    });
    broadcast({ type: "article-created", id: art.id, title: art.title });
    res.status(201).json(art);
  } catch (err) {
    res.status(500).json({ error: "Failed to create article" });
  }
});

app.put("/articles/:id", async (req, res) => {
  try {
    const art = await Article.findByPk(req.params.id);
    if (!art) return res.status(404).json({ error: "Article not found" });
    const { title, content } = req.body;
    if (!title || !title.trim())
      return res.status(400).json({ error: "Title is required" });
    if (!content || !content.trim())
      return res.status(400).json({ error: "Content is required" });
    art.title = title.trim();
    art.content = content;
    await art.save();
    broadcast({ type: "article-updated", id: art.id });
    res.json(art);
  } catch (err) {
    res.status(500).json({ error: "Failed to update article" });
  }
});

app.delete("/articles/:id", async (req, res) => {
  try {
    const art = await Article.findByPk(req.params.id);
    if (!art) return res.status(404).json({ error: "Article not found" });
    const folder = path.join(UPLOAD_DIR, art.id);
    if (fsSync.existsSync(folder)) {
      const files = fsSync.readdirSync(folder);
      for (const f of files) fsSync.unlinkSync(path.join(folder, f));
      fsSync.rmdirSync(folder);
    }
    await art.destroy();
    broadcast({ type: "article-deleted", id: art.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete article" });
  }
});

app.post(
  "/articles/:id/attachments",
  upload.single("file"),
  async (req, res) => {
    try {
      const art = await Article.findByPk(req.params.id);
      if (!art) {
        if (req.file && req.file.path) await fs.unlink(req.file.path);
        return res.status(404).json({ error: "Article not found" });
      }
      if (!req.file) return res.status(400).json({ error: "File required" });
      const url = `/uploads/${art.id}/${req.file.filename}`;
      const attachment = {
        name: req.file.originalname,
        url,
        mimeType: req.file.mimetype,
        size: req.file.size,
        uploadedAt: new Date().toISOString(),
      };
      const attachments = Array.isArray(art.attachments)
        ? art.attachments.slice()
        : [];
      attachments.push(attachment);
      art.attachments = attachments;
      await art.save();
      broadcast({ type: "attachment-added", id: art.id, attachment });
      res.status(201).json(attachment);
    } catch (err) {
      res.status(400).json({ error: err.message || "Upload failed" });
    }
  }
);

const PORT = process.env.PORT || 4000;
(async () => {
  try {
    await ensureDir(UPLOAD_DIR);
    await sequelize.authenticate();
    server.listen(PORT, () => {
      console.log(`Backend + WebSocket running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server", err);
    process.exit(1);
  }
})();
