"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { ArrowUpRight, Menu, ShoppingBag, X } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { useCallback, useEffect, useRef, useState } from "react";

const LINKS = ["Shop", "Moves", "Archive"];
const EASE = [0.16, 1, 0.3, 1] as const;

export default function Navbar() {
  const pathname = usePathname();
  const { items, currency, setCurrency, setCartOpen } = useCartStore();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reducedMotion = useReducedMotion();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 });

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) menuButtonRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const focusFrame = requestAnimationFrame(() => firstMobileLinkRef.current?.focus({ preventScroll: true }));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open, closeMenu]);

  const isActive = (item: string) => pathname.startsWith(`/${item.toLowerCase()}`);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 h-[72px] border-b transition-colors duration-300 ${
        scrolled ? "border-graphite bg-paper/85 backdrop-blur-md" : "border-stone bg-paper"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1600px] items-stretch px-4 md:px-8">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
          className="mr-auto flex items-center"
        >
          <Link href="/" className="group/brand flex items-center gap-3 text-ink" aria-label="AROUND — home">
            <span className="nav-wordmark text-[22px] min-[400px]:text-[28px] md:text-[38px]">AROUND</span>
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="hidden shrink-0 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover/brand:rotate-180 min-[400px]:block"
            >
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="10" cy="2.5" r="1.6" fill="currentColor" />
            </svg>
          </Link>
        </motion.div>

        <nav aria-label="Main navigation" className="hidden items-stretch md:flex">
          {LINKS.map((item, index) => {
            const active = isActive(item);
            return (
              <motion.div
                key={item}
                initial={reducedMotion ? false : { opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 + index * 0.06, ease: EASE }}
                className="flex"
              >
                <Link
                  href={`/${item.toLowerCase()}`}
                  data-active={active}
                  aria-current={active ? "page" : undefined}
                  className="nav-link group"
                >
                  <span className="transition-transform duration-300 group-hover:-translate-y-px">{item}</span>
                  {active && (
                    <motion.span
                      layoutId="topbar-active-link"
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[2px] bg-ink transition-opacity duration-300 group-hover:opacity-0"
                      transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                </Link>
              </motion.div>
            );
          })}
        </nav>

        <div className="relative z-10 flex items-stretch font-ui">
          <button
            type="button"
            onClick={() => setCurrency(currency === "EUR" ? "USD" : "EUR")}
            className="topbar-cell flex min-w-12 items-center justify-center overflow-hidden border-l border-stone px-2 text-[11px] font-medium tracking-[-.02em] text-graphite transition-colors duration-300 hover:text-ink md:min-w-20 md:px-0"
            aria-label={`Switch currency, currently ${currency}`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={currency}
                initial={reducedMotion ? false : { y: -12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reducedMotion ? undefined : { y: 12, opacity: 0 }}
                transition={{ duration: 0.22, ease: EASE }}
                className="block"
              >
                {currency === "EUR" ? "EUR €" : "USD $"}
              </motion.span>
            </AnimatePresence>
          </button>

          <button
            type="button"
            onClick={() => { closeMenu(); setCartOpen(true); }}
            className="topbar-cell group relative flex w-14 items-center justify-center border-l border-stone text-graphite transition-colors duration-300 hover:text-ink md:w-16"
            aria-label={`Open cart with ${count} items`}
          >
            <motion.span
              className="block"
              whileHover={reducedMotion ? undefined : { y: -2, rotate: -6 }}
              whileTap={reducedMotion ? undefined : { scale: 0.9 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
            >
              <ShoppingBag size={18} strokeWidth={1.5} />
            </motion.span>
            <AnimatePresence mode="popLayout">
              {count > 0 && (
                <motion.span
                  key={count}
                  initial={reducedMotion ? false : { scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reducedMotion ? undefined : { scale: 0.4, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 520, damping: 24 }}
                  className="absolute right-1 top-1.5 flex h-4 min-w-4 items-center justify-center bg-carbon px-1 font-ui text-[9px] font-medium text-paper md:right-2 md:top-2"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="topbar-cell flex w-12 items-center justify-center border-l border-stone text-graphite transition-colors duration-300 hover:text-ink md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={open ? "close" : "menu"}
                initial={reducedMotion ? false : { rotate: -45, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={reducedMotion ? undefined : { rotate: 45, opacity: 0 }}
                transition={{ duration: 0.2, ease: EASE }}
                className="block"
              >
                {open ? <X size={19} strokeWidth={1.5} /> : <Menu size={19} strokeWidth={1.5} />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>

      <motion.div
        style={{ scaleX: progress }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-ink"
      />

      <AnimatePresence>
        {open && (
          <>
            <motion.button
              key="scrim"
              type="button"
              tabIndex={-1}
              aria-label="Close menu"
              onClick={() => closeMenu()}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-x-0 bottom-0 top-[72px] z-40 bg-carbon/35 backdrop-blur-[2px] md:hidden"
            />
            <motion.nav
              key="mobile-nav"
              id="mobile-nav"
              aria-label="Mobile navigation"
              initial={reducedMotion ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)", opacity: 0.7 }}
              animate={reducedMotion ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)", opacity: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)", opacity: 0.7 }}
              transition={{ duration: reducedMotion ? 0.15 : 0.45, ease: EASE }}
              className="absolute inset-x-0 top-[71px] z-50 flex flex-col border-b border-stone bg-paper md:hidden"
            >
              {LINKS.map((item, index) => (
                <motion.div
                  key={item}
                  initial={reducedMotion ? false : { y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: reducedMotion ? 0 : 0.08 + index * 0.06, duration: 0.4, ease: EASE }}
                >
                  <Link
                    ref={index === 0 ? firstMobileLinkRef : undefined}
                    href={`/${item.toLowerCase()}`}
                    onClick={() => closeMenu()}
                    aria-current={isActive(item) ? "page" : undefined}
                    className="flex items-center justify-between border-b border-stone px-6 py-6 font-display text-[40px] font-extrabold uppercase leading-none tracking-[-.05em] text-ink transition-colors duration-300 hover:bg-ink hover:text-paper"
                  >
                    {item}
                    <ArrowUpRight size={20} strokeWidth={1.5} />
                  </Link>
                </motion.div>
              ))}
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
