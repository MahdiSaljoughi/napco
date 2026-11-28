const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "Napco";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 shrink-0">
        <rect width="32" height="32" rx="9" className="fill-primary" />
        <rect
          x="6.5"
          y="12"
          width="5"
          height="8"
          rx="1.8"
          fill="white"
          opacity="0.95"
        />
        <rect
          x="13.5"
          y="12"
          width="5"
          height="8"
          rx="1.8"
          fill="white"
          opacity="0.95"
        />
        <rect
          x="20.5"
          y="12"
          width="5"
          height="8"
          rx="1.8"
          fill="white"
          opacity="0.4"
        />
      </svg>
      <span className="text-lg font-bold tracking-tight">{APP_NAME}</span>
    </div>
  );
}
