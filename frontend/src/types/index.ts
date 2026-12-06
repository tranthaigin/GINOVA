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
  assignedStaffId?: number;
  subject: string;
  message: string;
  status: string;
  staffNote?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  userId?: number;
  targetRole?: string;
  title: string;
  body: string;
  category: string;
  linkUrl?: string;
  read: boolean;
  createdAt: string;
}

export interface InternalChatMessage {
  id: number;
  senderId: number;
  senderName: string;
  senderRole: Role;
  channel: string;
  content: string;
  createdAt: string;
}

export interface CustomerFeedbackItem {
  id: number;
  userId: number;
  userName: string;
  orderCode?: string;
  category: string;
  rating: number;
  title: string;
  content: string;
  status: "NEW" | "REVIEWED" | "RESOLVED";
  reply?: string;
  handledByName?: string;
  createdAt: string;
}

export interface StaffAttendanceItem {
  id: number;
  staffId: number;
  staffName: string;
  workDate: string;
  checkIn?: string;
  checkOut?: string;
  workedHours: number;
  shiftName: string;
  status: "WORKING" | "COMPLETED" | "APPROVED";
  note?: string;
}

export interface StaffPayrollItem {
  id: number;
  staffId: number;
  staffName: string;
  monthKey: string;
  baseSalary: number;
  workedDays: number;
  workedHours: number;
  ticketsResolved: number;
  ordersHandled: number;
  bonusAmount: number;
  deductionAmount: number;
  netSalary: number;
  status: "DRAFT" | "CONFIRMED" | "PAID";
  createdAt: string;
}

export interface WheelSlotConfig {
  id: string;
  label: string;
  voucherCode: string | null;
  weight: number;
  displayWeight?: number;
  color: string;
}

export interface GameWheelConfig {
  dailyFreeSpins: number;
  preset: string;
  showRateToCustomer?: boolean;
  slots: WheelSlotConfig[];
}

export interface PublicWheelSlot {
  id: string;
  label: string;
  voucherCode: string | null;
  displayWeight: number;
  color: string;
}

export interface PublicGameConfig {
  dailyFreeSpins: number;
  showRateToCustomer: boolean;
  slots: PublicWheelSlot[];
}

export interface FlashSalePolicy {
  enabled: boolean;
  preset: string;
  slotsPerDay: number;
  discountPercent: number;
  productsPerSlot: number;
  autoIssueVoucher: boolean;
}

export interface FlashSaleCampaignItem {
  id: number;
  saleDate: string;
  slotLabel: string;
  startsAt: string;
  endsAt: string;
  discountPercent: number;
  voucherCode: string;
  status: "SCHEDULED" | "LIVE" | "ENDED";
}

export interface FlashSlotView {
  id: number;
  saleDate: string;
  slotLabel: string;
  startsAt: string;
  endsAt: string;
  discountPercent: number;
  voucherCode: string;
  status: "SCHEDULED" | "LIVE" | "ENDED";
  secondsLeft: number;
  products: Product[];
}

export interface TodayFlashSaleView {
  autoEnabled: boolean;
  discountPercent: number;
  liveSlot: FlashSlotView | null;
  todaySlots: FlashSlotView[];
}
