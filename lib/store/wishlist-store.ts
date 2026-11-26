"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
interface WishlistState {
  ids: string[];
  hydrated: boolean;
}
interface WishlistActions {
  toggle: (id: string) => void;
  clear: () => void;
}
export const useWishlistStore = create<WishlistState & WishlistActions>()(
  persist(
    (set) => ({
      ids: [],
      hydrated: false,
      toggle: (id) =>
        set((state) => ({
          ids: state.ids.includes(id)
            ? state.ids.filter((item) => item !== id)
            : state.ids.length < 100
              ? [...state.ids, id]
              : state.ids,
        })),
      clear: () => set({ ids: [] }),
    }),
    {
      name: "adiressence-saved-pieces",
      version: 1,
      skipHydration: true,
      partialize: (state) => ({ ids: state.ids }),
      merge: (persisted, current) => {
        const stored =
          persisted && typeof persisted === "object" && "ids" in persisted
            ? persisted.ids
            : [];
        return {
          ...current,
          ids: Array.isArray(stored)
            ? [
                ...new Set(
                  stored.filter(
                    (id): id is string =>
                      typeof id === "string" &&
                      /^[a-zA-Z0-9_.-]{1,128}$/.test(id),
                  ),
                ),
              ].slice(0, 100)
            : [],
        };
      },
    },
  ),
);
