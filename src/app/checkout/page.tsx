import type { Metadata } from "next";
import CheckoutForm from "@/components/shop/CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your AROUND Edition 01 order. Worldwide shipping from Milano.",
};

export default function CheckoutPage() {
  return <CheckoutForm />;
}
