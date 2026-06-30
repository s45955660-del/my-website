import { Link, useNavigate } from 'react-router-dom';
import { loadSession, clearSession } from '../utils/session';

function ChevronBackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14.5 5.5L8 12l6.5 6.5"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface LayoutProps {
  children: React.ReactNode;
  mode?: 'home' | 'detail';
  subtitle?: string;
  backTo?: string;
  actions?: React.ReactNode;
}

export default function Layout({
  children,
  mode = 'home',
  subtitle,
  backTo = '/',
  actions,
}: LayoutProps) {
  const session = loadSession();
  const navigate = useNavigate();

  const logout = () => {
    clearSession();
    navigate('/login');
  };

  const isDetail = mode === 'detail';

  return (
    <div className="relative min-h-[100dvh]">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-br from-brand-50 via-[#FFF9F4] to-brand-100/80" />
      <div className="pointer-events-none fixed -left-24 top-20 -z-10 h-72 w-72 rounded-full bg-brand-300/25 blur-3xl" />
      <div className="pointer-events-none fixed -right-20 bottom-32 -z-10 h-80 w-80 rounded-full bg-orange-300/20 blur-3xl" />
      <div className="pointer-events-none fixed left-1/2 top-0 -z-10 h-48 w-[120%] -translate-x-1/2 bg-gradient-to-b from-brand-200/30 to-transparent" />

      <header className="sticky top-0 z-40 overflow-visible border-b border-white/30 bg-gradient-to-r from-brand-400/95 via-brand-500/95 to-[#FF8C42]/95 shadow-[0_4px_24px_rgba(255,112,32,0.25)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
          <div className="min-w-0 flex-1">
            {isDetail ? (
              <Link
                to={backTo}
                className="inline-flex items-center gap-0.5 text-[17px] font-medium text-white/95 transition hover:text-white"
              >
                <ChevronBackIcon />
                <span>宠物主页</span>
              </Link>
            ) : (
              <>
                <h1 className="text-xl font-bold tracking-tight text-white md:text-2xl">
                  {session?.classLabel ?? '我的班级'}
                </h1>
                <p className="mt-0.5 truncate text-sm text-white/80">
                  {subtitle ?? (session ? `${session.teacherName} 老师` : '')}
                </p>
              </>
            )}
          </div>
          <div className="relative flex shrink-0 items-center gap-2 overflow-visible">
            {actions}
            {!isDetail && (
              <button
                type="button"
                onClick={logout}
                className="rounded-xl bg-white/15 px-3 py-1.5 text-sm font-medium text-white/90 backdrop-blur-sm transition hover:bg-white/25"
              >
                退出
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 pb-24">{children}</main>
    </div>
  );
}
