"use strict";
module.exports = (sequelize, DataTypes) => {
  const Article = sequelize.define(
    "Article",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      title: { type: DataTypes.STRING, allowNull: false },
      content: { type: DataTypes.TEXT, allowNull: false },
      attachments: { type: DataTypes.JSONB, allowNull: true, defaultValue: [] },
    },
    {
      tableName: "articles",
      timestamps: true,
    }
  );
  return Article;
};
