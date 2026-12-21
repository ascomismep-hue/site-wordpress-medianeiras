import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import PasswordRecovery from './admin/PasswordRecovery.jsx'

import "./site.css"

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PasswordRecovery>
      <App />
    </PasswordRecovery>
  </React.StrictMode>
)
