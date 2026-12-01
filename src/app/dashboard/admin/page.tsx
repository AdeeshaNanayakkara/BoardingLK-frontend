"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  Building2,
  Receipt,
  LayoutGrid,
  Tags,
  CheckCircle2,
  Ban,
  Plus,
  Search,
  RefreshCw,
  AlertCircle,
  Loader2,
  Pencil,
  KeyRound,
  Trash2,
  Clock,
  X,
  Star,
} from "lucide-react";
import DashboardShell, {
  type DashboardNavItem,
} from "@/components/dashboard/DashboardShell";
import { adminApi, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type {
  AuthUser,
  CustomerProfile,
  Gender,
  LandlordProfile,
  UserRole,
  UserStatus,
} from "@/types/auth";
import type {
  BoardingHouseRecord,
  CategoryRecord,
  InvoiceRecord,
  RentalPlanRecord,
  WebReviewRecord,
} from "@/types/dashboard";

type UserDirectoryMode = "all" | "customers" | "landlords";

export default function AdminDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Stats
  const [serverStats, setServerStats] = useState<Record<string, unknown> | null>(
    null
  );

  // Users state
  const [directoryMode, setDirectoryMode] = useState<UserDirectoryMode>("all");
  const [usersList, setUsersList] = useState<AuthUser[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"" | UserRole>("");
  const [userStatusFilter, setUserStatusFilter] = useState<"" | UserStatus>("");

  // Boarding Houses state
  const [boardings, setBoardings] = useState<BoardingHouseRecord[]>([]);
  const [boardingFilter, setBoardingFilter] = useState<
    "pending" | "active" | "inactive" | "all"
  >("pending");
  const [boardingCityFilter, setBoardingCityFilter] = useState("");
  const [boardingSearch, setBoardingSearch] = useState("");

  // Invoices, Catalog & Web Reviews state
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [plans, setPlans] = useState<RentalPlanRecord[]>([]);
  const [webReviews, setWebReviews] = useState<WebReviewRecord[]>([]);
  const [webReviewFilter, setWebReviewFilter] = useState<
    "pending" | "approved" | "hidden" | "all"
  >("all");
  const [pendingWebReviewsCount, setPendingWebReviewsCount] = useState(0);

  // Create user form
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("customer");
  const [newFullName, setNewFullName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newNic, setNewNic] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);

  // Edit user modal
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [editEmail, setEditEmail] = useState("");
  const [editStatus, setEditStatus] = useState<UserStatus>("active");
  const [editFullName, setEditFullName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editNic, setEditNic] = useState("");
  const [editGender, setEditGender] = useState<"" | Gender>("");
  const [editAddress, setEditAddress] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingUserEdit, setSavingUserEdit] = useState(false);

  // Reset password modal
  const [resetPwdUser, setResetPwdUser] = useState<AuthUser | null>(null);
  const [resetNewPwd, setResetNewPwd] = useState("");
  const [resettingPwd, setResettingPwd] = useState(false);

  // Category CRUD state
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<CategoryRecord | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catStatus, setCatStatus] = useState<"active" | "inactive">("active");
  const [savingCat, setSavingCat] = useState(false);

  // Plan CRUD state
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState<RentalPlanRecord | null>(null);
  const [planCatId, setPlanCatId] = useState("");
  const [planName, setPlanName] = useState("");
  const [planDurationType, setPlanDurationType] = useState<
    "daily" | "weekly" | "monthly"
  >("monthly");
  const [planDurationValue, setPlanDurationValue] = useState(1);
  const [planDesc, setPlanDesc] = useState("");
  const [planStatus, setPlanStatus] = useState<"active" | "inactive">("active");
  const [savingPlan, setSavingPlan] = useState(false);

  const fetchUsersForMode = useCallback(async () => {
    const common = {
      limit: 50,
      search: userSearch.trim() || undefined,
      status: userStatusFilter,
    };
    if (directoryMode === "customers") {
      const res = await adminApi.listCustomers(common);
      return res.data.customers || res.data.users || [];
    }
    if (directoryMode === "landlords") {
      const res = await adminApi.listLandlords(common);
      return res.data.landlords || res.data.users || [];
    }
    const res = await adminApi.listUsers({
      ...common,
      role: userRoleFilter,
    });
    return res.data.users || [];
  }, [directoryMode, userSearch, userRoleFilter, userStatusFilter]);

  const loadDashboardData = useCallback(async () => {
    try {
      const [
        usersData,
        bRes,
        iRes,
        cRes,
        pRes,
        statsRes,
        wrRes,
        wrPendingRes,
      ] = await Promise.all([
        fetchUsersForMode(),
        adminApi.listPendingBoardings(boardingFilter, {
          city: boardingCityFilter.trim() || undefined,
          search: boardingSearch.trim() || undefined,
        }),
        adminApi.listAllInvoices(),
        adminApi.listCategories("all"),
        adminApi.listPlans("all"),
        adminApi.getStats().catch(() => null),
        adminApi.listWebReviews(webReviewFilter).catch(() => null),
        webReviewFilter === "all" || webReviewFilter === "pending"
          ? Promise.resolve(null)
          : adminApi.listWebReviews("pending").catch(() => null),
      ]);
      setUsersList(usersData);
      setBoardings(bRes.data.boarding_houses || []);
      setInvoices(iRes.data.invoices || []);
      setCategories(cRes.data.categories || []);
      setPlans(pRes.data.plans || []);
      setServerStats(statsRes?.data || null);
      const nextReviews = wrRes?.data.reviews || [];
      setWebReviews(nextReviews);
      if (webReviewFilter === "all") {
        setPendingWebReviewsCount(
          nextReviews.filter((r) => r.status === "pending").length
        );
      } else if (webReviewFilter === "pending") {
        setPendingWebReviewsCount(
          wrRes?.data.pagination?.total ?? nextReviews.length
        );
      } else if (wrPendingRes) {
        setPendingWebReviewsCount(
          wrPendingRes.data.pagination?.total ??
            (wrPendingRes.data.reviews?.length || 0)
        );
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load admin data."
      );
    } finally {
      setLoading(false);
    }
  }, [
    fetchUsersForMode,
    boardingFilter,
    boardingCityFilter,
    boardingSearch,
    webReviewFilter,
  ]);

  useEffect(() => {
    if (authLoading || user?.role !== "admin") return;
    let active = true;
    (async () => {
      try {
        const [
          usersData,
          bRes,
          iRes,
          cRes,
          pRes,
          statsRes,
          wrRes,
          wrPendingRes,
        ] = await Promise.all([
          fetchUsersForMode(),
          adminApi.listPendingBoardings(boardingFilter, {
            city: boardingCityFilter.trim() || undefined,
            search: boardingSearch.trim() || undefined,
          }),
          adminApi.listAllInvoices(),
          adminApi.listCategories("all"),
          adminApi.listPlans("all"),
          adminApi.getStats().catch(() => null),
          adminApi.listWebReviews(webReviewFilter).catch(() => null),
          webReviewFilter === "all" || webReviewFilter === "pending"
            ? Promise.resolve(null)
            : adminApi.listWebReviews("pending").catch(() => null),
        ]);
        if (!active) return;
        setUsersList(usersData);
        setBoardings(bRes.data.boarding_houses || []);
        setInvoices(iRes.data.invoices || []);
        setCategories(cRes.data.categories || []);
        setPlans(pRes.data.plans || []);
        setServerStats(statsRes?.data || null);
        const nextReviews = wrRes?.data.reviews || [];
        setWebReviews(nextReviews);
        if (webReviewFilter === "all") {
          setPendingWebReviewsCount(
            nextReviews.filter((r) => r.status === "pending").length
          );
        } else if (webReviewFilter === "pending") {
          setPendingWebReviewsCount(
            wrRes?.data.pagination?.total ?? nextReviews.length
          );
        } else if (wrPendingRes) {
          setPendingWebReviewsCount(
            wrPendingRes.data.pagination?.total ??
              (wrPendingRes.data.reviews?.length || 0)
          );
        }
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : "Failed to load admin data."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [
    authLoading,
    user?.role,
    fetchUsersForMode,
    boardingFilter,
    boardingCityFilter,
    boardingSearch,
    webReviewFilter,
  ]);

  // --- USER HANDLERS ---
  const handleUserStatus = async (userId: number, status: UserStatus) => {
    setActionMsg(null);
    setError(null);
    try {
      await adminApi.updateUserStatus(userId, status);
      setActionMsg(`User #${userId} status updated to ${status}.`);
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update user status."
      );
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.createUser({
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
        full_name: newFullName.trim(),
        phone: newPhone.trim(),
        nic: newNic.trim(),
      });
      setShowCreateUser(false);
      setNewEmail("");
      setNewPassword("");
      setNewFullName("");
      setNewPhone("");
      setNewNic("");
      setActionMsg("User created successfully.");
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to create user."
      );
    } finally {
      setCreatingUser(false);
    }
  };

  const openEditUserModal = async (target: AuthUser) => {
    setError(null);
    setActionMsg(null);
    try {
      const res = await adminApi.getUserById(target.user_id);
      const u = res.data.user || target;
      setEditingUser(u);
      setEditEmail(u.email || "");
      setEditStatus(u.status);
      setEditFullName(u.profile?.full_name || "");
      setEditPhone(u.profile?.phone || "");
      setEditNic(u.profile?.nic || "");
      if (u.role === "customer") {
        const cust = u.profile as CustomerProfile | null;
        setEditGender((cust?.gender as Gender) || "");
        setEditAddress(cust?.address || "");
        setEditDescription("");
      } else if (u.role === "landlord") {
        const ll = u.profile as LandlordProfile | null;
        setEditDescription(ll?.description || "");
        setEditGender("");
        setEditAddress("");
      } else {
        setEditGender("");
        setEditAddress("");
        setEditDescription("");
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load user details."
      );
    }
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUserEdit(true);
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.updateUser(editingUser.user_id, {
        email: editEmail.trim(),
        status: editStatus,
        ...(editingUser.role !== "admin"
          ? {
              full_name: editFullName.trim(),
              phone: editPhone.trim(),
              nic: editNic.trim(),
            }
          : {}),
        ...(editingUser.role === "customer"
          ? {
              ...(editGender ? { gender: editGender } : {}),
              address: editAddress.trim(),
            }
          : {}),
        ...(editingUser.role === "landlord"
          ? { description: editDescription.trim() }
          : {}),
      });
      setActionMsg(`User #${editingUser.user_id} updated.`);
      setEditingUser(null);
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update user."
      );
    } finally {
      setSavingUserEdit(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwdUser) return;
    setResettingPwd(true);
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.resetUserPassword(resetPwdUser.user_id, resetNewPwd);
      setActionMsg(`Password reset for ${resetPwdUser.email}.`);
      setResetPwdUser(null);
      setResetNewPwd("");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to reset password."
      );
    } finally {
      setResettingPwd(false);
    }
  };

  const handleDeleteUser = async (userId: number, soft: boolean) => {
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.deleteUser(userId, soft);
      setActionMsg(
        soft
          ? `User #${userId} deactivated.`
          : `User #${userId} permanently deleted.`
      );
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to delete/deactivate user."
      );
    }
  };

  // --- BOARDING HANDLERS ---
  const handleBoardingStatus = async (
    boardingId: number,
    status: "active" | "inactive" | "pending"
  ) => {
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.updateBoardingStatus(boardingId, status);
      setActionMsg(`Boarding house #${boardingId} marked ${status}.`);
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to update boarding status."
      );
    }
  };

  const handleDeleteBoarding = async (boardingId: number) => {
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.deleteBoarding(boardingId, true);
      setActionMsg(`Boarding house #${boardingId} deactivated.`);
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to deactivate boarding house."
      );
    }
  };

  // --- CATEGORY & PLAN HANDLERS ---
  const openNewCategoryForm = () => {
    setEditingCategory(null);
    setCatName("");
    setCatDesc("");
    setCatStatus("active");
    setShowCategoryForm(true);
  };

  const openEditCategoryForm = (cat: CategoryRecord) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatDesc(cat.description || "");
    setCatStatus(cat.status);
    setShowCategoryForm(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    setError(null);
    setActionMsg(null);
    try {
      if (editingCategory) {
        await adminApi.updateCategory(editingCategory.category_id, {
          name: catName.trim(),
          description: catDesc.trim(),
          status: catStatus,
        });
        setActionMsg(`Category "${catName.trim()}" updated.`);
      } else {
        await adminApi.createCategory({
          name: catName.trim(),
          description: catDesc.trim() || undefined,
          status: catStatus,
        });
        setActionMsg(`Category "${catName.trim()}" created.`);
      }
      setShowCategoryForm(false);
      setEditingCategory(null);
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to save category."
      );
    } finally {
      setSavingCat(false);
    }
  };

  const handleCategoryStatus = async (
    categoryId: number,
    status: "active" | "inactive"
  ) => {
    setError(null);
    setActionMsg(null);
    try {
      if (status === "inactive") {
        await adminApi.deleteCategory(categoryId, true);
      } else {
        await adminApi.updateCategory(categoryId, { status: "active" });
      }
      setActionMsg(
        status === "active"
          ? `Category #${categoryId} reactivated.`
          : `Category #${categoryId} deactivated.`
      );
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to update category status."
      );
    }
  };

  const handleDeleteCategory = async (categoryId: number, soft: boolean) => {
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.deleteCategory(categoryId, soft);
      setActionMsg(
        soft
          ? `Category #${categoryId} deactivated.`
          : `Category #${categoryId} deleted.`
      );
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to delete category."
      );
    }
  };

  const openNewPlanForm = () => {
    setEditingPlan(null);
    setPlanCatId(categories[0] ? String(categories[0].category_id) : "");
    setPlanName("");
    setPlanDurationType("monthly");
    setPlanDurationValue(1);
    setPlanDesc("");
    setPlanStatus("active");
    setShowPlanForm(true);
  };

  const openEditPlanForm = (plan: RentalPlanRecord) => {
    setEditingPlan(plan);
    setPlanCatId(String(plan.category_id));
    setPlanName(plan.plan_name);
    setPlanDurationType(plan.duration_type);
    setPlanDurationValue(plan.duration_value);
    setPlanDesc(plan.description || "");
    setPlanStatus(plan.status);
    setShowPlanForm(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlan(true);
    setError(null);
    setActionMsg(null);
    try {
      if (editingPlan) {
        await adminApi.updatePlan(editingPlan.plan_id, {
          category_id: Number(planCatId),
          plan_name: planName.trim(),
          duration_type: planDurationType,
          duration_value: planDurationValue,
          description: planDesc.trim(),
          status: planStatus,
        });
        setActionMsg(`Plan "${planName.trim()}" updated.`);
      } else {
        await adminApi.createPlan({
          category_id: Number(planCatId),
          plan_name: planName.trim(),
          duration_type: planDurationType,
          duration_value: planDurationValue,
          description: planDesc.trim() || undefined,
          status: planStatus,
        });
        setActionMsg(`Plan "${planName.trim()}" created.`);
      }
      setShowPlanForm(false);
      setEditingPlan(null);
      await loadDashboardData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save plan.");
    } finally {
      setSavingPlan(false);
    }
  };

  const handlePlanStatus = async (
    planId: number,
    status: "active" | "inactive"
  ) => {
    setError(null);
    setActionMsg(null);
    try {
      if (status === "inactive") {
        await adminApi.deletePlan(planId, true);
      } else {
        await adminApi.updatePlan(planId, { status: "active" });
      }
      setActionMsg(
        status === "active"
          ? `Plan #${planId} reactivated.`
          : `Plan #${planId} deactivated.`
      );
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update plan status."
      );
    }
  };

  const handleDeletePlan = async (planId: number, soft: boolean) => {
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.deletePlan(planId, soft);
      setActionMsg(
        soft ? `Plan #${planId} deactivated.` : `Plan #${planId} deleted.`
      );
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to delete plan."
      );
    }
  };

  // --- INVOICE HANDLER ---
  const handleUpdateInvoice = async (
    invoiceId: number,
    data: {
      payment_status?: "paid" | "unpaid" | "refunded";
      payment_method?: "cash" | "card" | "bank_transfer" | "online";
    }
  ) => {
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.updateInvoice(invoiceId, data);
      setActionMsg(`Invoice #${invoiceId} updated.`);
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update invoice."
      );
    }
  };

  // --- WEB REVIEWS MODERATION HANDLERS ---
  const handleWebReviewStatus = async (
    webReviewId: number,
    status: "approved" | "pending" | "hidden"
  ) => {
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.updateWebReviewStatus(webReviewId, status);
      setActionMsg(`Website review #${webReviewId} marked ${status}.`);
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to update website review status."
      );
    }
  };

  const handleDeleteWebReview = async (webReviewId: number) => {
    setError(null);
    setActionMsg(null);
    try {
      await adminApi.deleteWebReview(webReviewId);
      setActionMsg(`Website review #${webReviewId} deleted.`);
      await loadDashboardData();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to delete website review."
      );
    }
  };

  const pendingBoardingsCount = boardings.filter(
    (b) => b.status === "pending"
  ).length;

  const navItems: DashboardNavItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutGrid className="w-4 h-4" />,
    },
    {
      id: "users",
      label: "Users Management",
      icon: <Users className="w-4 h-4" />,
      badge: usersList.length,
    },
    {
      id: "boardings",
      label: "Boarding Moderation",
      icon: <Building2 className="w-4 h-4" />,
      badge: pendingBoardingsCount,
    },
    {
      id: "catalog",
      label: "Categories & Plans",
      icon: <Tags className="w-4 h-4" />,
      badge: categories.length,
    },
    {
      id: "invoices",
      label: "Invoices",
      icon: <Receipt className="w-4 h-4" />,
      badge: invoices.length,
    },
    {
      id: "web-reviews",
      label: "Web Reviews",
      icon: <Star className="w-4 h-4" />,
      badge: pendingWebReviewsCount,
    },
  ];

  return (
    <DashboardShell
      requiredRole="admin"
      title="Admin Control Panel"
      subtitle="Full CRUD & moderation across users, boarding houses, categories, plans, invoices, and website reviews."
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
            Loading platform data...
          </span>
        </div>
      ) : (
        <>
          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <StatCard
                  label="Users"
                  value={usersList.length}
                  hint={`View: ${directoryMode}`}
                  icon={<Users className="w-5 h-5" />}
                  onClick={() => setActiveTab("users")}
                />
                <StatCard
                  label="Boarding Houses"
                  value={boardings.length}
                  hint={`Filter: ${boardingFilter}`}
                  icon={<Building2 className="w-5 h-5" />}
                  onClick={() => setActiveTab("boardings")}
                />
                <StatCard
                  label="Categories & Plans"
                  value={plans.length}
                  hint={`${categories.length} categories`}
                  icon={<Tags className="w-5 h-5" />}
                  onClick={() => setActiveTab("catalog")}
                />
                <StatCard
                  label="Invoices"
                  value={invoices.length}
                  hint="Billing records"
                  icon={<Receipt className="w-5 h-5" />}
                  onClick={() => setActiveTab("invoices")}
                />
                <StatCard
                  label="Web Reviews"
                  value={webReviews.length}
                  hint={`${pendingWebReviewsCount} pending`}
                  icon={<Star className="w-5 h-5" />}
                  onClick={() => setActiveTab("web-reviews")}
                />
              </div>

              {serverStats && (
                <div className="bg-white rounded-2xl border border-[#e5e8ef] p-5">
                  <h3 className="font-montserrat font-bold text-xs uppercase tracking-wider text-[#162b83] mb-3">
                    Live Backend Statistics (/api/admin/stats)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {Object.entries(serverStats).map(([k, v]) => (
                      <div
                        key={k}
                        className="p-3 rounded-xl bg-[#f8f9fc] border border-[#e5e8ef]"
                      >
                        <div className="text-[10px] font-montserrat font-bold uppercase text-[#626262]">
                          {k.replace(/_/g, " ")}
                        </div>
                        <div className="font-montserrat font-extrabold text-base text-[#3d3234] mt-0.5">
                          {String(v)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-[#e5e8ef] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                    Quick Actions
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      loadDashboardData();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-montserrat font-bold text-[#162b83] hover:underline"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh All
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("users");
                      setShowCreateUser(true);
                    }}
                    className="p-4 rounded-xl border border-[#e5e8ef] hover:border-[#162b83] hover:bg-[#f0f3ff]/50 text-left transition-all"
                  >
                    <div className="font-montserrat font-bold text-xs text-[#162b83] mb-1">
                      + Create Platform User
                    </div>
                    <p className="text-xs font-lato text-[#626262]">
                      Add a customer, landlord, or admin user.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("boardings")}
                    className="p-4 rounded-xl border border-[#e5e8ef] hover:border-[#162b83] hover:bg-[#f0f3ff]/50 text-left transition-all"
                  >
                    <div className="font-montserrat font-bold text-xs text-[#162b83] mb-1">
                      Moderate Boarding Houses
                    </div>
                    <p className="text-xs font-lato text-[#626262]">
                      Approve, pend, or deactivate properties.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("catalog")}
                    className="p-4 rounded-xl border border-[#e5e8ef] hover:border-[#162b83] hover:bg-[#f0f3ff]/50 text-left transition-all"
                  >
                    <div className="font-montserrat font-bold text-xs text-[#162b83] mb-1">
                      Categories & Rental Plans
                    </div>
                    <p className="text-xs font-lato text-[#626262]">
                      Create and edit room categories & plans.
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* USERS TAB */}
          {activeTab === "users" && (
            <div className="space-y-4">
              {/* Directory Tabs: All / Customers / Landlords */}
              <div className="flex items-center gap-2 flex-wrap">
                {(
                  [
                    { id: "all", label: "All Users (/api/admin/users)" },
                    { id: "customers", label: "Customers (/api/users/customers)" },
                    { id: "landlords", label: "Landlords (/api/users/landlords)" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setDirectoryMode(mode.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-montserrat font-bold border transition-all ${
                      directoryMode === mode.id
                        ? "bg-[#162b83] text-white border-[#162b83]"
                        : "bg-white text-[#4a4c5d] border-[#e5e8ef]"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="bg-white rounded-2xl border border-[#e5e8ef] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-3.5 h-3.5 text-[#818181] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search email, name, NIC, phone..."
                      className="w-full pl-8 pr-3 py-2 bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg text-xs font-lato focus:outline-none focus:border-[#162b83]"
                    />
                  </div>
                  {directoryMode === "all" && (
                    <select
                      value={userRoleFilter}
                      onChange={(e) =>
                        setUserRoleFilter(e.target.value as "" | UserRole)
                      }
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                    >
                      <option value="">All Roles</option>
                      <option value="customer">Customer</option>
                      <option value="landlord">Landlord</option>
                      <option value="admin">Admin</option>
                    </select>
                  )}
                  <select
                    value={userStatusFilter}
                    onChange={(e) =>
                      setUserStatusFilter(e.target.value as "" | UserStatus)
                    }
                    className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato"
                  >
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCreateUser((p) => !p)}
                  className="btn-mountain-primary px-4 py-2 rounded-lg text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New User
                </button>
              </div>

              {showCreateUser && (
                <form
                  onSubmit={handleCreateUser}
                  className="bg-white rounded-2xl border border-[#162b83]/25 p-5 space-y-3"
                >
                  <h3 className="font-montserrat font-bold text-xs uppercase tracking-wider text-[#162b83]">
                    Create New User (POST /api/users)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={newFullName}
                      onChange={(e) => setNewFullName(e.target.value)}
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Password (min 6)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Phone"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="NIC"
                      value={newNic}
                      onChange={(e) => setNewNic(e.target.value)}
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                    />
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as UserRole)}
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                    >
                      <option value="customer">Customer</option>
                      <option value="landlord">Landlord</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateUser(false)}
                      className="px-4 py-2 text-xs font-montserrat font-bold text-[#626262]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingUser}
                      className="btn-mountain-primary px-5 py-2 rounded-lg text-xs"
                    >
                      {creatingUser ? "Creating..." : "Create User"}
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-2xl border border-[#e5e8ef] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f8f9fc] border-b border-[#e5e8ef] font-montserrat uppercase text-[10px] tracking-wider text-[#626262]">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Name & Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f2f7] font-lato">
                    {usersList.map((u) => (
                      <tr key={u.user_id} className="hover:bg-[#f8f9fc]/70">
                        <td className="px-4 py-3 font-montserrat font-bold text-[#162b83]">
                          #{u.user_id}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#393a47]">
                            {u.profile?.full_name || "—"}
                          </div>
                          <div className="text-[#626262]">{u.email}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded bg-[#eef2ff] text-[#162b83] font-montserrat font-bold uppercase text-[10px]">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={u.status} />
                        </td>
                        <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditUserModal(u)}
                            title="Edit user"
                            className="p-1.5 rounded bg-[#f0f3ff] text-[#162b83] hover:bg-[#162b83] hover:text-white inline-flex items-center"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetPwdUser(u);
                              setResetNewPwd("");
                            }}
                            title="Reset password"
                            className="p-1.5 rounded bg-[#f8f9fc] border border-[#e5e8ef] text-[#393a47] hover:border-[#162b83] hover:text-[#162b83] inline-flex items-center"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          {u.status !== "active" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUserStatus(u.user_id, "active")
                              }
                              className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-montserrat font-bold text-[10px] uppercase"
                            >
                              Activate
                            </button>
                          )}
                          {u.status !== "suspended" &&
                            u.user_id !== user?.user_id && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUserStatus(u.user_id, "suspended")
                                }
                                className="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-montserrat font-bold text-[10px] uppercase"
                              >
                                Suspend
                              </button>
                            )}
                          {u.status !== "inactive" &&
                            u.user_id !== user?.user_id && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUserStatus(u.user_id, "inactive")
                                }
                                className="px-2 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 font-montserrat font-bold text-[10px] uppercase"
                              >
                                Deactivate
                              </button>
                            )}
                          {u.user_id !== user?.user_id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.user_id, false)}
                              title="Delete user (permanent)"
                              className="p-1.5 rounded bg-red-50 text-red-600 hover:bg-red-100 inline-flex items-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {usersList.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-[#818181]"
                        >
                          No users matched the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BOARDING MODERATION TAB */}
          {activeTab === "boardings" && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-[#e5e8ef] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {(["pending", "active", "inactive", "all"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setBoardingFilter(st)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-montserrat font-bold uppercase tracking-wider border transition-all ${
                          boardingFilter === st
                            ? "bg-[#162b83] text-white border-[#162b83]"
                            : "bg-white text-[#4a4c5d] border-[#e5e8ef]"
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    placeholder="Filter by city..."
                    value={boardingCityFilter}
                    onChange={(e) => setBoardingCityFilter(e.target.value)}
                    className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Search name/address..."
                    value={boardingSearch}
                    onChange={(e) => setBoardingSearch(e.target.value)}
                    className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {boardings.map((b) => (
                  <div
                    key={b.boarding_id}
                    className="bg-white rounded-2xl border border-[#e5e8ef] p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-montserrat font-bold text-xs text-[#162b83]">
                          #{b.boarding_id} • {b.city}
                        </span>
                        <StatusBadge status={b.status} />
                      </div>
                      <h3 className="font-montserrat font-bold text-base text-[#3d3234] mb-1">
                        {b.name}
                      </h3>
                      <p className="text-xs font-lato text-[#626262] mb-2">
                        {b.address} • {b.contact_no}
                      </p>
                      {b.description && (
                        <p className="text-xs font-lato text-[#818181] line-clamp-2">
                          {b.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#f0f2f7]">
                      {b.status !== "active" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleBoardingStatus(b.boarding_id, "active")
                          }
                          className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-montserrat font-bold flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}
                      {b.status !== "pending" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleBoardingStatus(b.boarding_id, "pending")
                          }
                          className="py-2 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-montserrat font-bold flex items-center justify-center gap-1.5"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Pending
                        </button>
                      )}
                      {b.status !== "inactive" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleBoardingStatus(b.boarding_id, "inactive")
                          }
                          className="py-2 px-3 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-montserrat font-bold flex items-center justify-center gap-1.5"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Deactivate
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteBoarding(b.boarding_id)}
                        title="Soft delete boarding house"
                        className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {boardings.length === 0 && (
                  <div className="col-span-full bg-white rounded-2xl border border-[#e5e8ef] p-8 text-center text-xs text-[#818181]">
                    No boarding houses with status &ldquo;{boardingFilter}
                    &rdquo;.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CATEGORIES & PLANS CRUD TAB */}
          {activeTab === "catalog" && (
            <div className="space-y-6">
              {/* Categories Section */}
              <div className="bg-white rounded-2xl border border-[#e5e8ef] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                    Room Categories ({categories.length})
                  </h2>
                  <button
                    type="button"
                    onClick={openNewCategoryForm}
                    className="btn-mountain-primary px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Category
                  </button>
                </div>

                {showCategoryForm && (
                  <form
                    onSubmit={handleSaveCategory}
                    className="p-4 rounded-xl bg-[#f8f9fc] border border-[#162b83]/25 space-y-3"
                  >
                    <div className="font-montserrat font-bold text-xs uppercase text-[#162b83]">
                      {editingCategory
                        ? `Edit Category #${editingCategory.category_id}`
                        : "Create Category"}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Category Name"
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Description"
                        value={catDesc}
                        onChange={(e) => setCatDesc(e.target.value)}
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      />
                      <select
                        value={catStatus}
                        onChange={(e) =>
                          setCatStatus(e.target.value as "active" | "inactive")
                        }
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCategoryForm(false)}
                        className="px-3 py-1.5 text-xs font-montserrat font-bold text-[#626262]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingCat}
                        className="btn-mountain-primary px-4 py-1.5 rounded-lg text-xs"
                      >
                        {savingCat ? "Saving..." : "Save Category"}
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categories.map((c) => (
                    <div
                      key={c.category_id}
                      className="p-4 rounded-xl border border-[#e5e8ef] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-montserrat font-bold text-sm text-[#3d3234]">
                            {c.name}
                          </span>
                          <StatusBadge status={c.status} />
                        </div>
                        {c.description && (
                          <p className="text-xs font-lato text-[#626262]">
                            {c.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#f0f2f7]">
                        <button
                          type="button"
                          onClick={() => openEditCategoryForm(c)}
                          className="px-2.5 py-1 rounded bg-[#f0f3ff] text-[#162b83] hover:bg-[#162b83] hover:text-white text-xs font-montserrat font-bold transition-colors"
                        >
                          Edit
                        </button>
                        {c.status === "active" ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleCategoryStatus(c.category_id, "inactive")
                            }
                            className="px-2.5 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-montserrat font-bold transition-colors"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleCategoryStatus(c.category_id, "active")
                            }
                            className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-montserrat font-bold transition-colors"
                          >
                            Activate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteCategory(c.category_id, false)
                          }
                          title="Delete category permanently"
                          className="p-1.5 rounded bg-red-50 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rental Plans Section */}
              <div className="bg-white rounded-2xl border border-[#e5e8ef] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                    Rental Plans ({plans.length})
                  </h2>
                  <button
                    type="button"
                    onClick={openNewPlanForm}
                    className="btn-mountain-primary px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Plan
                  </button>
                </div>

                {showPlanForm && (
                  <form
                    onSubmit={handleSavePlan}
                    className="p-4 rounded-xl bg-[#f8f9fc] border border-[#162b83]/25 space-y-3"
                  >
                    <div className="font-montserrat font-bold text-xs uppercase text-[#162b83]">
                      {editingPlan
                        ? `Edit Plan #${editingPlan.plan_id}`
                        : "Create Rental Plan"}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        required
                        value={planCatId}
                        onChange={(e) => setPlanCatId(e.target.value)}
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      >
                        <option value="">Select Category</option>
                        {categories.map((c) => (
                          <option key={c.category_id} value={c.category_id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Plan Name"
                        value={planName}
                        onChange={(e) => setPlanName(e.target.value)}
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      />
                      <select
                        value={planDurationType}
                        onChange={(e) =>
                          setPlanDurationType(
                            e.target.value as "daily" | "weekly" | "monthly"
                          )
                        }
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={planDurationValue}
                        onChange={(e) =>
                          setPlanDurationValue(Number(e.target.value) || 1)
                        }
                        placeholder="Duration Value"
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Description"
                        value={planDesc}
                        onChange={(e) => setPlanDesc(e.target.value)}
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      />
                      <select
                        value={planStatus}
                        onChange={(e) =>
                          setPlanStatus(
                            e.target.value as "active" | "inactive"
                          )
                        }
                        className="bg-white border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPlanForm(false)}
                        className="px-3 py-1.5 text-xs font-montserrat font-bold text-[#626262]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingPlan}
                        className="btn-mountain-primary px-4 py-1.5 rounded-lg text-xs"
                      >
                        {savingPlan ? "Saving..." : "Save Plan"}
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {plans.map((p) => (
                    <div
                      key={p.plan_id}
                      className="p-4 rounded-xl border border-[#e5e8ef] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-montserrat font-bold uppercase text-[#162b83]">
                            {p.category_name || `Category #${p.category_id}`} •{" "}
                            {p.duration_type} ({p.duration_value})
                          </span>
                          <StatusBadge status={p.status} />
                        </div>
                        <div className="font-montserrat font-bold text-sm text-[#393a47]">
                          {p.plan_name}
                        </div>
                        {p.description && (
                          <p className="text-xs font-lato text-[#626262] mt-1">
                            {p.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#f0f2f7]">
                        <button
                          type="button"
                          onClick={() => openEditPlanForm(p)}
                          className="px-2.5 py-1 rounded bg-[#f0f3ff] text-[#162b83] hover:bg-[#162b83] hover:text-white text-xs font-montserrat font-bold transition-colors"
                        >
                          Edit
                        </button>
                        {p.status === "active" ? (
                          <button
                            type="button"
                            onClick={() =>
                              handlePlanStatus(p.plan_id, "inactive")
                            }
                            className="px-2.5 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-montserrat font-bold transition-colors"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handlePlanStatus(p.plan_id, "active")
                            }
                            className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-montserrat font-bold transition-colors"
                          >
                            Activate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeletePlan(p.plan_id, false)}
                          title="Delete plan permanently"
                          className="p-1.5 rounded bg-red-50 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* INVOICES TAB */}
          {activeTab === "invoices" && (
            <div className="bg-white rounded-2xl border border-[#e5e8ef] overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#e5e8ef] font-montserrat font-bold text-xs uppercase tracking-wider text-[#3d3234]">
                Platform Invoices ({invoices.length})
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f8f9fc] border-b border-[#e5e8ef] font-montserrat uppercase text-[10px] tracking-wider text-[#626262]">
                  <tr>
                    <th className="px-4 py-3">Invoice ID</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Amount (LKR)</th>
                    <th className="px-4 py-3">Payment Method</th>
                    <th className="px-4 py-3">Payment Status</th>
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
                      <td className="px-4 py-3">
                        <select
                          value={inv.payment_method}
                          onChange={(e) =>
                            handleUpdateInvoice(inv.invoice_id, {
                              payment_method: e.target.value as
                                | "cash"
                                | "card"
                                | "bank_transfer"
                                | "online",
                            })
                          }
                          className="bg-[#f8f9fc] border border-[#e5e8ef] rounded px-2 py-1 text-xs"
                        >
                          <option value="cash">Cash</option>
                          <option value="card">Card</option>
                          <option value="bank_transfer">Bank Transfer</option>
                          <option value="online">Online</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={inv.payment_status}
                          onChange={(e) =>
                            handleUpdateInvoice(inv.invoice_id, {
                              payment_status: e.target.value as
                                | "paid"
                                | "unpaid"
                                | "refunded",
                            })
                          }
                          className="bg-[#f8f9fc] border border-[#e5e8ef] rounded px-2 py-1 text-xs font-semibold"
                        >
                          <option value="paid">Paid</option>
                          <option value="unpaid">Unpaid</option>
                          <option value="refunded">Refunded</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-[#818181]"
                      >
                        No invoices recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* WEB REVIEWS MODERATION TAB */}
          {activeTab === "web-reviews" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-montserrat font-bold text-sm uppercase tracking-wider text-[#3d3234]">
                  Website Reviews Moderation ({webReviews.length})
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "pending", "approved", "hidden"] as const).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setWebReviewFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-montserrat font-bold uppercase transition-colors ${
                          webReviewFilter === f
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
                {webReviews.map((rev) => (
                  <div
                    key={rev.web_review_id}
                    className="bg-white rounded-2xl border border-[#e5e8ef] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-montserrat font-bold text-sm text-[#3d3234]">
                          {rev.reviewer_name || `User #${rev.user_id}`}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#f0f3ff] text-[#162b83] font-montserrat font-bold uppercase text-[10px]">
                          {rev.reviewer_role}
                        </span>
                        <StatusBadge status={rev.status} />
                      </div>
                      <div className="text-xs font-lato text-amber-500">
                        {"★".repeat(Math.max(1, Math.min(5, rev.rating)))}{" "}
                        <span className="text-[#818181]">
                          ({rev.rating}/5)
                          {rev.reviewer_email ? ` • ${rev.reviewer_email}` : ""}
                          {rev.created_at
                            ? ` • ${rev.created_at.slice(0, 10)}`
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
                          onClick={() =>
                            handleWebReviewStatus(rev.web_review_id, "approved")
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-montserrat font-bold uppercase hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {rev.status !== "pending" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleWebReviewStatus(rev.web_review_id, "pending")
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-montserrat font-bold uppercase hover:bg-amber-100"
                        >
                          <Clock className="w-3.5 h-3.5" /> Pending
                        </button>
                      )}
                      {rev.status !== "hidden" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleWebReviewStatus(rev.web_review_id, "hidden")
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-[11px] font-montserrat font-bold uppercase hover:bg-gray-200"
                        >
                          <Ban className="w-3.5 h-3.5" /> Hide
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteWebReview(rev.web_review_id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-[11px] font-montserrat font-bold uppercase hover:bg-red-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
                {webReviews.length === 0 && (
                  <div className="bg-white rounded-2xl border border-[#e5e8ef] p-10 text-center text-xs font-lato text-[#818181]">
                    No website reviews found in this filter.
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* EDIT USER MODAL */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#e5e8ef] relative">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-montserrat font-bold text-base text-[#3d3234] mb-4">
              Edit User #{editingUser.user_id} ({editingUser.role})
            </h3>
            <form onSubmit={handleSaveUserEdit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-montserrat font-bold uppercase text-[#626262] mb-1">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as UserStatus)
                    }
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
              {editingUser.role !== "admin" && (
                <>
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="tel"
                      required
                      placeholder="Phone"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="NIC"
                      value={editNic}
                      onChange={(e) => setEditNic(e.target.value)}
                      className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                </>
              )}
              {editingUser.role === "customer" && (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={editGender}
                    onChange={(e) =>
                      setEditGender(e.target.value as "" | Gender)
                    }
                    className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="">Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Address"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              )}
              {editingUser.role === "landlord" && (
                <textarea
                  rows={2}
                  placeholder="Landlord Description"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
                />
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-xs font-montserrat font-bold text-[#626262]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUserEdit}
                  className="btn-mountain-primary px-5 py-2 rounded-lg text-xs"
                >
                  {savingUserEdit ? "Saving..." : "Save User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET USER PASSWORD MODAL */}
      {resetPwdUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#e5e8ef] relative">
            <button
              type="button"
              onClick={() => setResetPwdUser(null)}
              className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-montserrat font-bold text-base text-[#3d3234] mb-1">
              Reset Password
            </h3>
            <p className="text-xs font-lato text-[#626262] mb-4">
              Set a new password for <strong>{resetPwdUser.email}</strong>
            </p>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <input
                type="password"
                required
                minLength={6}
                placeholder="New password (min 6 chars)"
                value={resetNewPwd}
                onChange={(e) => setResetNewPwd(e.target.value)}
                className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetPwdUser(null)}
                  className="px-4 py-2 text-xs font-montserrat font-bold text-[#626262]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resettingPwd}
                  className="btn-mountain-primary px-5 py-2 rounded-lg text-xs"
                >
                  {resettingPwd ? "Updating..." : "Reset Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  onClick,
}: {
  label: string;
  value: number;
  hint: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-white rounded-2xl border border-[#e5e8ef] p-5 text-left hover:border-[#162b83] hover:shadow-sm transition-all"
    >
      <div className="flex items-center justify-between text-[#162b83] mb-3">
        <span className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-[#626262]">
          {label}
        </span>
        <span className="p-2 rounded-lg bg-[#eef2ff]">{icon}</span>
      </div>
      <div className="font-montserrat font-extrabold text-2xl text-[#3d3234]">
        {value}
      </div>
      <div className="text-[11px] font-lato text-[#818181] mt-1">{hint}</div>
    </button>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-700",
    approved: "bg-emerald-50 text-emerald-700",
    paid: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    unpaid: "bg-amber-50 text-amber-700",
    suspended: "bg-red-50 text-red-700",
    inactive: "bg-gray-100 text-gray-600",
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
