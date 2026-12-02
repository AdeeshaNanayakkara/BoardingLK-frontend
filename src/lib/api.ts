import type {
  ApiSuccessResponse,
  AuthSuccessData,
  AuthUser,
  ChangePasswordRequest,
  DeactivateAccountRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserRole,
  UserStatus,
} from "@/types/auth";
import type {
  BoardingHouseRecord,
  CategoryRecord,
  InvoiceRecord,
  PaginationMeta,
  RentalPlanRecord,
  ReviewRecord,
  RoomImageRecord,
  RoomRecord,
  RoomRentalPlanRecord,
  WebReviewRecord,
} from "@/types/dashboard";
import type {
  BoardingReviewSummary,
  BookingGender,
  BookingRecord,
  CreateBookingPayload,
  ListingDetailResponse,
  ListingsListResponse,
  ListingsQueryParams,
  PaymentMethod,
  PublicReviewItem,
  RoomAvailabilityResponse,
} from "@/types/listings";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:4000";

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export const AUTH_TOKEN_KEY = "boardinglk_token";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  token?: string | null;
}

/**
 * Shared fetch helper for the BoardingLK REST API.
 * Attaches Bearer JWT when provided and normalizes error messages.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, headers, token, ...rest } = options;

  const requestHeaders = new Headers(headers);
  const authToken = token !== undefined ? token : getStoredToken();

  if (authToken) {
    requestHeaders.set("Authorization", `Bearer ${authToken}`);
  }

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData) {
      serializedBody = body;
    } else {
      requestHeaders.set("Content-Type", "application/json");
      serializedBody = JSON.stringify(body);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: requestHeaders,
      body: serializedBody,
    });
  } catch {
    throw new ApiError(
      `Unable to reach the server at ${API_BASE_URL}. Please ensure the backend is running.`,
      0
    );
  }

  let payload: unknown = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  const parsed = payload as
    | { success?: boolean; error?: string; message?: string }
    | null;

  if (!response.ok || parsed?.success === false) {
    const errorMessage =
      parsed?.error ||
      parsed?.message ||
      `Request failed with status ${response.status}`;
    throw new ApiError(errorMessage, response.status);
  }

  return payload as T;
}

export const authApi = {
  register(data: RegisterRequest) {
    return apiRequest<ApiSuccessResponse<AuthSuccessData>>("/api/auth/register", {
      method: "POST",
      body: data,
      token: null,
    });
  },

  login(data: LoginRequest) {
    return apiRequest<ApiSuccessResponse<AuthSuccessData>>("/api/auth/login", {
      method: "POST",
      body: data,
      token: null,
    });
  },

  me(token?: string | null) {
    return apiRequest<ApiSuccessResponse<{ user: AuthUser }>>("/api/auth/me", {
      method: "GET",
      token,
    });
  },

  logout(token?: string | null) {
    return apiRequest<{ success: boolean; message?: string }>("/api/auth/logout", {
      method: "POST",
      token,
    });
  },
};

export const userApi = {
  getMe() {
    return apiRequest<ApiSuccessResponse<{ user: AuthUser }>>("/api/users/me", {
      method: "GET",
    });
  },

  updateMe(data: UpdateProfileRequest) {
    return apiRequest<ApiSuccessResponse<{ user: AuthUser }>>("/api/users/me", {
      method: "PATCH",
      body: data,
    });
  },

  changePassword(data: ChangePasswordRequest) {
    return apiRequest<{ success: boolean; message?: string }>(
      "/api/users/me/password",
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  deactivateMe(data: DeactivateAccountRequest) {
    return apiRequest<{ success: boolean; message?: string }>("/api/users/me", {
      method: "DELETE",
      body: data,
    });
  },
};

export const adminApi = {
  getStats() {
    return apiRequest<ApiSuccessResponse<Record<string, unknown>>>(
      "/api/admin/stats"
    );
  },

  listUsers(params?: {
    page?: number;
    limit?: number;
    role?: UserRole | "";
    status?: UserStatus | "";
    search?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.role) qs.set("role", params.role);
    if (params?.status) qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<
      ApiSuccessResponse<{ users: AuthUser[]; pagination?: PaginationMeta }>
    >(`/api/admin/users${query}`);
  },

  listCustomers(params?: {
    page?: number;
    limit?: number;
    status?: UserStatus | "";
    search?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.status) qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<
      ApiSuccessResponse<{
        customers?: AuthUser[];
        users?: AuthUser[];
        pagination?: PaginationMeta;
      }>
    >(`/api/users/customers${query}`);
  },

  listLandlords(params?: {
    page?: number;
    limit?: number;
    status?: UserStatus | "";
    search?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.status) qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<
      ApiSuccessResponse<{
        landlords?: AuthUser[];
        users?: AuthUser[];
        pagination?: PaginationMeta;
      }>
    >(`/api/users/landlords${query}`);
  },

  getUserById(userId: number) {
    return apiRequest<ApiSuccessResponse<{ user: AuthUser }>>(
      `/api/users/${userId}`
    );
  },

  createUser(
    data: Omit<RegisterRequest, "role"> & { role: UserRole }
  ) {
    return apiRequest<ApiSuccessResponse<{ user: AuthUser }>>("/api/users", {
      method: "POST",
      body: data,
    });
  },

  updateUser(
    userId: number,
    data: UpdateProfileRequest & { status?: UserStatus; password?: string }
  ) {
    return apiRequest<ApiSuccessResponse<{ user: AuthUser }>>(
      `/api/users/${userId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  deleteUser(userId: number, soft = false) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/users/${userId}${soft ? "?soft=true" : ""}`,
      { method: "DELETE" }
    );
  },

  resetUserPassword(userId: number, new_password: string) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/users/${userId}/password`,
      {
        method: "PATCH",
        body: { new_password },
      }
    );
  },

  updateUserStatus(userId: number, status: UserStatus) {
    return apiRequest<ApiSuccessResponse<{ user: AuthUser }>>(
      `/api/admin/users/${userId}/status`,
      {
        method: "PATCH",
        body: { status },
      }
    );
  },

  listPendingBoardings(
    status: "pending" | "active" | "inactive" | "all" = "pending",
    params?: { city?: string; search?: string }
  ) {
    const qs = new URLSearchParams({ status, limit: "50" });
    if (params?.city) qs.set("city", params.city);
    if (params?.search) qs.set("search", params.search);
    return apiRequest<
      ApiSuccessResponse<{
        boarding_houses: BoardingHouseRecord[];
        pagination?: PaginationMeta;
      }>
    >(`/api/admin/boarding-houses/pending?${qs.toString()}`);
  },

  updateBoardingStatus(
    boardingId: number,
    status: "active" | "inactive" | "pending"
  ) {
    return apiRequest<ApiSuccessResponse<{ boarding_house: BoardingHouseRecord }>>(
      `/api/admin/boarding-houses/${boardingId}/status`,
      {
        method: "PATCH",
        body: { status },
      }
    );
  },

  deleteBoarding(boardingId: number, soft = true) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/boarding-houses/${boardingId}${soft ? "?soft=true" : ""}`,
      { method: "DELETE" }
    );
  },

  listAllInvoices() {
    return apiRequest<
      ApiSuccessResponse<{
        invoices: InvoiceRecord[];
        pagination?: PaginationMeta;
      }>
    >("/api/invoices?limit=50");
  },

  updateInvoice(
    invoiceId: number,
    data: {
      payment_status?: "paid" | "unpaid" | "refunded";
      payment_method?: "cash" | "card" | "bank_transfer" | "online";
    }
  ) {
    return apiRequest<ApiSuccessResponse<{ invoice: InvoiceRecord }>>(
      `/api/invoices/${invoiceId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  listCategories(status: "active" | "inactive" | "all" = "all") {
    return apiRequest<ApiSuccessResponse<{ categories: CategoryRecord[] }>>(
      `/api/categories?status=${status}&limit=50`
    );
  },

  createCategory(data: {
    name: string;
    description?: string;
    status?: "active" | "inactive";
  }) {
    return apiRequest<ApiSuccessResponse<{ category: CategoryRecord }>>(
      "/api/categories",
      {
        method: "POST",
        body: data,
      }
    );
  },

  updateCategory(
    categoryId: number,
    data: {
      name?: string;
      description?: string;
      status?: "active" | "inactive";
    }
  ) {
    return apiRequest<ApiSuccessResponse<{ category: CategoryRecord }>>(
      `/api/categories/${categoryId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  deleteCategory(categoryId: number, soft = false) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/categories/${categoryId}${soft ? "?soft=true" : ""}`,
      { method: "DELETE" }
    );
  },

  listPlans(status: "active" | "inactive" | "all" = "all") {
    return apiRequest<ApiSuccessResponse<{ plans: RentalPlanRecord[] }>>(
      `/api/plans?status=${status}&limit=50`
    );
  },

  createPlan(data: {
    category_id: number;
    plan_name: string;
    duration_type: "daily" | "weekly" | "monthly";
    duration_value?: number;
    description?: string;
    status?: "active" | "inactive";
  }) {
    return apiRequest<ApiSuccessResponse<{ plan: RentalPlanRecord }>>(
      "/api/plans",
      {
        method: "POST",
        body: data,
      }
    );
  },

  updatePlan(
    planId: number,
    data: {
      category_id?: number;
      plan_name?: string;
      duration_type?: "daily" | "weekly" | "monthly";
      duration_value?: number;
      description?: string;
      status?: "active" | "inactive";
    }
  ) {
    return apiRequest<ApiSuccessResponse<{ plan: RentalPlanRecord }>>(
      `/api/plans/${planId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  deletePlan(planId: number, soft = false) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/plans/${planId}${soft ? "?soft=true" : ""}`,
      { method: "DELETE" }
    );
  },

  listWebReviews(
    status: "pending" | "approved" | "hidden" | "all" = "all"
  ) {
    return apiRequest<
      ApiSuccessResponse<{
        reviews: WebReviewRecord[];
        summary?: Record<string, unknown>;
        pagination?: PaginationMeta;
      }>
    >(`/api/admin/web-reviews?status=${status}&limit=50`);
  },

  updateWebReviewStatus(
    webReviewId: number,
    status: "approved" | "pending" | "hidden"
  ) {
    return apiRequest<ApiSuccessResponse<{ review: WebReviewRecord }>>(
      `/api/admin/web-reviews/${webReviewId}/status`,
      {
        method: "PATCH",
        body: { status },
      }
    );
  },

  deleteWebReview(webReviewId: number) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/web-reviews/${webReviewId}`,
      { method: "DELETE" }
    );
  },
};

export const boardingApi = {
  listMine() {
    return apiRequest<
      ApiSuccessResponse<{
        boarding_houses: BoardingHouseRecord[];
        pagination?: PaginationMeta;
      }>
    >("/api/boarding-houses?mine=true&status=all&limit=50");
  },

  create(data: {
    name: string;
    city: string;
    address: string;
    contact_no: string;
    description?: string;
  }) {
    return apiRequest<ApiSuccessResponse<{ boarding_house: BoardingHouseRecord }>>(
      "/api/boarding-houses",
      {
        method: "POST",
        body: data,
      }
    );
  },

  update(
    boardingId: number,
    data: {
      name?: string;
      city?: string;
      address?: string;
      contact_no?: string;
      description?: string;
    }
  ) {
    return apiRequest<ApiSuccessResponse<{ boarding_house: BoardingHouseRecord }>>(
      `/api/boarding-houses/${boardingId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  remove(boardingId: number, soft = true) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/boarding-houses/${boardingId}${soft ? "?soft=true" : ""}`,
      { method: "DELETE" }
    );
  },

  listRooms(boardingId: number) {
    return apiRequest<
      ApiSuccessResponse<{
        rooms: RoomRecord[];
        pagination?: PaginationMeta;
      }>
    >(`/api/boarding-houses/${boardingId}/rooms?limit=50`);
  },

  getRoom(roomId: number) {
    return apiRequest<ApiSuccessResponse<{ room: RoomRecord }>>(
      `/api/rooms/${roomId}`
    );
  },

  createRoom(
    boardingId: number,
    data: {
      room_number: string;
      room_type: string;
      capacity?: number;
      description?: string;
      image_ids?: number[];
    }
  ) {
    return apiRequest<ApiSuccessResponse<{ room: RoomRecord }>>(
      `/api/boarding-houses/${boardingId}/rooms`,
      {
        method: "POST",
        body: data,
      }
    );
  },

  uploadRoomImages(files: File[], roomId?: number) {
    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));
    if (roomId !== undefined) {
      formData.append("room_id", String(roomId));
    }
    return apiRequest<
      ApiSuccessResponse<{
        image_ids: number[];
        images: RoomImageRecord[];
      }>
    >("/api/upload/rooms", {
      method: "POST",
      body: formData,
    });
  },

  deleteUploadedImage(imageId: number) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/upload/rooms/${imageId}`,
      { method: "DELETE" }
    );
  },

  deleteRoomImage(roomId: number, imageId: number) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/rooms/${roomId}/images/${imageId}`,
      { method: "DELETE" }
    );
  },

  updateRoom(
    roomId: number,
    data: {
      room_number?: string;
      room_type?: string;
      capacity?: number;
      description?: string;
      status?: "available" | "occupied" | "maintenance";
    }
  ) {
    return apiRequest<ApiSuccessResponse<{ room: RoomRecord }>>(
      `/api/rooms/${roomId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  listRoomPlans(roomId: number) {
    return apiRequest<
      ApiSuccessResponse<{
        room_rental_plans?: RoomRentalPlanRecord[];
        plans?: RoomRentalPlanRecord[];
      }>
    >(`/api/rooms/${roomId}/plans?status=all`);
  },

  assignRoomPlan(
    roomId: number,
    data:
      | { plan_id: number; price: number; status?: "active" | "inactive" }
      | { plans: Array<{ plan_id: number; price: number }> }
  ) {
    return apiRequest<ApiSuccessResponse<unknown>>(
      `/api/rooms/${roomId}/plans`,
      {
        method: "POST",
        body: data,
      }
    );
  },

  updateRoomPlan(
    roomId: number,
    roomRentalPlanId: number,
    data: {
      plan_id?: number;
      price?: number;
      status?: "active" | "inactive";
    }
  ) {
    return apiRequest<ApiSuccessResponse<unknown>>(
      `/api/rooms/${roomId}/plans/${roomRentalPlanId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  deleteRoomPlan(roomId: number, roomRentalPlanId: number, soft = false) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/rooms/${roomId}/plans/${roomRentalPlanId}${soft ? "?soft=true" : ""}`,
      { method: "DELETE" }
    );
  },

  listLandlordInvoices(boardingId?: number) {
    const query = boardingId ? `&boarding_id=${boardingId}` : "";
    return apiRequest<
      ApiSuccessResponse<{
        invoices: InvoiceRecord[];
        pagination?: PaginationMeta;
      }>
    >(`/api/invoices/landlord?limit=50${query}`);
  },

  listReviews(
    boardingId?: number,
    status: "pending" | "approved" | "hidden" | "all" = "all"
  ) {
    const qs = new URLSearchParams({ status, limit: "50" });
    if (boardingId !== undefined) qs.set("boarding_id", String(boardingId));
    return apiRequest<
      ApiSuccessResponse<{
        reviews: ReviewRecord[];
        pagination?: PaginationMeta;
      }>
    >(`/api/landlord/reviews?${qs.toString()}`);
  },

  updateReviewStatus(
    reviewId: number,
    status: "approved" | "pending" | "hidden"
  ) {
    return apiRequest<ApiSuccessResponse<{ review: ReviewRecord }>>(
      `/api/landlord/reviews/${reviewId}/status`,
      {
        method: "PATCH",
        body: { status },
      }
    );
  },
};

export const roomRentalPlanApi = {
  list(params?: {
    room_id?: number;
    plan_id?: number;
    boarding_id?: number;
    status?: "active" | "inactive" | "all";
    mine?: boolean;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.room_id !== undefined) qs.set("room_id", String(params.room_id));
    if (params?.plan_id !== undefined) qs.set("plan_id", String(params.plan_id));
    if (params?.boarding_id !== undefined) {
      qs.set("boarding_id", String(params.boarding_id));
    }
    if (params?.status) qs.set("status", params.status);
    if (params?.mine) qs.set("mine", "true");
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<
      ApiSuccessResponse<{
        room_rental_plans: RoomRentalPlanRecord[];
        pagination?: PaginationMeta;
      }>
    >(`/api/room-rental-plans${query}`);
  },

  getById(id: number) {
    return apiRequest<
      ApiSuccessResponse<{ room_rental_plan: RoomRentalPlanRecord }>
    >(`/api/room-rental-plans/${id}`);
  },

  create(
    data:
      | {
          room_id: number;
          plan_id: number;
          price: number;
          status?: "active" | "inactive";
        }
      | {
          plan_id: number;
          room_ids: number[];
          price: number;
          status?: "active" | "inactive";
        }
      | {
          plan_id: number;
          rooms: Array<{ room_id: number; price: number }>;
          status?: "active" | "inactive";
        }
  ) {
    return apiRequest<ApiSuccessResponse<unknown>>("/api/room-rental-plans", {
      method: "POST",
      body: data,
    });
  },

  update(
    id: number,
    data: {
      room_id?: number;
      plan_id?: number;
      price?: number;
      status?: "active" | "inactive";
    }
  ) {
    return apiRequest<
      ApiSuccessResponse<{ room_rental_plan: RoomRentalPlanRecord }>
    >(`/api/room-rental-plans/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  remove(id: number, soft = false) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/room-rental-plans/${id}${soft ? "?soft=true" : ""}`,
      { method: "DELETE" }
    );
  },
};

export const listingsApi = {
  list(params?: ListingsQueryParams) {
    const qs = new URLSearchParams();
    if (params?.check_in) qs.set("check_in", params.check_in);
    if (params?.check_out) qs.set("check_out", params.check_out);
    if (params?.category_id !== undefined) {
      qs.set("category_id", String(params.category_id));
    }
    if (params?.plan_id !== undefined) {
      qs.set("plan_id", String(params.plan_id));
    }
    if (params?.duration_type) qs.set("duration_type", params.duration_type);
    if (params?.city) qs.set("city", params.city);
    if (params?.min_price !== undefined) {
      qs.set("min_price", String(params.min_price));
    }
    if (params?.max_price !== undefined) {
      qs.set("max_price", String(params.max_price));
    }
    if (params?.min_capacity !== undefined) {
      qs.set("min_capacity", String(params.min_capacity));
    }
    if (params?.gender) qs.set("gender", params.gender);
    if (params?.min_rating !== undefined) {
      qs.set("min_rating", String(params.min_rating));
    }
    if (params?.search) qs.set("search", params.search);
    if (params?.sort) qs.set("sort", params.sort);
    if (params?.page !== undefined) qs.set("page", String(params.page));
    if (params?.limit !== undefined) qs.set("limit", String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<ApiSuccessResponse<ListingsListResponse>>(
      `/api/listings${query}`,
      { token: null }
    );
  },

  getById(
    boardingId: number,
    params?: {
      check_in?: string;
      check_out?: string;
      category_id?: number;
      plan_id?: number;
      duration_type?: string;
      gender?: BookingGender;
    }
  ) {
    const qs = new URLSearchParams();
    if (params?.check_in) qs.set("check_in", params.check_in);
    if (params?.check_out) qs.set("check_out", params.check_out);
    if (params?.category_id !== undefined) {
      qs.set("category_id", String(params.category_id));
    }
    if (params?.plan_id !== undefined) {
      qs.set("plan_id", String(params.plan_id));
    }
    if (params?.duration_type) qs.set("duration_type", params.duration_type);
    if (params?.gender) qs.set("gender", params.gender);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<ApiSuccessResponse<ListingDetailResponse>>(
      `/api/listings/${boardingId}${query}`,
      { token: null }
    );
  },

  checkAvailability(
    roomId: number,
    check_in: string,
    check_out: string,
    gender?: BookingGender
  ) {
    const qs = new URLSearchParams({ check_in, check_out });
    if (gender) qs.set("gender", gender);
    return apiRequest<ApiSuccessResponse<RoomAvailabilityResponse>>(
      `/api/listings/rooms/${roomId}/availability?${qs.toString()}`,
      { token: null }
    );
  },
};

export const reviewsApi = {
  getByBoarding(boardingId: number, page = 1, limit = 10) {
    return apiRequest<
      ApiSuccessResponse<{
        summary: BoardingReviewSummary;
        reviews: PublicReviewItem[];
        pagination?: PaginationMeta;
      }>
    >(`/api/reviews/boarding/${boardingId}?page=${page}&limit=${limit}`, {
      token: null,
    });
  },
};

export const bookingsApi = {
  create(data: CreateBookingPayload) {
    return apiRequest<
      ApiSuccessResponse<{
        booking: BookingRecord;
        invoice: InvoiceRecord;
      }>
    >("/api/bookings", {
      method: "POST",
      body: data,
    });
  },

  listMine(params?: { status?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<
      ApiSuccessResponse<{
        bookings: BookingRecord[];
        pagination?: PaginationMeta;
      }>
    >(`/api/bookings${query}`);
  },

  cancel(bookingId: number, cancellation_reason?: string) {
    return apiRequest<ApiSuccessResponse<{ booking: BookingRecord }>>(
      `/api/bookings/${bookingId}/cancel`,
      {
        method: "PATCH",
        body: cancellation_reason ? { cancellation_reason } : {},
      }
    );
  },

  payInvoice(invoiceId: number, payment_method: PaymentMethod) {
    return apiRequest<ApiSuccessResponse<{ invoice: InvoiceRecord }>>(
      `/api/invoices/${invoiceId}`,
      {
        method: "PATCH",
        body: {
          payment_status: "paid",
          payment_method,
        },
      }
    );
  },
};

export const catalogApi = {
  listCategories() {
    return apiRequest<ApiSuccessResponse<{ categories: CategoryRecord[] }>>(
      "/api/categories?status=active&limit=50",
      { token: null }
    );
  },

  listPlans() {
    return apiRequest<ApiSuccessResponse<{ plans: RentalPlanRecord[] }>>(
      "/api/plans?status=active&limit=50",
      { token: null }
    );
  },
};

export const customerApi = {
  listMyInvoices() {
    return apiRequest<
      ApiSuccessResponse<{
        invoices: InvoiceRecord[];
        pagination?: PaginationMeta;
      }>
    >("/api/invoices/customer?limit=50");
  },

  listMyReviews() {
    return apiRequest<
      ApiSuccessResponse<{
        reviews: ReviewRecord[];
        pagination?: PaginationMeta;
      }>
    >("/api/reviews/me?limit=50");
  },

  createReview(data: {
    booking_id: number;
    boarding_id?: number;
    rating: number;
    review_text?: string;
  }) {
    return apiRequest<ApiSuccessResponse<{ review: ReviewRecord }>>(
      "/api/reviews",
      {
        method: "POST",
        body: data,
      }
    );
  },

  updateReview(
    reviewId: number,
    data: { rating?: number; review_text?: string }
  ) {
    return apiRequest<ApiSuccessResponse<{ review: ReviewRecord }>>(
      `/api/reviews/${reviewId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  deleteReview(reviewId: number) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/reviews/${reviewId}`,
      { method: "DELETE" }
    );
  },

  listMyBookings() {
    return apiRequest<{
      success?: boolean;
      data?: { bookings?: unknown[] } | unknown[];
      message?: string;
    }>("/api/bookings");
  },
};

export const webReviewApi = {
  listApproved(limit = 20, offset = 0) {
    return apiRequest<
      ApiSuccessResponse<{
        reviews: WebReviewRecord[];
        summary?: {
          total_reviews?: number;
          average_rating?: number | null;
        };
        pagination?: PaginationMeta;
      }>
    >(`/api/web-reviews?status=approved&limit=${limit}&offset=${offset}`, {
      token: null,
    });
  },

  listMy() {
    return apiRequest<
      ApiSuccessResponse<{
        reviews: WebReviewRecord[];
        pagination?: PaginationMeta;
      }>
    >("/api/web-reviews/me?limit=20");
  },

  create(data: { rating: number; review_text?: string }) {
    return apiRequest<ApiSuccessResponse<{ review: WebReviewRecord }>>(
      "/api/web-reviews",
      {
        method: "POST",
        body: data,
      }
    );
  },

  update(
    webReviewId: number,
    data: { rating?: number; review_text?: string }
  ) {
    return apiRequest<ApiSuccessResponse<{ review: WebReviewRecord }>>(
      `/api/web-reviews/${webReviewId}`,
      {
        method: "PATCH",
        body: data,
      }
    );
  },

  remove(webReviewId: number) {
    return apiRequest<{ success: boolean; message?: string }>(
      `/api/web-reviews/${webReviewId}`,
      { method: "DELETE" }
    );
  },
};
