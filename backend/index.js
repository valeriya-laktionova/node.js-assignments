const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs").promises;
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const WebSocket = require("ws");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(__dirname, "uploads");

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true }).catch(() => {});
}

async function articlePath(id) {
  return path.join(DATA_DIR, `${id}.json`);
}

const server = require("http").createServer(app);
const wss = new WebSocket.Server({ server });

function broadcast(event, payload) {
  const msg = JSON.stringify({ event, payload });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(msg);
  });
}

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const dir = path.join(UPLOAD_DIR, req.params.id);
    await ensureDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, uuidv4() + ext);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Invalid file type"));
    }
    cb(null, true);
  },
});

app.get("/articles", async (req, res) => {
  try {
    await ensureDir(DATA_DIR);
    const files = await fs.readdir(DATA_DIR);
    const articles = [];

    for (const f of files) {
      if (!f.endsWith(".json")) continue;
      const obj = JSON.parse(await fs.readFile(path.join(DATA_DIR, f), "utf8"));
      articles.push({
        id: obj.id,
        title: obj.title,
        createdAt: obj.createdAt,
      });
    }

    articles.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(articles);
  } catch {
    res.status(500).json({ error: "Failed to read articles" });
  }
});

app.get("/articles/:id", async (req, res) => {
  try {
    const file = await articlePath(req.params.id);
    const obj = JSON.parse(await fs.readFile(file, "utf8"));
    res.json(obj);
  } catch {
    res.status(404).json({ error: "Article not found" });
  }
});

app.post("/articles", async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title?.trim())
      return res.status(400).json({ error: "Title is required" });
    if (!content?.trim())
      return res.status(400).json({ error: "Content is required" });

    await ensureDir(DATA_DIR);

    const id = uuidv4();
    const createdAt = new Date().toISOString();
    const article = {
      id,
      title: title.trim(),
      content,
      createdAt,
      attachments: [],
    };

    await fs.writeFile(await articlePath(id), JSON.stringify(article, null, 2));

    res.status(201).json(article);
  } catch {
    res.status(500).json({ error: "Failed to save article" });
  }
});

app.put("/articles/:id", async (req, res) => {
  try {
    const file = await articlePath(req.params.id);

    try {
      await fs.access(file);
    } catch {
      return res.status(404).json({ error: "Article not found" });
    }

    const { title, content } = req.body;
    if (!title?.trim())
      return res.status(400).json({ error: "Title is required" });
    if (!content?.trim())
      return res.status(400).json({ error: "Content is required" });

    const existing = JSON.parse(await fs.readFile(file, "utf8"));
    const updated = {
      ...existing,
      title: title.trim(),
      content,
      updatedAt: new Date().toISOString(),
    };

    await fs.writeFile(file, JSON.stringify(updated, null, 2));

    broadcast("article-updated", { id: updated.id });

    res.json(updated);
  } catch {
    res.status(500).json({ error: "Failed to update article" });
  }
});

app.delete("/articles/:id", async (req, res) => {
  try {
    const file = await articlePath(req.params.id);

    try {
      await fs.access(file);
    } catch {
      return res.status(404).json({ error: "Article not found" });
    }

    await fs.unlink(file);

    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to delete article" });
  }
});

app.post(
  "/articles/:id/attachments",
  upload.single("file"),
  async (req, res) => {
    try {
      const articleFile = await articlePath(req.params.id);

      try {
        await fs.access(articleFile);
      } catch {
        return res.status(404).json({ error: "Article not found" });
      }

      const article = JSON.parse(await fs.readFile(articleFile, "utf8"));

      const fileUrl = `/uploads/${req.params.id}/${req.file.filename}`;
      article.attachments = article.attachments || [];
      article.attachments.push({
        name: req.file.originalname,
        url: fileUrl,
        uploadedAt: new Date().toISOString(),
      });

      await fs.writeFile(articleFile, JSON.stringify(article, null, 2));

      broadcast("file-attached", { id: article.id });

      res.json(article);
    } catch (err) {
      res.status(400).json({ error: err.message || "Upload failed" });
    }
  }
);

const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
  console.log(`Backend + WebSocket running at http://localhost:${PORT}`);
});
