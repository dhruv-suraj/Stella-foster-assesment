import { useState } from 'react';
import { ArrowLeft, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { API_URL } from '../config/api';
import styles from './SignInPage.module.css';

export default function SignInPage({ onBack, onSignIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSignIn = async (event) => {
    event.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Invalid credentials');
      }

      const data = await response.json();

      // Store token and user in localStorage
      localStorage.setItem('accessToken', data.tokens.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Call the parent callback
      onSignIn();
    } catch (err) {
      setError(err.message || 'Sign in failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <button type="button" onClick={onBack} className={styles.backButton}>
        <ArrowLeft size={16} />
        Back
      </button>

      <div className={styles.content}>
        <section className={styles.intro}>
          <span className={styles.tag}>
            <span>Grahm Bell Platform</span>
          </span>
          <h1 className={styles.heading}>Sign in to continue the conversation</h1>
          <p className={styles.description}>
            Manage live phone agents, review transcripts, and tune every interaction with our studio-grade controls—all from one elegant dashboard.
          </p>
          <ul className={styles.highlights}>
            <li className={styles.highlightItem}>Instant access to real-time call analytics</li>
            <li className={styles.highlightItem}>Secure transcript library with export tools</li>
            <li className={styles.highlightItem}>Configure assistants, flows, and guardrails</li>
          </ul>
        </section>

        <div className={styles.card}>
          <header className={styles.cardHeader}>
            <div className={styles.emoji}>🎤</div>
            <h2 className={styles.title}>Welcome back</h2>
            <p className={styles.subtitle}>Enter your credentials to access Grahm Bell</p>
          </header>

          {error && <div className={styles.error}>{error}</div>}

          <form onSubmit={handleSignIn} className={styles.form}>
            <div className={styles.inputGroup}>
              <label className={styles.label} htmlFor="email">
                Email Address
              </label>
              <div className={styles.inputWrapper}>
                <Mail className={styles.icon} size={18} aria-hidden="true" />
                <input
                  id="email"
                  className={styles.input}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.label} htmlFor="password">
                Password
              </label>
              <div className={styles.inputWrapper}>
                <Lock className={styles.icon} size={18} aria-hidden="true" />
                <input
                  id="password"
                  className={styles.input}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className={styles.togglePassword}
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className={styles.formMeta}>
              <label className={styles.remember} htmlFor="remember">
                <input id="remember" type="checkbox" className={styles.checkbox} />
                Keep me signed in
              </label>
              <button type="button" className={styles.linkButton}>
                Forgot password?
              </button>
            </div>

            <button type="submit" className={styles.submitButton} disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className={styles.footer}>
            <p style={{ fontSize: '14px', color: '#666', textAlign: 'center', margin: 0 }}>
              Contact your administrator if you need access
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
