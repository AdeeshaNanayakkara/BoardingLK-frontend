"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Phone,
  Receipt,
  ShieldCheck,
  Star,
  User,
  Users,
  AlertCircle,
  XCircle,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Modals from "@/components/Modals";
import AccountModal from "@/components/AccountModal";
import SharedRoomBadges from "@/components/SharedRoomBadges";
import { useAuth } from "@/context/AuthContext";
import {
  ApiError,
  bookingsApi,
  listingsApi,
  resolveMediaUrl,
  reviewsApi,
} from "@/lib/api";
import type { CustomerProfile } from "@/types/auth";
import type { InvoiceRecord } from "@/types/dashboard";
import type {
  BoardingReviewSummary,
  BookingGender,
  BookingRecord,
  ListingBoardingSummary,
  ListingRoomItem,
  PaymentMethod,
  PublicReviewItem,
  RoomAvailabilityResponse,
} from "@/types/listings";

type RoomDetailItem = Omit<ListingRoomItem, "boarding_house"> & {
  is_available?: boolean;
};

function ListingDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const boardingId = Number(params.id);

  const { user, isAuthenticated } = useAuth();

  // Navbar / Auth / Account Modals
  const [authModal, setAuthModal] = useState<{
    isOpen: boolean;
    tab: "login" | "register";
  } | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<{
    isOpen: boolean;
    title: string;
    content: string;
  } | null>(null);

  const rawProfileGender =
    user?.role === "customer"
      ? (user.profile as CustomerProfile | null)?.gender
      : undefined;
  const customerGender: BookingGender | undefined =
    rawProfileGender === "male" || rawProfileGender === "female"
      ? rawProfileGender
      : undefined;
  const queryGenderParam = searchParams.get("gender");
  const queryGender: BookingGender | undefined =
    queryGenderParam === "male" || queryGenderParam === "female"
      ? queryGenderParam
      : undefined;
  const effectiveGender = customerGender || queryGender;

  // Listing & Reviews State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [boardingHouse, setBoardingHouse] =
    useState<ListingBoardingSummary | null>(null);
  const [rooms, setRooms] = useState<RoomDetailItem[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(
    searchParams.get("room_id") ? Number(searchParams.get("room_id")) : null
  );
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const [reviewSummary, setReviewSummary] =
    useState<BoardingReviewSummary | null>(null);
  const [reviews, setReviews] = useState<PublicReviewItem[]>([]);

  // Live Date Check State
  const [checkIn, setCheckIn] = useState(searchParams.get("check_in") || "");
  const [checkOut, setCheckOut] = useState(searchParams.get("check_out") || "");
  const [availability, setAvailability] =
    useState<RoomAvailabilityResponse | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availError, setAvailError] = useState<string | null>(null);

  // Booking & Payment State
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [bookingMode, setBookingMode] = useState<"dates" | "units">("dates");
  const [units, setUnits] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("online");
  const [notes, setNotes] = useState("");
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [needsGenderUpdate, setNeedsGenderUpdate] = useState(false);

  // Active Created Booking & Invoice (30-min hold -> Pay & Auto-confirm)
  const [createdBooking, setCreatedBooking] = useState<BookingRecord | null>(
    null
  );
  const [createdInvoice, setCreatedInvoice] = useState<InvoiceRecord | null>(
    null
  );
  const [payingInvoice, setPayingInvoice] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);

  const initialCategoryId = searchParams.get("category_id")
    ? Number(searchParams.get("category_id"))
    : undefined;
  const initialPlanId = searchParams.get("plan_id")
    ? Number(searchParams.get("plan_id"))
    : undefined;
  const initialRoomId = searchParams.get("room_id")
    ? Number(searchParams.get("room_id"))
    : null;
  const initialCheckIn = searchParams.get("check_in") || "";
  const initialCheckOut = searchParams.get("check_out") || "";

  useEffect(() => {
    if (!boardingId || Number.isNaN(boardingId)) return;
    let active = true;
    (async () => {
      try {
        const [detailRes, revRes] = await Promise.all([
          listingsApi.getById(boardingId, {
            check_in:
              initialCheckIn && initialCheckOut ? initialCheckIn : undefined,
            check_out:
              initialCheckIn && initialCheckOut ? initialCheckOut : undefined,
            category_id: initialCategoryId,
            plan_id: initialPlanId,
            gender: effectiveGender,
          }),
          reviewsApi.getByBoarding(boardingId).catch(() => null),
        ]);
        if (!active) return;

        const bh = detailRes.data.boarding_house;
        const roomList = detailRes.data.rooms || [];
        setBoardingHouse(bh);
        setRooms(roomList);
        setError(null);

        const defaultRoom =
          roomList.find((r) => r.room_id === initialRoomId) ||
          roomList.find((r) => r.is_available !== false) ||
          roomList[0] ||
          null;

        if (defaultRoom) {
          setSelectedRoomId(defaultRoom.room_id);
          const defaultPlan =
            defaultRoom.rental_plans?.find(
              (p) => p.plan_id === initialPlanId
            ) || defaultRoom.rental_plans?.[0];
          if (defaultPlan) {
            setSelectedPlanId(defaultPlan.room_rental_plan_id);
          }
        }

        if (revRes?.data) {
          setReviewSummary(revRes.data.summary || null);
          setReviews(revRes.data.reviews || []);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to load boarding house details."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [
    boardingId,
    initialRoomId,
    initialCheckIn,
    initialCheckOut,
    initialCategoryId,
    initialPlanId,
    effectiveGender,
  ]);

  const selectedRoom =
    rooms.find((r) => r.room_id === selectedRoomId) || rooms[0] || null;

  const activePlan =
    selectedRoom?.rental_plans?.find(
      (p) => p.room_rental_plan_id === selectedPlanId
    ) ||
    selectedRoom?.rental_plans?.[0] ||
    null;

  const handleSelectRoom = (room: RoomDetailItem) => {
    setSelectedRoomId(room.room_id);
    setActiveImageIdx(0);
    setAvailability(null);
    setAvailError(null);
    setBookingError(null);
    setNeedsGenderUpdate(false);
    const firstPlan = room.rental_plans?.[0];
    setSelectedPlanId(firstPlan ? firstPlan.room_rental_plan_id : null);
  };

  const handleCheckAvailability = useCallback(
    async (roomId: number, inDate: string, outDate: string) => {
      if (!inDate || !outDate) {
        setAvailError("Select both Check-in and Check-out dates.");
        setAvailability(null);
        return;
      }
      if (outDate <= inDate) {
        setAvailError("Check-out date must be after Check-in date.");
        setAvailability(null);
        return;
      }
      setCheckingAvail(true);
      setAvailError(null);
      try {
        const res = await listingsApi.checkAvailability(
          roomId,
          inDate,
          outDate,
          effectiveGender
        );
        setAvailability(res.data);
      } catch (err) {
        setAvailError(
          err instanceof ApiError
            ? err.message
            : "Failed to check availability."
        );
        setAvailability(null);
      } finally {
        setCheckingAvail(false);
      }
    },
    [effectiveGender]
  );

  // Auto-check availability when room + valid date pair are present
  useEffect(() => {
    if (!selectedRoom || !checkIn || !checkOut || checkOut <= checkIn) return;
    let active = true;
    (async () => {
      try {
        const res = await listingsApi.checkAvailability(
          selectedRoom.room_id,
          checkIn,
          checkOut,
          effectiveGender
        );
        if (!active) return;
        setAvailability(res.data);
        setAvailError(null);
      } catch (err) {
        if (!active) return;
        setAvailError(
          err instanceof ApiError
            ? err.message
            : "Failed to check availability."
        );
        setAvailability(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedRoom, checkIn, checkOut, effectiveGender]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setAuthModal({ isOpen: true, tab: "login" });
      return;
    }
    if (user?.role !== "customer") {
      setBookingError(
        "Only Customer accounts can create bookings. Please sign in with a Customer account."
      );
      return;
    }
    if (!activePlan) {
      setBookingError("Please select a rental plan for this room.");
      return;
    }
    if (!checkIn) {
      setBookingError("Please choose a Check-in date.");
      return;
    }
    if (bookingMode === "dates") {
      if (!checkOut || checkOut <= checkIn) {
        setBookingError("Check-out date must be after Check-in date.");
        return;
      }
    }

    setSubmittingBooking(true);
    setBookingError(null);
    setNeedsGenderUpdate(false);
    try {
      const res = await bookingsApi.create({
        room_rental_plan_id: activePlan.room_rental_plan_id,
        check_in_date: checkIn,
        ...(bookingMode === "dates"
          ? { check_out_date: checkOut }
          : { units: Math.max(1, units) }),
        payment_method: paymentMethod,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      setCreatedBooking(res.data.booking);
      setCreatedInvoice(res.data.invoice);
      setPaymentDone(res.data.invoice?.payment_status === "paid");
    } catch (err) {
      if (err instanceof ApiError) {
        setBookingError(err.message);
        if (err.status === 400 && /gender/i.test(err.message)) {
          setNeedsGenderUpdate(true);
        }
        if (
          err.status === 409 &&
          selectedRoom &&
          checkIn &&
          checkOut &&
          checkOut > checkIn
        ) {
          void handleCheckAvailability(selectedRoom.room_id, checkIn, checkOut);
        }
      } else {
        setBookingError("Failed to create booking.");
      }
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handlePayNow = async () => {
    if (!createdInvoice) return;
    setPayingInvoice(true);
    setBookingError(null);
    try {
      const res = await bookingsApi.payInvoice(
        createdInvoice.invoice_id,
        paymentMethod
      );
      setCreatedInvoice(res.data.invoice);
      setPaymentDone(true);
      if (createdBooking) {
        setCreatedBooking({ ...createdBooking, status: "confirmed" });
      }
    } catch (err) {
      setBookingError(
        err instanceof ApiError ? err.message : "Payment failed. Try again."
      );
    } finally {
      setPayingInvoice(false);
    }
  };

  const roomImages = selectedRoom?.images || [];
  const activeImage = roomImages[activeImageIdx] || roomImages[0];

  const avgRating = Number(
    reviewSummary?.average_rating ?? boardingHouse?.average_rating ?? 0
  );
  const totalReviews =
    reviewSummary?.total_reviews ?? boardingHouse?.total_reviews ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fc] text-[#393a47]">
      <Navbar
        solid
        onOpenAuth={(tab) => setAuthModal({ isOpen: true, tab })}
        onOpenAccount={() => setAccountOpen(true)}
      />

      <main className="flex-1 pt-24 pb-16 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/listings"
            className="inline-flex items-center gap-1.5 text-xs font-montserrat font-bold uppercase tracking-wider text-[#162b83] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Listings
          </Link>
        </div>

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-[#162b83] gap-3">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-xs font-montserrat font-bold uppercase tracking-wider">
              Loading boarding house details...
            </span>
          </div>
        ) : error || !boardingHouse ? (
          <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h2 className="font-montserrat font-bold text-lg text-[#3d3234]">
              {error || "Boarding house not found"}
            </h2>
            <Link
              href="/listings"
              className="btn-mountain-primary px-5 py-2.5 rounded-lg text-xs inline-block"
            >
              Browse Available Listings
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Boarding House Header */}
            <div className="bg-white rounded-2xl border border-[#e5e8ef] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#eef2ff] text-[#162b83] text-[10px] font-montserrat font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified Boarding
                  </span>
                  <span className="text-xs font-lato text-[#626262]">
                    {rooms.length} room(s) listed
                  </span>
                </div>
                <h1 className="font-montserrat font-extrabold text-2xl sm:text-3xl text-[#3d3234]">
                  {boardingHouse.name}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-lato text-[#626262] mt-1.5">
                  <span className="inline-flex items-center gap-1 text-[#162b83] font-semibold">
                    <MapPin className="w-4 h-4" />
                    {boardingHouse.city}
                  </span>
                  <span>•</span>
                  <span>{boardingHouse.address}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-[#f8f9fc] p-3.5 rounded-xl border border-[#e5e8ef] shrink-0">
                <div className="w-10 h-10 rounded-lg bg-[#162b83] text-white flex items-center justify-center">
                  <Star className="w-4 h-4 fill-white" />
                </div>
                <div>
                  <div className="font-montserrat font-bold text-sm text-[#393a47]">
                    {avgRating > 0 ? `${avgRating.toFixed(1)} / 5.0` : "New"}
                  </div>
                  <div className="text-xs font-lato text-[#818181]">
                    {totalReviews} review{totalReviews === 1 ? "" : "s"}
                  </div>
                </div>
              </div>
            </div>

            {/* Room Selector Strip */}
            {rooms.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="font-montserrat font-bold text-xs uppercase tracking-wider text-[#3d3234]">
                  Select Room ({rooms.length})
                </h2>
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {rooms.map((r) => {
                    const isSelected = selectedRoom?.room_id === r.room_id;
                    return (
                      <button
                        key={r.room_id}
                        type="button"
                        onClick={() => handleSelectRoom(r)}
                        className={`px-4 py-3 rounded-xl border text-left transition-all shrink-0 min-w-[180px] ${
                          isSelected
                            ? "border-[#162b83] bg-[#eef2ff] shadow-xs"
                            : "border-[#e5e8ef] bg-white hover:border-[#162b83]/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-montserrat font-bold text-xs text-[#3d3234]">
                            Room {r.room_number}
                          </span>
                          {r.is_available !== undefined && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-montserrat font-bold uppercase ${
                                r.is_available
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {r.is_available ? "Available" : "Booked"}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-lato text-[#626262] mt-0.5">
                          {r.room_type} • {r.capacity}{" "}
                          {r.capacity === 1 ? "person" : "persons"}
                        </div>
                        {(r.is_shared ||
                          r.locked_gender ||
                          r.remaining_slots !== undefined) && (
                          <div className="mt-1.5">
                            <SharedRoomBadges room={r} compact />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main 2-Column Layout: Left Room/Boarding/Reviews | Right Booking & Pay */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT COLUMN */}
              <div className="lg:col-span-7 space-y-6">
                {selectedRoom ? (
                  <>
                    {/* Image Gallery */}
                    <div className="bg-white rounded-2xl border border-[#e5e8ef] p-4 space-y-3">
                      <div className="relative h-64 sm:h-80 w-full rounded-xl overflow-hidden bg-[#eef2ff] group">
                        {activeImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveMediaUrl(activeImage.image_url)}
                            alt={
                              activeImage.caption ||
                              `${boardingHouse.name} - ${selectedRoom.room_number}`
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-[#162b83]/60 gap-2">
                            <Building2 className="w-10 h-10" />
                            <span className="text-xs font-montserrat font-bold uppercase">
                              No photos uploaded for Room{" "}
                              {selectedRoom.room_number}
                            </span>
                          </div>
                        )}

                        {roomImages.length > 1 && (
                          <div className="absolute inset-y-0 inset-x-3 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveImageIdx((prev) =>
                                  prev === 0 ? roomImages.length - 1 : prev - 1
                                )
                              }
                              className="w-9 h-9 rounded-full bg-white/90 text-[#162b83] flex items-center justify-center shadow-md"
                            >
                              <ChevronLeft className="w-5 h-5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveImageIdx((prev) =>
                                  prev === roomImages.length - 1 ? 0 : prev + 1
                                )
                              }
                              className="w-9 h-9 rounded-full bg-white/90 text-[#162b83] flex items-center justify-center shadow-md"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {roomImages.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto pb-1">
                          {roomImages.map((img, idx) => (
                            <button
                              key={img.image_id}
                              type="button"
                              onClick={() => setActiveImageIdx(idx)}
                              className={`relative w-20 h-14 rounded-lg overflow-hidden border-2 shrink-0 ${
                                activeImageIdx === idx
                                  ? "border-[#162b83]"
                                  : "border-transparent opacity-60 hover:opacity-100"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={resolveMediaUrl(img.image_url)}
                                alt={`Thumbnail ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Room & Boarding Info */}
                    <div className="bg-white rounded-2xl border border-[#e5e8ef] p-6 space-y-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <h3 className="font-montserrat font-bold text-base text-[#3d3234]">
                          Room {selectedRoom.room_number} •{" "}
                          {selectedRoom.room_type}
                        </h3>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 text-xs font-montserrat font-bold">
                          <Users className="w-3.5 h-3.5" />
                          Capacity: {selectedRoom.capacity}{" "}
                          {selectedRoom.capacity === 1 ? "Person" : "Persons"}
                        </span>
                      </div>
                      <SharedRoomBadges
                        room={{
                          capacity:
                            availability?.capacity ?? selectedRoom.capacity,
                          is_shared:
                            availability?.is_shared ?? selectedRoom.is_shared,
                          max_bookable_slots:
                            availability?.max_bookable_slots ??
                            selectedRoom.max_bookable_slots,
                          occupied_slots:
                            availability?.occupied_slots ??
                            selectedRoom.occupied_slots,
                          remaining_slots:
                            availability?.remaining_slots ??
                            selectedRoom.remaining_slots,
                          locked_gender:
                            availability?.locked_gender ??
                            selectedRoom.locked_gender,
                        }}
                      />
                      {selectedRoom.description && (
                        <p className="text-sm font-lato text-[#626262] leading-relaxed">
                          {selectedRoom.description}
                        </p>
                      )}
                      {boardingHouse.description && (
                        <div className="pt-3 border-t border-[#f0f2f7]">
                          <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#162b83] mb-1">
                            About {boardingHouse.name}
                          </div>
                          <p className="text-xs font-lato text-[#626262] leading-relaxed">
                            {boardingHouse.description}
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="bg-white rounded-2xl border border-[#e5e8ef] p-8 text-center text-xs text-[#818181]">
                    No active rooms matched your filter under this boarding
                    house.
                  </div>
                )}

                {/* Landlord Contact Card */}
                <div className="bg-white rounded-2xl border border-[#e5e8ef] p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#162b83] text-white flex items-center justify-center shrink-0">
                      <User className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="font-montserrat font-bold text-sm text-[#393a47]">
                        {boardingHouse.owner_name || "Verified Host"}
                      </div>
                      <div className="text-xs font-lato text-[#626262]">
                        {boardingHouse.owner_description ||
                          "Verified Boarding House Owner"}
                      </div>
                      <div className="text-xs font-montserrat font-bold text-[#162b83] mt-0.5">
                        {boardingHouse.owner_phone || boardingHouse.contact_no}
                      </div>
                    </div>
                  </div>

                  <a
                    href={`tel:${
                      boardingHouse.owner_phone || boardingHouse.contact_no
                    }`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#eef2ff] text-xs font-montserrat font-bold text-[#162b83] hover:bg-[#162b83] hover:text-white transition-colors shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call Host
                  </a>
                </div>

                {/* Public Reviews Section */}
                <div className="bg-white rounded-2xl border border-[#e5e8ef] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                      Tenant Reviews ({totalReviews})
                    </h3>
                    {avgRating > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-montserrat font-bold text-[#162b83]">
                        <Star className="w-4 h-4 fill-[#162b83]" />
                        {avgRating.toFixed(1)} / 5.0
                      </span>
                    )}
                  </div>

                  {reviews.length === 0 ? (
                    <p className="text-xs font-lato text-[#818181]">
                      No approved reviews yet for this boarding house.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {reviews.map((rev) => (
                        <div
                          key={rev.review_id}
                          className="p-4 rounded-xl bg-[#f8f9fc] border border-[#e5e8ef] space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-montserrat font-bold text-xs text-[#393a47]">
                              {rev.customer_name || "Verified Tenant"}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-montserrat font-bold text-[#162b83]">
                              ★ {rev.rating}/5
                            </span>
                          </div>
                          {rev.review_text && (
                            <p className="text-xs font-lato text-[#626262]">
                              {rev.review_text}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: LIVE AVAILABILITY & BOOK / PAY PANEL */}
              <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
                {/* 1. Live Availability Checker */}
                {selectedRoom && (
                  <div className="bg-white rounded-2xl border border-[#e5e8ef] p-5 space-y-3 shadow-xs">
                    <div className="flex items-center gap-2 text-xs font-montserrat font-bold uppercase tracking-wider text-[#162b83]">
                      <Calendar className="w-4 h-4" />
                      Live Room Availability Check
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                          Check-in Date
                        </label>
                        <input
                          type="date"
                          value={checkIn}
                          onChange={(e) => setCheckIn(e.target.value)}
                          className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                          Check-out Date
                        </label>
                        <input
                          type="date"
                          value={checkOut}
                          min={checkIn || undefined}
                          onChange={(e) => setCheckOut(e.target.value)}
                          className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={checkingAvail}
                      onClick={() =>
                        handleCheckAvailability(
                          selectedRoom.room_id,
                          checkIn,
                          checkOut
                        )
                      }
                      className="w-full py-2 rounded-lg border border-[#162b83]/30 bg-[#f0f3ff] hover:bg-[#162b83] text-[#162b83] hover:text-white text-xs font-montserrat font-bold transition-colors flex items-center justify-center gap-1.5"
                    >
                      {checkingAvail && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      Check Availability
                    </button>

                    {availError && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-lato">
                        {availError}
                      </div>
                    )}

                    {availability && (() => {
                      const genderMismatch =
                        availability.gender_compatible === false;
                      const isBookable =
                        availability.available && !genderMismatch;
                      const totalBeds =
                        availability.max_bookable_slots ??
                        availability.capacity ??
                        selectedRoom.capacity;

                      return (
                        <div
                          className={`p-3 rounded-xl border text-xs font-lato flex items-start gap-2 ${
                            isBookable
                              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                              : "bg-red-50 border-red-200 text-red-700"
                          }`}
                        >
                          {isBookable ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-1">
                            <div className="font-montserrat font-bold">
                              {genderMismatch
                                ? `Gender Lock Conflict (${
                                    availability.locked_gender === "male"
                                      ? "Male Only"
                                      : "Female Only"
                                  })`
                                : availability.available
                                ? `Room ${availability.room_number} is Available!`
                                : availability.is_shared &&
                                  availability.remaining_slots === 0
                                ? `Shared Room Full (0 of ${totalBeds} beds left)`
                                : `Room ${availability.room_number} is Not Available`}
                            </div>
                            <div>
                              {availability.check_in} → {availability.check_out}
                              {availability.is_shared &&
                              typeof availability.remaining_slots === "number"
                                ? ` • ${availability.remaining_slots} of ${totalBeds} beds left`
                                : !availability.available
                                ? ` (${availability.conflicting_bookings} conflict)`
                                : ""}
                            </div>
                            {availability.locked_gender && (
                              <div className="font-semibold">
                                Current stay locked to{" "}
                                {availability.locked_gender === "male"
                                  ? "Male"
                                  : availability.locked_gender === "female"
                                  ? "Female"
                                  : "Mixed"}{" "}
                                guests
                                {genderMismatch &&
                                  availability.requested_gender &&
                                  ` (your profile gender: ${availability.requested_gender})`}
                                .
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* 2. Book & Pay Panel */}
                {selectedRoom && (
                  <div className="bg-white rounded-2xl border border-[#e5e8ef] p-6 shadow-sm space-y-4">
                    {createdBooking && createdInvoice ? (
                      <div className="space-y-4">
                        <div className="text-center">
                          <div
                            className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 ${
                              paymentDone
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {paymentDone ? (
                              <CheckCircle2 className="w-6 h-6" />
                            ) : (
                              <Clock className="w-6 h-6" />
                            )}
                          </div>
                          <h3 className="font-montserrat font-bold text-lg text-[#3d3234]">
                            {paymentDone
                              ? "Booking Confirmed & Paid!"
                              : "30-Minute Hold Created"}
                          </h3>
                          <p className="text-xs font-lato text-[#626262] mt-1">
                            {paymentDone
                              ? "Your payment succeeded and your room booking is confirmed."
                              : "Complete payment before your hold expires to auto-confirm your booking."}
                          </p>
                        </div>

                        <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#e5e8ef] space-y-2 text-xs font-lato">
                          <div className="flex justify-between">
                            <span className="text-[#626262]">Booking ID:</span>
                            <strong>#{createdBooking.booking_id}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#626262]">Status:</span>
                            <strong className="uppercase text-[#162b83]">
                              {createdBooking.status}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#626262]">Stay Dates:</span>
                            <strong>
                              {String(createdBooking.check_in_date).slice(0, 10)}{" "}
                              →{" "}
                              {String(createdBooking.check_out_date).slice(
                                0,
                                10
                              )}
                            </strong>
                          </div>
                          {!paymentDone && createdBooking.expires_at && (
                            <div className="flex justify-between text-amber-700">
                              <span>Hold Expires At:</span>
                              <strong>
                                {new Date(
                                  createdBooking.expires_at
                                ).toLocaleTimeString()}
                              </strong>
                            </div>
                          )}
                          <div className="flex justify-between pt-2 border-t border-[#e5e8ef]">
                            <span className="text-[#626262]">
                              Invoice #{createdInvoice.invoice_id}:
                            </span>
                            <strong className="text-sm text-[#162b83]">
                              Rs.{" "}
                              {Number(createdInvoice.amount).toLocaleString()} (
                              {createdInvoice.payment_status.toUpperCase()})
                            </strong>
                          </div>
                        </div>

                        {bookingError && (
                          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-lato">
                            {bookingError}
                          </div>
                        )}

                        {!paymentDone ? (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                                Payment Method
                              </label>
                              <select
                                value={paymentMethod}
                                onChange={(e) =>
                                  setPaymentMethod(
                                    e.target.value as PaymentMethod
                                  )
                                }
                                className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                              >
                                <option value="online">
                                  Online Payment Gateway
                                </option>
                                <option value="card">
                                  Credit / Debit Card
                                </option>
                                <option value="bank_transfer">
                                  Bank Transfer
                                </option>
                                <option value="cash">Cash</option>
                              </select>
                            </div>
                            <button
                              type="button"
                              disabled={payingInvoice}
                              onClick={handlePayNow}
                              className="w-full btn-mountain-primary py-3 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                              {payingInvoice ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <CreditCard className="w-4 h-4" />
                              )}
                              {payingInvoice
                                ? "Processing Payment..."
                                : "Pay Now & Confirm Booking"}
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2">
                            <Link
                              href="/dashboard/customer"
                              className="w-full btn-mountain-primary py-3 rounded-xl text-xs text-center"
                            >
                              View in My Customer Dashboard
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setCreatedBooking(null);
                                setCreatedInvoice(null);
                                setPaymentDone(false);
                              }}
                              className="w-full py-2 text-xs font-montserrat font-bold text-[#162b83] hover:underline"
                            >
                              Make Another Booking
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <form
                        onSubmit={handleCreateBooking}
                        className="space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-[#e5e8ef] pb-3">
                          <h3 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                            Book Room {selectedRoom.room_number}
                          </h3>
                          {activePlan && (
                            <span className="font-montserrat font-extrabold text-lg text-[#162b83]">
                              Rs. {Number(activePlan.price).toLocaleString()}
                              <span className="text-[11px] font-lato font-normal text-[#818181]">
                                {" "}
                                / {activePlan.duration_type}
                              </span>
                            </span>
                          )}
                        </div>

                        {/* Plan Selection */}
                        <div>
                          <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1.5">
                            Select Rental Plan
                          </label>
                          {selectedRoom.rental_plans?.length ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {selectedRoom.rental_plans.map((rp) => (
                                <button
                                  key={rp.room_rental_plan_id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedPlanId(rp.room_rental_plan_id)
                                  }
                                  className={`p-3 rounded-xl border text-left transition-all ${
                                    activePlan?.room_rental_plan_id ===
                                    rp.room_rental_plan_id
                                      ? "border-[#162b83] bg-[#eef2ff]"
                                      : "border-[#e5e8ef] bg-[#f8f9fc] hover:border-[#162b83]/40"
                                  }`}
                                >
                                  <div className="text-[10px] font-montserrat font-bold uppercase text-[#162b83]">
                                    {rp.duration_type}
                                  </div>
                                  <div className="font-montserrat font-extrabold text-sm text-[#3d3234]">
                                    Rs. {Number(rp.price).toLocaleString()}
                                  </div>
                                  <div className="text-[11px] font-lato text-[#626262] truncate">
                                    {rp.plan_name}
                                  </div>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                              No rental plans assigned to this room yet.
                            </div>
                          )}
                        </div>

                        {/* Date / Units Mode */}
                        <div>
                          <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1.5">
                            Duration Mode
                          </label>
                          <div className="grid grid-cols-2 gap-2 mb-3">
                            <button
                              type="button"
                              onClick={() => setBookingMode("dates")}
                              className={`py-2 rounded-lg border text-xs font-montserrat font-bold ${
                                bookingMode === "dates"
                                  ? "bg-[#162b83] text-white border-[#162b83]"
                                  : "bg-[#f8f9fc] text-[#393a47] border-[#e5e8ef]"
                              }`}
                            >
                              Exact Check-out Date
                            </button>
                            <button
                              type="button"
                              onClick={() => setBookingMode("units")}
                              className={`py-2 rounded-lg border text-xs font-montserrat font-bold ${
                                bookingMode === "units"
                                  ? "bg-[#162b83] text-white border-[#162b83]"
                                  : "bg-[#f8f9fc] text-[#393a47] border-[#e5e8ef]"
                              }`}
                            >
                              By Plan Units
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                                Check-in Date
                              </label>
                              <input
                                type="date"
                                required
                                value={checkIn}
                                onChange={(e) => setCheckIn(e.target.value)}
                                className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato"
                              />
                            </div>
                            {bookingMode === "dates" ? (
                              <div>
                                <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                                  Check-out Date
                                </label>
                                <input
                                  type="date"
                                  required
                                  value={checkOut}
                                  min={checkIn || undefined}
                                  onChange={(e) => setCheckOut(e.target.value)}
                                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato"
                                />
                              </div>
                            ) : (
                              <div>
                                <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                                  Units ({activePlan?.duration_type || "stay"})
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  required
                                  value={units}
                                  onChange={(e) =>
                                    setUnits(Number(e.target.value) || 1)
                                  }
                                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato"
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Payment Method & Notes */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                              Payment Method
                            </label>
                            <select
                              value={paymentMethod}
                              onChange={(e) =>
                                setPaymentMethod(
                                  e.target.value as PaymentMethod
                                )
                              }
                              className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato"
                            >
                              <option value="online">Online</option>
                              <option value="card">Card</option>
                              <option value="bank_transfer">
                                Bank Transfer
                              </option>
                              <option value="cash">Cash</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                              Notes (Optional)
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Arriving around 2 PM"
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato"
                            />
                          </div>
                        </div>

                        {isAuthenticated &&
                          user?.role === "customer" &&
                          selectedRoom.is_shared &&
                          !customerGender && (
                            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-lato space-y-2">
                              <div>
                                <strong>Profile Gender Required:</strong> Shared
                                rooms require a{" "}
                                <strong>Male or Female</strong> gender on your
                                customer profile to enforce same-gender room
                                locks.
                              </div>
                              <button
                                type="button"
                                onClick={() => setAccountOpen(true)}
                                className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-montserrat font-bold uppercase"
                              >
                                Set Gender in Profile
                              </button>
                            </div>
                          )}

                        {bookingError && (
                          <div
                            role="alert"
                            className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-lato space-y-2"
                          >
                            <div className="flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{bookingError}</span>
                            </div>
                            {needsGenderUpdate && isAuthenticated && (
                              <button
                                type="button"
                                onClick={() => setAccountOpen(true)}
                                className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-[11px] font-montserrat font-bold uppercase"
                              >
                                Update Gender on Profile
                              </button>
                            )}
                          </div>
                        )}

                        {!isAuthenticated ? (
                          <div className="p-4 rounded-xl bg-[#eef2ff] border border-[#162b83]/20 space-y-2.5 text-center">
                            <div className="flex items-center justify-center gap-1.5 text-xs font-montserrat font-bold text-[#162b83]">
                              <Lock className="w-3.5 h-3.5" />
                              Customer Login Required to Book
                            </div>
                            <p className="text-[11px] font-lato text-[#626262]">
                              You can browse all rooms freely. Sign in or
                              register a Customer account to reserve this room.
                            </p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setAuthModal({ isOpen: true, tab: "login" })
                                }
                                className="flex-1 btn-mountain-primary py-2.5 rounded-lg text-xs"
                              >
                                Sign In
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setAuthModal({
                                    isOpen: true,
                                    tab: "register",
                                  })
                                }
                                className="flex-1 py-2.5 rounded-lg border border-[#162b83] text-[#162b83] text-xs font-montserrat font-bold hover:bg-white"
                              >
                                Register
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="submit"
                            disabled={
                              submittingBooking ||
                              !activePlan ||
                              availability?.available === false ||
                              availability?.gender_compatible === false
                            }
                            className="w-full btn-mountain-primary py-3 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-60"
                          >
                            {submittingBooking ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Receipt className="w-4 h-4" />
                            )}
                            {submittingBooking
                              ? "Reserving Room..."
                              : "Book Room (30-Min Hold)"}
                          </button>
                        )}
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer
        onOpenAuth={(tab) => setAuthModal({ isOpen: true, tab })}
        onOpenListBoarding={() => {}}
        onOpenInfoModal={(title, content) =>
          setInfoModal({ isOpen: true, title, content })
        }
      />

      <Modals
        authModal={authModal}
        onCloseAuth={() => setAuthModal(null)}
        listBoardingOpen={false}
        onCloseListBoarding={() => {}}
        searchExplorer={null}
        onCloseSearchExplorer={() => {}}
        infoModal={infoModal}
        onCloseInfoModal={() => setInfoModal(null)}
      />

      <AccountModal
        isOpen={accountOpen}
        onClose={() => {
          setAccountOpen(false);
          setNeedsGenderUpdate(false);
        }}
      />
    </div>
  );
}

export default function ListingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8f9fc] text-[#162b83] font-montserrat text-xs font-bold uppercase">
          Loading boarding house...
        </div>
      }
    >
      <ListingDetailContent />
    </Suspense>
  );
}
