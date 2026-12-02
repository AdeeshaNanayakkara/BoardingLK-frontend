"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  LayoutGrid,
  Receipt,
  Star,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Search,
  CreditCard,
  XCircle,
  ExternalLink,
} from "lucide-react";
import DashboardShell, {
  type DashboardNavItem,
} from "@/components/dashboard/DashboardShell";
import { ApiError, bookingsApi, customerApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { InvoiceRecord, ReviewRecord } from "@/types/dashboard";
import type { BookingRecord, PaymentMethod } from "@/types/listings";

export default function CustomerDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [busyBookingId, setBusyBookingId] = useState<number | null>(null);
  const [busyInvoiceId, setBusyInvoiceId] = useState<number | null>(null);

  // Under-booking review composer state
  const [reviewBookingId, setReviewBookingId] = useState<number | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadCustomerData = useCallback(async () => {
    try {
      const [invRes, revRes, bkRes] = await Promise.allSettled([
        customerApi.listMyInvoices(),
        customerApi.listMyReviews(),
        bookingsApi.listMine({ limit: 50 }),
      ]);

      if (invRes.status === "fulfilled") {
        setInvoices(invRes.value.data.invoices || []);
      }
      if (revRes.status === "fulfilled") {
        setReviews(revRes.value.data.reviews || []);
      }
      if (bkRes.status === "fulfilled") {
        setBookings(bkRes.value.data.bookings || []);
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load account data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || user?.role !== "customer") return;
    let active = true;
    (async () => {
      try {
        const [invRes, revRes, bkRes] = await Promise.allSettled([
          customerApi.listMyInvoices(),
          customerApi.listMyReviews(),
          bookingsApi.listMine({ limit: 50 }),
        ]);
        if (!active) return;

        if (invRes.status === "fulfilled") {
          setInvoices(invRes.value.data.invoices || []);
        }
        if (revRes.status === "fulfilled") {
          setReviews(revRes.value.data.reviews || []);
        }
        if (bkRes.status === "fulfilled") {
          setBookings(bkRes.value.data.bookings || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, user?.role]);

  const handlePayInvoice = async (
    invoiceId: number,
    method: PaymentMethod = "online"
  ) => {
    setBusyInvoiceId(invoiceId);
    setError(null);
    setActionMsg(null);
    try {
      await bookingsApi.payInvoice(invoiceId, method);
      setActionMsg(
        `Invoice #${invoiceId} paid! Your booking is now confirmed.`
      );
      await loadCustomerData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to process payment."
      );
    } finally {
      setBusyInvoiceId(null);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    setBusyBookingId(bookingId);
    setError(null);
    setActionMsg(null);
    try {
      await bookingsApi.cancel(bookingId, "Cancelled by customer");
      setActionMsg(`Booking #${bookingId} has been cancelled.`);
      await loadCustomerData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to cancel booking."
      );
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    setError(null);
    setActionMsg(null);
    try {
      await customerApi.deleteReview(reviewId);
      setActionMsg(`Review #${reviewId} deleted.`);
      await loadCustomerData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to delete review."
      );
    }
  };

  const openNewReviewUnderBooking = (bk: BookingRecord) => {
    setError(null);
    setActionMsg(null);
    setReviewBookingId(bk.booking_id);
    setEditingReviewId(null);
    setReviewRating(5);
    setHoverRating(0);
    setReviewText("");
  };

  const openEditReviewUnderBooking = (
    bk: BookingRecord,
    existing: ReviewRecord
  ) => {
    setError(null);
    setActionMsg(null);
    setReviewBookingId(bk.booking_id);
    setEditingReviewId(existing.review_id);
    setReviewRating(existing.rating);
    setHoverRating(0);
    setReviewText(existing.review_text || "");
  };

  const handleSubmitBookingReview = async (
    e: React.FormEvent,
    bk: BookingRecord
  ) => {
    e.preventDefault();
    if (reviewRating < 1 || reviewRating > 5) {
      setError("Please select a star rating from 1 to 5.");
      return;
    }

    setSubmittingReview(true);
    setError(null);
    setActionMsg(null);
    try {
      if (editingReviewId) {
        await customerApi.updateReview(editingReviewId, {
          rating: reviewRating,
          review_text: reviewText.trim(),
        });
        setActionMsg("Review updated and queued for approval.");
      } else {
        await customerApi.createReview({
          booking_id: bk.booking_id,
          ...(bk.boarding_id ? { boarding_id: bk.boarding_id } : {}),
          rating: reviewRating,
          ...(reviewText.trim() ? { review_text: reviewText.trim() } : {}),
        });
        setActionMsg("Thank you! Your review has been submitted for approval.");
      }
      setReviewBookingId(null);
      setEditingReviewId(null);
      setReviewText("");
      await loadCustomerData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to submit review."
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const navItems: DashboardNavItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutGrid className="w-4 h-4" />,
    },
    {
      id: "bookings",
      label: "My Bookings",
      icon: <CalendarCheck className="w-4 h-4" />,
      badge: bookings.length,
    },
    {
      id: "invoices",
      label: "My Invoices",
      icon: <Receipt className="w-4 h-4" />,
      badge: invoices.length,
    },
    {
      id: "reviews",
      label: "My Reviews",
      icon: <Star className="w-4 h-4" />,
      badge: reviews.length,
    },
  ];

  return (
    <DashboardShell
      requiredRole="customer"
      title="Customer Dashboard"
      subtitle="View your boarding reservations, pay pending invoices, and manage reviews."
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {actionMsg && (
        <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-lato flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center text-[#162b83] gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-xs font-montserrat font-bold uppercase tracking-wider">
            Loading your dashboard...
          </span>
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("bookings")}
                  className="bg-white rounded-2xl border border-[#e5e8ef] p-5 text-left hover:border-[#162b83] transition-all"
                >
                  <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
                    My Bookings
                  </div>
                  <div className="font-montserrat font-extrabold text-2xl text-[#3d3234] mt-2">
                    {bookings.length}
                  </div>
                  <div className="text-[11px] font-lato text-[#818181] mt-1">
                    Active & past stays
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("invoices")}
                  className="bg-white rounded-2xl border border-[#e5e8ef] p-5 text-left hover:border-[#162b83] transition-all"
                >
                  <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
                    My Invoices
                  </div>
                  <div className="font-montserrat font-extrabold text-2xl text-[#3d3234] mt-2">
                    {invoices.length}
                  </div>
                  <div className="text-[11px] font-lato text-[#818181] mt-1">
                    Payment receipts & status
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("reviews")}
                  className="bg-white rounded-2xl border border-[#e5e8ef] p-5 text-left hover:border-[#162b83] transition-all"
                >
                  <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
                    My Reviews
                  </div>
                  <div className="font-montserrat font-extrabold text-2xl text-[#3d3234] mt-2">
                    {reviews.length}
                  </div>
                  <div className="text-[11px] font-lato text-[#818181] mt-1">
                    Feedback you shared
                  </div>
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-[#e5e8ef] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-montserrat font-bold text-base text-[#3d3234]">
                    Looking for a Boarding Room?
                  </h2>
                  <p className="text-xs font-lato text-[#626262] mt-1">
                    Explore verified boarding houses near Moratuwa, Colombo,
                    Malabe, Kelaniya, and Kandy.
                  </p>
                </div>
                <Link
                  href="/listings"
                  className="btn-mountain-primary px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                  Browse Stays
                </Link>
              </div>
            </div>
          )}

          {activeTab === "bookings" && (
            <div className="space-y-4">
              {bookings.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#e5e8ef] p-8 text-center space-y-3">
                  <CalendarCheck className="w-10 h-10 text-[#162b83] mx-auto opacity-80" />
                  <h3 className="font-montserrat font-bold text-base text-[#3d3234]">
                    No Bookings Yet
                  </h3>
                  <p className="text-xs font-lato text-[#626262] max-w-md mx-auto">
                    Reserve a verified room and your stay dates, hold timer, and
                    confirmation status will appear here.
                  </p>
                  <Link
                    href="/listings"
                    className="btn-mountain-primary px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2"
                  >
                    Explore Rooms
                  </Link>
                </div>
              ) : (
                bookings.map((bk) => {
                  const canPay =
                    bk.status === "pending" &&
                    bk.latest_payment_status === "unpaid" &&
                    bk.latest_invoice_id;
                  const canCancel =
                    bk.status === "pending" || bk.status === "confirmed";
                  const canReview =
                    bk.status === "confirmed" || bk.status === "completed";
                  const existingReview = reviews.find(
                    (r) => r.booking_id === bk.booking_id
                  );
                  const isReviewOpen = reviewBookingId === bk.booking_id;
                  const displayedStars = hoverRating || reviewRating;

                  return (
                    <div
                      key={bk.booking_id}
                      className="bg-white rounded-2xl border border-[#e5e8ef] p-5 space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-montserrat font-bold text-xs text-[#162b83]">
                              Booking #{bk.booking_id}
                            </span>
                            <StatusBadge status={bk.status} />
                            {bk.latest_payment_status && (
                              <StatusBadge status={bk.latest_payment_status} />
                            )}
                            {bk.customer_gender && (
                              <span className="px-2 py-0.5 rounded bg-[#f0f3ff] text-[#162b83] font-montserrat font-bold uppercase text-[10px]">
                                {bk.customer_gender}
                              </span>
                            )}
                          </div>
                          <div className="font-montserrat font-bold text-sm text-[#3d3234]">
                            {bk.boarding_name || `Boarding #${bk.boarding_id}`} •{" "}
                            Room {bk.room_number || bk.room_id}
                          </div>
                          <div className="text-xs font-lato text-[#626262]">
                            {bk.plan_name || "Rental Plan"} •{" "}
                            {String(bk.check_in_date).slice(0, 10)} →{" "}
                            {String(bk.check_out_date).slice(0, 10)}
                          </div>
                          {bk.status === "pending" && bk.expires_at && (
                            <div className="text-[11px] font-lato text-amber-700">
                              Hold expires at{" "}
                              {new Date(bk.expires_at).toLocaleString()}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="font-montserrat font-extrabold text-base text-[#162b83] mr-2">
                            Rs. {Number(bk.total_amount).toLocaleString()}
                          </div>

                          {bk.boarding_id && (
                            <Link
                              href={`/listings/${bk.boarding_id}`}
                              className="px-3 py-1.5 rounded-lg border border-[#e5e8ef] text-xs font-montserrat font-bold text-[#393a47] hover:border-[#162b83] hover:text-[#162b83] inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Listing
                            </Link>
                          )}

                          {canReview && !existingReview && (
                            <button
                              type="button"
                              onClick={() =>
                                isReviewOpen
                                  ? setReviewBookingId(null)
                                  : openNewReviewUnderBooking(bk)
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#eef2ff] hover:bg-[#162b83] text-[#162b83] hover:text-white text-xs font-montserrat font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Star className="w-3.5 h-3.5" />
                              {isReviewOpen ? "Close Review" : "Write Review"}
                            </button>
                          )}

                          {canPay && bk.latest_invoice_id && (
                            <button
                              type="button"
                              disabled={busyInvoiceId === bk.latest_invoice_id}
                              onClick={() =>
                                handlePayInvoice(bk.latest_invoice_id!)
                              }
                              className="px-3.5 py-1.5 rounded-lg bg-[#162b83] hover:bg-[#0f1e5c] text-white text-xs font-montserrat font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                            >
                              {busyInvoiceId === bk.latest_invoice_id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CreditCard className="w-3.5 h-3.5" />
                              )}
                              Pay Now
                            </button>
                          )}

                          {canCancel && (
                            <button
                              type="button"
                              disabled={busyBookingId === bk.booking_id}
                              onClick={() => handleCancelBooking(bk.booking_id)}
                              className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-montserrat font-bold inline-flex items-center gap-1 disabled:opacity-60"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Existing review summary under booking */}
                      {existingReview && !isReviewOpen && (
                        <div className="pt-3 border-t border-[#f0f2f7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[11px] font-montserrat font-bold uppercase text-[#626262]">
                                Your Review:
                              </span>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((starVal) => (
                                  <Star
                                    key={starVal}
                                    className={`w-3.5 h-3.5 ${
                                      starVal <= existingReview.rating
                                        ? "fill-amber-400 text-amber-400"
                                        : "text-gray-300"
                                    }`}
                                  />
                                ))}
                              </div>
                              <StatusBadge status={existingReview.status} />
                            </div>
                            {existingReview.review_text && (
                              <p className="text-xs font-lato text-[#393a47]">
                                {existingReview.review_text}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              openEditReviewUnderBooking(bk, existingReview)
                            }
                            className="text-xs font-montserrat font-bold text-[#162b83] hover:underline shrink-0 self-start sm:self-center"
                          >
                            Edit Review
                          </button>
                        </div>
                      )}

                      {/* Inline Star Review Composer under booking */}
                      {isReviewOpen && (
                        <form
                          onSubmit={(e) => handleSubmitBookingReview(e, bk)}
                          className="pt-4 border-t border-[#e5e8ef] bg-[#f8f9fc] -mx-5 -mb-5 p-5 rounded-b-2xl space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-montserrat font-bold uppercase tracking-wider text-[#162b83]">
                              {editingReviewId
                                ? "Update Your Review"
                                : "Rate & Review Your Stay"}
                            </span>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((starVal) => (
                                <button
                                  key={starVal}
                                  type="button"
                                  onMouseEnter={() => setHoverRating(starVal)}
                                  onMouseLeave={() => setHoverRating(0)}
                                  onClick={() => setReviewRating(starVal)}
                                  aria-label={`Rate ${starVal} star${
                                    starVal === 1 ? "" : "s"
                                  }`}
                                  className="p-0.5 transition-transform hover:scale-110"
                                >
                                  <Star
                                    className={`w-6 h-6 transition-colors ${
                                      starVal <= displayedStars
                                        ? "fill-amber-400 text-amber-400"
                                        : "text-gray-300 hover:text-amber-300"
                                    }`}
                                  />
                                </button>
                              ))}
                              <span className="ml-2 text-xs font-montserrat font-bold text-[#393a47]">
                                {displayedStars}/5
                              </span>
                            </div>
                          </div>

                          <textarea
                            rows={2}
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                            placeholder="Share your experience about the room, cleanliness, and host..."
                            className="w-full bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:outline-none focus:border-[#162b83]"
                          />

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setReviewBookingId(null);
                                setEditingReviewId(null);
                              }}
                              className="px-3 py-1.5 text-xs font-montserrat font-bold text-[#626262]"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={submittingReview}
                              className="btn-mountain-primary px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                            >
                              {submittingReview && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              )}
                              {submittingReview
                                ? "Submitting..."
                                : editingReviewId
                                ? "Update Review"
                                : "Submit Review"}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "invoices" && (
            <div className="bg-white rounded-2xl border border-[#e5e8ef] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f8f9fc] border-b border-[#e5e8ef] font-montserrat uppercase text-[10px] tracking-wider text-[#626262]">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Amount (LKR)</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f7] font-lato">
                  {invoices.map((inv) => (
                    <tr key={inv.invoice_id}>
                      <td className="px-4 py-3 font-montserrat font-bold text-[#162b83]">
                        #{inv.invoice_id}
                      </td>
                      <td className="px-4 py-3">#{inv.booking_id}</td>
                      <td className="px-4 py-3 font-semibold">
                        Rs. {Number(inv.amount).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 capitalize">
                        {inv.payment_method.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={inv.payment_status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {inv.payment_status === "unpaid" ? (
                          <button
                            type="button"
                            disabled={busyInvoiceId === inv.invoice_id}
                            onClick={() =>
                              handlePayInvoice(
                                inv.invoice_id,
                                inv.payment_method
                              )
                            }
                            className="px-3 py-1 rounded bg-[#162b83] hover:bg-[#0f1e5c] text-white font-montserrat font-bold text-[10px] uppercase disabled:opacity-60"
                          >
                            {busyInvoiceId === inv.invoice_id
                              ? "Paying..."
                              : "Pay Now"}
                          </button>
                        ) : (
                          <span className="text-[#818181]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-[#818181]"
                      >
                        No invoices found for your account yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div
                  key={r.review_id}
                  className="bg-white rounded-2xl border border-[#e5e8ef] p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <Star
                            key={starVal}
                            className={`w-3.5 h-3.5 ${
                              starVal <= r.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="text-sm font-lato text-[#393a47]">
                      {r.review_text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(r.review_id)}
                    className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 shrink-0"
                    title="Delete review"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {reviews.length === 0 && (
                <div className="bg-white rounded-2xl border border-[#e5e8ef] p-8 text-center text-xs text-[#818181]">
                  You haven&apos;t submitted any boarding reviews yet.
                </div>
              )}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    confirmed: "bg-emerald-50 text-emerald-700",
    completed: "bg-emerald-50 text-emerald-700",
    approved: "bg-emerald-50 text-emerald-700",
    paid: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    unpaid: "bg-amber-50 text-amber-700",
    cancelled: "bg-red-50 text-red-700",
    hidden: "bg-gray-100 text-gray-600",
    refunded: "bg-blue-50 text-blue-700",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded font-montserrat font-bold uppercase text-[10px] ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}
