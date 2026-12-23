import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted">Check the link and try again.</p>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
      >
        Go to the start page
      </Link>
    </div>
  );
}
