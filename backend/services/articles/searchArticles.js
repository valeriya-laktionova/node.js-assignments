const { Op } = require("sequelize");
const { Sequelize } = require("sequelize");
const db = require("../../models");

async function searchArticles(searchText, workspaceId) {
  if (!searchText || searchText.trim().length === 0) {
    return [];
  }

  const trimmedSearch = searchText.trim();
  const escapedSearch = trimmedSearch.replace(/[%_\\]/g, '\\$&');
  const searchTerm = `%${escapedSearch}%`;
  
  const whereConditions = [
    { title: { [Op.iLike]: searchTerm } },
    Sequelize.where(
      Sequelize.fn(
        'REGEXP_REPLACE',
        Sequelize.fn(
          'REGEXP_REPLACE',
          Sequelize.col('content'),
          '<[^>]+>',
          '',
          'g'
        ),
        '&[^;]+;',
        '',
        'g'
      ),
      { [Op.iLike]: searchTerm }
    )
  ];

  const where = {
    [Op.or]: whereConditions,
  };

  if (workspaceId && workspaceId !== "all") {
    where.workspaceId = parseInt(workspaceId);
  }

  const articles = await db.Article.findAll({
    where,
    attributes: ["id", "title", "createdAt", "workspaceId", "latestVersion"],
    order: [["createdAt", "DESC"]],
  });

  return articles;
}

module.exports = searchArticles;

