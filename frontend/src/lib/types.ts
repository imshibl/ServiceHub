export type Role = "CUSTOMER" | "ADMIN";
export interface User { id: string; name: string; email: string; role: Role; is_active: boolean }
export interface Service { id: string; name: string; description: string; price: string; duration_minutes: number; is_active: boolean }
export type BookingStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export interface Booking {
  id: string; user_id: string; service_id: string; booking_date: string;
  start_time: string; customer_notes: string | null; status: BookingStatus;
  total_price: string; service: Service; user?: User;
}
export interface PaginatedResponse<T> { items: T[]; total: number; page: number; page_size: number; pages: number }
export interface TokenResponse { access_token: string; token_type: string }
