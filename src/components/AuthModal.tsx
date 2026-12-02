"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import type { Gender } from "@/types/auth";

export interface AuthModalState {
  isOpen: boolean;
  tab: "login" | "register";
  defaultRole?: "customer" | "landlord";
  landlordFlow?: boolean;
}

interface AuthModalProps {
  initialTab: "login" | "register";
  defaultRole?: "customer" | "landlord";
  landlordFlow?: boolean;
  onClose: () => void;
}

function GoogleIcon() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

/**
 * Split-panel Authentication Modal (Sign In / Create Account) with Google Sign-In UI.
 */
export default function AuthModal({
  initialTab,
  defaultRole,
  landlordFlow,
  onClose,
}: AuthModalProps) {
  const router = useRouter();
  const { login, register, user } = useAuth();
  const [authTab, setAuthTab] = useState<"login" | "register">(initialTab);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authFullName, setAuthFullName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authNic, setAuthNic] = useState("");
  const [authRole, setAuthRole] = useState<"customer" | "landlord">(
    defaultRole || "customer"
  );
  const [authGender, setAuthGender] = useState<"" | Gender>("");
  const [authDob, setAuthDob] = useState("");
  const [authAddress, setAuthAddress] = useState("");
  const [authDescription, setAuthDescription] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState(false);

  const handleGoogleSignIn = () => {
    setAuthError(null);
    setGoogleNotice(null);

    const configuredGoogleUrl =
      process.env.NEXT_PUBLIC_GOOGLE_AUTH_URL?.trim() || "";
    if (configuredGoogleUrl) {
      const url = new URL(configuredGoogleUrl, window.location.origin);
      if (authTab === "register") {
        url.searchParams.set("role", authRole);
      }
      if (landlordFlow) {
        url.searchParams.set("redirect", "/dashboard/landlord?action=add");
      }
      window.location.href = url.toString();
      return;
    }

    setGoogleNotice(
      "Google Sign-In is not connected to a backend OAuth endpoint yet (API.json currently provides email & password login). Please sign in or register using your email below."
    );
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setGoogleNotice(null);

    const email = authEmail.trim();
    if (!email || !authPassword) {
      setAuthError("Email and password are required.");
      return;
    }

    if (authTab === "register" && authPassword.length < 6) {
      setAuthError("Password must be at least 6 characters long.");
      return;
    }

    setAuthLoading(true);
    try {
      const authedUser =
        authTab === "login"
          ? await login({ email, password: authPassword })
          : await register({
              email,
              password: authPassword,
              role: authRole,
              full_name: authFullName.trim(),
              phone: authPhone.trim(),
              nic: authNic.trim(),
              ...(authRole === "customer"
                ? {
                    ...(authGender ? { gender: authGender } : {}),
                    ...(authDob ? { date_of_birth: authDob } : {}),
                    ...(authAddress.trim()
                      ? { address: authAddress.trim() }
                      : {}),
                  }
                : {
                    ...(authDescription.trim()
                      ? { description: authDescription.trim() }
                      : {}),
                  }),
            });

      setAuthPassword("");

      if (landlordFlow) {
        if (authedUser.role === "landlord") {
          onClose();
          router.push("/dashboard/landlord?action=add");
          return;
        }
        setAuthError(
          `Signed in as ${authedUser.role}. Please log in with a Landlord account or switch to Create Account as a Landlord to add a boarding house.`
        );
        return;
      }

      setAuthSuccess(true);
    } catch (err) {
      if (err instanceof ApiError || err instanceof Error) {
        setAuthError(err.message);
      } else {
        setAuthError("Authentication failed. Please try again.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5 animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl relative border border-[#e5e8ef] my-auto overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[94vh]">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 text-[#818181] hover:text-[#162b83] bg-white/90 hover:bg-[#f0f3ff] p-2 rounded-full border border-[#e5e8ef] transition-colors cursor-pointer"
          aria-label="Close authentication modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Brand Showcase Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-[#162b83] via-[#11226b] to-[#091340] text-white p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#187dee]/30 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-14 -left-14 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />

          <div className="relative z-10 space-y-5">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white text-[#162b83] flex items-center justify-center shadow-md">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <span className="font-montserrat font-extrabold text-lg tracking-tight block leading-none">
                  BoardingLK
                </span>
                <span className="text-[10px] font-montserrat font-bold uppercase tracking-widest text-[#90b8ff]">
                  Sri Lanka
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#90b8ff]">
                <Sparkles className="w-3 h-3" />
                {landlordFlow
                  ? "Landlord Onboarding"
                  : authTab === "login"
                  ? "Member Access"
                  : "Free Registration"}
              </div>
              <h2 className="font-montserrat font-extrabold text-xl sm:text-2xl leading-tight">
                {landlordFlow
                  ? "List & Manage Your Boarding House"
                  : authTab === "login"
                  ? "Welcome Back to BoardingLK"
                  : "Find Your Ideal Stay in Minutes"}
              </h2>
              <p className="font-lato text-xs text-white/80 leading-relaxed">
                {landlordFlow
                  ? "Sign in or create a verified Landlord account to publish rooms, pricing plans, and connect with tenants."
                  : authTab === "login"
                  ? "Sign in to manage bookings, view digital invoices, or update your boarding house listings."
                  : "Join thousands of students, professionals, and boarding hosts across Sri Lanka."}
              </p>
            </div>

            <div className="hidden md:space-y-3 md:block pt-2">
              <div className="flex items-start gap-2.5 text-xs font-lato text-white/90">
                <ShieldCheck className="w-4 h-4 text-[#90b8ff] shrink-0 mt-0.5" />
                <span>Verified boarding houses & direct host contacts</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs font-lato text-white/90">
                <Users className="w-4 h-4 text-[#90b8ff] shrink-0 mt-0.5" />
                <span>Smart shared-room beds & gender-safe matching</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs font-lato text-white/90">
                <CheckCircle2 className="w-4 h-4 text-[#90b8ff] shrink-0 mt-0.5" />
                <span>Instant 30-minute room hold & digital receipts</span>
              </div>
            </div>
          </div>

          <div className="hidden md:flex relative z-10 pt-6 mt-6 border-t border-white/15 items-center justify-between text-[11px] font-lato text-white/75">
            <span>25+ Cities Covered</span>
            <span>•</span>
            <span>4.9/5 Average Rating</span>
          </div>
        </div>

        {/* Right Authentication Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-8 overflow-y-auto max-h-[82vh] md:max-h-[94vh]">
          {authSuccess ? (
            <div className="text-center py-8 space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h3 className="font-montserrat font-extrabold text-xl text-[#3d3234]">
                  Welcome to BoardingLK!
                </h3>
                <p className="font-lato text-xs sm:text-sm text-[#626262] mt-1">
                  You have successfully{" "}
                  {authTab === "login"
                    ? "signed in"
                    : `registered as a ${user?.role || authRole}`}
                  .
                </p>
              </div>
              {user && (
                <div className="p-4 rounded-2xl bg-[#f8f9fc] border border-[#e5e8ef] text-xs font-lato text-[#393a47] space-y-1 max-w-xs mx-auto">
                  <div className="font-montserrat font-bold text-sm text-[#162b83]">
                    {user.profile?.full_name || user.email}
                  </div>
                  <div className="text-[#626262]">{user.email}</div>
                  <div className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#eef2ff] uppercase text-[10px] font-montserrat font-bold tracking-wider text-[#162b83]">
                    {user.role}
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="btn-mountain-primary w-full py-3 rounded-xl text-xs font-montserrat font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {landlordFlow && (
                <div className="p-3 rounded-xl bg-[#eef2ff] border border-[#162b83]/20 text-xs font-lato text-[#162b83] pr-8">
                  <strong>List Your Boarding House:</strong> Please{" "}
                  {authTab === "login"
                    ? "sign in as a Landlord"
                    : "create a Landlord account"}{" "}
                  to proceed straight to adding your boarding house.
                </div>
              )}

              {/* Segmented Pill Tabs */}
              <div className="p-1 rounded-xl bg-[#f4f6fb] border border-[#e5e8ef] grid grid-cols-2 gap-1 mr-8 md:mr-8">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthError(null);
                    setGoogleNotice(null);
                  }}
                  className={`py-2 rounded-lg font-montserrat font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    authTab === "login"
                      ? "bg-white text-[#162b83] shadow-xs"
                      : "text-[#626262] hover:text-[#162b83]"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("register");
                    setAuthError(null);
                    setGoogleNotice(null);
                  }}
                  className={`py-2 rounded-lg font-montserrat font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    authTab === "register"
                      ? "bg-white text-[#162b83] shadow-xs"
                      : "text-[#626262] hover:text-[#162b83]"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Google Sign-In Button */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-[#f8f9fc] border border-[#d9dfeb] hover:border-[#162b83]/40 text-[#393a47] font-montserrat font-bold text-xs flex items-center justify-center gap-2.5 shadow-xs hover:shadow-sm transition-all cursor-pointer"
                >
                  <GoogleIcon />
                  <span>
                    {authTab === "login"
                      ? "Sign in with Google"
                      : "Sign up with Google"}
                  </span>
                </button>

                {googleNotice && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-lato flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>{googleNotice}</span>
                  </div>
                )}

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[#e5e8ef]" />
                  <span className="shrink mx-3 text-[10px] font-montserrat font-bold uppercase tracking-widest text-[#818181]">
                    or with email
                  </span>
                  <div className="flex-grow border-t border-[#e5e8ef]" />
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {authTab === "register" && (
                  <>
                    <div>
                      <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1.5">
                        I am registering as
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setAuthRole("customer")}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            authRole === "customer"
                              ? "bg-[#eef2ff] border-[#162b83] ring-1 ring-[#162b83]"
                              : "bg-[#f8f9fc] border-[#e5e8ef] hover:border-[#162b83]/40"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-montserrat font-bold text-xs text-[#162b83]">
                            <UserIcon className="w-3.5 h-3.5" />
                            Tenant
                          </div>
                          <div className="text-[10px] font-lato text-[#626262] mt-0.5">
                            Find & book rooms
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAuthRole("landlord")}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            authRole === "landlord"
                              ? "bg-[#eef2ff] border-[#162b83] ring-1 ring-[#162b83]"
                              : "bg-[#f8f9fc] border-[#e5e8ef] hover:border-[#162b83]/40"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-montserrat font-bold text-xs text-[#162b83]">
                            <Building2 className="w-3.5 h-3.5" />
                            Landlord
                          </div>
                          <div className="text-[10px] font-lato text-[#626262] mt-0.5">
                            List & manage stays
                          </div>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                        Full Name
                      </label>
                      <div className="relative">
                        <UserIcon className="w-3.5 h-3.5 text-[#818181] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={authFullName}
                          onChange={(e) => setAuthFullName(e.target.value)}
                          placeholder="e.g. Kasun Perera"
                          className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl pl-9 pr-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                          Phone
                        </label>
                        <div className="relative">
                          <Phone className="w-3.5 h-3.5 text-[#818181] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            value={authPhone}
                            onChange={(e) => setAuthPhone(e.target.value)}
                            placeholder="0771234567"
                            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl pl-9 pr-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                          NIC
                        </label>
                        <div className="relative">
                          <CreditCard className="w-3.5 h-3.5 text-[#818181] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            value={authNic}
                            onChange={(e) => setAuthNic(e.target.value)}
                            placeholder="200012345678"
                            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl pl-9 pr-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                          />
                        </div>
                      </div>
                    </div>

                    {authRole === "customer" ? (
                      <>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                              Gender{" "}
                              <span className="text-[#818181] font-normal normal-case">
                                (for shared rooms)
                              </span>
                            </label>
                            <select
                              value={authGender}
                              onChange={(e) =>
                                setAuthGender(e.target.value as "" | Gender)
                              }
                              className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                            >
                              <option value="">Prefer not to say</option>
                              <option value="male">Male</option>
                              <option value="female">Female</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                              Date of Birth{" "}
                              <span className="text-[#818181] font-normal normal-case">
                                (opt.)
                              </span>
                            </label>
                            <input
                              type="date"
                              value={authDob}
                              onChange={(e) => setAuthDob(e.target.value)}
                              className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                            Address{" "}
                            <span className="text-[#818181] font-normal normal-case">
                              (optional)
                            </span>
                          </label>
                          <input
                            type="text"
                            value={authAddress}
                            onChange={(e) => setAuthAddress(e.target.value)}
                            placeholder="e.g. Colombo 07"
                            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                          />
                        </div>
                      </>
                    ) : (
                      <div>
                        <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                          Host Description{" "}
                          <span className="text-[#818181] font-normal normal-case">
                            (optional)
                          </span>
                        </label>
                        <textarea
                          rows={2}
                          value={authDescription}
                          onChange={(e) => setAuthDescription(e.target.value)}
                          placeholder="e.g. Managed boarding house near Kelaniya"
                          className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                        />
                      </div>
                    )}
                  </>
                )}

                <div>
                  <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[#818181] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl pl-9 pr-3.5 py-2.5 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-[#818181] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={authTab === "register" ? 6 : undefined}
                      autoComplete={
                        authTab === "login"
                          ? "current-password"
                          : "new-password"
                      }
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl pl-9 pr-10 py-2.5 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83] focus:ring-2 focus:ring-[#162b83]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#818181] hover:text-[#162b83]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {authTab === "register" && (
                    <span className="text-[11px] font-lato text-[#818181] mt-1 block">
                      Minimum 6 characters
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full btn-mountain-primary py-3 rounded-xl text-xs font-montserrat font-bold uppercase tracking-wider mt-1 flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all disabled:opacity-60 cursor-pointer"
                >
                  {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {authLoading
                    ? authTab === "login"
                      ? "Signing In..."
                      : "Creating Account..."
                    : authTab === "login"
                    ? "Sign In with Email"
                    : "Create Account"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
