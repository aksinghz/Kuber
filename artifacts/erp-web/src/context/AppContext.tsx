import React, { createContext, useContext, useEffect, useState } from "react";
import { useGetMe, useGetCompanies, User, Company } from "@workspace/api-client-react";
import { useLocation } from "wouter";

interface AppContextType {
  user: User | null;
  companies: Company[];
  activeCompanyId: number | null;
  activeCompany: Company | null;
  setActiveCompanyId: (id: number) => void;
  isLoading: boolean;
  logout: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [activeCompanyId, setLocalActiveCompanyId] = useState<number | null>(() => {
    const saved = localStorage.getItem("kuber_active_company");
    return saved ? parseInt(saved, 10) : null;
  });

  const { data: user, isLoading: isUserLoading, isError: isUserError, refetch: refetchMe } = useGetMe({
    query: {
      retry: false,
      staleTime: 60_000,
    }
  });

  useEffect(() => {
    refetchMe();
  }, [location]);

  const { data: companies = [], isLoading: isCompaniesLoading } = useGetCompanies({
    query: {
      enabled: !!user,
    }
  });

  useEffect(() => {
    if (isUserError && location !== "/login") {
      setLocation("/login");
    }
  }, [isUserError, location, setLocation]);

  useEffect(() => {
    if (user && companies.length > 0) {
      if (!activeCompanyId || !companies.find(c => c.id === activeCompanyId)) {
        // Fallback to user's default or first company
        const newId = user.activeCompanyId || companies[0].id;
        setLocalActiveCompanyId(newId);
        localStorage.setItem("kuber_active_company", newId.toString());
      }
    }
  }, [user, companies, activeCompanyId]);

  const setActiveCompanyId = (id: number) => {
    setLocalActiveCompanyId(id);
    localStorage.setItem("kuber_active_company", id.toString());
  };

  const logout = () => {
    localStorage.removeItem("kuber_active_company");
    window.location.href = "/login"; // Force reload to clear query cache
  };

  const activeCompany = companies.find(c => c.id === activeCompanyId) || null;
  const isLoading = isUserLoading || (!!user && isCompaniesLoading);

  return (
    <AppContext.Provider value={{
      user: user || null,
      companies,
      activeCompanyId,
      activeCompany,
      setActiveCompanyId,
      isLoading,
      logout
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
