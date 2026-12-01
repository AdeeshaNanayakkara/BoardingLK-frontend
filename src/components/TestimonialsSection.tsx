"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Star,
  Quote,
  Building,
  MapPin,
  Users,
  MessageSquarePlus,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError, webReviewApi } from "@/lib/api";
import type { WebReviewRecord } from "@/types/dashboard";

interface TestimonialsSectionProps {
  onOpenAuth?: (tab: "login" | "register") => void;
}

function getInitials(name?: string | null): string {
  if (!name) return "BL";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

function formatRoleLabel(role: WebReviewRecord["reviewer_role"]): string {
  if (role === "landlord") return "Boarding House Owner";
  if (role === "admin") return "Platform Admin";
  return "Verified Tenant";
}

export default function TestimonialsSection({
  onOpenAuth,
}: TestimonialsSectionProps) {
  const { user, isAuthenticated } = useAuth();

  const [approvedReviews, setApprovedReviews] = useState<WebReviewRecord[]>([]);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modal & submission state
  const [modalOpen, setModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);
  const [myReviews, setMyReviews] = useState<WebReviewRecord[]>([]);
  const [loadingMyReviews, setLoadingMyReviews] = useState(false);

  const loadApprovedReviews = useCallback(async () => {
    try {
      const res = await webReviewApi.listApproved(20, 0);
      setApprovedReviews(res.data.reviews || []);
      const avg = res.data.summary?.average_rating;
      setAvgRating(typeof avg === "number" && avg > 0 ? avg : null);
      setLoadError(null);
    } catch (err) {
      setLoadError(
        err instanceof ApiError
          ? err.message
          : "Unable to load website reviews right now."
      );
    } finally {
      setLoadingReviews(false);
    }
  }, []);

  const loadMyReviews = useCallback(async () => {
    if (!isAuthenticated) {
      setMyReviews([]);
      return;
    }
    setLoadingMyReviews(true);
    try {
      const res = await webReviewApi.listMy();
      setMyReviews(res.data.reviews || []);
    } catch {
      setMyReviews([]);
    } finally {
      setLoadingMyReviews(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    webReviewApi
      .listApproved(20, 0)
      .then((res) => {
        if (!active) return;
        setApprovedReviews(res.data.reviews || []);
        const avg = res.data.summary?.average_rating;
        setAvgRating(typeof avg === "number" && avg > 0 ? avg : null);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : "Unable to load website reviews right now."
        );
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenSaySomething = async () => {
    if (!isAuthenticated) {
      onOpenAuth?.("login");
      return;
    }
    setEditingId(null);
    setRating(5);
    setReviewText("");
    setModalError(null);
    setModalSuccess(null);
    setModalOpen(true);
    await loadMyReviews();
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setModalError(null);
    setModalSuccess(null);
    try {
      const trimmed = reviewText.trim();
      if (editingId !== null) {
        await webReviewApi.update(editingId, {
          rating,
          review_text: trimmed || undefined,
        });
        setModalSuccess(
          "Your website review was updated and sent for admin approval."
        );
        setEditingId(null);
      } else {
        await webReviewApi.create({
          rating,
          review_text: trimmed || undefined,
        });
        setModalSuccess(
          "Thank you! Your review has been submitted and is pending admin approval."
        );
      }
      setRating(5);
      setReviewText("");
      await Promise.all([loadMyReviews(), loadApprovedReviews()]);
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : "Failed to submit review."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMyReview = async (webReviewId: number) => {
    setModalError(null);
    setModalSuccess(null);
    try {
      await webReviewApi.remove(webReviewId);
      setModalSuccess("Your review was deleted.");
      if (editingId === webReviewId) {
        setEditingId(null);
        setRating(5);
        setReviewText("");
      }
      await Promise.all([loadMyReviews(), loadApprovedReviews()]);
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : "Failed to delete review."
      );
    }
  };

  const stats = [
    { label: "Verified Rooms & Suites", value: "1,450+", icon: Building },
    { label: "Tenants Housed", value: "6,200+", icon: Users },
    { label: "Cities & Towns Covered", value: "25+", icon: MapPin },
    {
      label: "Average Rating",
      value: avgRating ? `${avgRating.toFixed(2)} / 5` : "4.92 / 5",
      icon: Star,
    },
  ];

  return (
    <section
      id="testimonials"
      className="py-20 lg:py-28 bg-[#f5f6f9] border-t border-b border-[#e5e8ef]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-20">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-[#e5e8ef] shadow-sm flex flex-col items-center text-center hover-lift-subtle transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#f0f3ff] text-[#162b83] flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-[#162b83] group-hover:text-white transition-all duration-300">
                  <Icon className="w-6 h-6 stroke-[1.75]" />
                </div>
                <span className="font-montserrat font-extrabold text-2xl sm:text-3xl text-[#162b83] mb-1">
                  {stat.value}
                </span>
                <span className="font-lato text-xs text-[#626262] uppercase tracking-wider font-semibold">
                  {stat.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#e5e8ef] text-xs font-montserrat font-bold uppercase tracking-[0.14em] text-[#162b83] mb-4 shadow-sm animate-pulse-badge">
            <Star className="w-3.5 h-3.5 fill-[#162b83]" />
            Tenant & Host Experiences
          </div>
          <h2 className="font-montserrat text-3xl sm:text-4xl font-extrabold text-[#3d3234] uppercase tracking-tight mb-4">
            Trusted by Tenants & Landlords
          </h2>
          <p className="font-lato text-base sm:text-lg text-[#626262] leading-relaxed">
            Read what verified users say about BoardingLK across Sri Lanka.
          </p>
        </div>

        {/* Approved Website Reviews Cards */}
        {loadingReviews ? (
          <div className="py-12 flex items-center justify-center gap-2 text-[#162b83]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-xs font-montserrat font-bold uppercase tracking-wider">
              Loading website reviews...
            </span>
          </div>
        ) : loadError ? (
          <div className="bg-white rounded-2xl border border-red-200 p-6 text-center text-xs font-lato text-red-700 max-w-xl mx-auto">
            {loadError}
          </div>
        ) : approvedReviews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#e5e8ef] p-10 text-center max-w-2xl mx-auto">
            <Star className="w-8 h-8 text-amber-400 fill-amber-400 mx-auto mb-3" />
            <h3 className="font-montserrat font-bold text-base text-[#3d3234] mb-1">
              No Approved Website Reviews Yet
            </h3>
            <p className="font-lato text-xs text-[#626262]">
              Have you used BoardingLK? Share your experience and be featured here once approved.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {approvedReviews.map((item) => {
              const starCount = Math.max(1, Math.min(5, item.rating));
              return (
                <div
                  key={item.web_review_id}
                  className="bg-white rounded-2xl p-7 sm:p-8 border border-[#e5e8ef] shadow-sm hover:shadow-xl hover-lift-subtle transition-all duration-300 flex flex-col justify-between relative group"
                >
                  <Quote className="absolute top-6 right-6 w-8 h-8 text-[#162b83]/10 group-hover:scale-120 group-hover:text-[#162b83]/20 transition-all duration-300" />

                  <div>
                    <div className="flex items-center gap-1 mb-4">
                      {[...Array(starCount)].map((_, i) => (
                        <Star
                          key={i}
                          className="w-4 h-4 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>

                    <p className="font-lato text-sm text-[#4a4c5d] leading-relaxed mb-6 italic">
                      “{item.review_text || "Great experience using BoardingLK!"}”
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#f0f2f7] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-[#162b83] text-white flex items-center justify-center font-montserrat font-bold text-xs shadow-sm shrink-0">
                        {getInitials(item.reviewer_name)}
                      </div>
                      <div>
                        <h4 className="font-montserrat font-bold text-sm text-[#3d3234]">
                          {item.reviewer_name || "BoardingLK Member"}
                        </h4>
                        <p className="text-xs font-lato text-[#818181]">
                          {formatRoleLabel(item.reviewer_role)}
                          {item.created_at
                            ? ` • ${item.created_at.slice(0, 10)}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <span className="hidden sm:inline-block text-[11px] font-montserrat font-semibold text-[#162b83] bg-[#f0f3ff] px-2.5 py-1 rounded border border-[#162b83]/15 shrink-0">
                      BoardingLK Review
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Say something about BoardingLK CTA */}
        <div className="mt-12 flex flex-col items-center text-center gap-2">
          <button
            type="button"
            onClick={handleOpenSaySomething}
            className="btn-mountain-primary px-6 py-3 rounded-xl text-xs font-montserrat font-bold uppercase tracking-wider inline-flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            Say something about BoardingLK
          </button>
          <p className="text-[11px] font-lato text-[#818181]">
            {isAuthenticated
              ? `Signed in as ${user?.email || "member"} • Reviews appear after admin approval`
              : "Sign in as a customer, landlord, or member to share your feedback"}
          </p>
        </div>
      </div>

      {/* WRITE / MANAGE WEBSITE REVIEW MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#e5e8ef] relative my-auto space-y-5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close review modal"
              className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="font-montserrat font-extrabold text-base text-[#162b83] uppercase tracking-wide">
                {editingId !== null
                  ? "Edit Your Website Review"
                  : "Say Something About BoardingLK"}
              </h3>
              <p className="text-xs font-lato text-[#626262] mt-1">
                Share your experience with BoardingLK. Approved reviews are displayed publicly on the home page.
              </p>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {modalSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-lato flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{modalSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-2">
                  Your Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((starValue) => (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => setRating(starValue)}
                      aria-label={`Rate ${starValue} out of 5`}
                      className="p-1 rounded-lg hover:bg-[#f0f3ff] transition-colors cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          starValue <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-[#d5d8e2]"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-montserrat font-bold text-[#626262]">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1.5">
                  Your Review About BoardingLK
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Tell others how BoardingLK helped you find or manage boarding places..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-xl px-3.5 py-2.5 text-xs font-lato text-[#393a47] focus:outline-none focus:border-[#162b83]"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                {editingId !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setRating(5);
                      setReviewText("");
                    }}
                    className="px-4 py-2 text-xs font-montserrat font-bold text-[#626262]"
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-mountain-primary px-5 py-2.5 rounded-xl text-xs font-montserrat font-bold uppercase inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {submitting
                    ? "Submitting..."
                    : editingId !== null
                    ? "Update Review"
                    : "Submit Review"}
                </button>
              </div>
            </form>

            {/* User's previous website reviews */}
            <div className="pt-4 border-t border-[#e5e8ef] space-y-2.5">
              <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
                Your Submitted Website Reviews ({myReviews.length})
              </div>
              {loadingMyReviews ? (
                <div className="text-xs font-lato text-[#818181] flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading...
                </div>
              ) : myReviews.length === 0 ? (
                <p className="text-xs font-lato text-[#818181]">
                  You haven’t submitted a website review yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {myReviews.map((mr) => (
                    <div
                      key={mr.web_review_id}
                      className="p-3 rounded-xl bg-[#f8f9fc] border border-[#e5e8ef] flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-amber-500">
                            {"★".repeat(Math.max(1, Math.min(5, mr.rating)))}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-montserrat font-bold uppercase text-[9px] ${
                              mr.status === "approved"
                                ? "bg-emerald-50 text-emerald-700"
                                : mr.status === "hidden"
                                ? "bg-gray-200 text-gray-600"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {mr.status}
                          </span>
                        </div>
                        {mr.review_text && (
                          <p className="text-xs font-lato text-[#393a47]">
                            {mr.review_text}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(mr.web_review_id);
                            setRating(mr.rating);
                            setReviewText(mr.review_text || "");
                            setModalSuccess(null);
                            setModalError(null);
                          }}
                          title="Edit review"
                          className="p-1.5 rounded-lg text-[#626262] hover:bg-white hover:text-[#162b83]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMyReview(mr.web_review_id)}
                          title="Delete review"
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
