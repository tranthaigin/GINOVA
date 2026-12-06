export type Role = "OWNER" | "ADMIN" | "STAFF" | "CUSTOMER";

export interface UserSummary {
  id: number;
  fullName: string;
  email: string;
  phoneMasked: string | null;
  role: Role;
  authProvider: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  category?: Category;
  price: number;
  costPrice?: number;
  stock: number;
  reorderPoint?: number;
  description?: string;
  specsJson?: string;
  imageUrl?: string;
  hot: boolean;
  active: boolean;
}

export interface CartItem {
  id: number;
  productId: number;
  slug: string;
  name: string;
  brand: string;
  imageUrl?: string;
  price: number;
  stock: number;
  quantity: number;
  selected: boolean;
}

export interface CartView {
  items: CartItem[];
  totalAmount: number;
  totalItems: number;
}

export interface OrderItem {
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderView {
  id: number;
  orderCode: string;
  userId: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  receiverName: string;
  receiverPhone: string;
  shippingAddress: string;
  riskScore: number;
  riskFlags?: string;
  cancelReason?: string;
  cancelledBy?: string;
  createdAt: string;
  items: OrderItem[];
}

export interface PageResult<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface SupportTicket {
  id: number;
  ticketCode: string;
  userId: number;
  orderId?: number;
  subject: string;
  message: string;
  status: string;
  staffNote?: string;
  createdAt: string;
}
