import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  Archive, 
  ShoppingCart, 
  ShoppingBag, 
  Receipt, 
  UserCircle, 
  Settings,
  Hexagon
} from "lucide-react";
import { useApp } from "@/context/AppContext";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Contacts", href: "/contacts", icon: Users },
  { name: "Products", href: "/products", icon: Package },
  { name: "Inventory", href: "/inventory", icon: Archive },
  { name: "Sales", href: "/sales", icon: ShoppingCart },
  { name: "Purchases", href: "/purchases", icon: ShoppingBag },
  { name: "Expenses", href: "/expenses", icon: Receipt },
  { name: "Employees", href: "/employees", icon: UserCircle },
];

export function Sidebar() {
  const [location] = useLocation();
  const { activeCompany } = useApp();

  return (
    <div className="w-64 h-screen flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border shadow-2xl z-20 shrink-0">
      <div className="h-16 flex items-center px-6 border-b border-sidebar-border bg-sidebar-accent/30">
        <Hexagon className="w-8 h-8 text-primary fill-primary/20 mr-3" />
        <span className="text-xl font-display font-bold text-white tracking-wide">BizOS</span>
      </div>
      
      <div className="flex-1 overflow-y-auto py-6 px-3 flex flex-col gap-1 custom-scrollbar">
        <div className="px-3 mb-2 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">
          Main Menu
        </div>
        
        {NAV_ITEMS.map((item) => {
          const isActive = location.startsWith(item.href);
          return (
            <Link key={item.name} href={item.href} className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 font-medium group",
              isActive 
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                : "hover:bg-sidebar-accent hover:text-white"
            )}>
              <item.icon className={cn(
                "w-5 h-5 transition-transform duration-200", 
                isActive ? "scale-110" : "group-hover:scale-110 text-sidebar-foreground/70 group-hover:text-white"
              )} />
              {item.name}
            </Link>
          );
        })}

        <div className="mt-8 px-3 mb-2 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">
          Configuration
        </div>
        <Link href="/settings" className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 font-medium group",
          location.startsWith("/settings") 
            ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
            : "hover:bg-sidebar-accent hover:text-white"
        )}>
          <Settings className="w-5 h-5 text-sidebar-foreground/70 group-hover:text-white" />
          Settings
        </Link>
      </div>

      <div className="p-4 border-t border-sidebar-border bg-sidebar-accent/10">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-sidebar-accent/50 border border-sidebar-border">
          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center text-primary shrink-0 font-bold font-display">
            {activeCompany?.name.substring(0, 2).toUpperCase() || 'CO'}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-white truncate">{activeCompany?.name || 'Loading...'}</p>
            <p className="text-xs text-sidebar-foreground/70 truncate">{activeCompany?.gstin || 'No GSTIN'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
