'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

// Fixed start bar for phones. It appears once the hero button has scrolled
// off screen, so the page never shows two start buttons at once.
export default function MobileStartBar() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 640);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-light px-4 py-3 transition-transform duration-200 ${
        visible ? 'translate-y-0' : 'translate-y-full'
      }`}
      aria-hidden={!visible}
    >
      <Link
        href="/assessment"
        tabIndex={visible ? 0 : -1}
        className="flex items-center justify-center bg-navy text-white py-3 text-sm font-semibold"
      >
        Start the diagnostic. Free, about 8 minutes.
      </Link>
    </div>
  );
}
