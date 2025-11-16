import React, { useEffect, useState } from 'react'
import { fetchArticleById, updateArticle, deleteArticle, uploadAttachment, connectWS } from '../api'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'

export default function ArticleView({ id, onBack, onUpdated, onDeleted }) {
  const [article, setArticle] = useState(null)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [wsMessage, setWsMessage] = useState(null)

  useEffect(() => {
    loadArticle()
    setWsMessage(null)

    const ws = connectWS(msg => {
      if ((msg.event === 'article-updated' || msg.event === 'file-attached') && msg.payload.id === id) {
        setWsMessage(
          msg.event === 'article-updated' 
            ? 'Эта статья была изменена другим пользователем' 
            : 'Добавлено новое вложение'
        )
        loadArticle()
      }
    })

    return () => ws.close()
  }, [id])

  async function loadArticle() {
    setError(null)
    try {
      const art = await fetchArticleById(id)
      setArticle(art)
      setTitle(art.title || '')
      setContent(art.content || '')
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

  async function handleUpload(e) {
    const file = e.target.files[0]
    if (!file) return

    const allowed = ['image/jpeg', 'image/png', 'application/pdf']
    if (!allowed.includes(file.type)) {
      alert('Можно загружать только JPG, PNG или PDF')
      return
    }

    setUploading(true)
    try {
      await uploadAttachment(id, file)
      loadArticle()
    } catch (err) {
      alert('Ошибка загрузки: ' + err.message)
    } finally {
      setUploading(false)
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
      {wsMessage && <div className="ws-note">{wsMessage}</div>}

      <div className="view-header">
        <h2>{article.title}</h2>
        <div className="meta">{new Date(article.createdAt).toLocaleString()}</div>
      </div>

      {Array.isArray(article.attachments) && article.attachments.length > 0 && (
        <div className="attachments">
          <strong>Вложения:</strong>
          <ul>
            {article.attachments.map((file, i) => (
              <li key={i}>
                <a href={`http://localhost:4000${file.url}`} target="_blank" rel="noreferrer">
                  {file.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="actions">
        <button className="action-btn" onClick={onBack}>Назад</button>
        <button className="action-btn" onClick={() => setEditing(true)}>Редактировать</button>
        <button className="action-btn" onClick={handleDelete}>Удалить</button>

        <label className="action-btn">
          Выбрать файл
          <input
            type="file"
            onChange={handleUpload}
            disabled={uploading}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {uploading && <div>Загрузка файла…</div>}

      <div className="content" dangerouslySetInnerHTML={{ __html: article.content || '' }} />
    </div>
  )
}
