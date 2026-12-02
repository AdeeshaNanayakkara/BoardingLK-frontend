"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  Star,
  SlidersHorizontal,
  Users,
  Calendar,
  X,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Building2,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Modals, { type AuthModalState } from "@/components/Modals";
import SharedRoomBadges from "@/components/SharedRoomBadges";
import { useAuth } from "@/context/AuthContext";
import {
  ApiError,
  catalogApi,
  listingsApi,
  resolveMediaUrl,
} from "@/lib/api";
import type { CustomerProfile } from "@/types/auth";
import type { CategoryRecord, PaginationMeta, RentalPlanRecord } from "@/types/dashboard";
import type {
  BookingGender,
  DurationType,
  ListingRoomItem,
  SortOption,
} from "@/types/listings";

const POPULAR_CITIES = [
  "Colombo",
  "Moratuwa",
  "Malabe",
  "Nugegoda",
  "Kelaniya",
  "Kandy",
  "Galle",
];

function ListingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  // Modal state for navbar Auth/Info/ListProperty triggers
  const [authModal, setAuthModal] = useState<AuthModalState | null>(null);
  const [listBoardingOpen, setListBoardingOpen] = useState(false);

  const handleOpenListBoarding = () => {
    if (user?.role === "landlord") {
      router.push("/dashboard/landlord?action=add");
      return;
    }
    setListBoardingOpen(true);
  };
  const [infoModal, setInfoModal] = useState<{
    isOpen: boolean;
    title: string;
    content: string;
  } | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Filter dropdown options from API
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [plans, setPlans] = useState<RentalPlanRecord[]>([]);

  // Filter state synced from initial URL query params
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [checkIn, setCheckIn] = useState(searchParams.get("check_in") || "");
  const [checkOut, setCheckOut] = useState(searchParams.get("check_out") || "");
  const [categoryId, setCategoryId] = useState(
    searchParams.get("category_id") || ""
  );
  const [planId, setPlanId] = useState(searchParams.get("plan_id") || "");
  const [durationType, setDurationType] = useState<"" | DurationType>(
    (searchParams.get("duration_type") as "" | DurationType) || ""
  );
  const [minPrice, setMinPrice] = useState(searchParams.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max_price") || "");
  const [minCapacity, setMinCapacity] = useState(
    searchParams.get("min_capacity") || ""
  );
  const [minRating, setMinRating] = useState(
    searchParams.get("min_rating") || ""
  );
  const profileGender =
    user?.role === "customer"
      ? (user.profile as CustomerProfile | null)?.gender
      : undefined;
  const customerGender: "" | BookingGender =
    profileGender === "male" || profileGender === "female"
      ? profileGender
      : "";
  const [genderFilter, setGenderFilter] = useState<
    "auto" | "all" | BookingGender
  >(() => {
    const g = searchParams.get("gender");
    if (g === "male" || g === "female") return g;
    return "auto";
  });
  const effectiveGender: BookingGender | undefined =
    genderFilter === "male" || genderFilter === "female"
      ? genderFilter
      : genderFilter === "auto" && customerGender
      ? customerGender
      : undefined;
  const [sort, setSort] = useState<SortOption>(
    (searchParams.get("sort") as SortOption) || "newest"
  );
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);
  const limit = 9;

  // Listings data state
  const [listings, setListings] = useState<ListingRoomItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load Categories & Plans dropdown options once
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [catRes, planRes] = await Promise.all([
          catalogApi.listCategories(),
          catalogApi.listPlans(),
        ]);
        if (!active) return;
        setCategories(catRes.data.categories || []);
        setPlans(planRes.data.plans || []);
      } catch {
        // Keep page usable even if dropdown metadata fails
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredPlans = useMemo(() => {
    if (!categoryId) return plans;
    return plans.filter((p) => String(p.category_id) === categoryId);
  }, [plans, categoryId]);

  useEffect(() => {
    // Validate paired dates without synchronous setState in effect body
    if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
      return;
    }
    if (checkIn && checkOut && checkOut <= checkIn) {
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await listingsApi.list({
          check_in: checkIn || undefined,
          check_out: checkOut || undefined,
          category_id: categoryId ? Number(categoryId) : undefined,
          plan_id: planId ? Number(planId) : undefined,
          duration_type: durationType || undefined,
          city: city.trim() || undefined,
          min_price: minPrice ? Number(minPrice) : undefined,
          max_price: maxPrice ? Number(maxPrice) : undefined,
          min_capacity: minCapacity ? Number(minCapacity) : undefined,
          gender: effectiveGender,
          min_rating: minRating ? Number(minRating) : undefined,
          search: search.trim() || undefined,
          sort,
          page,
          limit,
        });
        if (!active) return;
        setListings(res.data.listings || []);
        setPagination(
          res.data.pagination || { total: 0, page, limit, totalPages: 1 }
        );
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : "Failed to load listings."
        );
        setListings([]);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [
    checkIn,
    checkOut,
    categoryId,
    planId,
    durationType,
    city,
    minPrice,
    maxPrice,
    minCapacity,
    effectiveGender,
    minRating,
    search,
    sort,
    page,
  ]);

  // Keep URL search params in sync without full reload
  useEffect(() => {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    if (city.trim()) qs.set("city", city.trim());
    if (checkIn && checkOut) {
      qs.set("check_in", checkIn);
      qs.set("check_out", checkOut);
    }
    if (categoryId) qs.set("category_id", categoryId);
    if (planId) qs.set("plan_id", planId);
    if (durationType) qs.set("duration_type", durationType);
    if (minPrice) qs.set("min_price", minPrice);
    if (maxPrice) qs.set("max_price", maxPrice);
    if (minCapacity) qs.set("min_capacity", minCapacity);
    if (effectiveGender) qs.set("gender", effectiveGender);
    if (minRating) qs.set("min_rating", minRating);
    if (sort && sort !== "newest") qs.set("sort", sort);
    if (page > 1) qs.set("page", String(page));
    const query = qs.toString();
    router.replace(query ? `/listings?${query}` : "/listings", {
      scroll: false,
    });
  }, [
    router,
    search,
    city,
    checkIn,
    checkOut,
    categoryId,
    planId,
    durationType,
    minPrice,
    maxPrice,
    minCapacity,
    effectiveGender,
    minRating,
    sort,
    page,
  ]);

  const resetFilters = () => {
    setSearch("");
    setCity("");
    setCheckIn("");
    setCheckOut("");
    setCategoryId("");
    setPlanId("");
    setDurationType("");
    setMinPrice("");
    setMaxPrice("");
    setMinCapacity("");
    setGenderFilter("auto");
    setMinRating("");
    setSort("newest");
    setPage(1);
  };

  // Build active filter chips
  const activeChips: Array<{ label: string; onClear: () => void }> = [];
  if (search.trim()) {
    activeChips.push({
      label: `Search: "${search.trim()}"`,
      onClear: () => {
        setSearch("");
        setPage(1);
      },
    });
  }
  if (city.trim()) {
    activeChips.push({
      label: `City: ${city.trim()}`,
      onClear: () => {
        setCity("");
        setPage(1);
      },
    });
  }
  if (checkIn && checkOut) {
    activeChips.push({
      label: `Dates: ${checkIn} → ${checkOut}`,
      onClear: () => {
        setCheckIn("");
        setCheckOut("");
        setPage(1);
      },
    });
  }
  if (categoryId) {
    const catName =
      categories.find((c) => String(c.category_id) === categoryId)?.name ||
      `Category #${categoryId}`;
    activeChips.push({
      label: `Category: ${catName}`,
      onClear: () => {
        setCategoryId("");
        setPlanId("");
        setPage(1);
      },
    });
  }
  if (planId) {
    const pName =
      plans.find((p) => String(p.plan_id) === planId)?.plan_name ||
      `Plan #${planId}`;
    activeChips.push({
      label: `Plan: ${pName}`,
      onClear: () => {
        setPlanId("");
        setPage(1);
      },
    });
  }
  if (durationType) {
    activeChips.push({
      label: `Duration: ${durationType}`,
      onClear: () => {
        setDurationType("");
        setPage(1);
      },
    });
  }
  if (minPrice || maxPrice) {
    activeChips.push({
      label: `Price: Rs. ${minPrice || "0"} – ${maxPrice || "Any"}`,
      onClear: () => {
        setMinPrice("");
        setMaxPrice("");
        setPage(1);
      },
    });
  }
  if (minCapacity) {
    activeChips.push({
      label: `Min ${minCapacity} person(s)`,
      onClear: () => {
        setMinCapacity("");
        setPage(1);
      },
    });
  }
  if (effectiveGender) {
    activeChips.push({
      label: `Gender: ${
        effectiveGender === "male" ? "Male compatible" : "Female compatible"
      }`,
      onClear: () => {
        setGenderFilter("all");
        setPage(1);
      },
    });
  }
  if (minRating) {
    activeChips.push({
      label: `${minRating}+ ★`,
      onClear: () => {
        setMinRating("");
        setPage(1);
      },
    });
  }

  const buildDetailHref = (item: ListingRoomItem) => {
    const qs = new URLSearchParams();
    qs.set("room_id", String(item.room_id));
    if (checkIn && checkOut) {
      qs.set("check_in", checkIn);
      qs.set("check_out", checkOut);
    }
    if (categoryId) qs.set("category_id", categoryId);
    if (planId) qs.set("plan_id", planId);
    if (effectiveGender) qs.set("gender", effectiveGender);
    return `/listings/${item.boarding_house.boarding_id}?${qs.toString()}`;
  };

  const horizontalFilterBar = (
    <div className="space-y-3.5">
      {/* Row 1: Primary Horizontal Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Keyword */}
        <div>
          <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
            Keyword
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#818181] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Name, room, area..."
              className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg pl-8 pr-2.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
            />
          </div>
        </div>

        {/* City */}
        <div>
          <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
            City
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. Colombo, Galle"
            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
          />
        </div>

        {/* Check-in */}
        <div>
          <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-[#162b83]" />
            Check-in
          </label>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => {
              setCheckIn(e.target.value);
              setPage(1);
            }}
            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
          />
        </div>

        {/* Check-out */}
        <div>
          <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
            Check-out
          </label>
          <input
            type="date"
            value={checkOut}
            min={checkIn || undefined}
            onChange={(e) => {
              setCheckOut(e.target.value);
              setPage(1);
            }}
            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
          />
        </div>

        {/* Category Dropdown */}
        <div>
          <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
            Room Category
          </label>
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPlanId("");
              setPage(1);
            }}
            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.category_id} value={cat.category_id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Rental Plan Dropdown */}
        <div>
          <label className="block text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#626262] mb-1">
            Rental Plan
          </label>
          <select
            value={planId}
            onChange={(e) => {
              setPlanId(e.target.value);
              setPage(1);
            }}
            className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
          >
            <option value="">All Plans</option>
            {filteredPlans.map((pl) => (
              <option key={pl.plan_id} value={pl.plan_id}>
                {pl.plan_name} ({pl.duration_type})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: Duration Pills, Price Range, Capacity, Rating & Reset */}
      <div className="pt-3 border-t border-[#f0f2f7] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Duration Pills */}
          <div className="flex items-center gap-1 bg-[#f8f9fc] p-1 rounded-lg border border-[#e5e8ef]">
            {(["", "daily", "weekly", "monthly"] as const).map((d) => (
              <button
                key={d || "all"}
                type="button"
                onClick={() => {
                  setDurationType(d);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md text-[10px] font-montserrat font-bold uppercase transition-colors ${
                  durationType === d
                    ? "bg-[#162b83] text-white"
                    : "text-[#4a4c5d] hover:text-[#162b83]"
                }`}
              >
                {d || "All Plans"}
              </button>
            ))}
          </div>

          {/* Min / Max Price */}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              placeholder="Min Rs."
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              className="w-24 bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-1.5 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
            />
            <span className="text-xs text-[#818181]">–</span>
            <input
              type="number"
              min={0}
              placeholder="Max Rs."
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              className="w-24 bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-1.5 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
            />
          </div>

          {/* Min Capacity */}
          <select
            value={minCapacity}
            onChange={(e) => {
              setMinCapacity(e.target.value);
              setPage(1);
            }}
            aria-label="Minimum capacity"
            className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-1.5 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
          >
            <option value="">Any Capacity</option>
            <option value="1">1+ Person</option>
            <option value="2">2+ Persons</option>
            <option value="3">3+ Persons</option>
            <option value="4">4+ Persons</option>
          </select>

          {/* Min Rating */}
          <select
            value={minRating}
            onChange={(e) => {
              setMinRating(e.target.value);
              setPage(1);
            }}
            aria-label="Minimum rating"
            className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-1.5 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
          >
            <option value="">Any Rating</option>
            <option value="3">3.0+ ★</option>
            <option value="4">4.0+ ★</option>
            <option value="4.5">4.5+ ★</option>
          </select>

          {/* Gender Compatibility Filter (Shared Rooms) */}
          <select
            value={genderFilter}
            onChange={(e) => {
              setGenderFilter(e.target.value as "auto" | "all" | BookingGender);
              setPage(1);
            }}
            aria-label="Gender compatibility filter"
            className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-1.5 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
          >
            {customerGender ? (
              <option value="auto">
                Match Profile ({customerGender === "male" ? "Male" : "Female"})
              </option>
            ) : (
              <option value="auto">All Genders</option>
            )}
            {customerGender && <option value="all">All Genders</option>}
            <option value="male">Male Only / Compatible</option>
            <option value="female">Female Only / Compatible</option>
          </select>
        </div>

        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-montserrat font-bold text-[#187dee] hover:underline inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        )}
      </div>

      {/* Row 3: Popular City Quick Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#818181] mr-1">
          Cities:
        </span>
        {POPULAR_CITIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCity(city.toLowerCase() === c.toLowerCase() ? "" : c);
              setPage(1);
            }}
            className={`px-2.5 py-1 rounded-full text-[10px] font-montserrat font-bold border transition-colors ${
              city.toLowerCase() === c.toLowerCase()
                ? "bg-[#162b83] text-white border-[#162b83]"
                : "bg-[#f8f9fc] text-[#4a4c5d] border-[#e5e8ef] hover:border-[#162b83]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fc] text-[#393a47]">
      <Navbar
        solid
        onOpenAuth={(tab) => setAuthModal({ isOpen: true, tab })}
        onOpenListBoarding={handleOpenListBoarding}
      />

      {/* Page Banner */}
      <section className="pt-24 pb-8 bg-[#162b83] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#90b8ff] mb-2">
              <Building2 className="w-3.5 h-3.5" />
              Verified Boarding Stays
            </div>
            <h1 className="font-montserrat font-extrabold text-2xl sm:text-3xl text-white uppercase tracking-tight">
              Browse Boarding Houses & Rooms
            </h1>
            <p className="font-lato text-sm text-white/80 mt-1">
              Filter by dates, room category, rental plan, budget, and rating — no
              account needed to browse.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setShowMobileFilters((p) => !p)}
              className="md:hidden px-4 py-2 rounded-lg bg-white text-[#162b83] text-xs font-montserrat font-bold inline-flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {showMobileFilters ? "Hide Filters" : "Filters"}
              {activeChips.length > 0 ? ` (${activeChips.length})` : ""}
            </button>

            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-1.5 border border-white/20">
              <span className="text-[11px] font-montserrat font-bold uppercase text-white/80">
                Sort:
              </span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as SortOption);
                  setPage(1);
                }}
                className="bg-transparent text-white text-xs font-montserrat font-bold focus:outline-none [&>option]:text-[#393a47]"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating_desc">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Horizontal Filter Bar */}
        <section
          aria-label="Search filters"
          className={`bg-white rounded-2xl border border-[#e5e8ef] p-4 sm:p-5 shadow-xs ${
            showMobileFilters ? "block" : "hidden md:block"
          }`}
        >
          {horizontalFilterBar}
        </section>

        {/* Results Area */}
        <div className="space-y-5">
            {/* Active Filter Chips & Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-lato text-[#626262]">
                {loading
                  ? "Searching available rooms..."
                  : `Showing ${listings.length} of ${pagination.total} room(s)`}
              </div>

              {activeChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeChips.map((chip) => (
                    <span
                      key={chip.label}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#eef2ff] border border-[#162b83]/20 text-[11px] font-montserrat font-bold text-[#162b83]"
                    >
                      {chip.label}
                      <button
                        type="button"
                        onClick={chip.onClear}
                        className="hover:text-red-600"
                        aria-label={`Remove ${chip.label}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!error && ((checkIn && !checkOut) || (!checkIn && checkOut)) && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-lato flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Please select both Check-in and Check-out dates to filter by
                  availability.
                </span>
              </div>
            )}

            {!error && checkIn && checkOut && checkOut <= checkIn && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Check-out date must be after Check-in date.</span>
              </div>
            )}

            {/* Loading Skeletons */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-[#e5e8ef] overflow-hidden animate-pulse"
                  >
                    <div className="h-48 bg-gray-200" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 bg-gray-200 rounded w-1/2" />
                      <div className="h-4 bg-gray-200 rounded w-3/4" />
                      <div className="h-3 bg-gray-200 rounded w-full" />
                      <div className="h-8 bg-gray-200 rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : listings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e5e8ef] p-12 text-center space-y-3">
                <Building2 className="w-10 h-10 text-[#162b83] mx-auto opacity-75" />
                <h3 className="font-montserrat font-bold text-base text-[#3d3234]">
                  No Matching Boarding Rooms Found
                </h3>
                <p className="text-xs font-lato text-[#626262] max-w-md mx-auto">
                  Try clearing some filters, expanding your budget range, or
                  choosing different check-in and check-out dates.
                </p>
                {activeChips.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="btn-mountain-primary px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {listings.map((item) => {
                    const coverUrl = resolveMediaUrl(
                      item.images?.[0]?.image_url
                    );
                    const avgRating = Number(
                      item.boarding_house.average_rating || 0
                    );
                    const startingPrice =
                      item.min_price !== undefined && item.min_price !== null
                        ? Number(item.min_price)
                        : item.rental_plans?.[0]
                        ? Number(item.rental_plans[0].price)
                        : null;

                    return (
                      <Link
                        key={item.room_id}
                        href={buildDetailHref(item)}
                        className="bg-white rounded-2xl border border-[#e5e8ef] shadow-xs hover:border-[#162b83] hover:shadow-md transition-all overflow-hidden flex flex-col group"
                      >
                        {/* Image */}
                        <div className="relative h-48 w-full bg-[#eef2ff] overflow-hidden">
                          {coverUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={coverUrl}
                              alt={`${item.boarding_house.name} - ${item.room_number}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-[#162b83]/60 gap-1">
                              <Building2 className="w-8 h-8" />
                              <span className="text-[11px] font-montserrat font-bold uppercase">
                                {item.room_type}
                              </span>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span className="px-2.5 py-1 rounded bg-white/95 text-[#162b83] text-[10px] font-montserrat font-extrabold uppercase tracking-wider">
                              {item.room_type}
                            </span>
                          </div>
                          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-[11px] font-montserrat font-bold">
                            <span>Room {item.room_number}</span>
                            <span className="inline-flex items-center gap-1 bg-black/50 px-2 py-0.5 rounded">
                              <Users className="w-3 h-3" />
                              {item.capacity}
                            </span>
                          </div>
                        </div>

                        {/* Body */}
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="inline-flex items-center gap-1 text-xs font-lato font-semibold text-[#162b83]">
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                {item.boarding_house.city}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs font-montserrat font-bold text-[#162b83]">
                                <Star className="w-3.5 h-3.5 fill-[#162b83]" />
                                {avgRating > 0 ? avgRating.toFixed(1) : "New"}
                                <span className="text-[#818181] font-normal text-[11px]">
                                  ({item.boarding_house.total_reviews})
                                </span>
                              </span>
                            </div>

                            <h3 className="font-montserrat font-bold text-base text-[#3d3234] group-hover:text-[#162b83] transition-colors line-clamp-1">
                              {item.boarding_house.name}
                            </h3>
                            <p className="text-xs font-lato text-[#626262] line-clamp-1 mt-0.5">
                              {item.boarding_house.address}
                            </p>

                            {(item.is_shared ||
                              item.locked_gender ||
                              item.remaining_slots !== undefined) && (
                              <div className="mt-2.5">
                                <SharedRoomBadges room={item} compact />
                              </div>
                            )}

                            {item.rental_plans && item.rental_plans.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-3">
                                {item.rental_plans.slice(0, 3).map((rp) => (
                                  <span
                                    key={rp.room_rental_plan_id}
                                    className="px-2 py-0.5 rounded bg-[#f8f9fc] border border-[#e5e8ef] text-[10px] font-montserrat font-bold text-[#393a47] uppercase"
                                  >
                                    {rp.duration_type}: Rs.{" "}
                                    {Number(rp.price).toLocaleString()}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="pt-3 border-t border-[#f0f2f7] flex items-center justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-lato text-[#818181] block">
                                Starting from
                              </span>
                              <span className="font-montserrat font-extrabold text-base text-[#162b83]">
                                {startingPrice !== null
                                  ? `Rs. ${startingPrice.toLocaleString()}`
                                  : "View Plans"}
                              </span>
                            </div>
                            <span className="px-3 py-1.5 rounded-lg bg-[#162b83] text-white text-xs font-montserrat font-bold inline-flex items-center gap-1 group-hover:bg-[#0f1e5c] transition-colors">
                              Details
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-2 rounded-lg border border-[#e5e8ef] bg-white text-xs font-montserrat font-bold text-[#393a47] disabled:opacity-40 hover:border-[#162b83] inline-flex items-center gap-1"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Prev
                    </button>
                    <span className="text-xs font-montserrat font-bold text-[#626262] px-3">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                      }
                      className="px-3 py-2 rounded-lg border border-[#e5e8ef] bg-white text-xs font-montserrat font-bold text-[#393a47] disabled:opacity-40 hover:border-[#162b83] inline-flex items-center gap-1"
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
        </div>
      </main>

      <Footer
        onOpenAuth={(tab) => setAuthModal({ isOpen: true, tab })}
        onOpenListBoarding={handleOpenListBoarding}
        onOpenInfoModal={(title, content) =>
          setInfoModal({ isOpen: true, title, content })
        }
      />

      <Modals
        authModal={authModal}
        onCloseAuth={() => setAuthModal(null)}
        onOpenAuth={(opts) => setAuthModal({ isOpen: true, ...opts })}
        listBoardingOpen={listBoardingOpen}
        onCloseListBoarding={() => setListBoardingOpen(false)}
        searchExplorer={null}
        onCloseSearchExplorer={() => {}}
        infoModal={infoModal}
        onCloseInfoModal={() => setInfoModal(null)}
      />
    </div>
  );
}

export default function ListingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8f9fc] text-[#162b83] font-montserrat text-xs font-bold uppercase">
          Loading listings...
        </div>
      }
    >
      <ListingsContent />
    </Suspense>
  );
}
