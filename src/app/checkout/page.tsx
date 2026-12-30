import type { Metadata } from "next";
import CheckoutConfirmation from "@/components/shop/CheckoutConfirmation";

export const metadata: Metadata = {
  title: "Checkout // AROUND",
  description: "AROUND demo order confirmation.",
};

export default function CheckoutPage() {
  return <CheckoutConfirmation />;
}
