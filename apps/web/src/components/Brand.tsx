import { Link } from 'react-router';

export function Brand({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="marca">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#1E2638" />
        <path d="M8 20h16" stroke="#F0C987" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 20a5 5 0 0 1 10 0" fill="#F0C987" />
        <path d="M21 6v11l2-2 2 2V6z" fill="#8A2F3C" />
      </svg>
      Aconselhamento Bíblico
    </Link>
  );
}
