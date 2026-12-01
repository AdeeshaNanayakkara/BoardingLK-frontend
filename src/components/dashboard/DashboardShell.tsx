"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Home,
  LogOut,
  Menu,
  Settings,
  X,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import AccountModal from "@/components/AccountModal";
import SignOutConfirmModal from "@/components/SignOutConfirmModal";
import type { UserRole } from "@/types/auth";
import { getDashboardPath } from "@/types/dashboard";

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface DashboardShellProps {
  requiredRole: UserRole;
  title: string;
  subtitle: string;
  navItems: DashboardNavItem[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  children: React.ReactNode;
}

export default function DashboardShell({
  requiredRole,
  title,
  subtitle,
  navItems,
  activeTab,
  onSelectTab,
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/");
      return;
    }
    if (user.role !== requiredRole) {
      router.replace(getDashboardPath(user.role));
    }
  }, [isLoading, user, requiredRole, router]);

  const handleLogout = () => {
    setSidebarOpen(false);
    setSignOutOpen(true);
  };

  const handleConfirmLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      setSignOutOpen(false);
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  };

  if (isLoading || !user || user.role !== requiredRole) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8f9fc] text-[#162b83] gap-3">
        <Loader2 className="w-8 h-8 animate-spin" />
        <p className="font-montserrat text-xs font-bold uppercase tracking-wider text-[#626262]">
          Loading {requiredRole} dashboard...
        </p>
      </div>
    );
  }

  const displayName =
    user.profile?.full_name || user.email.split("@")[0] || "User";

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#162b83] text-white">
      {/* Brand */}
      <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-white text-[#162b83] flex items-center justify-center shadow">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="font-montserrat font-extrabold text-base tracking-tight">
              BoardingLK
            </div>
            <div className="text-[10px] font-montserrat font-bold uppercase tracking-widest text-[#90b8ff]">
              {requiredRole} Portal
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-white/80 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* User Card */}
      <div className="px-5 py-4 border-b border-white/10 bg-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white text-[#162b83] flex items-center justify-center font-montserrat font-extrabold text-sm shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-montserrat font-bold text-xs truncate">
              {displayName}
            </div>
            <div className="font-lato text-[11px] text-white/75 truncate">
              {user.email}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-montserrat font-bold tracking-wide transition-all ${
                isActive
                  ? "bg-white text-[#162b83] shadow-sm"
                  : "text-white/85 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isActive
                      ? "bg-[#162b83] text-white"
                      : "bg-[#187dee] text-white"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-white/10 space-y-1">
        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            setAccountOpen(true);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-montserrat font-semibold text-white/85 hover:bg-white/10 hover:text-white transition-colors"
        >
          <Settings className="w-4 h-4" />
          Account & Security
        </button>
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-montserrat font-semibold text-white/85 hover:bg-white/10 hover:text-white transition-colors"
        >
          <Home className="w-4 h-4" />
          Back to Website
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-montserrat font-semibold text-red-200 hover:bg-red-500/20 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8f9fc] text-[#393a47]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-[#e5e8ef] px-4 sm:px-8 py-4 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#e5e8ef] text-[#162b83] hover:bg-[#f0f3ff]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-montserrat font-extrabold text-lg sm:text-xl text-[#3d3234] truncate">
                {title}
              </h1>
              <p className="font-lato text-xs text-[#626262] truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="px-3 py-1.5 rounded-lg border border-[#e5e8ef] text-xs font-montserrat font-bold text-[#162b83] hover:bg-[#f0f3ff] transition-colors flex items-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Profile</span>
            </button>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg bg-[#162b83] hover:bg-[#0f1e5c] text-white text-xs font-montserrat font-bold transition-colors flex items-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Website</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <AccountModal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
      />

      <SignOutConfirmModal
        isOpen={signOutOpen}
        loading={signingOut}
        userEmail={user.email}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
}
