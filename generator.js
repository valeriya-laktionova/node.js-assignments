const fs = require("fs").promises;
const path = require("path");
const Logger = require("./logger");

const BASE_DIR = process.env.LOG_BASE_DIR || path.join(process.cwd(), "logs");
const FOLDER_INTERVAL_MS = process.env.FOLDER_INTERVAL_MS
  ? Number(process.env.FOLDER_INTERVAL_MS)
  : 60_000;
const FILE_INTERVAL_MS = process.env.FILE_INTERVAL_MS
  ? Number(process.env.FILE_INTERVAL_MS)
  : 10_000;

let currentFolder = null;
let folderInterval = null;
let fileInterval = null;

async function ensureBase() {
  try {
    await fs.mkdir(BASE_DIR, { recursive: true });
  } catch (err) {
    console.error("Ошибка создания базовой папки логов:", err.message);
    process.exit(1);
  }
}

function folderNameForNow() {
  const now = new Date();
  const YYYY = now.getFullYear();
  const MM = String(now.getMonth() + 1).padStart(2, "0");
  const DD = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${YYYY}-${MM}-${DD}_${hh}-${mm}`;
}

async function createNewFolder() {
  const name = folderNameForNow();
  const folderPath = path.join(BASE_DIR, name);
  try {
    await fs.mkdir(folderPath, { recursive: true });
    currentFolder = folderPath;
    console.log(`📁 Создана папка: ${folderPath}`);
  } catch (err) {
    console.error("Ошибка создания папки:", err.message);
  }
}

function randomLogLevel() {
  const r = Math.random();
  if (r < 0.75) return Logger.LEVELS.SUCCESS;
  if (r < 0.95) return Logger.LEVELS.INFO;
  return Logger.LEVELS.ERROR;
}

async function writeLogFile() {
  if (!currentFolder) {
    console.warn("Папка ещё не создана, пропуск записи файла.");
    return;
  }

  const now = new Date();
  const filename = `log_${now.toISOString().replace(/[:.]/g, "-")}.log`;
  const filepath = path.join(currentFolder, filename);

  const entries = [];
  for (let i = 0; i < 5; i++) {
    const level = randomLogLevel();
    const entry = Logger.createEntry(level, `Sample message %d in %s`, {
      args: [i, filename],
      data: { index: i },
    });
    entries.push(Logger.serialize(entry));
  }

  try {
    await fs.writeFile(filepath, entries.join("\n") + "\n", "utf8");
    console.log(`📝 Создан файл: ${filepath} (${entries.length} строк)`);
  } catch (err) {
    console.error("Ошибка записи файла:", err.message);
  }
}

async function start() {
  await ensureBase();
  await createNewFolder();
  folderInterval = setInterval(createNewFolder, FOLDER_INTERVAL_MS);
  fileInterval = setInterval(writeLogFile, FILE_INTERVAL_MS);
  await writeLogFile();

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

async function shutdown() {
  console.log("Завершение работы генератора...");
  clearInterval(folderInterval);
  clearInterval(fileInterval);
  await new Promise((r) => setTimeout(r, 200));
  process.exit(0);
}

if (require.main === module) {
  start();
}

module.exports = { start };
