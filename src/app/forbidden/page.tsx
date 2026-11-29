import Link from "next/link";

export default function Forbidden() {
  return (
    <div className="flex max-w-prose flex-col gap-3">
      <h1 className="font-serif text-3xl font-semibold">That page isn&apos;t for this account</h1>
      <p className="text-ink-soft">Your account doesn&apos;t have the role this page needs. Sign in with a different account, or head back home.</p>
      <Link href="/" className="font-medium text-river underline underline-offset-4">Back to home</Link>
    </div>
  );
}
