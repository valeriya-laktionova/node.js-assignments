import React, { useEffect, useState } from 'react'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'
import { createWorkspace as apiCreateWorkspace } from '../api'

export default function ArticleForm({ onSubmit, workspaces = [], onWorkspaceCreated }) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')

  const [workspaceList, setWorkspaceList] = useState(workspaces)
  const [workspaceId, setWorkspaceId] = useState('')
  const [createNew, setCreateNew] = useState(false)
  const [newWorkspaceName, setNewWorkspaceName] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setWorkspaceList(workspaces)
    setCreateNew(workspaces.length === 0)
  }, [workspaces])

  async function createWorkspace(name) {
    const created = await apiCreateWorkspace(name)
    await onWorkspaceCreated?.()
    return created
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    if (!title.trim()) return setError('Заголовок обязателен')
    if (!content.trim()) return setError('Контент обязателен')
    if (!createNew && !workspaceId) return setError('Выберите workspace')
    if (createNew && !newWorkspaceName.trim()) return setError('Введите название рабочего пространства')

    let finalWorkspaceId = workspaceId

    try {
      setSubmitting(true)

      if (createNew) {
        const ws = await createWorkspace(newWorkspaceName.trim())
        finalWorkspaceId = ws.id
      }

      await onSubmit({
        title: title.trim(),
        content,
        workspaceId: Number(finalWorkspaceId)
      })

      setTitle('')
      setContent('')
      setNewWorkspaceName('')
      setWorkspaceId('')
      setCreateNew(false)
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
          <label>Рабочее пространство</label>

          {workspaceList.length === 0 ? (
            <input
              value={newWorkspaceName}
              onChange={e => setNewWorkspaceName(e.target.value)}
              placeholder="Введите название"
            />
          ) : (
            <>
              <select
                value={createNew ? 'new' : workspaceId}
                onChange={e => {
                  if (e.target.value === 'new') {
                    setCreateNew(true)
                    setWorkspaceId('')
                  } else {
                    setCreateNew(false)
                    setWorkspaceId(e.target.value)
                  }
                }}
              >
                <option value="">Выберите workspace</option>
                {workspaceList.map(ws => (
                  <option key={ws.id} value={ws.id}>{ws.name}</option>
                ))}
                <option value="new">+ Создать новый</option>
              </select>

              {createNew && (
                <input
                  className="mt-5"
                  value={newWorkspaceName}
                  onChange={e => setNewWorkspaceName(e.target.value)}
                  placeholder="Название нового workspace"
                />
              )}
            </>
          )}
        </div>

        <div className="form-group">
          <label>Заголовок</label>
          <input value={title} onChange={e => setTitle(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Контент</label>
          <ReactQuill theme="snow" value={content} onChange={setContent} />
        </div>

        <div className="form-actions">
          <button type="submit" disabled={submitting}>
            {submitting ? 'Сохраняю…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </div>
  )
}
