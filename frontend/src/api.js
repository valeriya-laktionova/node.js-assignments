const BASE = "http://localhost:4000";

function getToken() {
  return localStorage.getItem("token");
}

function getAuthHeaders() {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

export async function register(email, password) {
  const res = await fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to register");
  return json;
}

export async function login(email, password) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to login");
  return json;
}

export async function fetchWorkspaces() {
  const res = await fetch(`${BASE}/workspaces`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch workspaces");
  return res.json();
}

export async function createWorkspace(name) {
  const res = await fetch(`${BASE}/workspaces`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ name }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to create workspace");
  return json;
}

export async function fetchArticles(workspaceId = "all", search = "") {
  const params = new URLSearchParams();
  if (workspaceId && workspaceId !== "all") {
    params.append("workspaceId", workspaceId);
  }
  if (search && search.trim().length > 0) {
    params.append("search", search.trim());
  }
  const query = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${BASE}/articles${query}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.error || "Failed to fetch articles");
  }
  return res.json();
}

export async function fetchArticleById(id, version) {
  const query = version ? `?version=${version}` : "";
  const res = await fetch(`${BASE}/articles/${id}${query}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch article");
  return res.json();
}

export async function createArticle({ title, content, workspaceId }) {
  const res = await fetch(`${BASE}/articles`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ title, content, workspaceId }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to create article");
  return json;
}

export async function updateArticle(id, { title, content, workspaceId }) {
  const res = await fetch(`${BASE}/articles/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ title, content, workspaceId }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to update article");
  return json;
}

export async function deleteArticle(id) {
  const res = await fetch(`${BASE}/articles/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to delete article");
  return json;
}

export async function fetchArticleVersions(id) {
  const res = await fetch(`${BASE}/articles/${id}/versions`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch versions");
  return res.json();
}

export async function uploadAttachment(articleId, file) {
  const form = new FormData();
  form.append("file", file);

  const token = getToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}/articles/${articleId}/attachments`, {
    method: "POST",
    headers,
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

export async function fetchUsers() {
  const res = await fetch(`${BASE}/users`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch users");
  return res.json();
}

export async function updateUserRole(userId, role) {
  const res = await fetch(`${BASE}/users/${userId}/role`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ role }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to update user role");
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
