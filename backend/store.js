const path = require("path");
const fs = require("fs").promises;

const DATA_DIR = path.join(__dirname, "data");

async function listFiles() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const files = await fs.readdir(DATA_DIR);
    return files.filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
}

module.exports = { DATA_DIR, listFiles };
