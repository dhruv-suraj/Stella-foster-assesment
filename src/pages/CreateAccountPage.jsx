import { useState } from 'react';
import {
  ArrowLeft,
  User,
  Building,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import styles from './SignInPage.module.css';

export default function CreateAccountPage({ onBack, onSignIn, onAccountCreated }) {
  const [formValues, setFormValues] = useState({
    name: '',
    company: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field) => (event) => {
    setFormValues((previous) => ({ ...previous, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');

    if (Object.values(formValues).some((value) => !value.trim())) {
      setError('Please complete all fields');
      return;
    }

    if (formValues.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    if (formValues.password !== formValues.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!acceptTerms) {
      setError('Please accept the terms to continue');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      if (onAccountCreated) {
        onAccountCreated({
          ...formValues,
        });
      }
    }, 1200);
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
            <ShieldCheck size={14} />
            Enterprise Ready
          </span>
          <h1 className={styles.heading}>Create your Grahm Bell workspace</h1>
          <p className={styles.description}>
            Spin up secure phone automations, invite collaborators, and orchestrate end-to-end conversations with realtime guardrails.
          </p>
          <ul className={styles.highlights}>
            <li className={styles.highlightItem}>Provision AI phone lines with custom personas</li>
            <li className={styles.highlightItem}>Review transcripts and analytics across every call</li>
            <li className={styles.highlightItem}>Integrate CRM, ticketing, and data pipelines in minutes</li>
          </ul>
        </section>

        <div className={styles.card}>
          <header className={styles.cardHeader}>
            <div className={styles.emoji}>🚀</div>
            <h2 className={styles.title}>Let&rsquo;s get you started</h2>
            <p className={styles.subtitle}>Gather a few details so we can personalize your workspace</p>
          </header>

          {error && <div className={styles.error}>{error}</div>}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.inputGrid}>
              <div className={styles.inputGroup}>
                <label className={styles.label} htmlFor="name">
                  Full Name
                </label>
                <div className={styles.inputWrapper}>
                  <User className={styles.icon} size={18} aria-hidden="true" />
                  <input
                    id="name"
                    className={styles.input}
                    type="text"
                    autoComplete="name"
                    value={formValues.name}
                    onChange={updateField('name')}
                    placeholder="Jordan Lee"
                  />
                </div>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label} htmlFor="company">
                  Company
                </label>
                <div className={styles.inputWrapper}>
                  <Building className={styles.icon} size={18} aria-hidden="true" />
                  <input
                    id="company"
                    className={styles.input}
                    type="text"
                    autoComplete="organization"
                    value={formValues.company}
                    onChange={updateField('company')}
                    placeholder="Acme Support"
                  />
                </div>
              </div>
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.label} htmlFor="email">
                Work Email
              </label>
              <div className={styles.inputWrapper}>
                <Mail className={styles.icon} size={18} aria-hidden="true" />
                <input
                  id="email"
                  className={styles.input}
                  type="email"
                  autoComplete="email"
                  value={formValues.email}
                  onChange={updateField('email')}
                  placeholder="you@company.com"
                />
              </div>
              <span className={styles.helperText}>We&rsquo;ll send a verification link to this address.</span>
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
                  autoComplete="new-password"
                  value={formValues.password}
                  onChange={updateField('password')}
                  placeholder="Create a password"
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

            <div className={styles.inputGroup}>
              <label className={styles.label} htmlFor="confirmPassword">
                Confirm Password
              </label>
              <div className={styles.inputWrapper}>
                <Lock className={styles.icon} size={18} aria-hidden="true" />
                <input
                  id="confirmPassword"
                  className={styles.input}
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={formValues.confirmPassword}
                  onChange={updateField('confirmPassword')}
                  placeholder="Re-enter password"
                />
                <button
                  type="button"
                  className={styles.togglePassword}
                  onClick={() => setShowConfirmPassword((previous) => !previous)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <label className={styles.remember} htmlFor="consent">
              <input
                id="consent"
                type="checkbox"
                className={styles.checkbox}
                checked={acceptTerms}
                onChange={(event) => setAcceptTerms(event.target.checked)}
              />
              I agree to the Grahm Bell Terms of Service and Privacy Policy.
            </label>

            <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className={styles.terms}>
            By proceeding you agree to receive onboarding communications. You can unsubscribe at any time.
          </p>

          <div className={styles.footer}>
            Already have an account?{' '}
            <button type="button" className={styles.linkButton} onClick={onSignIn}>
              Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
