const db = require("../../models");

async function addAttachment(articleId, file) {
  const transaction = await db.sequelize.transaction();

  try {
    const article = await db.Article.findByPk(articleId, { transaction });
    if (!article) {
      await transaction.rollback();
      return { notFound: true };
    }
    if (!file) {
      await transaction.rollback();
      return { error: "File is required" };
    }

    const attachment = {
      filename: file.filename,
      url: `/uploads/${file.filename}`,
      name: file.originalname || file.filename,
    };

    const attachments = [...(article.attachments || []), attachment];
    const newVersion = (article.latestVersion || 1) + 1;

    await db.ArticleVersion.create(
      {
        articleId: article.id,
        versionNumber: newVersion,
        title: article.title,
        content: article.content,
        attachments,
        workspaceId: article.workspaceId,
      },
      { transaction }
    );

    article.attachments = attachments;
    article.latestVersion = newVersion;
    await article.save({ transaction });

    await transaction.commit();

    return {
      attachment,
      attachments,
      versionNumber: newVersion,
      latestVersion: newVersion,
      isLatest: true,
    };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

module.exports = addAttachment;

