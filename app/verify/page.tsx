"use client";

import { Header } from "@/components/dashboard/header";
import { VerifySection } from "@/components/dashboard/verify-section";

export default function VerifyPage() {
    return (
        <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <VerifySection />
        </main>
        </div>
    );
}
