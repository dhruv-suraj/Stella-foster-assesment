import { useState } from 'react';
import styles from './Header.module.css';

const navLinks = [
  { label: 'Product', href: '#product' },
  { label: 'Solutions', href: '#solutions' },
  { label: 'Customers', href: '#customers' },
  { label: 'Resources', href: '#resources' },
];

export default function Header({ onDemoClick }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.headerInner}`}>
        <a className={styles.logo} href="#top" aria-label="GRAHM BELL home">
          <span className={styles.logoMark}>✶</span>
          <span className={styles.logoType}>GRAHM BELL</span>
        </a>

        <nav className={styles.desktopNav} aria-label="Primary">
          {navLinks.map((link) => (
            <a key={link.label} href={link.href} className={styles.navLink}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className={styles.actions}>
          <button className={`${styles.search} subtle-scale-on-hover`} type="button">
            <span className={styles.searchIcon} aria-hidden="true">⌕</span>
            <span>Search Grahm Bell</span>
          </button>
          <a href="#contact" className={styles.secondaryAction}>
            Contact Sales
          </a>
          <button
            onClick={onDemoClick}
            className={`button button-primary ${styles.primaryAction}`}
            style={{ border: 'none', background: 'inherit', cursor: 'pointer', padding: 0 }}
          >
            View Demo
          </button>
        </div>

        <button
          className={styles.mobileToggle}
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMenuOpen}
        >
          <span></span>
          <span></span>
        </button>
      </div>

      <div className={`${styles.mobileNav} ${isMenuOpen ? styles.mobileNavOpen : ''}`}>
        <nav className={styles.mobileNavContent}>
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className={styles.mobileNavLink}
              onClick={() => setIsMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <div className={styles.mobileActions}>
            <a href="#contact" className={styles.mobileContact}>
              Contact Sales
            </a>
            <button
              onClick={() => {
                onDemoClick();
                setIsMenuOpen(false);
              }}
              className={`button button-primary ${styles.mobileCta}`}
              style={{ border: 'none', background: 'inherit', cursor: 'pointer', padding: 0, width: '100%' }}
            >
              View Demo
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
