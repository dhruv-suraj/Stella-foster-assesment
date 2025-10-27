import { LayoutDashboard, TrendingUp, Layers, FlaskConical, MessageCircle, LogOut, Settings, User, Zap } from 'lucide-react';
import Overview from './pages/Overview';
import Metrics from './pages/Metrics';
import StructuredOutputs from './pages/StructuredOutputs';
import TestSuites from './pages/TestSuites';
import CallLogs from './pages/CallLogs';
import Onboarding from './pages/Onboarding';
import Profile from './pages/Profile';
import AssistantSelector from './components/AssistantSelector';
import Sidebar from './components/dashboard/Sidebar';

const VAPI_PHONE_NUMBER_ID = import.meta.env.VITE_VAPI_PHONE_NUMBER_ID || '';

const SHELL_STYLE = {
  display: 'flex',
  minHeight: '100vh',
  color: '#f5f5f5',
  background: 'linear-gradient(135deg, #040404 0%, #090909 45%, #0d0d0f 100%)',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif',
};

const HEADER_STYLE = {
  padding: '24px 48px',
  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
  background: 'rgba(5, 5, 5, 0.72)',
  backdropFilter: 'blur(14px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  boxShadow: '0 26px 48px rgba(0, 0, 0, 0.35)',
};

const MAIN_STYLE = {
  flex: 1,
  overflow: 'auto',
  padding: '48px',
  position: 'relative',
};

const MAIN_BACKDROP_STYLE = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  background: 'radial-gradient(circle at 20% 20%, rgba(255, 79, 0, 0.12), transparent 55%), radial-gradient(circle at 80% 0%, rgba(248, 161, 69, 0.08), transparent 60%)',
};

const MAIN_INNER_STYLE = {
  position: 'relative',
  zIndex: 1,
};

const STATUS_BADGE_STYLE = {
  border: '1px solid rgba(255, 255, 255, 0.08)',
  borderRadius: '999px',
  padding: '10px 18px',
  fontSize: '11px',
  letterSpacing: '0.28em',
  textTransform: 'uppercase',
  color: 'rgba(255, 255, 255, 0.65)',
};

const LOGOUT_BUTTON_STYLE = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '12px 18px',
  borderRadius: '999px',
  border: 'none',
  background: 'linear-gradient(135deg, rgba(255, 79, 0, 0.82), rgba(248, 161, 69, 0.74))',
  color: '#050505',
  fontSize: '13px',
  fontWeight: 700,
  cursor: 'pointer',
  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
  boxShadow: '0 18px 46px rgba(255, 79, 0, 0.35)',
};

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'metrics', label: 'Metrics', icon: TrendingUp },
  { id: 'structured-outputs', label: 'Structured Outputs', icon: Layers },
  { id: 'test-suites', label: 'Test Suites', icon: FlaskConical },
  { id: 'call-logs', label: 'Call Logs', icon: MessageCircle },
  { id: 'profile', label: 'Profile', icon: User },
];

const devOnlyNavItems = [
  { id: 'onboarding', label: 'Onboarding', icon: Zap },
];

export default function Dashboard({
  currentPage,
  setCurrentPage,
  callHistory,
  addToCallHistory,
  selectedAssistant,
  onAssistantChange,
  assistantDetails,
  vapiPublicKey,
  vapiPrivateKey,
  onLogout,
  user,
  token,
}) {
  // Get nav items based on user role
  const getUserNavItems = () => {
    const items = [...navItems];
    if (user?.role === 'owner') {
      items.splice(5, 0, ...devOnlyNavItems); // Insert after metrics/before profile
    }
    return items;
  };
  const renderPage = () => {
    switch (currentPage) {
      case 'overview':
        return (
          <Overview
            vapiPublicKey={vapiPublicKey}
            vapiPrivateKey={vapiPrivateKey}
            vapiPhoneNumberId={VAPI_PHONE_NUMBER_ID}
            selectedAssistant={selectedAssistant}
            assistantDetails={assistantDetails}
            addToCallHistory={addToCallHistory}
            callHistory={callHistory}
            onAssistantChange={onAssistantChange}
            user={user}
            token={token}
          />
        );
      case 'metrics':
        return <Metrics callHistory={callHistory} />;
      case 'structured-outputs':
        return <StructuredOutputs callHistory={callHistory} />;
      case 'test-suites':
        return <TestSuites callHistory={callHistory} />;
      case 'call-logs':
        return <CallLogs callHistory={callHistory} vapiPrivateKey={vapiPrivateKey} token={token} user={user} />;
      case 'onboarding':
        return (
          <Onboarding
            token={token}
            organizationId={user?.organization_id}
          />
        );
      case 'profile':
        return (
          <Profile
            token={token}
            organizationId={user?.organization_id}
            userEmail={user?.email}
          />
        );
      default:
        return (
          <Overview
            vapiPublicKey={vapiPublicKey}
            vapiPrivateKey={vapiPrivateKey}
            vapiPhoneNumberId={VAPI_PHONE_NUMBER_ID}
            selectedAssistant={selectedAssistant}
            assistantDetails={assistantDetails}
            addToCallHistory={addToCallHistory}
            callHistory={callHistory}
            onAssistantChange={onAssistantChange}
            user={user}
            token={token}
          />
        );
    }
  };

  const getAllNavItems = getUserNavItems();
  const getPageTitle = () => getAllNavItems.find((item) => item.id === currentPage)?.label || 'Overview';

  return (
    <div style={SHELL_STYLE}>
      <Sidebar items={getAllNavItems} activeId={currentPage} onSelect={setCurrentPage} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
        <header style={HEADER_STYLE}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flex: 1 }}>
            <h2 style={{ margin: 0, fontSize: '26px', fontWeight: 700, letterSpacing: '-0.04em' }}>{getPageTitle()}</h2>
            {currentPage === 'overview' && user?.role === 'owner' && (
              <div style={{ flex: 1, maxWidth: '360px' }}>
                <AssistantSelector
                  vapiPublicKey={vapiPublicKey}
                  selectedAssistantId={selectedAssistant?.id}
                  onAssistantChange={onAssistantChange}
                  assistantDetails={assistantDetails}
                />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={STATUS_BADGE_STYLE}>
              {callHistory.length > 0 ? `${callHistory.length} calls` : 'No calls yet'}
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                style={LOGOUT_BUTTON_STYLE}
                onMouseEnter={(event) => {
                  event.currentTarget.style.transform = 'translateY(-2px)';
                  event.currentTarget.style.boxShadow = '0 26px 56px rgba(255, 79, 0, 0.42)';
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.transform = 'translateY(0)';
                  event.currentTarget.style.boxShadow = LOGOUT_BUTTON_STYLE.boxShadow;
                }}
              >
                <LogOut size={16} /> Logout
              </button>
            )}
          </div>
        </header>

        <main style={MAIN_STYLE}>
          <div style={MAIN_BACKDROP_STYLE} />
          <div style={MAIN_INNER_STYLE}>{renderPage()}</div>
        </main>
      </div>
    </div>
  );
}
