import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { HalamanStatistik } from './components/Statistik'

const statistik = window.location.pathname.replace(/\/+$/, '') === '/statistik'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {statistik ? <HalamanStatistik /> : <App />}
  </StrictMode>,
)
