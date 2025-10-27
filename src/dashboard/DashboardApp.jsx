import { useCallback, useState } from 'react';
import Dashboard from '../Dashboard.jsx';
import { vapiService } from '../services/vapiService';

const DASHBOARD_DEFAULT_PAGE = 'overview';

export default function DashboardApp() {
  const [currentPage, setCurrentPage] = useState(DASHBOARD_DEFAULT_PAGE);
  const [callHistory, setCallHistory] = useState([]);
  const [selectedAssistant, setSelectedAssistant] = useState(null);
  const [assistantDetails, setAssistantDetails] = useState(null);

  const vapiPublicKey = import.meta.env.VITE_VAPI_PUBLIC_KEY || '';
  const vapiPrivateKey = import.meta.env.VITE_VAPI_PRIVATE_KEY || '';

  const addToCallHistory = useCallback((record) => {
    setCallHistory((previous) => [record, ...previous]);
  }, []);

  const handleAssistantChange = useCallback(async (assistant) => {
    setSelectedAssistant(assistant);

    if (!assistant?.id || !vapiPrivateKey) {
      setAssistantDetails(null);
      return;
    }

    try {
      const details = await vapiService.getAssistantDetails(assistant.id, vapiPrivateKey);
      setAssistantDetails(details);
    } catch (error) {
      console.error('Failed to fetch assistant details', error);
      setAssistantDetails(null);
    }
  }, [vapiPrivateKey]);

  const handleLogout = useCallback(() => {
    setCurrentPage(DASHBOARD_DEFAULT_PAGE);
    setSelectedAssistant(null);
    setAssistantDetails(null);
    setCallHistory([]);
    window.location.href = import.meta.env.BASE_URL || '/';
  }, []);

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
    />
  );
}
