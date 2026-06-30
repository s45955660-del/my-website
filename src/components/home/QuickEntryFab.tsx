interface QuickEntryFabProps {
  onClick: () => void;
}

export default function QuickEntryFab({ onClick }: QuickEntryFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="快速录入"
      className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-[0_8px_28px_rgba(255,112,32,0.45)] ring-2 ring-white/40 backdrop-blur-md transition hover:scale-105 hover:shadow-[0_12px_32px_rgba(255,112,32,0.5)] active:scale-95"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect x="9" y="3" width="6" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </button>
  );
}
