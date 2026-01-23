const listArticles = require("./listArticles");
const listVersions = require("./listVersions");
const getArticle = require("./getArticle");
const createArticle = require("./createArticle");
const updateArticle = require("./updateArticle");
const addAttachment = require("./addAttachment");
const deleteArticle = require("./deleteArticle");

module.exports = {
  listArticles,
  listVersions,
  getArticle,
  createArticle,
  updateArticle,
  addAttachment,
  deleteArticle,
  searchArticles: require("./searchArticles"),
};

