import { CheckCircle2 } from 'lucide-react';
import { appConfig } from '@/src/app/config';
import { BRAND } from '@/src/constants/brand';

function SpotzaLogoPlaceholder() {
  return (
    <div
      className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--spotza-deep-forest)] shadow-sm"
      aria-label="SPOTZA logo mark"
    >
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="4"
          y="4"
          width="28"
          height="28"
          rx="8"
          stroke="#20C982"
          strokeWidth="2.5"
        />
        <path
          d="M14 25V11H19.5C22.2614 11 24.5 13.0147 24.5 15.5C24.5 17.9853 22.2614 20 19.5 20H14"
          stroke="#DDF7EA"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="24" r="2.25" fill="#20C982" />
      </svg>
    </div>
  );
}

export function FoundationVerificationPage() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[var(--spotza-warm-white)] px-6 py-12 text-[var(--spotza-text-primary)]">
      <section
        aria-labelledby="spotza-brand-title"
        className="w-full max-w-md rounded-2xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-10 text-center shadow-[0_8px_30px_rgba(16,45,37,0.05)]"
      >
        <div className="mb-6 flex justify-center">
          <SpotzaLogoPlaceholder />
        </div>

        <h1
          id="spotza-brand-title"
          className="text-3xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)]"
        >
          {BRAND.name}
        </h1>

        <p className="mt-2 text-base font-medium text-[var(--spotza-secondary-green)]">
          {BRAND.tagline}
        </p>

        <div className="my-7 h-px w-full bg-[var(--spotza-border-subtle)]" />

        <p className="text-lg font-bold text-[var(--spotza-text-primary)]">
          {BRAND.foundationStatusMessage}
        </p>

        <div className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--spotza-mint)] px-3.5 py-2 text-xs font-semibold text-[var(--spotza-deep-forest)]">
          <CheckCircle2
            className="h-4 w-4 text-[var(--spotza-emerald)]"
            aria-hidden="true"
          />
          <span>
            {appConfig.isDevelopment ? 'Development Mode Active' : 'Build Verified'}
          </span>
          <span aria-hidden="true" className="text-[var(--spotza-text-secondary)]">
            ·
          </span>
          <span className="capitalize text-[var(--spotza-secondary-green)]">
            {appConfig.environment}
          </span>
        </div>
      </section>
    </main>
  );
}
