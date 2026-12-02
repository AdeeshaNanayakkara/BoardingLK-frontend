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
  LogIn,
  UserPlus,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { BOARDING_LISTINGS } from "@/lib/boardingData";
import { useAuth } from "@/context/AuthContext";
import AuthModal, { type AuthModalState } from "@/components/AuthModal";

export type { AuthModalState };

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
  const [selectedBookingItem, setSelectedBookingItem] = useState<string | null>(
    null
  );
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  return (
    <>
      {/* 1. AUTH MODAL (LOGIN / REGISTER) */}
      {authModal?.isOpen && (
        <AuthModal
          key={`${authModal.tab}-${authModal.defaultRole || "customer"}-${
            authModal.landlordFlow ? "ll" : "std"
          }`}
          initialTab={authModal.tab}
          defaultRole={authModal.defaultRole}
          landlordFlow={authModal.landlordFlow}
          onClose={onCloseAuth}
        />
      )}

      {/* 2. LIST YOUR BOARDING GATE MODAL (FOR LANDLORDS) */}
      {listBoardingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl relative border border-[#e5e8ef] my-8 overflow-hidden">
            <div className="bg-gradient-to-r from-[#162b83] via-[#12246e] to-[#0b1647] p-6 text-white relative">
              <button
                type="button"
                onClick={onCloseListBoarding}
                aria-label="Close list boarding modal"
                className="absolute top-4 right-4 text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#90b8ff] mb-3">
                <Sparkles className="w-3 h-3" />
                BoardingLK Landlord Portal
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white text-[#162b83] flex items-center justify-center shadow-md shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-montserrat font-extrabold text-lg tracking-tight">
                    List Your Property
                  </h3>
                  <p className="font-lato text-xs text-white/80">
                    Publish rooms & pricing in under 2 minutes
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6">
              {user?.role === "landlord" ? (
                <div className="space-y-4">
                  <p className="font-lato text-sm text-[#4a4c5d] leading-relaxed">
                    You are signed in as Landlord{" "}
                    <strong>{user.profile?.full_name || user.email}</strong>.
                    Ready to add a new boarding house?
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onCloseListBoarding();
                      router.push("/dashboard/landlord?action=add");
                    }}
                    className="btn-mountain-primary w-full py-3 rounded-xl text-xs font-montserrat font-bold uppercase inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Continue to Add Boarding House
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-[#eef2ff] border border-[#162b83]/20 text-xs font-lato text-[#162b83] leading-relaxed">
                    {user ? (
                      <>
                        You are currently signed in as{" "}
                        <strong>{user.email}</strong> ({user.role}). Please log
                        in as a <strong>Landlord</strong> or register as a{" "}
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

                  <div className="grid grid-cols-1 gap-2.5">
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
                      className="btn-mountain-primary w-full py-3 rounded-xl text-xs font-montserrat font-bold uppercase inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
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
                {searchExplorer.location
                  ? `Matching location: "${searchExplorer.location}"`
                  : "Explore curated top-rated rooms in Sri Lanka."}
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
                      The host of{" "}
                      <strong>
                        {BOARDING_LISTINGS.find(
                          (l) => l.id === selectedBookingItem
                        )?.title || "your selected room"}
                      </strong>{" "}
                      will contact you directly to confirm your check-in.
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
                        <strong>Host:</strong> {item.landlord.name} (
                        {item.contactNo})
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#f0f2f7] gap-3">
                      <div>
                        <span className="text-xs font-montserrat font-bold text-[#162b83]">
                          Rs. {(item.pricing.monthly || 22000).toLocaleString()}{" "}
                          / mo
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
