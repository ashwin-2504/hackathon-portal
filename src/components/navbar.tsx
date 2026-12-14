"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  GraduationCap,
  LayoutDashboard,
  PlusCircle,
  LogOut,
  Building2,
  MapPin,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";

export function Navbar() {
  const { data: session, status } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = session?.user;
  const isInternal = user?.studentType === "INTERNAL" || user?.role === "FACULTY" || user?.role === "ADMIN";

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      {/* Institutional Top Strip */}
      <div className="bg-primary px-4 py-1.5 text-[11px] text-primary-foreground/95 sm:px-8 border-b border-primary/20">
        <div className="container mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div className="flex items-center gap-2 font-medium">
            <span className="font-semibold text-accent">Pravara Rural Education Society&apos;s</span>
            <span className="opacity-60">&bull;</span>
            <span className="truncate">Pravara Rural Engineering College (PREC), Loni</span>
          </div>
          <div className="hidden md:flex items-center gap-3 text-[10px] text-primary-foreground/90">
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3 text-amber-300" /> Tal: Rahata, Dist: Ahilyanagar (Ahmednagar), Maharashtra
            </span>
            <span className="opacity-60">&bull;</span>
            <a
              href="https://www.pravaraengg.org.in/"
              target="_blank"
              rel="noreferrer"
              className="text-amber-200 hover:text-white inline-flex items-center gap-0.5 no-underline font-medium"
            >
              pravaraengg.org.in
              <ExternalLink className="h-2.5 w-2.5 ml-0.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="container flex h-16 items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center space-x-3 group no-underline">
            <div className="flex h-10 w-10 items-center justify-center rounded bg-primary text-primary-foreground shadow-xs group-hover:scale-105 transition-transform">
              <GraduationCap className="h-6 w-6 text-amber-300" />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-xl tracking-tight text-primary leading-none">
                Pravara<span className="text-amber-600 dark:text-amber-400">Hack</span>
              </span>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mt-0.5">
                PREC Innovation Portal
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-muted-foreground">
            <Link href="/" className="transition hover:text-primary no-underline">
              All Hackathons
            </Link>
            {user && (
              <Link href="/dashboard" className="transition hover:text-primary no-underline">
                {user.role === "FACULTY"
                  ? "Faculty Console"
                  : user.role === "ADMIN"
                  ? "Admin Console"
                  : "My Dashboard"}
              </Link>
            )}
            {user && isInternal && (
              <Link href="/organizer/dashboard" className="transition hover:text-primary flex items-center gap-1.5 no-underline">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                Department Hub
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {status === "loading" ? (
            <div className="h-9 w-9 animate-pulse rounded bg-muted" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
                  <Avatar className="h-9 w-9 rounded border border-border shadow-xs">
                    <AvatarImage src={user.image || undefined} alt={user.name || "User"} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs rounded">
                      {user.name?.slice(0, 2).toUpperCase() || "PR"}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-64" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1.5">
                    <p className="text-sm font-bold leading-none text-foreground">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {user.role === "FACULTY" ? (
                        <Badge variant="purple" className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5">
                          Faculty / Staff
                        </Badge>
                      ) : user.role === "ADMIN" ? (
                        <Badge variant="rose" className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5">
                          Administrator
                        </Badge>
                      ) : (
                        <Badge
                          variant={user.studentType === "INTERNAL" ? "success" : "purple"}
                          className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5"
                        >
                          {user.studentType === "INTERNAL" ? "PREC Loni Student" : "Outside Student"}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground font-medium pt-0.5 truncate">
                      {user.collegeName}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard" className="cursor-pointer flex items-center gap-2 text-xs no-underline w-full py-2">
                    <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {user.role === "FACULTY"
                        ? "Faculty Console"
                        : user.role === "ADMIN"
                        ? "Admin Console"
                        : "Student Dashboard"}
                    </span>
                  </Link>
                </DropdownMenuItem>
                {isInternal && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/organizer/dashboard" className="cursor-pointer flex items-center gap-2 text-xs no-underline w-full py-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span>Department &amp; Committee Hub</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/organizer/hackathons/create" className="cursor-pointer flex items-center gap-2 text-xs no-underline w-full py-2">
                        <PlusCircle className="h-4 w-4 text-muted-foreground" />
                        <span>Host New Hackathon</span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer text-destructive focus:text-destructive flex items-center gap-2 text-xs py-2"
                  onClick={async () => {
                    await signOut({ redirect: false });
                    window.location.href = "/";
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm" className="text-xs font-semibold rounded no-underline">
                <Link href="/login">Sign In</Link>
              </Button>
              <Button asChild size="sm" className="text-xs font-bold shadow-xs rounded no-underline">
                <Link href="/register">Register</Link>
              </Button>
            </div>
          )}
          {/* Mobile Hamburger Toggle Button */}
          <button
            type="button"
            className="flex md:hidden items-center justify-center h-9 w-9 rounded-md border border-border text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer / Sheet (< 768px) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={closeMenu}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div className="relative ml-auto flex h-full w-full max-w-xs flex-col justify-between overflow-y-auto bg-card p-6 shadow-2xl border-l z-10 animate-in slide-in-from-right duration-200">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded bg-primary text-primary-foreground shadow-xs">
                    <GraduationCap className="h-5 w-5 text-amber-300" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-base tracking-tight text-primary leading-none">
                      Pravara<span className="text-amber-600 dark:text-amber-400">Hack</span>
                    </span>
                    <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest mt-0.5">
                      PREC Innovation
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none"
                  onClick={closeMenu}
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav className="flex flex-col space-y-2">
                <Link
                  href="/"
                  onClick={closeMenu}
                  className="flex items-center rounded-md px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted hover:text-primary transition-colors no-underline"
                >
                  All Hackathons
                </Link>
                {user && (
                  <Link
                    href="/dashboard"
                    onClick={closeMenu}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted hover:text-primary transition-colors no-underline"
                  >
                    <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {user.role === "FACULTY"
                        ? "Faculty Console"
                        : user.role === "ADMIN"
                        ? "Admin Console"
                        : "My Dashboard"}
                    </span>
                  </Link>
                )}
                {user && isInternal && (
                  <>
                    <Link
                      href="/organizer/dashboard"
                      onClick={closeMenu}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted hover:text-primary transition-colors no-underline"
                    >
                      <Building2 className="h-4 w-4 text-primary" />
                      <span>Department Hub</span>
                    </Link>
                    <Link
                      href="/organizer/hackathons/create"
                      onClick={closeMenu}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted hover:text-primary transition-colors no-underline"
                    >
                      <PlusCircle className="h-4 w-4 text-primary" />
                      <span>Host New Hackathon</span>
                    </Link>
                  </>
                )}
              </nav>
            </div>

            {/* Profile & Auth Bottom Section */}
            <div className="border-t pt-4 space-y-4">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 rounded border border-border shadow-xs">
                      <AvatarImage src={user.image || undefined} alt={user.name || "User"} />
                      <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs rounded">
                        {user.name?.slice(0, 2).toUpperCase() || "PR"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      <div className="pt-0.5">
                        {user.role === "FACULTY" ? (
                          <Badge variant="purple" className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0">
                            Faculty / Staff
                          </Badge>
                        ) : user.role === "ADMIN" ? (
                          <Badge variant="rose" className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0">
                            Admin
                          </Badge>
                        ) : (
                          <Badge
                            variant={user.studentType === "INTERNAL" ? "success" : "purple"}
                            className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0"
                          >
                            {user.studentType === "INTERNAL" ? "PREC Loni" : "Outside"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    className="w-full justify-start text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={async () => {
                      closeMenu();
                      await signOut({ redirect: false });
                      window.location.href = "/";
                    }}
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Log out
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button asChild variant="outline" size="sm" className="w-full text-xs font-semibold justify-center">
                    <Link href="/login" onClick={closeMenu}>Sign In</Link>
                  </Button>
                  <Button asChild size="sm" className="w-full text-xs font-bold justify-center">
                    <Link href="/register" onClick={closeMenu}>Register Account</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
