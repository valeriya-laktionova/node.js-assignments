import React from 'react'

export default function ArticleList({ articles, onOpen, searchQuery }) {
  return (
    <div className="card">
      <h2>Список статей</h2>
      {searchQuery && (
        <div style={{ marginBottom: '12px', color: '#666', fontSize: '14px' }}>
          Найдено статей: {articles.length}
        </div>
      )}

      {articles.length === 0 && (
        <div>{searchQuery ? `Статьи не найдены по запросу "${searchQuery}"` : 'Статей нет'}</div>
      )}

      <ul className="list">
        {articles.map(a => (
          <li key={a.id} className="list-item">
            <div>
              <strong>{a.title}</strong>
              <div className="meta">{new Date(a.createdAt).toLocaleString()}</div>
            </div>

            <div className="button">
              <button onClick={() => onOpen(a.id)}>Открыть</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
