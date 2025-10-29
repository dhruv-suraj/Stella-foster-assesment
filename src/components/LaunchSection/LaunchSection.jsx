import useReveal from '../../hooks/useReveal';
import styles from './LaunchSection.module.css';

const checklist = [
  'Simulate production calls before launch.',
  'Review transcripts with built-in quality scoring.',
  'Fine-tune tone and policies with a no-code editor.',
  'Push updates instantly across phone and chat.',
];

export default function LaunchSection({ onDemoClick }) {
  const [ref, isVisible] = useReveal();

  return (
    <section id="solutions" className={`section-spacing ${styles.launchSection}`} ref={ref}>
      <div className={`container ${styles.launchInner}`}>
        <div className={`fade-in-up ${isVisible ? 'is-visible' : ''}`}>
          <span className={styles.sectionLabel}>ORCHESTRATE WITH CONFIDENCE</span>
          <h2>Test, refine, and launch with confidence</h2>
          <p>
            Preview the voice before it goes live. Test calls, review transcripts, and give policy updates in minutes not sprints.
            Every adjustment instantly cascades across channels.
          </p>
          <div className={styles.checklist}>
            {checklist.map((item) => (
              <div key={item} className={styles.checkItem}>
                <span aria-hidden="true">✓</span>
                <p>{item}</p>
              </div>
            ))}
          </div>
          <div className={styles.links}>
            <a href="#contact" className="button button-primary">
              Start free trial
            </a>
            <button
              onClick={onDemoClick}
              className="button button-ghost"
            >
              Book a Demo
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
