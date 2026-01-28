const express = require("express");
const PDFDocument = require("pdfkit");
const router = express.Router();
const { upload } = require("../controllers/attachments");
const authMiddleware = require("../middleware/auth");
const {
  listArticles,
  listVersions,
  getArticle,
  createArticle,
  updateArticle,
  addAttachment,
  deleteArticle,
  searchArticles,
} = require("../services/articles");

router.use(authMiddleware);

router.get("/", async (req, res) => {
  const { workspaceId, search } = req.query;

  try {
    let articles;
    if (search && search.trim().length > 0) {
      articles = await searchArticles(search, workspaceId);
    } else {
      const where = workspaceId && workspaceId !== "all" ? { workspaceId } : {};
      articles = await listArticles(where);
    }
    res.json(articles);
  } catch (err) {
    console.error("Error fetching articles:", err);
    res.status(500).json({ error: "Failed to fetch articles" });
  }
});

router.get("/:id/versions", async (req, res) => {
  try {
    const result = await listVersions(req.params.id);
    if (!result.article) {
      return res.status(404).json({ error: "Article not found" });
    }
    res.json({ versions: result.versions, latestVersion: result.article.latestVersion });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch versions" });
  }
});

router.get("/:id", async (req, res) => {
  const requestedVersion = req.query.version ? Number(req.query.version) : null;

  try {
    const article = await getArticle(req.params.id, requestedVersion);
    if (!article) {
      return res.status(404).json({ error: "Article not found" });
    }
    if (article.notFound) {
      return res.status(404).json({ error: "Version not found" });
    }
    if (!article.attachments) article.attachments = [];
    res.json(article);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch article" });
  }
});

router.get("/:id/export-pdf", async (req, res) => {
  const requestedVersion = req.query.version ? Number(req.query.version) : null;

  try {
    const article = await getArticle(req.params.id, requestedVersion);
    if (!article) {
      return res.status(404).json({ error: "Article not found" });
    }
    if (article.notFound) {
      return res.status(404).json({ error: "Version not found" });
    }

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="article-${article.id || req.params.id}.pdf"`
    );

    doc.pipe(res);

    doc.fontSize(20).text(article.title || "Article", { align: "center" });
    doc.moveDown();

    if (article.createdAt) {
      doc
        .fontSize(10)
        .text(
          "Created: " + new Date(article.createdAt).toLocaleString(),
          { align: "left" }
        );
    }

    if (article.Workspace && article.Workspace.name) {
      doc
        .fontSize(10)
        .text("Workspace: " + article.Workspace.name, { align: "left" });
    }

    if (article.versionNumber) {
      doc.fontSize(10).text("Version: " + article.versionNumber, {
        align: "left",
      });
    }

    doc.moveDown();

    const plainContent = (article.content || "").replace(/<[^>]+>/g, "");

    doc.fontSize(12).text(plainContent || "", {
      align: "left",
      lineGap: 4,
    });

    doc.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to export article as PDF" });
    }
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
    const result = await createArticle(req.body, req.files, req.user.id);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    res.status(201).json(result.article);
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
    const result = await updateArticle(req.params.id, req.body, req.files, req.user.id, req.user.role);
    if (result.notFound) {
      return res.status(404).json({ error: "Article not found" });
    }
    if (result.forbidden) {
      return res.status(403).json({ error: "You don't have permission to edit this article" });
    }
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    res.json(result.article);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update article" });
  }
});

router.post("/:id/attachments", upload.single("file"), async (req, res) => {
  try {
    const result = await addAttachment(req.params.id, req.file);
    if (result.notFound) {
      return res.status(404).json({ error: "Article not found" });
    }
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to upload attachment" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await deleteArticle(req.params.id, req.user.id, req.user.role);
    if (result.notFound) {
      return res.status(404).json({ error: "Article not found" });
    }
    if (result.forbidden) {
      return res.status(403).json({ error: "You don't have permission to delete this article" });
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete article" });
  }
});

module.exports = router;
