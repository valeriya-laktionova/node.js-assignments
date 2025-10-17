const { format } = require("util");

class Logger {
  static LEVELS = { SUCCESS: "success", ERROR: "error", INFO: "info" };

  static createEntry(level, message, meta = {}) {
    return {
      timestamp: new Date().toISOString(),
      level,
      message: format(message, ...(meta.args || [])),
      meta: meta.data || {},
    };
  }

  static serialize(entry) {
    return JSON.stringify(entry);
  }

  static parse(line) {
    try {
      return JSON.parse(line);
    } catch (err) {
      return null;
    }
  }
}

module.exports = Logger;
