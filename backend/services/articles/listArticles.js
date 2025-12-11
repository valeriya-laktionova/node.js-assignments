const db = require("../../models");

async function listArticles(where) {
  return db.Article.findAll({
    where,
    attributes: ["id", "title", "createdAt", "workspaceId", "latestVersion"],
    order: [["createdAt", "DESC"]],
  });
}

module.exports = listArticles;

