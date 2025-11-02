const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs").promises;
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, "data");

async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    console.error("Failed to create data directory", err);
  }
}

async function articlePath(id) {
  return path.join(DATA_DIR, `${id}.json`);
}

app.get("/articles", async (req, res) => {
  try {
    await ensureDataDir();
    const files = await fs.readdir(DATA_DIR);
    const articles = [];
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const full = path.join(DATA_DIR, file);
      const text = await fs.readFile(full, "utf8");
      const obj = JSON.parse(text);
      articles.push({ id: obj.id, title: obj.title, createdAt: obj.createdAt });
    }
    articles.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(articles);
  } catch (err) {
    res.status(500).json({ error: "Failed to read articles" });
  }
});

app.get("/articles/:id", async (req, res) => {
  try {
    const file = await articlePath(req.params.id);
    const text = await fs.readFile(file, "utf8");
    const obj = JSON.parse(text);
    res.json(obj);
  } catch (err) {
    res.status(404).json({ error: "Article not found" });
  }
});

app.post("/articles", async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || typeof title !== "string" || title.trim() === "")
      return res.status(400).json({ error: "Title is required" });
    if (!content || typeof content !== "string" || content.trim() === "")
      return res.status(400).json({ error: "Content is required" });

    await ensureDataDir();
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    const article = { id, title: title.trim(), content, createdAt };
    const file = await articlePath(id);
    await fs.writeFile(file, JSON.stringify(article, null, 2), "utf8");
    res.status(201).json(article);
  } catch (err) {
    res.status(500).json({ error: "Failed to save article" });
  }
});

app.put("/articles/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;
    const file = await articlePath(id);

    try {
      await fs.access(file);
    } catch {
      return res.status(404).json({ error: "Article not found" });
    }

    if (!title || typeof title !== "string" || title.trim() === "")
      return res.status(400).json({ error: "Title is required" });
    if (!content || typeof content !== "string" || content.trim() === "")
      return res.status(400).json({ error: "Content is required" });

    const existing = JSON.parse(await fs.readFile(file, "utf8"));
    const updated = {
      ...existing,
      title: title.trim(),
      content,
      updatedAt: new Date().toISOString(),
    };

    await fs.writeFile(file, JSON.stringify(updated, null, 2), "utf8");
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Failed to update article" });
  }
});

app.delete("/articles/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const file = await articlePath(id);

    try {
      await fs.access(file);
    } catch {
      return res.status(404).json({ error: "Article not found" });
    }

    await fs.unlink(file);
    res.json({ success: true, message: "Article deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete article" });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Articles backend listening on http://localhost:${PORT}`);
});
