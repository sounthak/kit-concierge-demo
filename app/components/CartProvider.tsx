"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { products } from "../data/products";

const CART_STORAGE_KEY = "wayfell-cart";
const productIds = new Set<string>(products.map((product) => product.id));

export type CartItem = {
  productId: string;
  quantity: number;
};

type CartSnapshot = {
  items: CartItem[];
  isReady: boolean;
  storageError: string | null;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isReady: boolean;
  storageError: string | null;
  addItem: (productId: string) => void;
  buyNow: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const EMPTY_SNAPSHOT: CartSnapshot = {
  items: [],
  isReady: false,
  storageError: null,
};
const listeners = new Set<() => void>();
let cartSnapshot = EMPTY_SNAPSHOT;
let isInitialized = false;

function isCartItem(value: unknown): value is CartItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "productId" in value &&
    "quantity" in value &&
    typeof value.productId === "string" &&
    productIds.has(value.productId) &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0
  );
}

function getProduct(productId: string) {
  const product = products.find((item) => item.id === productId);
  if (!product) {
    throw new Error(`Product "${productId}" is not in the catalogue.`);
  }
  return product;
}

function getSnapshot(): CartSnapshot {
  if (typeof window === "undefined") return EMPTY_SNAPSHOT;
  if (isInitialized) return cartSnapshot;

  isInitialized = true;
  try {
    const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
    if (savedCart) {
      const parsed: unknown = JSON.parse(savedCart);
      if (!Array.isArray(parsed) || !parsed.every(isCartItem)) {
        throw new Error("Saved cart data is invalid.");
      }
      cartSnapshot = { items: parsed, isReady: true, storageError: null };
    } else {
      cartSnapshot = { items: [], isReady: true, storageError: null };
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown storage error.";
    cartSnapshot = {
      items: [],
      isReady: true,
      storageError: `Your saved basket could not be loaded: ${detail}`,
    };
  }

  return cartSnapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getServerSnapshot() {
  return EMPTY_SNAPSHOT;
}

function commitCart(items: CartItem[]) {
  let storageError: string | null = null;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown storage error.";
    storageError = `Your basket could not be saved: ${detail}`;
  }

  cartSnapshot = { items, isReady: true, storageError };
  listeners.forEach((listener) => listener());
}

export function formatPounds(amount: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function getCartProduct(productId: string) {
  return getProduct(productId);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { items, isReady, storageError } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  function addItem(productId: string) {
    getProduct(productId);
    const currentItems = getSnapshot().items;
    const existing = currentItems.find((item) => item.productId === productId);
    const nextItems = existing
      ? currentItems.map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        )
      : [...currentItems, { productId, quantity: 1 }];
    commitCart(nextItems);
  }

  function buyNow(productId: string) {
    getProduct(productId);
    const currentItems = getSnapshot().items;
    if (currentItems.some((item) => item.productId === productId)) {
      commitCart(currentItems);
    } else {
      commitCart([...currentItems, { productId, quantity: 1 }]);
    }
  }

  function setQuantity(productId: string, quantity: number) {
    getProduct(productId);
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new Error("Cart quantity must be a non-negative whole number.");
    }
    const currentItems = getSnapshot().items;
    commitCart(
      quantity === 0
        ? currentItems.filter((item) => item.productId !== productId)
        : currentItems.map((item) =>
            item.productId === productId ? { ...item, quantity } : item,
          ),
    );
  }

  function removeItem(productId: string) {
    getProduct(productId);
    commitCart(
      getSnapshot().items.filter((item) => item.productId !== productId),
    );
  }

  function clearCart() {
    commitCart([]);
  }

  const itemCount = items.reduce((count, item) => count + item.quantity, 0);
  const subtotal = items.reduce((total, item) => {
    const price = Number(getProduct(item.productId).price.replace(/[^\d.]/g, ""));
    if (!Number.isFinite(price)) {
      throw new Error(`Product "${item.productId}" has an invalid price.`);
    }
    return total + price * item.quantity;
  }, 0);

  const value: CartContextValue = {
    items,
    itemCount,
    subtotal,
    isReady,
    storageError,
    addItem,
    buyNow,
    setQuantity,
    removeItem,
    clearCart,
  };

  return (
    <CartContext.Provider value={value}>
      {storageError && (
        <p role="alert" className="bg-[#f6ede8] px-5 py-2 text-center text-xs text-[#765b4d]">
          {storageError}
        </p>
      )}
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return cart;
}
