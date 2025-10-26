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
  if (!res.ok) {
    const message = json && json.error ? json.error : "Failed to create";
    throw new Error(message);
  }
  return json;
}
