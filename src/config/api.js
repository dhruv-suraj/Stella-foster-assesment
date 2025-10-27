// API Configuration
// Supports both local development and production environments

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const VAPI_PUBLIC_KEY = import.meta.env.VITE_VAPI_PUBLIC_KEY;

export { API_URL, VAPI_PUBLIC_KEY };
