import { useCallback, useState, useEffect } from 'react';
import Dashboard from '../Dashboard.jsx';
import { vapiService } from '../services/vapiService';

const DASHBOARD_DEFAULT_PAGE = 'overview';

export default function DashboardApp() {
  const [currentPage, setCurrentPage] = useState(DASHBOARD_DEFAULT_PAGE);
  const [callHistory, setCallHistory] = useState([]);
  const [selectedAssistant, setSelectedAssistant] = useState(null);
  const [assistantDetails, setAssistantDetails] = useState(null);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const vapiPublicKey = import.meta.env.VITE_VAPI_PUBLIC_KEY || '';
  const vapiPrivateKey = import.meta.env.VITE_VAPI_PRIVATE_KEY || '';

  // Initialize auth from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('accessToken');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Failed to parse stored user data:', error);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
      }
    }

    setIsLoading(false);
  }, []);

  const addToCallHistory = useCallback((record) => {
    setCallHistory((previous) => [record, ...previous]);
  }, []);

  const handleAssistantChange = useCallback(async (assistant) => {
    setSelectedAssistant(assistant);

    if (!assistant?.id) {
      setAssistantDetails(null);
      return;
    }

    // For owners/developers, fetch details from VAPI using the VAPI ID
    // For clients, the assistant details are already stored in the database
    if (user?.role === 'owner' && vapiPrivateKey) {
      try {
        const details = await vapiService.getAssistantDetails(assistant.id, vapiPrivateKey);
        setAssistantDetails(details);
      } catch (error) {
        console.error('Failed to fetch assistant details from VAPI', error);
        setAssistantDetails(null);
      }
    } else {
      // For clients, use the assistant object directly (it has all needed details from database)
      setAssistantDetails(assistant);
    }
  }, [user?.role, vapiPrivateKey]);

  const handleLogout = useCallback(() => {
    // Clear localStorage
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');

    // Reset state
    setCurrentPage(DASHBOARD_DEFAULT_PAGE);
    setSelectedAssistant(null);
    setAssistantDetails(null);
    setCallHistory([]);
    setUser(null);
    setToken(null);

    // Redirect to home
    window.location.href = import.meta.env.BASE_URL || '/';
  }, []);

  if (isLoading) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#000' }}>Loading...</div>;
  }

  return (
    <Dashboard
      currentPage={currentPage}
      setCurrentPage={setCurrentPage}
      callHistory={callHistory}
      addToCallHistory={addToCallHistory}
      selectedAssistant={selectedAssistant}
      onAssistantChange={handleAssistantChange}
      assistantDetails={assistantDetails}
      vapiPublicKey={vapiPublicKey}
      vapiPrivateKey={vapiPrivateKey}
      onLogout={handleLogout}
      user={user}
      token={token}
    />
  );
}
