import 'regenerator-runtime/runtime'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { AuthProvider } from './contexts/AuthContext'
import { TravelPlanProvider } from './contexts/TravelPlanContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <TravelPlanProvider>
        <App />
      </TravelPlanProvider>
    </AuthProvider>
  </React.StrictMode>,
)