"use client";

import { Outlet } from "react-router-dom";
import { LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useSession } from "@/lib/session";

export default function AuthLayout() {
  const { school } = useSession();
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="flex items-center justify-end p-4">
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-[400px]">
          <div className="mb-6 flex flex-col items-center text-center">
            <LogoMark size={44} />
            <div className="mt-3 text-base font-semibold">{school.name}</div>
            {school.year && <div className="text-xs text-muted">Année académique {school.year}</div>}
          </div>
          <div className="card p-7">
            <Outlet />
          </div>
        </div>
      </main>
      <footer className="pb-6 text-center text-xs text-faint">© {new Date().getFullYear()} {school.name}</footer>
    </div>
  );
}
