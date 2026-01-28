import React, { useEffect, useState } from 'react'
import { fetchArticleById, updateArticle, deleteArticle, uploadAttachment, connectWS, createComment, deleteComment, fetchArticleVersions } from '../api'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'

export default function ArticleView({ id, onBack, onUpdated, onDeleted, currentUser }) {
  const [article, setArticle] = useState(null)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [wsMessage, setWsMessage] = useState(null)
  const [comments, setComments] = useState([])
  const [commentAuthor, setCommentAuthor] = useState('')
  const [commentText, setCommentText] = useState('')
  const [commentError, setCommentError] = useState(null)
  const [versions, setVersions] = useState([])
  const [selectedVersion, setSelectedVersion] = useState(null)

  useEffect(() => {
    loadArticle()
    loadVersions()
    setWsMessage(null)

    const ws = connectWS(msg => {
      if ((msg.event === 'article-updated' || msg.event === 'file-attached') && msg.payload.id === id) {
        setWsMessage(
          msg.event === 'article-updated'
            ? 'Эта статья была изменена другим пользователем'
            : 'Добавлено новое вложение'
        )
        loadArticle()
        loadVersions()
      }
    })

    return () => ws.close()
  }, [id])

  async function loadArticle(version) {
    setError(null)
    try {
      const art = await fetchArticleById(id, version)
      setArticle(art)
      setSelectedVersion(art.versionNumber || null)
      setTitle(art.title || '')
      setContent(art.content || '')
      setComments(art.Comments || art.comments || [])
      setEditing(false)
    } catch {
      setError('Не удалось загрузить статью')
    }
  }

  async function loadVersions() {
    try {
      const data = await fetchArticleVersions(id)
      setVersions(data.versions || [])
    } catch (err) {
      console.error(err)
    }
  }

  async function handleSave() {
    if (!article || article.versionNumber !== article.latestVersion) return
    setLoading(true)
    try {
      const updated = await updateArticle(id, { title, content, workspaceId: article.workspaceId })
      setArticle(updated)
      setSelectedVersion(updated.versionNumber || updated.latestVersion)
      await loadVersions()
      setEditing(false)
      onUpdated?.(updated)
    } catch (err) {
      if (err.message.includes('403') || err.message.includes('permission')) {
        setError('You do not have permission to edit this article')
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Удалить статью?')) return
    try {
      await deleteArticle(id)
      onDeleted?.(id)
    } catch (err) {
      if (err.message.includes('403') || err.message.includes('permission') || err.message.includes("don't have permission")) {
        alert('У вас нет прав на удаление этой статьи')
      } else {
        alert('Ошибка при удалении: ' + err.message)
      }
    }
  }

  async function handleUpload(e) {
    if (article && article.versionNumber !== article.latestVersion) return
    const file = e.target.files[0]
    if (!file) return

    const allowed = ['image/jpeg', 'image/png', 'application/pdf']
    if (!allowed.includes(file.type)) return alert('Можно загружать только JPG, PNG или PDF')

    setUploading(true)
    try {
      await uploadAttachment(id, file)
      loadArticle()
      loadVersions()
    } catch (err) {
      alert('Ошибка загрузки: ' + err.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleAddComment(e) {
    e.preventDefault()
    setCommentError(null)
    if (!commentAuthor.trim() || !commentText.trim()) {
      setCommentError('Заполните автора и текст')
      return
    }
    try {
      const created = await createComment(id, { author: commentAuthor.trim(), text: commentText.trim() })
      setComments(prev => [...prev, created])
      setCommentAuthor('')
      setCommentText('')
    } catch (err) {
      setCommentError(err.message || 'Не удалось добавить комментарий')
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      await deleteComment(commentId)
      setComments(prev => prev.filter(c => c.id !== commentId))
    } catch (err) {
      alert(err.message || 'Не удалось удалить комментарий')
    }
  }

  function handleVersionChange(e) {
    const version = Number(e.target.value)
    setEditing(false)
    loadArticle(version)
  }

  async function handleExportPdf() {
    if (!article) return
    try {
      const token = localStorage.getItem('token')
      const params = []
      if (article.versionNumber) {
        params.push(`version=${article.versionNumber}`)
      }
      const query = params.length ? `?${params.join('&')}` : ''
      const res = await fetch(`http://localhost:4000/articles/${id}/export-pdf${query}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : ''
        }
      })
      if (!res.ok) {
        throw new Error('Не удалось экспортировать в PDF')
      }
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${article.title || 'article'}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      alert(err.message || 'Ошибка экспорта PDF')
    }
  }

  const isLatest = article ? article.versionNumber === article.latestVersion : false
  const canEdit = isLatest && currentUser && (currentUser.role === 'admin' || article.userId === currentUser.id)
  const canDelete = currentUser && (currentUser.role === 'admin' || article.userId === currentUser.id)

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

  if (editing) return (
    <div className="card">
      <h2>Редактирование статьи</h2>
      <input value={title} onChange={e => setTitle(e.target.value)} className="title-input" />
      <ReactQuill value={content} onChange={setContent} />
      {error && <div className="error">{error}</div>}
      <div className="actions">
        <button onClick={handleSave} disabled={loading}>{loading ? 'Сохранение…' : 'Сохранить'}</button>
        <button onClick={() => setEditing(false)}>Отмена</button>
      </div>
    </div>
  )

  return (
    <div className="card">
      {wsMessage && <div className="ws-note">{wsMessage}</div>}

      <div className="version-bar">
        <div className="version-select">
          <span>Версия</span>
          <select value={selectedVersion || article.versionNumber || ''} onChange={handleVersionChange}>
            {versions.length === 0 && (
              <option value={article.versionNumber || 1}>
                v{article.versionNumber || 1}
              </option>
            )}
            {versions.map(v => (
              <option key={v.id} value={v.versionNumber}>
                v{v.versionNumber} — {new Date(v.createdAt).toLocaleString()}
              </option>
            ))}
          </select>
          <span className="meta">Текущая версия: v{article.latestVersion}</span>
        </div>
        {!isLatest && <div className="ws-note">Просмотр старой версии — только чтение</div>}
      </div>

      <div className="article-header">
        <h2>{article.title}</h2>
        <div className="article-meta">
          <span className="meta">{new Date(article.createdAt).toLocaleString()}</span>
          {article.Workspace && <span className="meta">Workspace: {article.Workspace.name}</span>}
        </div>
      </div>

      {Array.isArray(article.attachments) && article.attachments.length > 0 && (
        <div className="attachments">
          <strong>Вложения:</strong>
          <ul>
            {article.attachments.map((file, i) => (
              <li key={i}>
                <a
                  href={`http://localhost:4000${file.url || file.path}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {file.name || file.filename}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="actions">
        <button onClick={onBack}>Назад</button>
        {canEdit && (
          <button onClick={() => setEditing(true)}>Редактировать</button>
        )}
        {canDelete && (
          <button onClick={handleDelete}>Удалить</button>
        )}

        <button onClick={handleExportPdf}>Экспорт в PDF</button>

        {canEdit && (
          <label className="action-btn">
            Выбрать файл
            <input type="file" onChange={handleUpload} disabled={uploading} style={{ display: 'none' }} />
          </label>
        )}
      </div>

      {uploading && <div className="uploading-indicator">Загрузка файла…</div>}

      <div className="content" dangerouslySetInnerHTML={{ __html: article.content || '' }} />

      <div className="comments">
        <h3>Комментарии</h3>
        {comments.length === 0 && <div className="comments-empty">Комментариев пока нет</div>}
        <ul className="list">
          {comments.map(c => (
            <li key={c.id} className="list-item">
              <div>
                <strong>{c.author}</strong>
                <div className="meta">{new Date(c.createdAt).toLocaleString()}</div>
                <div>{c.text}</div>
              </div>
              <button onClick={() => handleDeleteComment(c.id)}>Удалить</button>
            </li>
          ))}
        </ul>

        <form onSubmit={handleAddComment} className="mt-10">
          {commentError && <div className="error">{commentError}</div>}
          <input
            placeholder="Ваше имя"
            value={commentAuthor}
            onChange={e => setCommentAuthor(e.target.value)}
          />
          <textarea
            placeholder="Комментарий"
            value={commentText}
            onChange={e => setCommentText(e.target.value)}
          />
          <button type="submit">Добавить комментарий</button>
        </form>
      </div>
    </div>
  )
}
