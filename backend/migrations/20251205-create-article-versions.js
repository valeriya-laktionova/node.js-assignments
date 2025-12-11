"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const tableDescription = await queryInterface.describeTable("articles");
    if (!tableDescription.latestVersion) {
      await queryInterface.addColumn("articles", "latestVersion", {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      });
    }

    let tableExists = false;
    try {
      await queryInterface.describeTable("article_versions");
      tableExists = true;
    } catch (e) {
      tableExists = false;
    }

    if (!tableExists) {
      await queryInterface.createTable("article_versions", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      articleId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "articles", key: "id" },
        onDelete: "CASCADE",
      },
      versionNumber: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      content: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      attachments: {
        type: Sequelize.JSON,
        defaultValue: [],
      },
      workspaceId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

      await queryInterface.addIndex("article_versions", ["articleId", "versionNumber"], {
        unique: true,
        name: "article_versions_articleId_versionNumber",
      });
    }

    let existingVersionsCount = 0;
    try {
      const result = await queryInterface.sequelize.query(
        'SELECT COUNT(*) as count FROM article_versions',
        { type: queryInterface.sequelize.QueryTypes.SELECT }
      );
      existingVersionsCount = parseInt(result[0].count) || 0;
    } catch (e) {
      existingVersionsCount = 0;
    }

    if (existingVersionsCount === 0) {
      const articles = await queryInterface.sequelize.query(
        'SELECT id, title, content, attachments, "workspaceId", "createdAt", "updatedAt" FROM articles',
        { type: queryInterface.sequelize.QueryTypes.SELECT }
      );

      if (articles.length > 0) {
        for (const a of articles) {
          let attachments = [];
          if (a.attachments) {
            if (typeof a.attachments === 'string') {
              try {
                attachments = JSON.parse(a.attachments);
              } catch (e) {
                attachments = [];
              }
            } else {
              attachments = a.attachments;
            }
          }

          await queryInterface.sequelize.query(
            `INSERT INTO article_versions ("articleId", "versionNumber", title, content, attachments, "workspaceId", "createdAt", "updatedAt")
             VALUES (:articleId, :versionNumber, :title, :content, :attachments::json, :workspaceId, :createdAt, :updatedAt)`,
            {
              replacements: {
                articleId: a.id,
                versionNumber: 1,
                title: a.title,
                content: a.content,
                attachments: JSON.stringify(attachments),
                workspaceId: a.workspaceId,
                createdAt: a.createdAt || new Date(),
                updatedAt: a.updatedAt || new Date(),
              },
              type: queryInterface.sequelize.QueryTypes.INSERT,
            }
          );
        }
      }
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeIndex("article_versions", "article_versions_articleId_versionNumber");
    await queryInterface.dropTable("article_versions");
    await queryInterface.removeColumn("articles", "latestVersion");
  },
};


