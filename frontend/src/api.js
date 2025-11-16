const BASE = "http://localhost:4000";

export async function fetchArticles() {
  const res = await fetch(`${BASE}/articles`);
  if (!res.ok) throw new Error("Failed to fetch articles");
  return res.json();
}

export async function fetchArticleById(id) {
  const res = await fetch(`${BASE}/articles/${id}`);
  if (!res.ok) throw new Error("Failed to fetch article");
  return res.json();
}

export async function createArticle({ title, content }) {
  const res = await fetch(`${BASE}/articles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, content }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to create article");
  return json;
}

export async function updateArticle(id, { title, content }) {
  const res = await fetch(`${BASE}/articles/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, content }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to update article");
  return json;
}

export async function deleteArticle(id) {
  const res = await fetch(`${BASE}/articles/${id}`, { method: "DELETE" });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to delete article");
  return json;
}

export async function uploadAttachment(articleId, file) {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${BASE}/articles/${articleId}/attachments`, {
    method: "POST",
    body: form,
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Upload failed");

  return json;
}

export function connectWS(onMessage) {
  const ws = new WebSocket("ws://localhost:4000");

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (err) {
      console.error("WS parse error", err);
    }
  };

  ws.onopen = () => console.log("WS connected");
  ws.onclose = () => console.log("WS disconnected");

  return ws;
}
