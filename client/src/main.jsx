import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { Toaster } from 'react-hot-toast'
import store from './app/store'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
      <Toaster
        position='bottom-right'
        toastOptions={{
          className: 'toast-custom',
          success: {
            iconTheme: { primary: '#10B981', secondary: '#1E1A48' },
          },
          error: {
            iconTheme: { primary: '#EF4444', secondary: '#1E1A48' },
          },
          duration: 4000,
        }}
      />
    </Provider>
  </StrictMode>
)