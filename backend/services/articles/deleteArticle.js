const path = require("path");
const fs = require("fs").promises;
const db = require("../../models");
const { UPLOAD_DIR } = require("./utils");

async function deleteArticle(articleId) {
  const transaction = await db.sequelize.transaction();

  try {
    const article = await db.Article.findByPk(articleId, { transaction });
    if (!article) {
      await transaction.rollback();
      return { notFound: true };
    }

    for (const file of article.attachments || []) {
      const filePath = path.join(UPLOAD_DIR, file.filename);
      try {
        await fs.unlink(filePath);
      } catch (e) {}
    }

    await article.destroy({ transaction });
    await transaction.commit();

    return { id: article.id };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

module.exports = deleteArticle;

