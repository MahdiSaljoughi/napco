import Link from 'next/link'

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "Napco";

export function Brand({className = ""}: { className?: string }) {
  return (
    <Link href="/">
      <div className={`group inline-flex items-center gap-2.5 select-none ${className}`}>
        <div
          className="relative flex items-center justify-center size-9 rounded-[10px] bg-primary text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-300 group-hover:scale-105 group-hover:shadow-md group-hover:shadow-primary/30">
          <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 shrink-0">
            <rect
              x="6.5"
              y="11"
              width="5"
              height="10"
              rx="1.8"
              className="fill-primary-foreground transition-all duration-300 group-hover:y-[10px] group-hover:h-[12px]"
              opacity="0.98"
            />
            <rect
              x="13.5"
              y="12"
              width="5"
              height="8"
              rx="1.8"
              className="fill-primary-foreground transition-all duration-300 group-hover:y-[11px] group-hover:h-[10px]"
              opacity="0.82"
            />
            <rect
              x="20.5"
              y="13"
              width="5"
              height="6"
              rx="1.8"
              className="fill-primary-foreground transition-all duration-300 group-hover:y-[12px] group-hover:h-[8px]"
              opacity="0.48"
            />
          </svg>
        </div>

        <div className="flex flex-col leading-none mt-1">
          <span
            className="text-lg font-extrabold tracking-tight text-foreground transition-colors group-hover:text-primary">
            {APP_NAME}
          </span>
        </div>
      </div>
    </Link>
  );
}