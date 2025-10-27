import './global.css';
import { useState } from 'react';
import Header from './components/Header/Header.jsx';
import Hero from './components/Hero/Hero.jsx';
import BrandMarquee from './components/BrandMarquee/BrandMarquee.jsx';
import FeatureShowcase from './components/FeatureShowcase/FeatureShowcase.jsx';
import LaunchSection from './components/LaunchSection/LaunchSection.jsx';
import PerformanceSection from './components/PerformanceSection/PerformanceSection.jsx';
import Testimonials from './components/Testimonials/Testimonials.jsx';
import CTASection from './components/CTASection/CTASection.jsx';
import Footer from './components/Footer/Footer.jsx';
import CookieBanner from './components/CookieBanner/CookieBanner.jsx';
import SignInPage from './pages/SignInPage.jsx';
import CreateAccountPage from './pages/CreateAccountPage.jsx';

export default function App() {
  const [authView, setAuthView] = useState('landing');

  const navigateToSignIn = () => setAuthView('signIn');
  const navigateToCreate = () => setAuthView('create');
  const navigateToLanding = () => setAuthView('landing');

  const completeAuthFlow = () => {
    window.location.pathname = '/dashboard';
  };

  if (authView === 'signIn') {
    return (
      <SignInPage
        onBack={navigateToLanding}
        onSignIn={completeAuthFlow}
        onCreateAccount={navigateToCreate}
      />
    );
  }

  if (authView === 'create') {
    return (
      <CreateAccountPage
        onBack={navigateToLanding}
        onSignIn={navigateToSignIn}
        onAccountCreated={completeAuthFlow}
      />
    );
  }

  return (
    <div className="app-shell">
      <Header onDemoClick={navigateToSignIn} />
      <main>
        <Hero onDemoClick={navigateToSignIn} />
        <BrandMarquee />
        <FeatureShowcase />
        <LaunchSection />
        <PerformanceSection />
        <Testimonials />
        <CTASection />
      </main>
      <Footer />
      <CookieBanner />
    </div>
  );
}
