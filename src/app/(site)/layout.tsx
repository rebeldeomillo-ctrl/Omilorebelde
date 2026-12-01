import "./site.css";
import { CartProvider } from "@/services/cart";
import { Header } from "@/components/site/Header";
import { CartSheet } from "@/components/site/CartSheet";
import { RevealRoot } from "@/components/site/Reveal";
import { Tracking } from "@/components/site/Tracking";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <Header />
      {children}
      <CartSheet />
      <RevealRoot />
      <Tracking />
    </CartProvider>
  );
}
