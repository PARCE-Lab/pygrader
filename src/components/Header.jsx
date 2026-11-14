import { config } from '../config.js';

export default function Header() {
  return (
    <header className="site-header">
      <a className="brand" href="#/">
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
          <rect width="32" height="32" rx="7" fill="var(--brand)" />
          <path d="M9 11l5 5-5 5" fill="none" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 22h7" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        <span>
          <strong>{config.title}</strong>
          <small>{config.organization}</small>
        </span>
      </a>
      {config.homeUrl && (
        <a className="header-link" href={config.homeUrl}>
          ← {config.homeLabel}
        </a>
      )}
    </header>
  );
}
