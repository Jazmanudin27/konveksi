import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import GlobalSearchableSelect from './components/common/GlobalSearchableSelect.jsx'
import GlobalDatePicker from './components/common/GlobalDatePicker.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <GlobalSearchableSelect />
    <GlobalDatePicker />
  </StrictMode>,
)
