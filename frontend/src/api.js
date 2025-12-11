const BASE = "http://localhost:4000";

export async function fetchWorkspaces() {
  const res = await fetch(`${BASE}/workspaces`);
  if (!res.ok) throw new Error("Failed to fetch workspaces");
  return res.json();
}

export async function createWorkspace(name) {
  const res = await fetch(`${BASE}/workspaces`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to create workspace");
  return json;
}

export async function fetchArticles(workspaceId = "all") {
  const query =
    workspaceId && workspaceId !== "all" ? `?workspaceId=${workspaceId}` : "";
  const res = await fetch(`${BASE}/articles${query}`);
  if (!res.ok) throw new Error("Failed to fetch articles");
  return res.json();
}

export async function fetchArticleById(id, version) {
  const query = version ? `?version=${version}` : "";
  const res = await fetch(`${BASE}/articles/${id}${query}`);
  if (!res.ok) throw new Error("Failed to fetch article");
  return res.json();
}

export async function createArticle({ title, content, workspaceId }) {
  const res = await fetch(`${BASE}/articles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, content, workspaceId }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to create article");
  return json;
}

export async function updateArticle(id, { title, content, workspaceId }) {
  const res = await fetch(`${BASE}/articles/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, content, workspaceId }),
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

export async function fetchArticleVersions(id) {
  const res = await fetch(`${BASE}/articles/${id}/versions`);
  if (!res.ok) throw new Error("Failed to fetch versions");
  return res.json();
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

export async function fetchComments(articleId) {
  const res = await fetch(`${BASE}/comments/article/${articleId}`);
  if (!res.ok) throw new Error("Failed to fetch comments");
  return res.json();
}

export async function createComment(articleId, { author, text }) {
  const res = await fetch(`${BASE}/comments/${articleId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ author, text }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to add comment");
  return json;
}

export async function deleteComment(id) {
  const res = await fetch(`${BASE}/comments/${id}`, { method: "DELETE" });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to delete comment");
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
