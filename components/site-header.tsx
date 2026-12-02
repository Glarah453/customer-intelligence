

import Link from 'next/link';
import Logo from '@/components/logo';
import Nav from '@/components/nav';

export default function SiteHeader() {
  return (
    <header className="bg-white">
      <div className="mx-auto flex max-w-6xl items-center px-4 pt-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="h-8 w-8" />
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-gray-900">Customer Intelligence</span>
            <span className="hidden text-xs text-gray-500 sm:block">
              Segmentación, valor y riesgo de clientes
            </span>
          </span>
        </Link>
      </div>
      <Nav />
    </header>
  );
}
