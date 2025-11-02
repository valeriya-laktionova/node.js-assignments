import React, { useEffect, useState } from 'react'
import { fetchArticleById, updateArticle, deleteArticle } from '../api'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'

export default function ArticleView({ id, onBack, onUpdated, onDeleted }) {
  const [article, setArticle] = useState(null)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadArticle()
  }, [id])

  async function loadArticle() {
    setError(null)
    try {
      const art = await fetchArticleById(id)
      setArticle(art)
      setTitle(art.title)
      setContent(art.content)
    } catch {
      setError('Не удалось загрузить статью')
    }
  }

  async function handleSave() {
    setLoading(true)
    try {
      const updated = await updateArticle(id, { title, content })
      setArticle(updated)
      setEditing(false)
      if (onUpdated) onUpdated(updated)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Удалить статью?')) return
    try {
      await deleteArticle(id)
      if (onDeleted) onDeleted(id)
    } catch (err) {
      alert('Ошибка при удалении: ' + err.message)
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

  if (editing) {
    return (
      <div className="card">
        <h2>Редактирование статьи</h2>
        <input 
          value={title} 
          onChange={e => setTitle(e.target.value)} 
          className="title-input"
          placeholder="Название"
        />
        <ReactQuill value={content} onChange={setContent} />
        {error && <div className="error">{error}</div>}
        <div className="actions">
          <button onClick={handleSave} disabled={loading}>{loading ? 'Сохранение…' : 'Сохранить'}</button>
          <button onClick={() => setEditing(false)}>Отмена</button>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="view-header">
        <h2>{article.title}</h2>
        <div className="meta">{new Date(article.createdAt).toLocaleString()}</div>
      </div>
      <div className="content" dangerouslySetInnerHTML={{ __html: article.content }} />
      <div className="actions">
        <button onClick={onBack}>Назад</button>
        <button onClick={() => setEditing(true)}>Редактировать</button>
        <button onClick={handleDelete}>Удалить</button>
      </div>
    </div>
  )
}
