import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex max-w-6xl items-baseline justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="font-display text-xl font-bold">
          Event Desk
        </Link>

        <span className="text-sm text-soft">Larkmoor Hotel, events office</span>
      </div>
    </header>
  );
}
