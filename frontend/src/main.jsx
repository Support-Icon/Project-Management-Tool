import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <App />
        <Toaster
          position="top-right"
          gutter={10}
          toastOptions={{
            duration: 3400,
            style: {
              fontFamily:
                '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif',
              borderRadius: '14px',
              fontSize: '13.5px',
              fontWeight: 500,
              letterSpacing: '-0.01em',
              padding: '10px 14px',
              color: '#1D1D1F',
              background: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              boxShadow: '0 8px 28px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.05)',
            },
            success: {
              iconTheme: { primary: '#6BA32A', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#E31C3D', secondary: '#fff' },
            },
          }}
        />
      </BrowserRouter>
    </MotionConfig>
  </React.StrictMode>
);
