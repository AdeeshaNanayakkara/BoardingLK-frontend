import type { Gender } from "@/types/auth";
import type {
  PaginationMeta,
  RoomImageRecord,
  RoomRentalPlanRecord,
} from "@/types/dashboard";

export type DurationType = "daily" | "weekly" | "monthly";
export type SortOption = "newest" | "price_asc" | "price_desc" | "rating_desc";
export type PaymentMethod = "cash" | "card" | "bank_transfer" | "online";
export type BookingGender = "male" | "female";
export type LockedGender = "male" | "female" | "mixed";

export interface ListingBoardingSummary {
  boarding_id: number;
  name: string;
  description?: string | null;
  address: string;
  city: string;
  contact_no: string;
  status?: "active" | "inactive" | "pending";
  owner_id?: number;
  owner_name?: string;
  owner_phone?: string;
  owner_description?: string | null;
  average_rating: number | string;
  total_reviews: number;
}

export interface ListingRoomItem {
  room_id: number;
  boarding_id?: number;
  room_number: string;
  room_type: string;
  capacity: number;
  is_shared?: boolean;
  max_bookable_slots?: number;
  occupied_slots?: number | null;
  remaining_slots?: number | null;
  locked_gender?: LockedGender | null;
  description?: string | null;
  status: "available" | "occupied" | "maintenance";
  min_price?: number | string | null;
  max_price?: number | string | null;
  image_ids?: number[];
  images: RoomImageRecord[];
  rental_plans: RoomRentalPlanRecord[];
  is_available?: boolean;
  boarding_house: ListingBoardingSummary;
}

export interface ListingsQueryParams {
  check_in?: string;
  check_out?: string;
  category_id?: number;
  plan_id?: number;
  duration_type?: DurationType;
  city?: string;
  min_price?: number;
  max_price?: number;
  min_capacity?: number;
  gender?: BookingGender;
  min_rating?: number;
  search?: string;
  sort?: SortOption;
  page?: number;
  limit?: number;
}

export interface ListingDetailResponse {
  boarding_house: ListingBoardingSummary;
  rooms: Array<
    Omit<ListingRoomItem, "boarding_house"> & {
      is_available?: boolean;
    }
  >;
}

export interface RoomAvailabilityResponse {
  room_id: number;
  room_number: string;
  room_type?: string;
  room_status: string;
  capacity?: number;
  is_shared?: boolean;
  max_bookable_slots?: number;
  occupied_slots?: number | null;
  remaining_slots?: number | null;
  locked_gender?: LockedGender | null;
  requested_gender?: BookingGender | null;
  gender_compatible?: boolean;
  check_in: string;
  check_out: string;
  available: boolean;
  conflicting_bookings: number;
  overlapping_bookings_count?: number;
}

export interface BoardingReviewSummary {
  boarding_id?: number;
  average_rating: number | string;
  total_reviews: number;
  rating_breakdown?: Record<string, number>;
}

export interface PublicReviewItem {
  review_id: number;
  customer_id: number;
  boarding_id: number;
  booking_id: number;
  rating: number;
  review_text?: string | null;
  review_date?: string;
  status: "approved" | "pending" | "hidden";
  customer_name?: string;
}

export interface BookingRecord {
  booking_id: number;
  customer_id: number;
  customer_gender?: Gender | null;
  room_id: number;
  room_rental_plan_id: number;
  booking_date?: string;
  check_in_date: string;
  check_out_date: string;
  total_amount: number | string;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  expires_at?: string | null;
  is_expired?: boolean;
  notes?: string | null;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  room_number?: string;
  boarding_id?: number;
  boarding_name?: string;
  plan_name?: string;
  latest_invoice_id?: number | null;
  latest_payment_status?: "paid" | "unpaid" | "refunded" | null;
}

export interface CreateBookingPayload {
  room_rental_plan_id: number;
  check_in_date: string;
  check_out_date?: string;
  units?: number;
  payment_method: PaymentMethod;
  notes?: string;
}

export interface ListingsListResponse {
  listings: ListingRoomItem[];
  filters_applied?: Record<string, unknown>;
  pagination: PaginationMeta;
}
