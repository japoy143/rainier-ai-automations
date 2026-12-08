import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { IconContext } from '@phosphor-icons/react'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IconContext.Provider value={{ weight: 'duotone' }}>
      <App />
    </IconContext.Provider>
  </StrictMode>,
)
