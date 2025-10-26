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
    const id = req.params.id;
    const file = path.join(DATA_DIR, `${id}.json`);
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
    if (!title || typeof title !== "string" || title.trim() === "") {
      return res.status(400).json({ error: "Title is required" });
    }
    if (!content || typeof content !== "string" || content.trim() === "") {
      return res.status(400).json({ error: "Content is required" });
    }
    await ensureDataDir();
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    const article = { id, title: title.trim(), content, createdAt };
    const file = path.join(DATA_DIR, `${id}.json`);
    await fs.writeFile(file, JSON.stringify(article, null, 2), "utf8");
    res.status(201).json(article);
  } catch (err) {
    res.status(500).json({ error: "Failed to save article" });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Articles backend listening on http://localhost:${PORT}`);
});
