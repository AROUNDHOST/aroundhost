import type { Metadata } from "next";
import CheckoutConfirmation from "@/components/shop/CheckoutConfirmation";

export const metadata: Metadata = {
  title: "Checkout // AROUND OBJECTS",
  description: "AROUND Objects simulated checkout confirmation.",
};

export default function CheckoutPage() {
  return <CheckoutConfirmation />;
}
