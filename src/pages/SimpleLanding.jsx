import { useState } from 'react';
import { Mic, MessageSquare, Brain, Zap } from 'lucide-react';
import './SimpleLanding.css';

export default function SimpleLanding() {
  const [isHovering, setIsHovering] = useState(false);

  const goToDashboard = () => {
    window.location.href = '/dashboard';
  };

  return (
    <div className="simple-landing">
      {/* Minimal Header */}
      <header className="simple-header">
        <div className="header-content">
          <h1 className="logo">Voice AI</h1>
          <button className="cta-button" onClick={goToDashboard}>
            Try Demo
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">
            Have natural conversations
            <br />
            with an AI assistant
          </h1>
          <p className="hero-subtitle">
            Real-time voice conversations powered by AI.
            <br />
            Context-aware. Function-enabled. Built for humans.
          </p>
          <button
            className="primary-cta"
            onClick={goToDashboard}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
          >
            <Mic size={20} />
            Start Talking
          </button>
        </div>
      </section>

      {/* Features - Simple Grid */}
      <section className="features">
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">
              <Mic size={24} />
            </div>
            <h3>Voice Conversations</h3>
            <p>Speak naturally and hear responses in real-time. No typing required.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">
              <MessageSquare size={24} />
            </div>
            <h3>Conversation History</h3>
            <p>Access all your past conversations. Pick up right where you left off.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">
              <Brain size={24} />
            </div>
            <h3>Context Awareness</h3>
            <p>The AI remembers your conversations and references past context.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">
              <Zap size={24} />
            </div>
            <h3>Function Calling</h3>
            <p>Take actions and retrieve information through intelligent function calls.</p>
          </div>
        </div>
      </section>

      {/* Simple CTA */}
      <section className="cta-section">
        <h2>Ready to experience voice AI?</h2>
        <p>Start a conversation in seconds. No sign-up required.</p>
        <button className="primary-cta" onClick={goToDashboard}>
          Launch Demo
        </button>
      </section>

      {/* Minimal Footer */}
      <footer className="simple-footer">
        <p>Voice AI Assistant • Built with React & VAPI</p>
      </footer>
    </div>
  );
}
