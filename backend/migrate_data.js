const path = require("path");
const fs = require("fs").promises;
const store = require("./store");
const { sequelize, Article } = require("./models");

async function importAll() {
  const DATA_DIR = path.join(__dirname, "data");
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const files = await fs.readdir(DATA_DIR);
    for (const f of files) {
      if (!f.endsWith(".json")) continue;
      const full = path.join(DATA_DIR, f);
      const text = await fs.readFile(full, "utf8");
      const obj = JSON.parse(text);
      const exists = await Article.findByPk(obj.id);
      if (exists) continue;
      await Article.create({
        id: obj.id,
        title: obj.title || "Untitled",
        content: obj.content || "",
        attachments: obj.attachments || [],
        createdAt: obj.createdAt ? new Date(obj.createdAt) : new Date(),
        updatedAt: obj.updatedAt ? new Date(obj.updatedAt) : new Date(),
      });
      console.log("imported", obj.id);
    }
    console.log("import finished");
    process.exit(0);
  } catch (err) {
    console.error("import error", err);
    process.exit(1);
  }
}

(async () => {
  try {
    await sequelize.authenticate();
    await importAll();
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
