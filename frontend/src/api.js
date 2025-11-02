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
