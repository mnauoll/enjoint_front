import React from 'react'
import ReactDOM from 'react-dom/client'
import AuthGate from './AuthGate.jsx'
import './index.css' // <--- ВОТ ЭТА СТРОКА ОБЯЗАТЕЛЬНА! Без нее стили не работают!

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthGate />
  </React.StrictMode>,
)