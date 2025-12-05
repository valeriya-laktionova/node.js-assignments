const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs").promises;
const { upload } = require("../controllers/attachments");
const db = require("../models");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

router.get("/", async (req, res) => {
  const { workspaceId } = req.query;
  const where = workspaceId && workspaceId !== "all" ? { workspaceId } : {};

  try {
    const articles = await db.Article.findAll({
      where,
      attributes: ["id", "title", "createdAt", "workspaceId"],
      order: [["createdAt", "DESC"]],
    });
    res.json(articles);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch articles" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const article = await db.Article.findByPk(req.params.id, {
      include: [
        {
          model: db.Comment,
          attributes: ["id", "author", "text", "createdAt", "articleId"],
        },
        { model: db.Workspace, attributes: ["id", "name"] },
      ],
      order: [[db.Comment, "createdAt", "ASC"]],
    });

    if (!article) return res.status(404).json({ error: "Article not found" });
    if (!article.attachments) article.attachments = [];

    res.json(article);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch article" });
  }
});

router.post("/", upload.array("attachments"), async (req, res) => {
  const { title, content, workspaceId } = req.body;

  if (!title?.trim())
    return res.status(400).json({ error: "Title is required" });
  if (!content?.trim())
    return res.status(400).json({ error: "Content cannot be empty" });
  if (!workspaceId)
    return res.status(400).json({ error: "WorkspaceId is required" });

  try {
    const workspace = await db.Workspace.findByPk(workspaceId);
    if (!workspace) return res.status(400).json({ error: "Workspace not found" });

    const attachments = (req.files || []).map((f) => ({
      filename: f.filename,
      url: `/uploads/${f.filename}`,
      name: f.originalname || f.filename,
    }));

    const article = await db.Article.create({
      title: title.trim(),
      content,
      attachments,
      workspaceId: Number(workspaceId),
    });

    res.status(201).json(article.toJSON());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create article" });
  }
});

router.put("/:id", upload.array("attachments"), async (req, res) => {
  const { title, content, removedFiles, workspaceId } = req.body;

  if (!title?.trim())
    return res.status(400).json({ error: "Title is required" });
  if (!content?.trim())
    return res.status(400).json({ error: "Content cannot be empty" });

  try {
    const article = await db.Article.findByPk(req.params.id);
    if (!article) return res.status(404).json({ error: "Article not found" });

    article.title = title.trim();
    article.content = content;
    if (workspaceId) {
      const workspace = await db.Workspace.findByPk(workspaceId);
      if (!workspace) return res.status(400).json({ error: "Workspace not found" });
      article.workspaceId = workspace.id;
    }

    if (removedFiles) {
      const filesToRemove = JSON.parse(removedFiles);

      for (const filename of filesToRemove) {
        const filePath = path.join(UPLOAD_DIR, filename);
        try {
          await fs.unlink(filePath);
        } catch (e) {}
      }

      article.attachments = article.attachments.filter(
        (f) => !filesToRemove.includes(f.filename)
      );
    }

    if (req.files?.length > 0) {
      const newAttachments = req.files.map((f) => ({
        filename: f.filename,
        url: `/uploads/${f.filename}`,
        name: f.originalname || f.filename,
      }));

      article.attachments = [...article.attachments, ...newAttachments];
    }

    await article.save();

    res.json(article.toJSON());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update article" });
  }
});

router.post("/:id/attachments", upload.single("file"), async (req, res) => {
  try {
    const article = await db.Article.findByPk(req.params.id);
    if (!article) return res.status(404).json({ error: "Article not found" });
    if (!req.file) return res.status(400).json({ error: "File is required" });

    const attachment = {
      filename: req.file.filename,
      url: `/uploads/${req.file.filename}`,
      name: req.file.originalname || req.file.filename,
    };

    article.attachments = [...(article.attachments || []), attachment];
    await article.save();

    res.status(201).json({ attachment, attachments: article.attachments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to upload attachment" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const article = await db.Article.findByPk(req.params.id);
    if (!article) return res.status(404).json({ error: "Article not found" });

    for (const file of article.attachments || []) {
      const filePath = path.join(UPLOAD_DIR, file.filename);
      try {
        await fs.unlink(filePath);
      } catch (e) {}
    }

    await article.destroy();

    res.json({ id: article.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete article" });
  }
});

module.exports = router;
