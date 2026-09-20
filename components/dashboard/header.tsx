"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, FileStack, FileText, Check, User, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getUserRole } from "@/lib/auth";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function Header() {
  const pathname = usePathname();
  const [isInstitution, setIsInstitution] = useState(false);

  useEffect(() => {
    setIsInstitution(getUserRole(localStorage.getItem("UNICERTtoken")) === "instituicao");
  }, []);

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
          {isInstitution && (
            <Link
              href="/dashboard#emissao"
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Emitir Diploma
              </div>
            </Link>
          )}
          {isInstitution && (
            <Link
              href="/dashboard#emissao-lote"
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <div className="flex items-center gap-2">
                <FileStack className="h-4 w-4" />
                Emitir lote
              </div>
            </Link>
          )}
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
              <Check className="h-4 w-4" />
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
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground md:hidden"
                aria-label="Abrir menu de navegação"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[min(18rem,85vw)]">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4">
                <SheetClose asChild>
                  <Link
                    href="/dashboard"
                    className={`flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors ${
                      isActive("/dashboard")
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <FileText className="h-4 w-4" />
                    Dashboard
                  </Link>
                </SheetClose>
                {isInstitution && (
                  <SheetClose asChild>
                    <Link
                      href="/dashboard#emissao"
                      className="flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <FileText className="h-4 w-4" />
                      Emitir Diploma
                    </Link>
                  </SheetClose>
                )}
                {isInstitution && (
                  <SheetClose asChild>
                    <Link
                      href="/dashboard#emissao-lote"
                      className="flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <FileStack className="h-4 w-4" />
                      Emitir lote
                    </Link>
                  </SheetClose>
                )}
                <SheetClose asChild>
                  <Link
                    href="/verify"
                    className={`flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors ${
                      isActive("/verify")
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    Verificar
                  </Link>
                </SheetClose>
                <SheetClose asChild>
                  <Link
                    href="/profile"
                    className={`flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors ${
                      isActive("/profile")
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <User className="h-4 w-4" />
                    Perfil
                  </Link>
                </SheetClose>
              </nav>
            </SheetContent>
          </Sheet>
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
