import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import './app.css';
import App from './app';
import Settings from './apps/settings/settings';
import { restoreAppearance } from './core/system/appearance';
import reportWebVitals from './reportWebVitals';


const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
  },
  {
    path: '/internal/app/settings',
    loader: () => {
      restoreAppearance();
      return null;
    },
    element: <Settings />,
  },
]);

export default function AppRouting() {
  return (
    <div
      style={{
        height: '100%',
        color: 'white',
        backgroundColor: '#222',
        textAlign: 'center',
      }}
    >
      <RouterProvider router={router} />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('web-os'));
root.render(
  <React.StrictMode>
    <AppRouting />
  </React.StrictMode>
);

reportWebVitals();
