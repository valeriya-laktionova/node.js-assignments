const fs = require("fs").promises;
const path = require("path");
const Logger = require("./logger");

const BASE_DIR = process.env.LOG_BASE_DIR || path.join(process.cwd(), "logs");

function printUsage() {
  console.log(`Использование:
  node analyzer.js [--type <success|error|info|all>] [--help]

Параметры:
  --type   фильтр по типу логов (по умолчанию: all)
  --help   показать справку
`);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const result = { type: "all" };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--help" || arg === "-h") {
      result.help = true;
      break;
    }
    if (arg === "--type" && args[i + 1]) {
      result.type = args[++i];
    }
  }
  return result;
}

async function walkDir(dir) {
  const results = [];
  try {
    const items = await fs.readdir(dir, { withFileTypes: true });
    for (const it of items) {
      const fullPath = path.join(dir, it.name);
      if (it.isDirectory()) {
        const sub = await walkDir(fullPath);
        results.push(...sub);
      } else if (it.isFile()) {
        results.push(fullPath);
      }
    }
  } catch (err) {
    if (err.code !== "ENOENT") console.warn("Ошибка чтения:", err.message);
  }
  return results;
}

async function analyze(filterType) {
  const files = await walkDir(BASE_DIR);
  const stats = { success: 0, error: 0, info: 0, malformed: 0, total: 0 };

  for (const file of files) {
    let content;
    try {
      content = await fs.readFile(file, "utf8");
    } catch (err) {
      console.warn(`Не удалось прочитать ${file}: ${err.message}`);
      continue;
    }

    const lines = content.split("\n").filter(Boolean);
    for (const line of lines) {
      stats.total++;
      const obj = Logger.parse(line);
      if (!obj) {
        stats.malformed++;
        continue;
      }
      const lvl = (obj.level || "").toLowerCase();
      if (lvl === "success") stats.success++;
      else if (lvl === "error") stats.error++;
      else if (lvl === "info") stats.info++;
    }
  }

  if (filterType && filterType !== "all") {
    const t = filterType.toLowerCase();
    if (!["success", "error", "info"].includes(t)) {
      console.error("Неизвестный тип:", filterType);
      printUsage();
      process.exit(1);
    }
    console.log(`Фильтр: ${t}`);
    console.log(`${t}: ${stats[t]}`);
  } else {
    console.log("Результаты анализа:");
    console.log(`  Всего строк:  ${stats.total}`);
    console.log(`  Успешных:     ${stats.success}`);
    console.log(`  Инфо:         ${stats.info}`);
    console.log(`  Ошибок:       ${stats.error}`);
    console.log(`  Повреждённых: ${stats.malformed}`);
  }

  return stats;
}

if (require.main === module) {
  const args = parseArgs();
  if (args.help) {
    printUsage();
    process.exit(0);
  }
  analyze(args.type).catch((err) => {
    console.error("Ошибка анализа:", err.message);
    process.exit(1);
  });
}

module.exports = { analyze };
