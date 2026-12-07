import {
  createContext,
  PropsWithChildren,
  useContext,
  useMemo,
  useState,
} from "react";

export type CartLine = {
  menuItemId: string;
  name: string;
  unitPrice: string;
  quantity: number;
  specialInstructions: string;
};

type CartContextValue = {
  lines: CartLine[];
  itemCount: number;
  addItem: (dish: { id: string; name: string; price: string }) => void;
  changeQuantity: (menuItemId: string, delta: number) => void;
  setSpecialInstructions: (menuItemId: string, instructions: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: PropsWithChildren) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const itemCount = useMemo(
    () => lines.reduce((total, line) => total + line.quantity, 0),
    [lines],
  );

  const addItem: CartContextValue["addItem"] = (dish) => {
    setLines((current) => {
      const existing = current.find((line) => line.menuItemId === dish.id);
      if (!existing) {
        return [
          ...current,
          {
            menuItemId: dish.id,
            name: dish.name,
            unitPrice: dish.price,
            quantity: 1,
            specialInstructions: "",
          },
        ];
      }
      return current.map((line) =>
        line.menuItemId === dish.id
          ? { ...line, quantity: Math.min(line.quantity + 1, 999999) }
          : line,
      );
    });
  };

  const setSpecialInstructions: CartContextValue["setSpecialInstructions"] = (
    menuItemId,
    instructions,
  ) => {
    setLines((current) =>
      current.map((line) =>
        line.menuItemId === menuItemId
          ? { ...line, specialInstructions: instructions }
          : line,
      ),
    );
  };

  const changeQuantity: CartContextValue["changeQuantity"] = (
    menuItemId,
    delta,
  ) => {
    setLines((current) =>
      current
        .map((line) =>
          line.menuItemId === menuItemId
            ? {
                ...line,
                quantity: Math.max(0, Math.min(line.quantity + delta, 999999)),
              }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  };

  const clearCart = () => setLines([]);

  return (
    <CartContext.Provider
      value={{
        lines,
        itemCount,
        addItem,
        changeQuantity,
        setSpecialInstructions,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) {
    throw new Error("useCart debe usarse dentro de CartProvider.");
  }
  return value;
}
