export type Category = 'Top' | 'Bottom' | 'Footwear' | 'Accessory';
export type Occasion = 'Casual' | 'Ethnic' | 'Party' | 'Office';
export type Size = 'S' | 'M' | 'L' | 'XL';
export type PreferredFit = 'Slim' | 'Regular' | 'Relaxed';
export type FitIssue =
  | 'Perfect Fit'
  | 'Too Tight'
  | 'Too Loose'
  | 'Length Issue'
  | 'Color Mismatch';

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Category;
  occasion: Occasion;
  price: number;
  mrp: number;
  sizes: Size[];
  stockBySize: Record<Size, number>;
  rating: number;
  reviewsCount: number;
  colorName: string;
  colorHex: string;
  accentHex: string;
  fitNote: string;
  fitBias: 'slim' | 'true' | 'relaxed';
  fabric: string;
  styleTags: string[];
  description: string;
  imageUrl?: string;
}

export interface Outfit {
  id: string;
  name: string;
  occasion: Occasion;
  topId?: string;
  bottomId?: string;
  footwearId?: string;
  accessoryId?: string;
  totalPrice: number;
  savesCount: number;
  createdBy: string;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  size: Size;
  quantity: number;
  confidencePct?: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  size: Size;
  quantity: number;
  price: number;
  category: Category;
}

export interface Order {
  id: string;
  customerName: string;
  address: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'Confirmed' | 'Packed' | 'Delivered';
  createdAt: string;
  feedbackSubmitted: boolean;
}

export interface FitFeedback {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  sizeOrdered: Size;
  heightCm: number;
  weightKg: number;
  preferredFit: PreferredFit;
  outcome: FitIssue;
  wantsReturn: boolean;
  comment: string;
  createdAt: string;
}

export interface DatabaseSchema {
  products: Product[];
  outfits: Outfit[];
  cart: CartItem[];
  orders: Order[];
  feedbacks: FitFeedback[];
}