import useReveal from '../../hooks/useReveal';
import styles from './CTASection.module.css';

export default function CTASection({ onDemoClick }) {
  const [ref, isVisible] = useReveal();

  return (
    <section className={styles.cta} ref={ref}>
      <div className={`container ${styles.ctaInner} fade-in-up ${isVisible ? 'is-visible' : ''}`}>
        <div>
          <span className={styles.sectionLabel}>READY WHEN YOU ARE</span>
          <h2>See Grahm Bell on your calls this week</h2>
          <p>
            Pair with an onboarding specialist, import your knowledge base, and launch your first intents in days. Your customers
            feel the difference immediately.
          </p>
        </div>
        <div className={styles.actions}>
          <button onClick={onDemoClick} className="button button-primary">
            Book a demo
          </button>
        </div>
      </div>
    </section>
  );
}
