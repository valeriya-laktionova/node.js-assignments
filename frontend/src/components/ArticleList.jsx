import React from 'react'

export default function ArticleList({ articles, onOpen }) {
  return (
    <div className="card">
      <h2>Список статей</h2>

      {articles.length === 0 && <div>Статей нет</div>}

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
