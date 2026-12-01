"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Building2,
  DoorOpen,
  LayoutGrid,
  Receipt,
  Settings2,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MapPin,
  Phone,
  ArrowRight,
  RefreshCw,
  Trash2,
  X,
  ImagePlus,
  Users,
  Tags,
  Star,
  Clock,
} from "lucide-react";
import DashboardShell, {
  type DashboardNavItem,
} from "@/components/dashboard/DashboardShell";
import {
  API_BASE_URL,
  ApiError,
  boardingApi,
  catalogApi,
  roomRentalPlanApi,
} from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type {
  BoardingHouseRecord,
  CategoryRecord,
  InvoiceRecord,
  RentalPlanRecord,
  ReviewRecord,
  RoomImageRecord,
  RoomRecord,
  RoomRentalPlanRecord,
} from "@/types/dashboard";

function resolveMediaUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function LandlordDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [initialLoading, setInitialLoading] = useState(true);
  const [scopedLoading, setScopedLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [boardings, setBoardings] = useState<BoardingHouseRecord[]>([]);
  const [selectedBoardingId, setSelectedBoardingId] = useState<number | null>(
    null
  );
  const [selectorOpen, setSelectorOpen] = useState(true);
  const [showCreateInModal, setShowCreateInModal] = useState(false);

  const [rooms, setRooms] = useState<RoomRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [plans, setPlans] = useState<RentalPlanRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewFilter, setReviewFilter] = useState<
    "pending" | "approved" | "hidden" | "all"
  >("all");
  const reviewFilterRef = useRef<"pending" | "approved" | "hidden" | "all">(
    "all"
  );
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);
  const [reviewActionId, setReviewActionId] = useState<number | null>(null);

  // Create Boarding House Form (inside selector modal)
  const [bhName, setBhName] = useState("");
  const [bhCity, setBhCity] = useState("");
  const [bhAddress, setBhAddress] = useState("");
  const [bhContact, setBhContact] = useState("");
  const [bhDesc, setBhDesc] = useState("");
  const [submittingBh, setSubmittingBh] = useState(false);

  // Edit Selected Boarding House Form (inside House Settings tab)
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editContact, setEditContact] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Create Room Form
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [roomNumber, setRoomNumber] = useState("");
  const [roomType, setRoomType] = useState("");
  const [roomCapacity, setRoomCapacity] = useState(1);
  const [roomDesc, setRoomDesc] = useState("");
  const [uploadedImages, setUploadedImages] = useState<RoomImageRecord[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingRoomId, setUploadingRoomId] = useState<number | null>(null);
  const [submittingRoom, setSubmittingRoom] = useState(false);

  // Assign / Manage Room Rental Plans Modal state
  const [planModalRoom, setPlanModalRoom] = useState<RoomRecord | null>(null);
  const [roomAssignedPlans, setRoomAssignedPlans] = useState<
    RoomRentalPlanRecord[]
  >([]);
  const [loadingRoomPlans, setLoadingRoomPlans] = useState(false);
  const [planModalError, setPlanModalError] = useState<string | null>(null);
  const [planModalMsg, setPlanModalMsg] = useState<string | null>(null);
  const [planDraftRows, setPlanDraftRows] = useState<
    Array<{ plan_id: string; price: string }>
  >([{ plan_id: "", price: "" }]);
  const [editedPlanPrices, setEditedPlanPrices] = useState<
    Record<number, string>
  >({});
  const [savingPlans, setSavingPlans] = useState(false);

  // Bulk Assign Plan to Multiple Rooms Modal state (POST /api/room-rental-plans)
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkPlanId, setBulkPlanId] = useState("");
  const [bulkSelectedRoomIds, setBulkSelectedRoomIds] = useState<number[]>([]);
  const [bulkPricingMode, setBulkPricingMode] = useState<
    "shared" | "individual"
  >("shared");
  const [bulkSharedPrice, setBulkSharedPrice] = useState("");
  const [bulkIndividualPrices, setBulkIndividualPrices] = useState<
    Record<number, string>
  >({});
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);

  const selectedBoarding =
    boardings.find((b) => b.boarding_id === selectedBoardingId) || null;

  const syncEditFields = (bh: BoardingHouseRecord) => {
    setEditName(bh.name || "");
    setEditCity(bh.city || "");
    setEditAddress(bh.address || "");
    setEditContact(bh.contact_no || "");
    setEditDesc(bh.description || "");
  };

  const loadScopedReviews = useCallback(
    async (
      boardingId: number,
      filter: "pending" | "approved" | "hidden" | "all" = reviewFilterRef.current
    ) => {
      const [filteredRes, pendingRes] = await Promise.all([
        boardingApi.listReviews(boardingId, filter).catch(() => null),
        filter === "all" || filter === "pending"
          ? Promise.resolve(null)
          : boardingApi.listReviews(boardingId, "pending").catch(() => null),
      ]);
      if (filteredRes) {
        const list = filteredRes.data.reviews || [];
        setReviews(list);
        if (filter === "all") {
          setPendingReviewsCount(
            list.filter((r) => r.status === "pending").length
          );
        } else if (filter === "pending") {
          setPendingReviewsCount(
            filteredRes.data.pagination?.total ?? list.length
          );
        } else if (pendingRes) {
          setPendingReviewsCount(
            pendingRes.data.pagination?.total ??
              (pendingRes.data.reviews?.length || 0)
          );
        }
      }
    },
    []
  );

  const loadScopedBoardingData = useCallback(
    async (boardingId: number) => {
      setScopedLoading(true);
      setError(null);
      try {
        const [roomRes, invRes, rrpRes] = await Promise.all([
          boardingApi.listRooms(boardingId),
          boardingApi.listLandlordInvoices(boardingId),
          roomRentalPlanApi
            .list({
              boarding_id: boardingId,
              status: "all",
              mine: true,
              limit: 100,
            })
            .catch(() => null),
          loadScopedReviews(boardingId),
        ]);
        const baseRooms = roomRes.data.rooms || [];
        const allPlans = rrpRes?.data?.room_rental_plans || [];
        const plansByRoom = new Map<number, RoomRentalPlanRecord[]>();
        allPlans.forEach((rrp) => {
          if (!rrp.room_id) return;
          const list = plansByRoom.get(rrp.room_id) || [];
          list.push(rrp);
          plansByRoom.set(rrp.room_id, list);
        });

        const enrichedRooms = await Promise.all(
          baseRooms.map(async (r) => {
            let nextRoom = r;
            if (!Array.isArray(r.images)) {
              try {
                const detail = await boardingApi.getRoom(r.room_id);
                if (detail.data.room) nextRoom = detail.data.room;
              } catch {
                nextRoom = r;
              }
            }
            const assignedFromApi = plansByRoom.get(r.room_id);
            return assignedFromApi
              ? { ...nextRoom, room_rental_plans: assignedFromApi }
              : nextRoom;
          })
        );
        setRooms(enrichedRooms);
        setInvoices(invRes.data.invoices || []);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to load boarding house details."
        );
      } finally {
        setScopedLoading(false);
      }
    },
    [loadScopedReviews]
  );

  useEffect(() => {
    if (authLoading || user?.role !== "landlord") return;
    let active = true;
    (async () => {
      try {
        const [bhRes, catRes, planRes] = await Promise.all([
          boardingApi.listMine(),
          catalogApi.listCategories(),
          catalogApi.listPlans(),
        ]);
        if (!active) return;
        const list = bhRes.data.boarding_houses || [];
        setBoardings(list);
        const wantsAdd =
          typeof window !== "undefined" &&
          new URLSearchParams(window.location.search).get("action") === "add";
        if (list.length === 0 || wantsAdd) {
          setSelectorOpen(true);
          setShowCreateInModal(true);
        }
        const activeCategories = (catRes.data.categories || []).filter(
          (c) => c.status === "active"
        );
        setCategories(activeCategories);
        if (activeCategories.length > 0) {
          setRoomType((prev) => prev || activeCategories[0].name);
        }
        const planList = planRes.data.plans || [];
        setPlans(planList);
        setError(null);
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Failed to load your boarding houses."
          );
        }
      } finally {
        if (active) setInitialLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, user?.role]);

  const handleSelectBoarding = async (bh: BoardingHouseRecord) => {
    setSelectedBoardingId(bh.boarding_id);
    syncEditFields(bh);
    setSelectorOpen(false);
    setShowCreateInModal(false);
    setActiveTab("overview");
    setReviewFilter("all");
    reviewFilterRef.current = "all";
    setActionMsg(null);
    await loadScopedBoardingData(bh.boarding_id);
  };

  const handleCreateBoarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingBh(true);
    setError(null);
    setActionMsg(null);
    try {
      const createdRes = await boardingApi.create({
        name: bhName.trim(),
        city: bhCity.trim(),
        address: bhAddress.trim(),
        contact_no: bhContact.trim(),
        description: bhDesc.trim() || undefined,
      });
      const listRes = await boardingApi.listMine();
      const updatedList = listRes.data.boarding_houses || [];
      setBoardings(updatedList);

      const created =
        createdRes.data?.boarding_house || updatedList[updatedList.length - 1];

      setBhName("");
      setBhCity("");
      setBhAddress("");
      setBhContact("");
      setBhDesc("");
      setShowCreateInModal(false);

      if (created) {
        setSelectedBoardingId(created.boarding_id);
        syncEditFields(created);
        setSelectorOpen(false);
        setActiveTab("overview");
        setReviewFilter("all");
        reviewFilterRef.current = "all";
        setActionMsg(
          `"${created.name}" created (pending admin approval). You are now viewing its dashboard.`
        );
        await loadScopedBoardingData(created.boarding_id);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to create boarding house."
      );
    } finally {
      setSubmittingBh(false);
    }
  };

  const handleUpdateBoarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBoarding) return;
    setSavingEdit(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await boardingApi.update(selectedBoarding.boarding_id, {
        name: editName.trim(),
        city: editCity.trim(),
        address: editAddress.trim(),
        contact_no: editContact.trim(),
        description: editDesc.trim(),
      });
      const updated = res.data.boarding_house;
      setBoardings((prev) =>
        prev.map((b) =>
          b.boarding_id === updated.boarding_id ? updated : b
        )
      );
      syncEditFields(updated);
      setActionMsg("Boarding house details updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to update boarding house."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeactivateBoarding = async () => {
    if (!selectedBoarding) return;
    setError(null);
    setActionMsg(null);
    try {
      await boardingApi.remove(selectedBoarding.boarding_id, true);
      const listRes = await boardingApi.listMine();
      setBoardings(listRes.data.boarding_houses || []);
      setSelectedBoardingId(null);
      setRooms([]);
      setInvoices([]);
      setSelectorOpen(true);
      setActionMsg(
        `"${selectedBoarding.name}" has been deactivated. Select another boarding house.`
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to deactivate boarding house."
      );
    }
  };

  const handleNewRoomImagesSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = 10 - uploadedImages.length;
    if (remainingSlots <= 0) {
      setError("You can upload up to 10 images per room.");
      return;
    }
    const selected = Array.from(files).slice(0, remainingSlots);
    setUploadingImages(true);
    setError(null);
    try {
      const res = await boardingApi.uploadRoomImages(selected);
      const added = res.data.images || [];
      setUploadedImages((prev) => [...prev, ...added]);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to upload room images."
      );
    } finally {
      setUploadingImages(false);
    }
  };

  const handleRemovePendingImage = async (imageId: number) => {
    setError(null);
    try {
      await boardingApi.deleteUploadedImage(imageId);
      setUploadedImages((prev) =>
        prev.filter((img) => img.image_id !== imageId)
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to remove image."
      );
    }
  };

  const handleCancelAddRoom = async () => {
    if (uploadedImages.length > 0) {
      await Promise.allSettled(
        uploadedImages.map((img) =>
          boardingApi.deleteUploadedImage(img.image_id)
        )
      );
      setUploadedImages([]);
    }
    setShowAddRoom(false);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBoarding) return;
    if (!roomType) {
      setError("Please select an active room category.");
      return;
    }
    setSubmittingRoom(true);
    setError(null);
    setActionMsg(null);
    try {
      await boardingApi.createRoom(selectedBoarding.boarding_id, {
        room_number: roomNumber.trim(),
        room_type: roomType,
        capacity: roomCapacity,
        description: roomDesc.trim() || undefined,
        ...(uploadedImages.length > 0
          ? { image_ids: uploadedImages.map((img) => img.image_id) }
          : {}),
      });
      setRoomNumber("");
      setRoomDesc("");
      setRoomCapacity(1);
      setUploadedImages([]);
      setShowAddRoom(false);
      setActionMsg("Room added successfully.");
      await loadScopedBoardingData(selectedBoarding.boarding_id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to add room.");
    } finally {
      setSubmittingRoom(false);
    }
  };

  const handleAddPhotosToExistingRoom = async (
    roomId: number,
    files: FileList | null
  ) => {
    if (!files || files.length === 0 || !selectedBoarding) return;
    const selected = Array.from(files).slice(0, 10);
    setUploadingRoomId(roomId);
    setError(null);
    setActionMsg(null);
    try {
      await boardingApi.uploadRoomImages(selected, roomId);
      setActionMsg(`Uploaded ${selected.length} photo(s) to room #${roomId}.`);
      await loadScopedBoardingData(selectedBoarding.boarding_id);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to upload photos to room."
      );
    } finally {
      setUploadingRoomId(null);
    }
  };

  const handleDeleteExistingRoomImage = async (
    roomId: number,
    imageId: number
  ) => {
    if (!selectedBoarding) return;
    setError(null);
    setActionMsg(null);
    try {
      await boardingApi.deleteRoomImage(roomId, imageId);
      setActionMsg("Room image removed.");
      await loadScopedBoardingData(selectedBoarding.boarding_id);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to remove room image."
      );
    }
  };

  const handleRoomStatusChange = async (
    roomId: number,
    status: "available" | "occupied" | "maintenance"
  ) => {
    if (!selectedBoarding) return;
    setError(null);
    setActionMsg(null);
    try {
      await boardingApi.updateRoom(roomId, { status });
      setActionMsg(`Room #${roomId} marked ${status}.`);
      await loadScopedBoardingData(selectedBoarding.boarding_id);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update room status."
      );
    }
  };

  const fetchPlansForRoom = async (roomId: number, roomCategory?: string) => {
    setLoadingRoomPlans(true);
    setPlanModalError(null);
    try {
      const res = await roomRentalPlanApi.list({
        room_id: roomId,
        status: "all",
        mine: true,
        limit: 50,
      });
      const assigned = res.data.room_rental_plans || [];
      setRoomAssignedPlans(assigned);

      const priceMap: Record<number, string> = {};
      assigned.forEach((p) => {
        priceMap[p.room_rental_plan_id] = String(p.price);
      });
      setEditedPlanPrices(priceMap);

      const assignedIds = new Set(assigned.map((p) => p.plan_id));
      const matchingAvailable = plans.filter(
        (p) =>
          !assignedIds.has(p.plan_id) &&
          (!roomCategory ||
            !p.category_name ||
            p.category_name.toLowerCase() === roomCategory.toLowerCase())
      );
      const fallbackAvailable = plans.filter(
        (p) => !assignedIds.has(p.plan_id)
      );
      const firstPick = matchingAvailable[0] || fallbackAvailable[0];
      setPlanDraftRows([
        { plan_id: firstPick ? String(firstPick.plan_id) : "", price: "" },
      ]);
    } catch (err) {
      setPlanModalError(
        err instanceof ApiError ? err.message : "Failed to load room plans."
      );
    } finally {
      setLoadingRoomPlans(false);
    }
  };

  const openRoomPlansModal = async (room: RoomRecord) => {
    setPlanModalRoom(room);
    setPlanModalMsg(null);
    setPlanModalError(null);
    await fetchPlansForRoom(room.room_id, room.room_type);
  };

  const handleAssignPlansSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planModalRoom || !selectedBoarding) return;

    const validRows = planDraftRows
      .filter((row) => row.plan_id && Number(row.price) > 0)
      .map((row) => ({
        plan_id: Number(row.plan_id),
        price: Number(row.price),
      }));

    if (validRows.length === 0) {
      setPlanModalError("Select at least one plan and enter a valid price.");
      return;
    }

    setSavingPlans(true);
    setPlanModalError(null);
    setPlanModalMsg(null);
    try {
      if (validRows.length === 1) {
        await roomRentalPlanApi.create({
          room_id: planModalRoom.room_id,
          plan_id: validRows[0].plan_id,
          price: validRows[0].price,
          status: "active",
        });
      } else {
        await boardingApi.assignRoomPlan(planModalRoom.room_id, {
          plans: validRows,
        });
      }
      setPlanModalMsg(
        `Assigned ${validRows.length} rental plan${validRows.length === 1 ? "" : "s"} to ${planModalRoom.room_number}.`
      );
      await Promise.all([
        fetchPlansForRoom(planModalRoom.room_id, planModalRoom.room_type),
        loadScopedBoardingData(selectedBoarding.boarding_id),
      ]);
    } catch (err) {
      setPlanModalError(
        err instanceof ApiError ? err.message : "Failed to assign plan(s)."
      );
    } finally {
      setSavingPlans(false);
    }
  };

  const handleUpdateAssignedPlan = async (
    roomRentalPlanId: number,
    updates: { price?: number; status?: "active" | "inactive" }
  ) => {
    if (!planModalRoom || !selectedBoarding) return;
    setPlanModalError(null);
    setPlanModalMsg(null);
    try {
      await roomRentalPlanApi.update(roomRentalPlanId, updates);
      setPlanModalMsg("Room plan updated.");
      await Promise.all([
        fetchPlansForRoom(planModalRoom.room_id, planModalRoom.room_type),
        loadScopedBoardingData(selectedBoarding.boarding_id),
      ]);
    } catch (err) {
      setPlanModalError(
        err instanceof ApiError ? err.message : "Failed to update room plan."
      );
    }
  };

  const handleDeleteAssignedPlan = async (roomRentalPlanId: number) => {
    if (!planModalRoom || !selectedBoarding) return;
    setPlanModalError(null);
    setPlanModalMsg(null);
    try {
      await roomRentalPlanApi.remove(roomRentalPlanId, false);
      setPlanModalMsg("Rental plan removed from room.");
      await Promise.all([
        fetchPlansForRoom(planModalRoom.room_id, planModalRoom.room_type),
        loadScopedBoardingData(selectedBoarding.boarding_id),
      ]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        try {
          await roomRentalPlanApi.remove(roomRentalPlanId, true);
          setPlanModalMsg(
            "Plan has existing bookings and was deactivated instead."
          );
          await Promise.all([
            fetchPlansForRoom(planModalRoom.room_id, planModalRoom.room_type),
            loadScopedBoardingData(selectedBoarding.boarding_id),
          ]);
          return;
        } catch (softErr) {
          setPlanModalError(
            softErr instanceof ApiError
              ? softErr.message
              : "Failed to deactivate room plan."
          );
          return;
        }
      }
      setPlanModalError(
        err instanceof ApiError ? err.message : "Failed to remove room plan."
      );
    }
  };

  const openBulkPlanModal = () => {
    setBulkError(null);
    setBulkPlanId(plans[0] ? String(plans[0].plan_id) : "");
    setBulkSelectedRoomIds(rooms.map((r) => r.room_id));
    setBulkPricingMode("shared");
    setBulkSharedPrice("");
    setBulkIndividualPrices({});
    setBulkModalOpen(true);
  };

  const handleBulkAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBoarding) return;
    if (!bulkPlanId || bulkSelectedRoomIds.length === 0) {
      setBulkError("Select a rental plan and at least one room.");
      return;
    }

    setBulkSaving(true);
    setBulkError(null);
    try {
      if (bulkPricingMode === "shared") {
        const price = Number(bulkSharedPrice);
        if (!(price > 0)) {
          setBulkError("Enter a valid price greater than 0.");
          setBulkSaving(false);
          return;
        }
        await roomRentalPlanApi.create({
          plan_id: Number(bulkPlanId),
          room_ids: bulkSelectedRoomIds,
          price,
          status: "active",
        });
      } else {
        const roomItems = bulkSelectedRoomIds.map((rid) => ({
          room_id: rid,
          price: Number(bulkIndividualPrices[rid] || 0),
        }));
        if (roomItems.some((item) => !(item.price > 0))) {
          setBulkError("Enter a valid price for every selected room.");
          setBulkSaving(false);
          return;
        }
        await roomRentalPlanApi.create({
          plan_id: Number(bulkPlanId),
          rooms: roomItems,
          status: "active",
        });
      }

      setBulkModalOpen(false);
      setActionMsg(
        `Assigned rental plan to ${bulkSelectedRoomIds.length} room(s).`
      );
      await loadScopedBoardingData(selectedBoarding.boarding_id);
    } catch (err) {
      setBulkError(
        err instanceof ApiError
          ? err.message
          : "Failed to bulk-assign rental plan."
      );
    } finally {
      setBulkSaving(false);
    }
  };

  const handleReviewFilterChange = async (
    nextFilter: "pending" | "approved" | "hidden" | "all"
  ) => {
    setReviewFilter(nextFilter);
    reviewFilterRef.current = nextFilter;
    if (!selectedBoarding) return;
    setError(null);
    try {
      await loadScopedReviews(selectedBoarding.boarding_id, nextFilter);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load reviews."
      );
    }
  };

  const handleReviewStatus = async (
    reviewId: number,
    status: "approved" | "pending" | "hidden"
  ) => {
    if (!selectedBoarding) return;
    setReviewActionId(reviewId);
    setError(null);
    setActionMsg(null);
    try {
      await boardingApi.updateReviewStatus(reviewId, status);
      setActionMsg(`Review #${reviewId} marked ${status}.`);
      await loadScopedReviews(
        selectedBoarding.boarding_id,
        reviewFilterRef.current
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to update review status."
      );
    } finally {
      setReviewActionId(null);
    }
  };

  const navItems: DashboardNavItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutGrid className="w-4 h-4" />,
    },
    {
      id: "rooms",
      label: "Rooms & Pricing",
      icon: <DoorOpen className="w-4 h-4" />,
      badge: rooms.length,
    },
    {
      id: "invoices",
      label: "Invoices",
      icon: <Receipt className="w-4 h-4" />,
      badge: invoices.length,
    },
    {
      id: "reviews",
      label: "Reviews",
      icon: <Star className="w-4 h-4" />,
      badge: pendingReviewsCount,
    },
    {
      id: "settings",
      label: "House Details",
      icon: <Settings2 className="w-4 h-4" />,
    },
  ];

  const availableRooms = rooms.filter((r) => r.status === "available").length;
  const occupiedRooms = rooms.filter((r) => r.status === "occupied").length;

  return (
    <DashboardShell
      requiredRole="landlord"
      title={selectedBoarding ? selectedBoarding.name : "Landlord Portal"}
      subtitle={
        selectedBoarding
          ? `${selectedBoarding.city} • ${selectedBoarding.address}`
          : "Select a boarding house to manage its rooms, pricing, invoices, and reviews."
      }
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {/* BOARDING HOUSE SELECTOR POPUP */}
      {selectorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#e5e8ef] my-6 max-h-[90vh] flex flex-col relative">
            {selectedBoarding && (
              <button
                type="button"
                onClick={() => {
                  setSelectorOpen(false);
                  setShowCreateInModal(false);
                }}
                className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1.5 rounded-full hover:bg-gray-100 transition-colors"
                aria-label="Close boarding selector"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            <div className="flex items-start justify-between gap-4 border-b border-[#e5e8ef] pb-4 mb-5 pr-8">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#eef2ff] text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#162b83] mb-2">
                  <Building2 className="w-3.5 h-3.5" />
                  Landlord Workspace
                </div>
                <h2 className="font-montserrat font-extrabold text-xl sm:text-2xl text-[#3d3234] uppercase tracking-tight">
                  {showCreateInModal
                    ? "Create Boarding House"
                    : "Select Boarding House"}
                </h2>
                <p className="font-lato text-xs text-[#626262] mt-1">
                  {showCreateInModal
                    ? "Add a new boarding house to open its management dashboard."
                    : "Choose which boarding house you want to manage."}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {initialLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-[#162b83] gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs font-montserrat font-bold uppercase tracking-wider">
                  Loading your boarding houses...
                </span>
              </div>
            ) : showCreateInModal ? (
              <form
                onSubmit={handleCreateBoarding}
                className="space-y-3.5 overflow-y-auto pr-1"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Boarding House Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Green Villa Boarding"
                      value={bhName}
                      onChange={(e) => setBhName(e.target.value)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Moratuwa"
                      value={bhCity}
                      onChange={(e) => setBhCity(e.target.value)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Address
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="45 Katubedda Road"
                      value={bhAddress}
                      onChange={(e) => setBhAddress(e.target.value)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Contact Number
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="0771234567"
                      value={bhContact}
                      onChange={(e) => setBhContact(e.target.value)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                    Description (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Facilities, distance to campus, house rules..."
                    value={bhDesc}
                    onChange={(e) => setBhDesc(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  {boardings.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowCreateInModal(false)}
                      className="px-4 py-2 text-xs font-montserrat font-bold text-[#626262] hover:text-[#393a47]"
                    >
                      Back to List
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={submittingBh}
                    className="btn-mountain-primary px-6 py-2.5 rounded-lg text-xs flex items-center gap-2 disabled:opacity-60"
                  >
                    {submittingBh && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    {submittingBh ? "Creating..." : "Create & Open Dashboard"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="overflow-y-auto flex-1 space-y-3 pr-1">
                  {boardings.map((b) => {
                    const isCurrent = b.boarding_id === selectedBoardingId;
                    return (
                      <button
                        key={b.boarding_id}
                        type="button"
                        onClick={() => handleSelectBoarding(b)}
                        className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-4 group ${
                          isCurrent
                            ? "border-[#162b83] bg-[#f0f3ff]"
                            : "border-[#e5e8ef] bg-white hover:border-[#162b83] hover:bg-[#f8f9fc]"
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-montserrat font-bold text-sm text-[#3d3234] group-hover:text-[#162b83] truncate">
                              {b.name}
                            </h3>
                            <StatusBadge status={b.status} />
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs font-lato text-[#626262]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#162b83]" />
                              {b.city} • {b.address}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 text-[#162b83]" />
                              {b.contact_no}
                            </span>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#162b83] text-white text-xs font-montserrat font-bold shrink-0">
                          Open
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 mt-4 border-t border-[#e5e8ef] flex items-center justify-between gap-3">
                  <span className="text-xs font-lato text-[#626262]">
                    {boardings.length} boarding house
                    {boardings.length === 1 ? "" : "s"} found
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCreateInModal(true)}
                    className="btn-mountain-primary px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add New Boarding House
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* SELECTED BOARDING HOUSE CONTEXT BAR */}
      {selectedBoarding && (
        <div className="mb-6 bg-white rounded-2xl border border-[#e5e8ef] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#eef2ff] text-[#162b83] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-montserrat font-extrabold text-base text-[#3d3234] truncate">
                  {selectedBoarding.name}
                </span>
                <StatusBadge status={selectedBoarding.status} />
              </div>
              <div className="text-xs font-lato text-[#626262] mt-0.5 truncate">
                #{selectedBoarding.boarding_id} • {selectedBoarding.city} •{" "}
                {selectedBoarding.address} • {selectedBoarding.contact_no}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowCreateInModal(false);
              setSelectorOpen(true);
            }}
            className="px-4 py-2 rounded-lg border border-[#162b83]/30 bg-[#f0f3ff] hover:bg-[#162b83] text-[#162b83] hover:text-white text-xs font-montserrat font-bold transition-colors inline-flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Switch Boarding House
          </button>
        </div>
      )}

      {!selectorOpen && error && (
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

      {/* DASHBOARD CONTENT UNDER SELECTED BOARDING HOUSE */}
      {!selectedBoarding ? (
        <div className="bg-white rounded-2xl border border-[#e5e8ef] p-10 text-center space-y-3">
          <Building2 className="w-10 h-10 text-[#162b83] mx-auto opacity-80" />
          <h3 className="font-montserrat font-bold text-base text-[#3d3234]">
            No Boarding House Selected
          </h3>
          <p className="text-xs font-lato text-[#626262]">
            Select or create a boarding house to view its dashboard.
          </p>
          <button
            type="button"
            onClick={() => setSelectorOpen(true)}
            className="btn-mountain-primary px-5 py-2.5 rounded-lg text-xs"
          >
            Choose Boarding House
          </button>
        </div>
      ) : scopedLoading ? (
        <div className="py-16 flex items-center justify-center text-[#162b83] gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-xs font-montserrat font-bold uppercase tracking-wider">
            Loading {selectedBoarding.name}...
          </span>
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("rooms")}
                  className="bg-white rounded-2xl border border-[#e5e8ef] p-5 text-left hover:border-[#162b83] transition-all"
                >
                  <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
                    Total Rooms
                  </div>
                  <div className="font-montserrat font-extrabold text-2xl text-[#3d3234] mt-2">
                    {rooms.length}
                  </div>
                  <div className="text-[11px] font-lato text-[#818181] mt-1">
                    {availableRooms} available • {occupiedRooms} occupied
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("invoices")}
                  className="bg-white rounded-2xl border border-[#e5e8ef] p-5 text-left hover:border-[#162b83] transition-all"
                >
                  <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
                    House Invoices
                  </div>
                  <div className="font-montserrat font-extrabold text-2xl text-[#3d3234] mt-2">
                    {invoices.length}
                  </div>
                  <div className="text-[11px] font-lato text-[#818181] mt-1">
                    For {selectedBoarding.name}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("reviews")}
                  className="bg-white rounded-2xl border border-[#e5e8ef] p-5 text-left hover:border-[#162b83] transition-all"
                >
                  <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
                    Guest Reviews
                  </div>
                  <div className="font-montserrat font-extrabold text-2xl text-[#3d3234] mt-2">
                    {reviews.length}
                  </div>
                  <div className="text-[11px] font-lato text-[#818181] mt-1">
                    {pendingReviewsCount} pending moderation
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("settings")}
                  className="bg-white rounded-2xl border border-[#e5e8ef] p-5 text-left hover:border-[#162b83] transition-all"
                >
                  <div className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
                    Listing Status
                  </div>
                  <div className="mt-2.5">
                    <StatusBadge status={selectedBoarding.status} />
                  </div>
                  <div className="text-[11px] font-lato text-[#818181] mt-2">
                    {selectedBoarding.status === "pending"
                      ? "Awaiting admin approval"
                      : "Visible status"}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("rooms");
                    setShowAddRoom(true);
                  }}
                  className="bg-[#162b83] hover:bg-[#0f1e5c] text-white rounded-2xl p-5 text-left transition-colors flex flex-col justify-between"
                >
                  <Plus className="w-6 h-6" />
                  <div>
                    <div className="font-montserrat font-bold text-sm">
                      Add New Room
                    </div>
                    <div className="text-[11px] font-lato text-white/80 mt-0.5">
                      Under {selectedBoarding.name}
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {activeTab === "rooms" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                  Rooms in {selectedBoarding.name} ({rooms.length})
                </h2>
                <div className="flex items-center gap-2">
                  {rooms.length > 0 && plans.length > 0 && (
                    <button
                      type="button"
                      onClick={openBulkPlanModal}
                      className="px-3.5 py-2 rounded-lg border border-[#162b83]/30 bg-[#f0f3ff] hover:bg-[#162b83] text-[#162b83] hover:text-white text-xs font-montserrat font-bold transition-colors flex items-center gap-1.5"
                    >
                      <Tags className="w-3.5 h-3.5" />
                      Bulk Assign Plan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAddRoom((p) => !p)}
                    className="btn-mountain-primary px-4 py-2 rounded-lg text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Room
                  </button>
                </div>
              </div>

              {showAddRoom && (
                <form
                  onSubmit={handleCreateRoom}
                  className="bg-white rounded-2xl border border-[#162b83]/25 p-5 space-y-4"
                >
                  <h3 className="font-montserrat font-bold text-xs uppercase tracking-wider text-[#162b83]">
                    Add Room to {selectedBoarding.name}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                        Room Number
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. R101"
                        value={roomNumber}
                        onChange={(e) => setRoomNumber(e.target.value)}
                        className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                        Room Category
                      </label>
                      <select
                        required
                        value={roomType}
                        onChange={(e) => setRoomType(e.target.value)}
                        className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                      >
                        {categories.length === 0 ? (
                          <option value="">No active categories found</option>
                        ) : (
                          categories.map((cat) => (
                            <option key={cat.category_id} value={cat.name}>
                              {cat.name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                        Capacity (Max Persons)
                      </label>
                      <div className="relative flex items-center">
                        <Users className="w-3.5 h-3.5 text-[#162b83] absolute left-3 pointer-events-none" />
                        <input
                          type="number"
                          required
                          min={1}
                          value={roomCapacity}
                          onChange={(e) =>
                            setRoomCapacity(Number(e.target.value) || 1)
                          }
                          aria-label="Room capacity in persons"
                          className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg pl-8 pr-20 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                        />
                        <span className="absolute right-3 text-[11px] font-lato text-[#626262] pointer-events-none">
                          {roomCapacity === 1 ? "person" : "persons"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Description{" "}
                      <span className="font-normal normal-case text-[#818181]">
                        (optional)
                      </span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Attached bathroom, ceiling fan, study desk"
                      value={roomDesc}
                      onChange={(e) => setRoomDesc(e.target.value)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>

                  {/* Multiple Room Images Upload */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47]">
                        Room Photos ({uploadedImages.length}/10)
                      </label>
                      <span className="text-[11px] font-lato text-[#818181]">
                        JPEG, PNG, WEBP, GIF • max 5 MB each
                      </span>
                    </div>

                    <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-[#e5e8ef] hover:border-[#162b83] rounded-xl p-4 bg-[#f8f9fc] cursor-pointer transition-colors">
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        disabled={uploadingImages || uploadedImages.length >= 10}
                        onChange={(e) => {
                          handleNewRoomImagesSelect(e.target.files);
                          e.target.value = "";
                        }}
                        className="hidden"
                      />
                      {uploadingImages ? (
                        <div className="flex items-center gap-2 text-xs font-montserrat font-bold text-[#162b83]">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Uploading images...
                        </div>
                      ) : (
                        <>
                          <ImagePlus className="w-5 h-5 text-[#162b83]" />
                          <span className="text-xs font-montserrat font-bold text-[#162b83]">
                            Click to upload multiple room photos
                          </span>
                          <span className="text-[11px] font-lato text-[#626262]">
                            You can select multiple files at once
                          </span>
                        </>
                      )}
                    </label>

                    {uploadedImages.length > 0 && (
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 mt-3">
                        {uploadedImages.map((img) => (
                          <div
                            key={img.image_id}
                            className="relative aspect-square rounded-lg overflow-hidden border border-[#e5e8ef] bg-gray-100 group"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={resolveMediaUrl(img.image_url)}
                              alt={img.caption || `Room image ${img.image_id}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleRemovePendingImage(img.image_id)
                              }
                              title="Remove image"
                              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleCancelAddRoom}
                      className="px-4 py-2 text-xs font-montserrat font-bold text-[#626262]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingRoom || uploadingImages}
                      className="btn-mountain-primary px-5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {submittingRoom && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      {submittingRoom ? "Saving..." : "Save Room"}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rooms.map((r) => {
                  const cardPlans = r.rental_plans || r.room_rental_plans || [];
                  return (
                    <div
                      key={r.room_id}
                      className="bg-white rounded-2xl border border-[#e5e8ef] p-5 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-montserrat font-bold text-sm text-[#3d3234]">
                            {r.room_number} • {r.room_type}
                          </div>
                          <div className="text-xs font-lato text-[#626262] mt-0.5">
                            Capacity: {r.capacity}{" "}
                            {r.capacity === 1 ? "Person" : "Persons"}
                          </div>
                          {r.description && (
                            <div className="text-xs font-lato text-[#818181] mt-1">
                              {r.description}
                            </div>
                          )}
                        </div>
                        <StatusBadge status={r.status} />
                      </div>

                      {cardPlans.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {cardPlans.map((rp) => (
                            <span
                              key={rp.room_rental_plan_id}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-montserrat font-bold border ${
                                rp.status === "active"
                                  ? "bg-[#f0f3ff] border-[#162b83]/20 text-[#162b83]"
                                  : "bg-gray-50 border-gray-200 text-gray-500 line-through"
                              }`}
                            >
                              {rp.duration_type
                                ? `${rp.duration_type.toUpperCase()}: `
                                : ""}
                              Rs. {Number(rp.price).toLocaleString()}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Room Photos Strip + Add Photos */}
                      <div className="space-y-2">
                        {r.images && r.images.length > 0 && (
                          <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {r.images.map((img) => (
                              <div
                                key={img.image_id}
                                className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#e5e8ef] bg-gray-100 shrink-0 group"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={resolveMediaUrl(img.image_url)}
                                  alt={
                                    img.caption || `${r.room_number} photo`
                                  }
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteExistingRoomImage(
                                      r.room_id,
                                      img.image_id
                                    )
                                  }
                                  title="Delete photo"
                                  className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-montserrat font-bold text-[#162b83] hover:underline cursor-pointer">
                          <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            disabled={uploadingRoomId === r.room_id}
                            onChange={(e) => {
                              handleAddPhotosToExistingRoom(
                                r.room_id,
                                e.target.files
                              );
                              e.target.value = "";
                            }}
                            className="hidden"
                          />
                          {uploadingRoomId === r.room_id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Uploading photos...
                            </>
                          ) : (
                            <>
                              <ImagePlus className="w-3.5 h-3.5" />
                              + Add Room Photos (
                              {r.images ? r.images.length : 0})
                            </>
                          )}
                        </label>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#f0f2f7]">
                        <select
                          value={r.status}
                          onChange={(e) =>
                            handleRoomStatusChange(
                              r.room_id,
                              e.target.value as
                                | "available"
                                | "occupied"
                                | "maintenance"
                            )
                          }
                          className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-2.5 py-1.5 text-xs font-lato"
                        >
                          <option value="available">Available</option>
                          <option value="occupied">Occupied</option>
                          <option value="maintenance">Maintenance</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => openRoomPlansModal(r)}
                          className="px-3 py-1.5 rounded-lg bg-[#eef2ff] text-[#162b83] hover:bg-[#162b83] hover:text-white text-xs font-montserrat font-bold transition-colors shrink-0"
                        >
                          + Set Plan
                        </button>
                      </div>
                    </div>
                  );
                })}
                {rooms.length === 0 && (
                  <div className="col-span-full bg-white rounded-2xl border border-[#e5e8ef] p-8 text-center text-xs text-[#818181]">
                    No rooms added under {selectedBoarding.name} yet. Click
                    &ldquo;Add Room&rdquo; to create your first room.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "invoices" && (
            <div className="bg-white rounded-2xl border border-[#e5e8ef] overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#e5e8ef] font-montserrat font-bold text-xs uppercase tracking-wider text-[#3d3234]">
                Invoices for {selectedBoarding.name} ({invoices.length})
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f8f9fc] border-b border-[#e5e8ef] font-montserrat uppercase text-[10px] tracking-wider text-[#626262]">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Status</th>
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
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-[#818181]"
                      >
                        No invoices found for {selectedBoarding.name} yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                  Reviews for {selectedBoarding.name} ({reviews.length})
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "pending", "approved", "hidden"] as const).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => handleReviewFilterChange(f)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-montserrat font-bold uppercase transition-colors ${
                          reviewFilter === f
                            ? "bg-[#162b83] text-white"
                            : "bg-white border border-[#e5e8ef] text-[#626262] hover:border-[#162b83]"
                        }`}
                      >
                        {f}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.review_id}
                    className="bg-white rounded-2xl border border-[#e5e8ef] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-montserrat font-bold text-sm text-[#3d3234]">
                          {rev.customer_name ||
                            `Customer #${rev.customer_id}`}
                        </span>
                        {rev.booking_id && (
                          <span className="text-[11px] font-montserrat font-semibold text-[#626262]">
                            • Booking #{rev.booking_id}
                          </span>
                        )}
                        <StatusBadge status={rev.status} />
                      </div>
                      <div className="text-xs font-lato text-amber-500">
                        {"★".repeat(Math.max(1, Math.min(5, rev.rating)))}{" "}
                        <span className="text-[#818181]">
                          ({rev.rating}/5)
                          {rev.review_date
                            ? ` • ${rev.review_date.slice(0, 10)}`
                            : ""}
                        </span>
                      </div>
                      {rev.review_text && (
                        <p className="text-xs font-lato text-[#393a47] pt-1">
                          {rev.review_text}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {rev.status !== "approved" && (
                        <button
                          type="button"
                          disabled={reviewActionId === rev.review_id}
                          onClick={() =>
                            handleReviewStatus(rev.review_id, "approved")
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-montserrat font-bold uppercase hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {rev.status !== "pending" && (
                        <button
                          type="button"
                          disabled={reviewActionId === rev.review_id}
                          onClick={() =>
                            handleReviewStatus(rev.review_id, "pending")
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-montserrat font-bold uppercase hover:bg-amber-100 disabled:opacity-60"
                        >
                          <Clock className="w-3.5 h-3.5" /> Pending
                        </button>
                      )}
                      {rev.status !== "hidden" && (
                        <button
                          type="button"
                          disabled={reviewActionId === rev.review_id}
                          onClick={() =>
                            handleReviewStatus(rev.review_id, "hidden")
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-[11px] font-montserrat font-bold uppercase hover:bg-gray-200 disabled:opacity-60"
                        >
                          Hide
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {reviews.length === 0 && (
                  <div className="bg-white rounded-2xl border border-[#e5e8ef] p-10 text-center text-xs font-lato text-[#818181]">
                    No reviews in this filter for {selectedBoarding.name}.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <form
              onSubmit={handleUpdateBoarding}
              className="bg-white rounded-2xl border border-[#e5e8ef] p-6 space-y-4 max-w-2xl"
            >
              <h2 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                Edit {selectedBoarding.name}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    required
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                    Contact Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={editContact}
                    onChange={(e) => setEditContact(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#f0f2f7]">
                <button
                  type="button"
                  onClick={handleDeactivateBoarding}
                  className="px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-montserrat font-bold inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Deactivate Boarding House
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-mountain-primary px-6 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {savingEdit && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* ROOM RENTAL PLANS POPUP MODAL */}
      {planModalRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-[#e5e8ef] my-6 max-h-[90vh] flex flex-col relative">
            <button
              type="button"
              onClick={() => setPlanModalRoom(null)}
              className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1.5 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Close room plans popup"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-[#e5e8ef] pb-4 mb-5 pr-8">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#eef2ff] text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#162b83] mb-1.5">
                Room Rental Plans
              </div>
              <h3 className="font-montserrat font-extrabold text-lg sm:text-xl text-[#3d3234]">
                {planModalRoom.room_number} • {planModalRoom.room_type}
              </h3>
              <p className="font-lato text-xs text-[#626262] mt-0.5">
                Assign daily, weekly, or monthly rental plans and manage pricing
                for this room.
              </p>
            </div>

            {planModalError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{planModalError}</span>
              </div>
            )}

            {planModalMsg && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-lato flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{planModalMsg}</span>
              </div>
            )}

            <div className="overflow-y-auto flex-1 space-y-6 pr-1">
              {/* Currently Assigned Plans */}
              <div className="space-y-2.5">
                <h4 className="font-montserrat font-bold text-xs uppercase tracking-wider text-[#3d3234]">
                  Assigned Plans ({roomAssignedPlans.length})
                </h4>

                {loadingRoomPlans ? (
                  <div className="py-6 flex items-center justify-center text-[#162b83] gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-xs font-montserrat font-bold">
                      Loading room plans...
                    </span>
                  </div>
                ) : roomAssignedPlans.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#e5e8ef] text-xs font-lato text-[#626262]">
                    No rental plans assigned to this room yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {roomAssignedPlans.map((rp) => (
                      <div
                        key={rp.room_rental_plan_id}
                        className="p-3.5 rounded-xl border border-[#e5e8ef] bg-[#f8f9fc] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-montserrat font-bold text-xs text-[#3d3234]">
                              {rp.plan_name || `Plan #${rp.plan_id}`}
                            </span>
                            {rp.duration_type && (
                              <span className="px-2 py-0.5 rounded bg-[#eef2ff] text-[#162b83] text-[10px] font-montserrat font-bold uppercase">
                                {rp.duration_type}
                              </span>
                            )}
                            <StatusBadge status={rp.status} />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1">
                            <span className="text-[11px] font-lato text-[#626262]">
                              Rs.
                            </span>
                            <input
                              type="number"
                              min={1}
                              value={
                                editedPlanPrices[rp.room_rental_plan_id] ??
                                String(rp.price)
                              }
                              onChange={(e) =>
                                setEditedPlanPrices((prev) => ({
                                  ...prev,
                                  [rp.room_rental_plan_id]: e.target.value,
                                }))
                              }
                              className="w-24 bg-white border border-[#e5e8ef] rounded-lg px-2.5 py-1 text-xs font-lato"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateAssignedPlan(
                                  rp.room_rental_plan_id,
                                  {
                                    price: Number(
                                      editedPlanPrices[
                                        rp.room_rental_plan_id
                                      ] || rp.price
                                    ),
                                  }
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-[#162b83] text-white text-[11px] font-montserrat font-bold"
                            >
                              Save
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateAssignedPlan(rp.room_rental_plan_id, {
                                status:
                                  rp.status === "active"
                                    ? "inactive"
                                    : "active",
                              })
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-montserrat font-bold ${
                              rp.status === "active"
                                ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {rp.status === "active" ? "Deactivate" : "Activate"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteAssignedPlan(rp.room_rental_plan_id)
                            }
                            title="Remove plan from room"
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Assign New Plan(s) Form */}
              <form
                onSubmit={handleAssignPlansSubmit}
                className="p-4 rounded-xl border border-[#162b83]/20 bg-white space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-montserrat font-bold text-xs uppercase tracking-wider text-[#162b83]">
                    Assign New Plan(s)
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setPlanDraftRows((prev) => [
                        ...prev,
                        {
                          plan_id: plans[0] ? String(plans[0].plan_id) : "",
                          price: "",
                        },
                      ])
                    }
                    className="text-[11px] font-montserrat font-bold text-[#162b83] hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Another Plan
                  </button>
                </div>

                <div className="space-y-2.5">
                  {planDraftRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                    >
                      <select
                        required
                        value={row.plan_id}
                        onChange={(e) =>
                          setPlanDraftRows((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, plan_id: e.target.value }
                                : item
                            )
                          )
                        }
                        className="sm:col-span-7 bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                      >
                        <option value="">Select Rental Plan</option>
                        {plans.map((p) => {
                          const alreadyAssigned = roomAssignedPlans.some(
                            (ap) => ap.plan_id === p.plan_id
                          );
                          return (
                            <option
                              key={p.plan_id}
                              value={p.plan_id}
                              disabled={alreadyAssigned}
                            >
                              {p.plan_name} ({p.duration_type})
                              {alreadyAssigned ? " — Already assigned" : ""}
                            </option>
                          );
                        })}
                      </select>

                      <div className="sm:col-span-4 relative flex items-center">
                        <span className="text-[11px] font-lato text-[#626262] absolute left-3 pointer-events-none">
                          Rs.
                        </span>
                        <input
                          type="number"
                          min={1}
                          required
                          placeholder="Price (LKR)"
                          value={row.price}
                          onChange={(e) =>
                            setPlanDraftRows((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, price: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg pl-9 pr-3 py-2 text-xs font-lato"
                        />
                      </div>

                      <div className="sm:col-span-1 flex justify-end">
                        {planDraftRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPlanDraftRows((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                            title="Remove row"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPlanModalRoom(null)}
                    className="px-4 py-2 text-xs font-montserrat font-bold text-[#626262]"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingPlans || plans.length === 0}
                    className="btn-mountain-primary px-5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {savingPlans && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    {savingPlans ? "Assigning..." : "Assign Plan(s)"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* BULK ASSIGN PLAN TO MULTIPLE ROOMS MODAL (POST /api/room-rental-plans) */}
      {bulkModalOpen && selectedBoarding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-[#e5e8ef] my-6 max-h-[90vh] flex flex-col relative">
            <button
              type="button"
              onClick={() => setBulkModalOpen(false)}
              className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1.5 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Close bulk assign popup"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-[#e5e8ef] pb-4 mb-5 pr-8">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#eef2ff] text-[10px] font-montserrat font-bold uppercase tracking-wider text-[#162b83] mb-1.5">
                Batch Assignment
              </div>
              <h3 className="font-montserrat font-extrabold text-lg sm:text-xl text-[#3d3234]">
                Assign Plan to Multiple Rooms
              </h3>
              <p className="font-lato text-xs text-[#626262] mt-0.5">
                Pick one rental plan and apply it to multiple rooms in{" "}
                <strong>{selectedBoarding.name}</strong> at once.
              </p>
            </div>

            {bulkError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bulkError}</span>
              </div>
            )}

            <form
              onSubmit={handleBulkAssignSubmit}
              className="overflow-y-auto flex-1 space-y-4 pr-1"
            >
              <div>
                <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                  Rental Plan
                </label>
                <select
                  required
                  value={bulkPlanId}
                  onChange={(e) => setBulkPlanId(e.target.value)}
                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                >
                  <option value="">Select Rental Plan</option>
                  {plans.map((p) => (
                    <option key={p.plan_id} value={p.plan_id}>
                      {p.plan_name} ({p.duration_type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1.5">
                  Pricing Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkPricingMode("shared")}
                    className={`py-2 px-3 rounded-lg border text-xs font-montserrat font-bold transition-colors ${
                      bulkPricingMode === "shared"
                        ? "bg-[#162b83] text-white border-[#162b83]"
                        : "bg-[#f8f9fc] text-[#393a47] border-[#e5e8ef]"
                    }`}
                  >
                    Same Price for All
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkPricingMode("individual")}
                    className={`py-2 px-3 rounded-lg border text-xs font-montserrat font-bold transition-colors ${
                      bulkPricingMode === "individual"
                        ? "bg-[#162b83] text-white border-[#162b83]"
                        : "bg-[#f8f9fc] text-[#393a47] border-[#e5e8ef]"
                    }`}
                  >
                    Custom Price Per Room
                  </button>
                </div>
              </div>

              {bulkPricingMode === "shared" && (
                <div>
                  <label className="block text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                    Price (LKR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="e.g. 25000"
                    value={bulkSharedPrice}
                    onChange={(e) => setBulkSharedPrice(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#393a47]">
                    Select Rooms ({bulkSelectedRoomIds.length}/{rooms.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setBulkSelectedRoomIds(
                        bulkSelectedRoomIds.length === rooms.length
                          ? []
                          : rooms.map((r) => r.room_id)
                      )
                    }
                    className="text-[11px] font-montserrat font-bold text-[#162b83] hover:underline"
                  >
                    {bulkSelectedRoomIds.length === rooms.length
                      ? "Clear All"
                      : "Select All"}
                  </button>
                </div>

                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {rooms.map((r) => {
                    const checked = bulkSelectedRoomIds.includes(r.room_id);
                    return (
                      <div
                        key={r.room_id}
                        className="p-3 rounded-xl border border-[#e5e8ef] bg-[#f8f9fc] flex items-center justify-between gap-3"
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setBulkSelectedRoomIds((prev) => [
                                  ...prev,
                                  r.room_id,
                                ]);
                              } else {
                                setBulkSelectedRoomIds((prev) =>
                                  prev.filter((id) => id !== r.room_id)
                                );
                              }
                            }}
                            className="rounded border-gray-300 text-[#162b83]"
                          />
                          <span className="text-xs font-montserrat font-bold text-[#3d3234] truncate">
                            {r.room_number} • {r.room_type}
                          </span>
                        </label>

                        {bulkPricingMode === "individual" && checked && (
                          <input
                            type="number"
                            min={1}
                            required
                            placeholder="Rs."
                            value={bulkIndividualPrices[r.room_id] || ""}
                            onChange={(e) =>
                              setBulkIndividualPrices((prev) => ({
                                ...prev,
                                [r.room_id]: e.target.value,
                              }))
                            }
                            className="w-28 bg-white border border-[#e5e8ef] rounded-lg px-2.5 py-1 text-xs font-lato"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e5e8ef]">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(false)}
                  className="px-4 py-2 text-xs font-montserrat font-bold text-[#626262]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bulkSaving}
                  className="btn-mountain-primary px-5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {bulkSaving && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  {bulkSaving ? "Assigning..." : "Assign to Selected Rooms"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-700",
    approved: "bg-emerald-50 text-emerald-700",
    available: "bg-emerald-50 text-emerald-700",
    paid: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    occupied: "bg-amber-50 text-amber-700",
    unpaid: "bg-amber-50 text-amber-700",
    hidden: "bg-red-50 text-red-700",
    maintenance: "bg-red-50 text-red-700",
    inactive: "bg-gray-100 text-gray-600",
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
