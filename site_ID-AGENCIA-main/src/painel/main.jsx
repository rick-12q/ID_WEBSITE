import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './painel.css';

ReactDOM.createRoot(document.getElementById('painel')).render(
  <React.StrictMode>
    <BrowserRouter basename={`${import.meta.env.BASE_URL}painel`}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
