import Link from 'next/link';
import { Bot } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="hero-glow flex min-h-full flex-1 items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5 font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent border border-accent/30">
            <Bot className="h-5 w-5" />
          </span>
          <span className="text-lg">AI Smart Assistant</span>
        </Link>
        {children}
      </div>
    </main>
  );
}
