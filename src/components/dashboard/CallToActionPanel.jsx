export default function CallToActionPanel({
  title = 'Ready to Call',
  subtitle = 'Enter a phone number to start',
  onCall,
  isCallDisabled,
  buttonLabel = 'Start Call',
  buttonVariant = 'primary',
  icon,
  buttonIcon,
  children,
}) {
  const gradientClass =
    buttonVariant === 'danger'
      ? 'from-rose-500 via-rose-600 to-rose-700'
      : 'from-accent-primary via-accent-secondary to-accent-tertiary';

  const iconNode =
    icon ?? (
      <svg
        width="36"
        height="36"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow"
      >
        <path
          d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C12.4 21 3 11.6 3 3a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z"
          fill="currentColor"
        />
      </svg>
    );

  return (
    <section className="flex flex-col items-center justify-center rounded-container bg-background-secondary/80 p-12 text-center shadow-lg">
      <h3 className="text-3xl font-semibold text-text-primary">{title}</h3>
      <p className="mt-3 text-lg text-text-secondary">{subtitle}</p>

      <div className="mt-10 flex flex-col items-center gap-6">
        <div className="relative">
          <div
            className={`flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br ${gradientClass} text-white animate-pulse-slow transition hover:animate-none hover:shadow-glow`}
          >
            {iconNode}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled={isCallDisabled}
            onClick={onCall}
            className={`flex items-center gap-2 rounded-button bg-gradient-to-r ${gradientClass} px-6 py-3 text-sm font-semibold text-text-primary transition hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-60`}
          >
            {buttonIcon}
            <span>{buttonLabel}</span>
          </button>
          {children}
        </div>
      </div>
    </section>
  );
}
