import React, { useEffect, useState } from 'react'
import { fetchArticleById } from '../api'

export default function ArticleView({ id, onBack }) {
  const [article, setArticle] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    load()
  }, [id])

  async function load() {
    setError(null)
    try {
      const art = await fetchArticleById(id)
      setArticle(art)
    } catch {
      setError('Не удалось загрузить статью')
    }
  }

  if (error) return (
    <div className="card">
      <button onClick={onBack}>Назад</button>
      <div className="error">{error}</div>
    </div>
  )

  if (!article) return (
    <div className="card">
      <button onClick={onBack}>Назад</button>
      <div>Загрузка...</div>
    </div>
  )

  return (
    <div className="card">
      <div className="view-header">
        <h2>{article.title}</h2>
        <div className="meta">{new Date(article.createdAt).toLocaleString()}</div>
      </div>
      <div className="content" dangerouslySetInnerHTML={{ __html: article.content }} />
      <div className="actions">
        <button onClick={onBack}>Назад</button>
      </div>
    </div>
  )
}
