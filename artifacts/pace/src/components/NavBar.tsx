import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, Zap, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import LogRunDialog from "@/components/LogRunDialog";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Runs", href: "/runs" },
  { label: "Plan", href: "/plan" },
  { label: "Stats", href: "/stats" },
  { label: "Profile", href: "/profile" },
];

export default function NavBar() {
  const [location, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  return (
    <>
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-1.5 shrink-0">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: "#CAFF00" }}>
              <Zap className="w-4 h-4 text-black fill-black" />
            </div>
            <span className="font-black text-xl tracking-tight text-black">PACE</span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-1 flex-1 justify-center">
            {NAV_LINKS.map(({ label, href }) => {
              const active = location === href || (href !== "/" && location.startsWith(href));
              return (
                <Link key={href} href={href}>
                  <span className={`relative px-3 py-2 text-sm font-medium transition-colors rounded-lg cursor-pointer ${
                    active ? "text-black" : "text-muted-foreground hover:text-black"
                  }`}>
                    {label}
                    {active && (
                      <span
                        className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full"
                        style={{ backgroundColor: "#CAFF00" }}
                      />
                    )}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3 shrink-0">
            <Button
              onClick={() => setLogOpen(true)}
              className="font-semibold text-sm h-9 px-4 rounded-full text-black hover:opacity-90 active:scale-95 transition-transform"
              style={{ backgroundColor: "#CAFF00" }}
            >
              <Plus className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Log a Run</span>
              <span className="sm:hidden">Log</span>
            </Button>

            <Avatar
              className="w-8 h-8 cursor-pointer"
              onClick={() => navigate("/profile")}
            >
              <AvatarFallback className="bg-black text-white text-xs font-bold">AM</AvatarFallback>
            </Avatar>

            {/* Hamburger */}
            <button
              className="md:hidden p-1 rounded-lg hover:bg-muted transition-colors"
              onClick={() => setOpen(!open)}
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden border-t border-border bg-white px-4 pb-4 pt-2">
            {NAV_LINKS.map(({ label, href }) => {
              const active = location === href || (href !== "/" && location.startsWith(href));
              return (
                <Link key={href} href={href}>
                  <span
                    className={`block py-2.5 px-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active ? "text-black font-semibold" : "text-muted-foreground"
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    {label}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      <LogRunDialog open={logOpen} onOpenChange={setLogOpen} />
    </>
  );
}
