"use client";

import Link from "next/link";
import { GraduationCap, Bell, User } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Header() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <GraduationCap className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">UniChain</h1>
            <p className="text-xs text-muted-foreground">Verificação de Diplomas</p>
          </div>
        </div>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/dashboard" className="text-sm font-medium text-foreground transition-colors hover:text-primary">
            Dashboard
          </Link>
          <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Emitir Diploma
          </a>
          <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Verificar
          </a>
          <Link href="/profile" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Perfil
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {/* <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
            <Bell className="h-5 w-5" />
          </Button> */}
          <Link href="/profile">
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
              <User className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
