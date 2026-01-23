import React, { useEffect, useState } from 'react'
import ArticleList from './components/ArticleList'
import ArticleView from './components/ArticleView'
import ArticleForm from './components/ArticleForm'
import Login from './components/Login'
import Register from './components/Register'
import UserManagement from './components/UserManagement'
import { fetchArticles, fetchArticleById, createArticle, connectWS, fetchWorkspaces } from './api'

export default function App() {
  const [user, setUser] = useState(null)
  const [page, setPage] = useState('login')
  const [articles, setArticles] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [error, setError] = useState(null)
  const [mode, setMode] = useState('list')
  const [wsMessage, setWsMessage] = useState(null)
  const [workspaces, setWorkspaces] = useState([])
  const [selectedWorkspace, setSelectedWorkspace] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    
    if (token && savedUser) {
      try {
        const userData = JSON.parse(savedUser)
        setUser(userData)
        setPage('articles')
      } catch (e) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setPage('login')
      }
    } else {
      setPage('login')
    }
  }, [])

  useEffect(() => {
    if (page === 'articles' && user) {
      loadArticles()
      loadWorkspaces()

      const ws = connectWS(msg => {
        if (msg.event === 'article-created') {
          setWsMessage('Добавлена новая статья')
          loadArticles()
        }
        if (msg.event === 'article-updated') {
          setWsMessage('Статья обновлена')
          loadArticles()
        }
        if (msg.event === 'article-deleted') {
          setWsMessage('Статья удалена')
          loadArticles()
        }
      })

      return () => ws.close()
    }
  }, [page, user])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadArticles(selectedWorkspace, searchQuery)
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [selectedWorkspace, searchQuery])

  async function loadArticles(workspace = 'all', search = '') {
    setError(null)
    try {
      const data = await fetchArticles(workspace, search)
      setArticles(data)
    } catch (err) {
      console.error('Error loading articles:', err)
      if (err.message.includes('401') || err.message.includes('token')) {
        handleLogout()
      } else {
        setError('Не удалось загрузить список статей: ' + err.message)
      }
    }
  }

  async function loadWorkspaces() {
    try {
      const list = await fetchWorkspaces()
      setWorkspaces(list)
    } catch (err) {
      console.error('Ошибка загрузки workspaces', err)
    }
  }

  async function openArticle(id) {
    try {
      const art = await fetchArticleById(id)
      setSelectedId(art.id)
      setMode('view')
    } catch {
      setError('Не удалось загрузить статью')
    }
  }

  async function handleCreate(articleData) {
    try {
      const created = await createArticle(articleData)
      await loadArticles(articleData.workspaceId || 'all', searchQuery)
      await loadWorkspaces()
      setSelectedWorkspace(articleData.workspaceId || 'all')
      setSelectedId(created.id)
      setMode('view')
    } catch (err) {
      setError(err.message || 'Ошибка при создании')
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

  function handleLogin(userData) {
    setUser(userData)
    setPage('articles')
  }

  function handleRegister(userData) {
    setUser(userData)
    setPage('articles')
  }

  function handleLogout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setPage('login')
  }

  if (page === 'login') {
    return (
      <div className="container">
        <Login onLogin={handleLogin} />
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button onClick={() => setPage('register')}>Don't have an account? Register</button>
        </div>
      </div>
    )
  }

  if (page === 'register') {
    return (
      <div className="container">
        <Register onRegister={handleRegister} />
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button onClick={() => setPage('login')}>Already have an account? Login</button>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <header>
        <h1>Articles</h1>
        <div className="controls">
          <button onClick={() => { setMode('list'); setSelectedId(null); }}>Список</button>
          <button onClick={() => { setMode('create'); setSelectedId(null); }}>Создать</button>
          {user?.role === 'admin' && (
            <button onClick={() => { setMode('users'); setSelectedId(null); }}>Users</button>
          )}
          <button onClick={handleLogout}>Logout ({user?.email})</button>
        </div>
        <div className="controls">
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Поиск по статьям..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyPress={e => {
                if (e.key === 'Enter') {
                  loadArticles(selectedWorkspace, searchQuery)
                }
              }}
            />
            <button onClick={() => loadArticles(selectedWorkspace, searchQuery)}>
              Найти
            </button>
            {searchQuery && (
              <button onClick={() => {
                setSearchQuery('')
                loadArticles(selectedWorkspace, '')
              }}>
                Очистить
              </button>
            )}
          </div>
          <select
            value={selectedWorkspace}
            onChange={e => setSelectedWorkspace(e.target.value)}
          >
            <option value="all">Все рабочие пространства</option>
            {workspaces.map(ws => (
              <option key={ws.id} value={ws.id}>{ws.name}</option>
            ))}
          </select>
        </div>
      </header>

      {wsMessage && <div className="ws-note">{wsMessage}</div>}
      {error && <div className="error">{error}</div>}

      {mode === 'list' && <ArticleList articles={articles} onOpen={openArticle} searchQuery={searchQuery} />}
      {mode === 'view' && selectedId && (
        <ArticleView
          id={selectedId}
          onBack={() => setMode('list')}
          onDeleted={handleDeleted}
          onUpdated={handleUpdated}
          currentUser={user}
        />
      )}
      {mode === 'create' && (
        <ArticleForm
          onSubmit={handleCreate}
          workspaces={workspaces}
          onWorkspaceCreated={loadWorkspaces}
        />
      )}
      {mode === 'users' && <UserManagement currentUser={user} />}
    </div>
  )
}
