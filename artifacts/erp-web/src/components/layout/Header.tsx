import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { LogOut, Building2, ChevronDown, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "wouter";

export function Header() {
  const { user, companies, activeCompany, setActiveCompanyId, logout } = useApp();

  return (
    <header className="h-16 glass w-full flex items-center justify-between px-6 z-10 sticky top-0">
      <div className="flex items-center gap-4">
        <h2 className="text-xl font-display font-semibold text-foreground tracking-tight hidden sm:block">
          {activeCompany?.name}
        </h2>
      </div>

      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2 rounded-xl border-border/60 hover:bg-secondary/50 shadow-sm">
              <Building2 className="w-4 h-4 text-muted-foreground" />
              <span className="max-w-[150px] truncate font-medium">{activeCompany?.name || 'Select Company'}</span>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 rounded-xl p-2 shadow-xl border-border/50">
            <DropdownMenuLabel className="font-display">Switch Company</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {companies.map((c) => (
              <DropdownMenuItem 
                key={c.id} 
                onClick={() => setActiveCompanyId(c.id)}
                className={`rounded-lg cursor-pointer my-1 ${activeCompany?.id === c.id ? 'bg-primary/10 text-primary font-medium' : ''}`}
              >
                <div className="flex flex-col">
                  <span>{c.name}</span>
                  {c.gstin && <span className="text-xs text-muted-foreground">{c.gstin}</span>}
                </div>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="rounded-lg cursor-pointer mt-1">
              <Link href="/settings" className="flex items-center text-primary font-medium w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create New Company
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="h-8 w-px bg-border mx-1 hidden sm:block"></div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full bg-secondary/50 border border-border/50 shadow-sm hover:shadow-md transition-all">
              <span className="font-display font-bold text-foreground">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-xl p-2 shadow-xl border-border/50">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none font-display">{user?.name}</p>
                <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive cursor-pointer rounded-lg">
              <LogOut className="mr-2 h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
