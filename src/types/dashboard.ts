import type { UserRole } from "@/types/auth";

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BoardingHouseRecord {
  boarding_id: number;
  owner_id: number;
  name: string;
  description?: string | null;
  address: string;
  city: string;
  contact_no: string;
  status: "active" | "inactive" | "pending";
  owner_name?: string;
  created_at?: string;
}

export interface RoomImageRecord {
  image_id: number;
  room_id?: number | null;
  image_url: string;
  caption?: string | null;
}

export interface RoomRentalPlanRecord {
  room_rental_plan_id: number;
  room_id?: number;
  plan_id: number;
  plan_name?: string;
  duration_type?: "daily" | "weekly" | "monthly";
  duration_value?: number;
  category_name?: string;
  price: number | string;
  status: "active" | "inactive";
}

export interface RoomRecord {
  room_id: number;
  boarding_id: number;
  room_number: string;
  room_type: string;
  capacity: number;
  description?: string | null;
  status: "available" | "occupied" | "maintenance";
  images?: RoomImageRecord[];
  rental_plans?: RoomRentalPlanRecord[];
  room_rental_plans?: RoomRentalPlanRecord[];
}

export interface CategoryRecord {
  category_id: number;
  name: string;
  description?: string | null;
  status: "active" | "inactive";
  total_plans?: number;
  active_plans?: number;
}

export interface RentalPlanRecord {
  plan_id: number;
  category_id: number;
  plan_name: string;
  duration_type: "daily" | "weekly" | "monthly";
  duration_value: number;
  description?: string | null;
  status: "active" | "inactive";
  category_name?: string;
}

export interface InvoiceRecord {
  invoice_id: number;
  booking_id: number;
  amount: number | string;
  payment_method: "cash" | "card" | "bank_transfer" | "online";
  payment_date?: string | null;
  payment_status: "paid" | "unpaid" | "refunded";
  boarding_name?: string;
  customer_name?: string;
  room_number?: string;
}

export interface ReviewRecord {
  review_id: number;
  customer_id: number;
  boarding_id: number;
  booking_id: number;
  rating: number;
  review_text: string;
  review_date?: string;
  status: "approved" | "pending" | "hidden";
  boarding_name?: string;
  customer_name?: string;
}

export interface WebReviewRecord {
  web_review_id: number;
  user_id: number;
  reviewer_name: string;
  reviewer_role: "customer" | "landlord" | "admin";
  reviewer_email?: string | null;
  rating: number;
  review_text?: string | null;
  status: "approved" | "pending" | "hidden";
  created_at?: string;
  updated_at?: string;
}

export function getDashboardPath(role?: UserRole | null): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "landlord") return "/dashboard/landlord";
  return "/dashboard/customer";
}
