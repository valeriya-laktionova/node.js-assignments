const db = require("../../models");

async function listVersions(articleId) {
  const article = await db.Article.findByPk(articleId);
  if (!article) return { article: null, versions: [] };

  const versions = await db.ArticleVersion.findAll({
    where: { articleId: article.id },
    attributes: ["id", "versionNumber", "createdAt", "updatedAt", "title"],
    order: [["versionNumber", "DESC"]],
  });

  return { article, versions };
}

module.exports = listVersions;

