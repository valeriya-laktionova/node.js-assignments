import React, { useState } from 'react'
import dynamic from 'react-quill'
import 'react-quill/dist/quill.snow.css'

const ReactQuill = dynamic

export default function ArticleForm({ onSubmit }) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!title.trim()) {
      setError('Заголовок обязателен')
      return
    }
    if (!content || content.trim() === '') {
      setError('Контент обязателен')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ title: title.trim(), content })
      setTitle('')
      setContent('')
    } catch (err) {
      setError(err.message || 'Ошибка при сохранении')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="card">
      <h2>Создать статью</h2>
      {error && <div className="error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Заголовок</label>
          <input value={title} onChange={e => setTitle(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Контент</label>
          <ReactQuill theme="snow" value={content} onChange={setContent} />
        </div>
        <div className="form-actions">
          <button type="submit" disabled={submitting}>{submitting ? 'Сохраняю...' : 'Сохранить'}</button>
        </div>
      </form>
    </div>
  )
}
