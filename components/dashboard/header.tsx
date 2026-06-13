"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, FileText, Check, User } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Header() {
  const pathname = usePathname();

  const isActive = (path: string) => pathname === path;

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/dashboard" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <GraduationCap className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">UniChain</h1>
            <p className="text-xs text-muted-foreground">Verificação de Diplomas</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link 
            href="/dashboard" 
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive("/dashboard") 
                ? "text-primary bg-primary/10" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Dashboard
            </div>
          </Link>
          {/* <Link 
            href="/certificados" 
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive("/certificados") 
                ? "text-primary bg-primary/10" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Emitir Diploma
            </div>
          </Link> */}
          <Link 
            href="/verify" 
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive("/verify") 
                ? "text-primary bg-primary/10" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <div className="flex items-center gap-2">
              <Check className="h-4 " />
              Verificar
            </div>
          </Link>
          <Link 
            href="/profile" 
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive("/profile") 
                ? "text-primary bg-primary/10" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <div className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Perfil
            </div>
          </Link>
        </nav>

        <div className="flex items-center gap-2">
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
