import React from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { useApp } from "@/context/AppContext";
import { Loader2 } from "lucide-react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { isLoading, user, activeCompanyId } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <p className="text-muted-foreground font-medium animate-pulse">Loading workspace...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect via context
  }

  if (!activeCompanyId) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background">
        <div className="max-w-md p-8 bg-card rounded-2xl shadow-xl border border-border text-center">
          <h2 className="text-2xl font-display font-bold mb-2">Welcome to KUBER</h2>
          <p className="text-muted-foreground mb-6">You need to create a company to get started.</p>
          {/* We would render a simple create company form here if companies list is empty */}
          <p className="text-sm text-muted-foreground">Please configure your first company in settings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 animate-fade-in custom-scrollbar">
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
