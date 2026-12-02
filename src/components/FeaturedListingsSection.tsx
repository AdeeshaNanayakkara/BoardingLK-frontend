"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Star,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Eye,
  User,
  Phone,
  Building2,
  AlertCircle,
} from "lucide-react";
import { BoardingListing } from "@/types/boarding";
import { ApiError, listingsApi, resolveMediaUrl } from "@/lib/api";
import SharedRoomBadges from "@/components/SharedRoomBadges";
import type { ListingRoomItem } from "@/types/listings";

interface FeaturedListingsSectionProps {
  onSelectListing?: (listing: BoardingListing) => void;
  onExploreAll?: () => void;
}

export default function FeaturedListingsSection({
  onSelectListing: _unusedOnSelectListing,
  onExploreAll: _unusedOnExploreAll,
}: FeaturedListingsSectionProps) {
  void _unusedOnSelectListing;
  void _unusedOnExploreAll;

  const [listings, setListings] = useState<ListingRoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await listingsApi.list({
          limit: 6,
          sort: "newest",
        });
        if (!active) return;
        setListings(res.data.listings || []);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : "Failed to load listings."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="featured-listings" className="py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#162b83]/8 border border-[#162b83]/15 text-xs font-montserrat font-bold uppercase tracking-[0.14em] text-[#162b83] mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Verified Accommodations
          </div>
          <h2 className="font-montserrat text-3xl sm:text-4xl font-extrabold text-[#3d3234] uppercase tracking-tight">
            Featured Boarding Houses & Rooms
          </h2>
          <p className="font-lato text-base text-[#626262] mt-2 max-w-2xl">
            Browse verified rooms, suites, and boarding houses with
            transparent rental plans.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Grid of Boarding Listings */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-[#e5e8ef] overflow-hidden animate-pulse"
              >
                <div className="h-56 bg-gray-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-12 bg-gray-200 rounded w-full" />
                  <div className="h-8 bg-gray-200 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="bg-[#f8f9fc] rounded-2xl border border-[#e5e8ef] p-12 text-center space-y-3">
            <Building2 className="w-10 h-10 text-[#162b83] mx-auto opacity-75" />
            <h3 className="font-montserrat font-bold text-base text-[#3d3234]">
              No Boarding Rooms Found
            </h3>
            <p className="text-xs font-lato text-[#626262]">
              Explore all available listings to browse rooms across Sri Lanka.
            </p>
            <Link
              href="/listings"
              className="btn-mountain-primary px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5"
            >
              Browse All Listings
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {listings.map((item) => {
              const matchedPlan =
                item.rental_plans?.find(
                  (rp) => rp.duration_type === "monthly"
                ) || item.rental_plans?.[0];

              const displayPrice = matchedPlan
                ? `Rs. ${Number(matchedPlan.price).toLocaleString()}`
                : item.min_price !== null && item.min_price !== undefined
                ? `Rs. ${Number(item.min_price).toLocaleString()}`
                : "View Plans";

              const periodLabel = matchedPlan
                ? matchedPlan.duration_type === "daily"
                  ? "/ day"
                  : matchedPlan.duration_type === "weekly"
                  ? "/ week"
                  : "/ mo"
                : "";

              const coverUrl = resolveMediaUrl(item.images?.[0]?.image_url);
              const avgRating = Number(item.boarding_house.average_rating || 0);
              const detailHref = `/listings/${item.boarding_house.boarding_id}?room_id=${item.room_id}`;

              return (
                <Link
                  key={item.room_id}
                  href={detailHref}
                  className="bg-white rounded-2xl border border-[#e5e8ef] shadow-sm hover-lift-subtle card-mountain-hover overflow-hidden flex flex-col cursor-pointer group transition-all duration-300"
                >
                  {/* Image Container */}
                  <div className="relative h-56 w-full overflow-hidden bg-[#eef2ff]">
                    {coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coverUrl}
                        alt={`${item.boarding_house.name} - ${item.room_number}`}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#162b83]/60 gap-1.5">
                        <Building2 className="w-9 h-9" />
                        <span className="text-xs font-montserrat font-bold uppercase">
                          {item.room_type}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60" />

                    {/* Top Badge */}
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-md text-[#162b83] text-[11px] font-montserrat font-extrabold uppercase tracking-wider shadow-sm animate-pulse-badge">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    </div>

                    {/* Room Type & Capacity Badge */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                      <span className="px-2.5 py-0.5 rounded bg-[#162b83]/85 backdrop-blur-md text-[10px] font-montserrat font-bold uppercase tracking-wider">
                        {item.room_type}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/60 backdrop-blur-md text-[10px] font-montserrat font-semibold flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Capacity: {item.capacity}{" "}
                        {item.capacity === 1 ? "Person" : "Persons"}
                      </span>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <p className="flex items-center gap-1 text-xs font-lato font-semibold text-[#162b83]">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          {item.boarding_house.city}
                        </p>
                        <div className="flex items-center gap-1 text-xs font-montserrat font-bold text-[#162b83]">
                          <Star className="w-3.5 h-3.5 fill-[#162b83] text-[#162b83]" />
                          <span>
                            {avgRating > 0 ? avgRating.toFixed(1) : "New"}
                          </span>
                          <span className="text-[#818181] font-normal text-[11px]">
                            ({item.boarding_house.total_reviews})
                          </span>
                        </div>
                      </div>

                      <h3 className="font-montserrat font-bold text-base text-[#3d3234] leading-snug group-hover:text-[#162b83] transition-colors mb-2 line-clamp-1">
                        {item.boarding_house.name} — {item.room_number}
                      </h3>

                      {(item.is_shared || item.locked_gender) && (
                        <div className="mb-2.5">
                          <SharedRoomBadges room={item} compact />
                        </div>
                      )}

                      <div className="p-2.5 rounded-lg bg-[#f8f9fc] border border-[#e5e8ef] text-[11px] font-lato text-[#626262] mb-3 space-y-1">
                        <div className="truncate">
                          <strong>Address:</strong>{" "}
                          {item.boarding_house.address}
                        </div>
                        <div className="truncate">
                          <strong>Boarding House:</strong>{" "}
                          {item.boarding_house.name} ({item.room_number})
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-lato text-[#4a4c5d] mb-4 px-1">
                        <span className="flex items-center gap-1 font-semibold text-[#3d3234] truncate">
                          <User className="w-3.5 h-3.5 text-[#162b83] shrink-0" />
                          {item.boarding_house.owner_name || "Verified Host"}
                        </span>
                        <span className="flex items-center gap-1 text-[#162b83] shrink-0">
                          <Phone className="w-3 h-3" />
                          {item.boarding_house.contact_no}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#f0f2f7] flex items-center justify-between gap-3">
                      <div>
                        <div className="font-montserrat font-extrabold text-lg text-[#162b83]">
                          {displayPrice}
                          {periodLabel && (
                            <span className="text-xs font-lato font-normal text-[#818181]">
                              {" "}
                              {periodLabel}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-lato text-[#626262] font-semibold block">
                          Status:{" "}
                          <span className="text-emerald-700 capitalize">
                            {item.status}
                          </span>
                        </span>
                      </div>

                      <span className="btn-mountain-primary py-2 px-3.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm">
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* View All CTAs */}
        <div className="mt-14 text-center">
          <Link
            href="/listings"
            className="btn-mountain-secondary px-8 py-3.5 rounded-xl text-xs font-montserrat font-bold inline-flex items-center gap-2 shadow-sm"
          >
            <span>Explore All Boarding Accommodations</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
