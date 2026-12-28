import Link from 'next/link';

export function NotFoundNotice() {
  return (
    <section className="max-w-prose py-16">
      <h1 className="font-display text-3xl font-semibold">There is no request here</h1>

      <p className="mt-3 text-soft">The link may be incomplete, or the request was removed.</p>

      <Link href="/" className="mt-6 inline-block font-semibold text-action underline">
        Back to the inbox
      </Link>
    </section>
  );
}
