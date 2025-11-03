import useReveal from '../../hooks/useReveal';
import styles from './Hero.module.css';

const highlights = [
  'Natural conversations, instant answers.',
  'Resolving phone cases without human handoff.',
  'Tone-aware, brand-aligned speech in multiple languages.',
];

const stats = [];

const trustIndicators = [
  { icon: '✓', text: 'Enterprise-grade Security' },
  { icon: '✓', text: 'Real-time Analytics Dashboard' },
  { icon: '✓', text: 'Available Worldwide' },
];

export default function Hero({ onDemoClick }) {
  const [heroRef, isHeroVisible] = useReveal();
  const [statsRef, areStatsVisible] = useReveal();

  return (
    <section id="top" className={`${styles.hero} background-grid`} ref={heroRef}>
      <div className={`container ${styles.heroInner}`}>
        <div className={`${styles.copy} fade-in-up ${isHeroVisible ? 'is-visible' : ''}`}>
          <span className={styles.tag}>INTRODUCING GRAHM BELL</span>
          <h1>The #1 AI Agent for all customer service now on the phone</h1>
          <p>
            Grahm Bell delivers the warmth of a top-performing agent with the throughput of automation. Route calls instantly,
            remove IVR frustration, and deliver accurate resolutions in seconds.
          </p>
          <div className={styles.actions}>
            <a href="#contact" className={`button button-primary ${styles.primaryCta}`}>
              Contact Sales
            </a>
            <button
              onClick={onDemoClick}
              className={`button button-primary ${styles.secondaryCta}`}
            >
              View Demo
            </button>
          </div>
          <ul className={`${styles.highlights} staggered-children-reveal ${isHeroVisible ? 'is-visible' : ''}`}>
            {highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className={`${styles.visual} fade-in-up ${isHeroVisible ? 'is-visible' : ''}`}>
          <div className={styles.deviceFrame}>
            <div className={styles.deviceGlow}></div>
            <div className={styles.deviceTop}>Incoming Call · Grahm Bell Support</div>
            <div className={styles.deviceScreen}>
              <div className={styles.callAction}>Resolve issue with Grahm Bell</div>
              <div className={styles.waveform}>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>
              <div className={styles.callButtonRow}>
                <button type="button" className={styles.actionGhost}>Transfer</button>
                <button type="button" className={styles.actionPrimary}>End Call</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={`container ${styles.statsWrapper}`} ref={statsRef}>
        <div className={`${styles.trustBadges} fade-in-up ${areStatsVisible ? 'is-visible' : ''}`}>
          {trustIndicators.map((indicator, idx) => (
            <div key={idx} className={styles.trustBadge}>
              <span className={styles.trustIcon}>{indicator.icon}</span>
              <span className={styles.trustText}>{indicator.text}</span>
            </div>
          ))}
        </div>

        <div className={styles.floatingElements}>
          <div className={styles.floatingCircle1}></div>
          <div className={styles.floatingCircle2}></div>
          <div className={styles.floatingCircle3}></div>
        </div>
      </div>
    </section>
  );
}
