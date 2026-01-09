const path = require("path");

const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads");

function buildVersionedResponse(article, version) {
  const payload = {
    id: article.id,
    title: version.title,
    content: version.content,
    attachments: version.attachments || [],
    workspaceId: version.workspaceId,
    createdAt: version.createdAt,
    updatedAt: version.updatedAt,
    versionNumber: version.versionNumber,
    latestVersion: article.latestVersion,
    isLatest: version.versionNumber === article.latestVersion,
    userId: article.userId,
  };

  if (article.Comments) payload.Comments = article.Comments;
  if (article.Workspace) payload.Workspace = article.Workspace;
  return payload;
}

module.exports = {
  UPLOAD_DIR,
  buildVersionedResponse,
};

