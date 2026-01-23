const path = require("path");
const fs = require("fs").promises;
const db = require("../../models");
const { UPLOAD_DIR } = require("./utils");
const ROLES = require("../../constants/roles");

async function updateArticle(articleId, payload, files, userId, userRole) {
  const { title, content, removedFiles, workspaceId } = payload;
  const transaction = await db.sequelize.transaction();

  try {
    const article = await db.Article.findByPk(articleId, { transaction });
    if (!article) {
      await transaction.rollback();
      return { notFound: true };
    }

    if (userRole !== ROLES.ADMIN && article.userId !== userId) {
      await transaction.rollback();
      return { forbidden: true };
    }

    let targetWorkspaceId = article.workspaceId;
    if (workspaceId) {
      const workspace = await db.Workspace.findByPk(workspaceId, { transaction });
      if (!workspace) {
        await transaction.rollback();
        return { error: "Workspace not found" };
      }
      targetWorkspaceId = workspace.id;
    }

    let attachments = [...(article.attachments || [])];

    if (removedFiles) {
      let filesToRemove;
      try {
        filesToRemove = JSON.parse(removedFiles);
      } catch (e) {
        await transaction.rollback();
        return { error: "Invalid removedFiles payload" };
      }
      for (const filename of filesToRemove) {
        const filePath = path.join(UPLOAD_DIR, filename);
        try {
          await fs.unlink(filePath);
        } catch (e) {}
      }
      attachments = attachments.filter((f) => !filesToRemove.includes(f.filename));
    }

    if (files?.length > 0) {
      const newAttachments = files.map((f) => ({
        filename: f.filename,
        url: `/uploads/${f.filename}`,
        name: f.originalname || f.filename,
      }));
      attachments = [...attachments, ...newAttachments];
    }

    const newVersion = (article.latestVersion || 1) + 1;

    await db.ArticleVersion.create(
      {
        articleId: article.id,
        versionNumber: newVersion,
        title: title.trim(),
        content,
        attachments,
        workspaceId: targetWorkspaceId,
      },
      { transaction }
    );

    article.title = title.trim();
    article.content = content;
    article.attachments = attachments;
    article.workspaceId = targetWorkspaceId;
    article.latestVersion = newVersion;
    await article.save({ transaction });

    await transaction.commit();

    return {
      article: {
        ...article.toJSON(),
        versionNumber: newVersion,
        latestVersion: newVersion,
        isLatest: true,
      },
    };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

module.exports = updateArticle;

