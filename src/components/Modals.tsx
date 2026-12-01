"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  X,
  Building2,
  MapPin,
  Star,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogIn,
  UserPlus,
  ArrowRight,
} from "lucide-react";
import { BOARDING_LISTINGS } from "@/lib/boardingData";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import type { Gender } from "@/types/auth";

export interface AuthModalState {
  isOpen: boolean;
  tab: "login" | "register";
  defaultRole?: "customer" | "landlord";
  landlordFlow?: boolean;
}

interface ModalsProps {
  authModal: AuthModalState | null;
  onCloseAuth: () => void;
  onOpenAuth?: (modal: Omit<AuthModalState, "isOpen">) => void;
  listBoardingOpen: boolean;
  onCloseListBoarding: () => void;
  searchExplorer: {
    isOpen: boolean;
    location?: string;
    rentalType?: string;
    moveInDate?: string;
    planType?: "daily" | "weekly" | "monthly";
  } | null;
  onCloseSearchExplorer: () => void;
  infoModal: { isOpen: boolean; title: string; content: string } | null;
  onCloseInfoModal: () => void;
}

export default function Modals({
  authModal,
  onCloseAuth,
  onOpenAuth,
  listBoardingOpen,
  onCloseListBoarding,
  searchExplorer,
  onCloseSearchExplorer,
  infoModal,
  onCloseInfoModal,
}: ModalsProps) {
  const router = useRouter();
  const { user } = useAuth();

  // Explorer state
  const [selectedBookingItem, setSelectedBookingItem] = useState<string | null>(null);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  return (
    <>
      {/* 1. AUTH MODAL (LOGIN / REGISTER) */}
      {authModal?.isOpen && (
        <AuthModalDialog
          key={`${authModal.tab}-${authModal.defaultRole || "customer"}-${authModal.landlordFlow ? "ll" : "std"}`}
          initialTab={authModal.tab}
          defaultRole={authModal.defaultRole}
          landlordFlow={authModal.landlordFlow}
          onClose={onCloseAuth}
        />
      )}

      {/* 2. LIST YOUR BOARDING GATE MODAL (FOR LANDLORDS) */}
      {listBoardingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-[#e5e8ef] my-8">
            <button
              type="button"
              onClick={onCloseListBoarding}
              aria-label="Close list boarding modal"
              className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <span className="p-2 rounded-xl bg-[#eef2ff] text-[#162b83]">
                <Building2 className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-montserrat font-extrabold text-lg text-[#393a47] uppercase tracking-tight">
                  List Your Property
                </h3>
                <p className="font-lato text-[11px] text-[#818181]">
                  BoardingLK Landlord Onboarding
                </p>
              </div>
            </div>

            {user?.role === "landlord" ? (
              <div className="space-y-4 pt-2">
                <p className="font-lato text-sm text-[#4a4c5d] leading-relaxed">
                  You are signed in as Landlord{" "}
                  <strong>{user.profile?.full_name || user.email}</strong>. Ready
                  to add a new boarding house?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onCloseListBoarding();
                    router.push("/dashboard/landlord?action=add");
                  }}
                  className="btn-mountain-primary w-full py-3 rounded-xl text-xs font-montserrat font-bold uppercase inline-flex items-center justify-center gap-2"
                >
                  Continue to Add Boarding House{" "}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-4 pt-1">
                <div className="p-3.5 rounded-xl bg-[#eef2ff] border border-[#162b83]/20 text-xs font-lato text-[#162b83] leading-relaxed">
                  {user ? (
                    <>
                      You are currently signed in as{" "}
                      <strong>{user.email}</strong> ({user.role}). Please log in
                      as a <strong>Landlord</strong> or register as a{" "}
                      <strong>Landlord</strong> to add a boarding house.
                    </>
                  ) : (
                    <>
                      Please log in as a <strong>Landlord</strong> or register
                      as a <strong>Landlord</strong> to list and manage your
                      boarding house on BoardingLK.
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onCloseListBoarding();
                      onOpenAuth?.({
                        tab: "login",
                        defaultRole: "landlord",
                        landlordFlow: true,
                      });
                    }}
                    className="btn-mountain-primary w-full py-3 rounded-xl text-xs font-montserrat font-bold uppercase inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    Log in as Landlord
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseListBoarding();
                      onOpenAuth?.({
                        tab: "register",
                        defaultRole: "landlord",
                        landlordFlow: true,
                      });
                    }}
                    className="w-full py-3 rounded-xl text-xs font-montserrat font-bold uppercase border-2 border-[#162b83] text-[#162b83] hover:bg-[#eef2ff] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    Register as Landlord
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. SEARCH EXPLORER MODAL */}
      {searchExplorer?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl relative border border-[#e5e8ef] my-6 max-h-[90vh] flex flex-col">
            <button
              onClick={onCloseSearchExplorer}
              className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1.5 rounded-full hover:bg-gray-100 transition-colors z-20"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="border-b border-[#e5e8ef] pb-4 mb-6">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#eef2ff] text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#162b83] mb-2">
                Verified Listings
              </div>
              <h3 className="font-montserrat font-extrabold text-2xl text-[#3d3234] uppercase tracking-tight">
                Available Boarding Accommodations
              </h3>
              <p className="font-lato text-xs sm:text-sm text-[#626262]">
                {searchExplorer.location ? `Matching location: "${searchExplorer.location}"` : "Explore curated top-rated rooms in Sri Lanka."}
              </p>
            </div>

            {/* Booking confirmation notice */}
            {bookingConfirmed && (
              <div className="mb-4 p-4 rounded-xl bg-[#eef2ff] border border-[#162b83]/20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#162b83] shrink-0" />
                  <div>
                    <h5 className="font-montserrat font-bold text-xs text-[#162b83] uppercase tracking-wider">
                      Booking Request Received!
                    </h5>
                    <p className="font-lato text-xs text-[#393a47]">
                      The host of <strong>{BOARDING_LISTINGS.find(l => l.id === selectedBookingItem)?.title || "your selected room"}</strong> will contact you directly to confirm your check-in.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setBookingConfirmed(false);
                    setSelectedBookingItem(null);
                  }}
                  className="text-xs font-montserrat font-bold text-[#162b83] hover:underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Listings Grid */}
            <div className="overflow-y-auto flex-1 pr-1 space-y-4">
              {BOARDING_LISTINGS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#e5e8ef] p-4 sm:p-5 hover:border-[#162b83] hover:shadow-md transition-all flex flex-col sm:flex-row gap-5 items-center"
                >
                  <div className="relative w-full sm:w-48 h-36 rounded-lg overflow-hidden shrink-0 bg-gray-100">
                    <Image
                      src={item.images[0]}
                      alt={item.title}
                      fill
                      sizes="200px"
                      className="object-cover"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-white/90 text-[10px] font-montserrat font-bold uppercase tracking-wide text-[#162b83]">
                      {item.roomType}
                    </span>
                  </div>

                  <div className="flex-1 flex flex-col justify-between w-full">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h4 className="font-montserrat font-bold text-base text-[#393a47]">
                          {item.title}
                        </h4>
                        <div className="flex items-center gap-1 text-xs font-montserrat font-bold text-[#162b83]">
                          <Star className="w-3.5 h-3.5 fill-[#162b83] text-[#162b83]" />
                          <span>{item.rating}</span>
                        </div>
                      </div>

                      <p className="flex items-center gap-1.5 text-xs font-lato text-[#626262] mb-2">
                        <MapPin className="w-3.5 h-3.5 text-[#162b83]" />
                        {item.city} • {item.address}
                      </p>

                      <div className="text-xs font-lato text-[#626262] mb-3">
                        <strong>Host:</strong> {item.landlord.name} ({item.contactNo})
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#f0f2f7] gap-3">
                      <div>
                        <span className="text-xs font-montserrat font-bold text-[#162b83]">
                          Rs. {(item.pricing.monthly || 22000).toLocaleString()} / mo
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedBookingItem(item.id);
                          setBookingConfirmed(true);
                        }}
                        className="btn-mountain-primary py-2 px-4 rounded text-xs"
                      >
                        Book This Stay
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. GENERAL INFO MODAL */}
      {infoModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-[#e5e8ef]">
            <button
              onClick={onCloseInfoModal}
              className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-montserrat font-bold text-xl text-[#393a47] uppercase tracking-tight mb-4">
              {infoModal.title}
            </h3>

            <div className="font-lato text-sm text-[#626262] leading-relaxed whitespace-pre-line mb-6">
              {infoModal.content}
            </div>

            <button
              onClick={onCloseInfoModal}
              className="btn-mountain-primary w-full py-2.5 rounded-lg text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function AuthModalDialog({
  initialTab,
  defaultRole,
  landlordFlow,
  onClose,
}: {
  initialTab: "login" | "register";
  defaultRole?: "customer" | "landlord";
  landlordFlow?: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { login, register, user } = useAuth();
  const [authTab, setAuthTab] = useState<"login" | "register">(initialTab);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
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
  const [authSuccess, setAuthSuccess] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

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
          `Signed in as ${authedUser.role}. Please log in with a Landlord account or switch to Register as Landlord to add a boarding house.`
        );
        return;
      }

      setAuthSuccess(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setAuthError(err.message);
      } else if (err instanceof Error) {
        setAuthError(err.message);
      } else {
        setAuthError("Authentication failed. Please try again.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-[#e5e8ef] my-6 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1.5 rounded-full hover:bg-gray-100 transition-colors"
          aria-label="Close authentication modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Logo */}
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded bg-[#162b83] text-white flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="font-montserrat font-bold text-lg text-[#162b83]">
            BoardingLK
          </span>
        </div>

        {landlordFlow && !authSuccess && (
          <div className="mb-4 p-3 rounded-lg bg-[#eef2ff] border border-[#162b83]/20 text-xs font-lato text-[#162b83]">
            <strong>List Your Boarding House:</strong> Please{" "}
            {authTab === "login"
              ? "log in as a Landlord"
              : "register a Landlord account"}{" "}
            to proceed directly to adding your boarding house.
          </div>
        )}

        {authSuccess ? (
          <div className="text-center py-6">
            <div className="w-14 h-14 rounded-full bg-[#eef2ff] text-[#162b83] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-montserrat font-bold text-xl text-[#393a47] mb-2">
              Welcome to BoardingLK!
            </h3>
            <p className="font-lato text-sm text-[#626262] mb-4">
              You have successfully{" "}
              {authTab === "login"
                ? "signed in"
                : `registered as a ${user?.role || authRole}`}
              .
            </p>
            {user && (
              <div className="mb-6 p-3 rounded-lg bg-[#f8f9fc] border border-[#e5e8ef] text-xs font-lato text-[#393a47] space-y-1">
                <div className="font-montserrat font-bold text-[#162b83]">
                  {user.profile?.full_name || user.email}
                </div>
                <div className="text-[#626262]">{user.email}</div>
                <div className="uppercase text-[10px] font-montserrat font-bold tracking-wider text-[#162b83]">
                  Role: {user.role}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn-mountain-primary w-full py-2.5 rounded-lg text-xs"
            >
              Continue
            </button>
          </div>
        ) : (
          <>
            {/* Tabs */}
            <div className="flex border-b border-[#e5e8ef] mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("login");
                  setAuthError(null);
                }}
                className={`flex-1 pb-3 font-montserrat font-bold text-xs uppercase tracking-wider text-center transition-colors relative ${authTab === "login"
                  ? "text-[#162b83] after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-[#162b83]"
                  : "text-[#818181] hover:text-[#393a47]"
                  }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("register");
                  setAuthError(null);
                }}
                className={`flex-1 pb-3 font-montserrat font-bold text-xs uppercase tracking-wider text-center transition-colors relative ${authTab === "register"
                  ? "text-[#162b83] after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-[#162b83]"
                  : "text-[#818181] hover:text-[#393a47]"
                  }`}
              >
                Register
              </button>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authTab === "register" && (
                <>
                  <div>
                    <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Account Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAuthRole("customer")}
                        className={`py-2 text-xs font-montserrat font-semibold rounded-lg border text-center transition-all ${authRole === "customer"
                          ? "bg-[#162b83] text-white border-[#162b83]"
                          : "bg-[#f8f9fc] text-[#393a47] border-[#e5e8ef]"
                          }`}
                      >
                        Customer (Tenant)
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuthRole("landlord")}
                        className={`py-2 text-xs font-montserrat font-semibold rounded-lg border text-center transition-all ${authRole === "landlord"
                          ? "bg-[#162b83] text-white border-[#162b83]"
                          : "bg-[#f8f9fc] text-[#393a47] border-[#e5e8ef]"
                          }`}
                      >
                        Landlord (Owner)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={authFullName}
                      onChange={(e) => setAuthFullName(e.target.value)}
                      placeholder="e.g. Kasun Perera"
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                        Phone
                      </label>
                      <input
                        type="tel"
                        required
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                        placeholder="0771234567"
                        className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                        NIC
                      </label>
                      <input
                        type="text"
                        required
                        value={authNic}
                        onChange={(e) => setAuthNic(e.target.value)}
                        placeholder="200012345678"
                        className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                      />
                    </div>
                  </div>

                  {authRole === "customer" ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                            Gender{" "}
                            <span className="text-[#818181] font-normal normal-case">
                              (optional)
                            </span>
                          </label>
                          <select
                            value={authGender}
                            onChange={(e) =>
                              setAuthGender(e.target.value as "" | Gender)
                            }
                            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                          >
                            <option value="">Prefer not to say</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                            Date of Birth{" "}
                            <span className="text-[#818181] font-normal normal-case">
                              (opt.)
                            </span>
                          </label>
                          <input
                            type="date"
                            value={authDob}
                            onChange={(e) => setAuthDob(e.target.value)}
                            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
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
                          className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                        />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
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
                        className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                />
              </div>

              <div>
                <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={authTab === "register" ? 6 : undefined}
                  autoComplete={
                    authTab === "login" ? "current-password" : "new-password"
                  }
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                />
                {authTab === "register" && (
                  <span className="text-[11px] font-lato text-[#818181] mt-1 block">
                    Minimum 6 characters
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full btn-mountain-primary py-3 rounded-lg text-xs mt-2 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {authLoading
                  ? authTab === "login"
                    ? "Signing In..."
                    : "Creating Account..."
                  : authTab === "login"
                    ? "Sign In"
                    : "Register Account"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
