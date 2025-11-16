import React, { useEffect, useState } from 'react'
import ArticleList from './components/ArticleList'
import ArticleView from './components/ArticleView'
import ArticleForm from './components/ArticleForm'
import { fetchArticles, fetchArticleById, createArticle, connectWS } from './api'

export default function App() {
  const [articles, setArticles] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [error, setError] = useState(null)
  const [mode, setMode] = useState('list')
  const [wsMessage, setWsMessage] = useState(null)

  useEffect(() => {
    loadArticles()

    const ws = connectWS(msg => {
      if (msg.type === 'article-created') {
        setWsMessage('Добавлена новая статья')
        loadArticles()
      }
      if (msg.type === 'article-updated') {
        setWsMessage('Статья обновлена')
        loadArticles()
      }
      if (msg.type === 'article-deleted') {
        setWsMessage('Статья удалена')
        loadArticles()
      }
    })

    return () => ws.close()
  }, [])

  async function loadArticles() {
    setError(null)
    try {
      const data = await fetchArticles()
      setArticles(data)
    } catch (err) {
      setError('Не удалось загрузить список статей')
    }
  }

  async function openArticle(id) {
    setError(null)
    try {
      const art = await fetchArticleById(id)
      setSelectedId(art.id)
      setMode('view')
    } catch (err) {
      setError('Не удалось загрузить статью')
    }
  }

  async function handleCreate(articleData) {
    setError(null)
    try {
      const created = await createArticle(articleData)
      await loadArticles()
      setSelectedId(created.id)
      setMode('view')
    } catch (err) {
      const msg = err?.message || 'Ошибка при создании'
      setError(msg)
    }
  }

  function handleDeleted(id) {
    setArticles(prev => prev.filter(a => a.id !== id))
    setMode('list')
    setSelectedId(null)
  }

  function handleUpdated(updated) {
    setArticles(prev => prev.map(a => (a.id === updated.id ? updated : a)))
  }

  return (
    <div className="container">
      <header>
        <h1>Articles</h1>

        <div className="controls">
          <button onClick={() => { setMode('list'); setSelectedId(null); setError(null); }}>
            Список
          </button>
          <button onClick={() => { setMode('create'); setSelectedId(null); setError(null); }}>
            Создать
          </button>
        </div>
      </header>

      {wsMessage && (
        <div className="ws-note">
          {wsMessage}
        </div>
      )}

      {error && <div className="error">{error}</div>}

      {mode === 'list' && (
        <ArticleList articles={articles} onOpen={openArticle} />
      )}

      {mode === 'view' && selectedId && (
        <ArticleView
          id={selectedId}
          onBack={() => setMode('list')}
          onDeleted={handleDeleted}
          onUpdated={handleUpdated}
        />
      )}

      {mode === 'create' && (
        <ArticleForm onSubmit={handleCreate} />
      )}
    </div>
  )
}
