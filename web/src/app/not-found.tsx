import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="p-8 text-center">
      <h1 className="text-2xl font-bold">404 — الصفحة غير موجودة / Page not found</h1>
      <Link href="/" className="mt-4 inline-block text-primary underline">
        الرئيسية / Home
      </Link>
    </div>
  );
}
