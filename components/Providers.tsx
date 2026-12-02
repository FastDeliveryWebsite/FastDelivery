"use client";

import React from "react";
import { CartProvider } from "@/context/CartContext";

export const Providers: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <CartProvider>{children}</CartProvider>;
};
