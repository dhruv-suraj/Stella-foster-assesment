import styles from './Sidebar.module.css';

export default function Sidebar({ items, activeId, onSelect }) {
  const currentYear = new Date().getFullYear();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logoBlock}>
        <div className={styles.logoBadge}>🎤</div>
        <div className={styles.logoTitle}>
          <h1 className={styles.logoName}>Grahm Bell</h1>
          <p className={styles.logoTagline}>Control Center</p>
        </div>
      </div>

      <nav className={styles.navList}>
        {items.map((item) => {
          const isActive = item.id === activeId;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect?.(item.id)}
              className={`${styles.navButton} ${isActive ? styles.navButtonActive : ''}`}
            >
              {Icon && (
                <Icon size={18} className={isActive ? styles.iconActive : styles.icon} />
              )}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className={styles.footer}>© {currentYear} Grahm Bell Platform</div>
    </aside>
  );
}
