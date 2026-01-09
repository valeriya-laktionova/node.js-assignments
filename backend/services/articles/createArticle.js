const db = require("../../models");

async function createArticle(payload, files, userId) {
  const { title, content, workspaceId } = payload;
  const transaction = await db.sequelize.transaction();

  try {
    const workspace = await db.Workspace.findByPk(workspaceId, { transaction });
    if (!workspace) {
      await transaction.rollback();
      return { error: "Workspace not found" };
    }

    const attachments = (files || []).map((f) => ({
      filename: f.filename,
      url: `/uploads/${f.filename}`,
      name: f.originalname || f.filename,
    }));

    const article = await db.Article.create(
      {
        title: title.trim(),
        content,
        attachments,
        workspaceId: Number(workspaceId),
        latestVersion: 1,
        userId: userId,
      },
      { transaction }
    );

    await db.ArticleVersion.create(
      {
        articleId: article.id,
        versionNumber: 1,
        title: article.title,
        content: article.content,
        attachments: article.attachments || [],
        workspaceId: article.workspaceId,
      },
      { transaction }
    );

    await transaction.commit();

    return {
      article: {
        ...article.toJSON(),
        versionNumber: 1,
        latestVersion: 1,
        isLatest: true,
      },
    };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

module.exports = createArticle;

