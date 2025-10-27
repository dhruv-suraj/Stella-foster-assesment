import ReactDOM from 'react-dom/client';
import App from './App.js';
import DashboardApp from './dashboard/DashboardApp.jsx';
import './index.css';

const rawBasePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const pathName = window.location.pathname;
const strippedPath = rawBasePath && pathName.startsWith(rawBasePath)
  ? pathName.slice(rawBasePath.length)
  : pathName;
const normalizedPath = strippedPath.replace(/^\/+/, '');
const isDashboardRoute = normalizedPath.startsWith('dashboard');

ReactDOM.createRoot(document.getElementById('root')).render(
  isDashboardRoute ? <DashboardApp /> : <App />
);
