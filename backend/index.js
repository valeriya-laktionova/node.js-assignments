const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");
const http = require("http");
const WebSocket = require("ws");

const articlesRouter = require("./routes/articles");
const commentsRouter = require("./routes/comments");
const workspacesRouter = require("./routes/workspaces");
const authRouter = require("./routes/auth");
const usersRouter = require("./routes/users");
const { sequelize } = require("./models");

const app = express();
const PORT = 4000;
const DATA_DIR = path.join(__dirname, "..", "data");
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

app.use(cors());
app.use(bodyParser.json());

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use("/uploads", express.static(UPLOAD_DIR));

const httpServer = http.createServer(app);

const wss = new WebSocket.Server({ server: httpServer });

wss.on("connection", (ws) => {
  console.log("WS connected");

  ws.on("message", (message) => {
    console.log("Received WS message:", message.toString());
  });

  ws.on("close", () => {
    console.log("WS disconnected");
  });
});

app.use("/auth", authRouter);
app.use("/articles", articlesRouter);
app.use("/workspaces", workspacesRouter);
app.use("/comments", commentsRouter);
app.use("/users", usersRouter);

function broadcast(event, payload) {
  const msg = JSON.stringify({ event, payload });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

(async () => {
  try {
    await sequelize.authenticate();
    console.log("Database connected");

    httpServer.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Unable to connect to database:", err);
  }
})();
