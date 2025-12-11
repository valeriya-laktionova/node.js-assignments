const db = require("../../models");
const { buildVersionedResponse } = require("./utils");

async function getArticle(articleId, requestedVersion) {
  const article = await db.Article.findByPk(articleId, {
    include: [
      {
        model: db.Comment,
        attributes: ["id", "author", "text", "createdAt", "articleId"],
      },
      { model: db.Workspace, attributes: ["id", "name"] },
    ],
    order: [[db.Comment, "createdAt", "ASC"]],
  });

  if (!article) return null;

  const versionToFetch = requestedVersion || article.latestVersion;

  const version = await db.ArticleVersion.findOne({
    where: { articleId: article.id, versionNumber: versionToFetch },
  });

  if (!version) {
    if (requestedVersion) return { notFound: true };
    return null;
  }

  return buildVersionedResponse(article, version);
}

module.exports = getArticle;

