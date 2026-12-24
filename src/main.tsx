import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Normalize 127.0.0.1 to localhost so Google Sign-In redirect domain matches
if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
  const normalizedUrl = new URL(window.location.href);
  normalizedUrl.hostname = 'localhost';
  window.location.replace(normalizedUrl.toString());
} else {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
