"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Heart,
  LayoutDashboard,
  MailCheck,
  Menu,
  MessageCircle,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";

export function Navbar() {
  const pathname = usePathname();
  const { user, openAuthModal, openChatDrawer } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <header className="bg-white/95 backdrop-blur-sm border-b border-[#E3E7DF]">
      <div className="max-w-[1240px] mx-auto px-3.5 sm:px-4 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center shrink-0 rounded-md"
            aria-label="Nivaar Marketplace home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/nivaar-logo.png"
              alt="Nivaar Marketplace"
              width={900}
              height={252}
              className="h-[26px] sm:h-[36px] w-auto object-contain"
            />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 text-[14px] font-medium text-[#4B5C57]"
          >
            <Link
              href="/#marketplace-feed"
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                pathname === "/"
                  ? "text-[#124B43] bg-[#E9F1EE] font-semibold"
                  : "hover:text-[#172522] hover:bg-[#EFF2EB]"
              }`}
            >
              Explore
            </Link>
            <Link
              href="/verify"
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5 ${
                pathname === "/verify"
                  ? "text-[#124B43] bg-[#E9F1EE] font-semibold"
                  : "hover:text-[#172522] hover:bg-[#EFF2EB]"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Trust &amp; Verify
            </Link>
            {user?.isAdmin && (
              <Link
                href="/admin"
                className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold transition whitespace-nowrap ${
                  pathname === "/admin"
                    ? "bg-amber-100 text-amber-900"
                    : "text-amber-800 bg-amber-50 hover:bg-amber-100"
                }`}
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {user ? (
            <Link
              href="/dashboard"
              aria-label="Open account dashboard"
              title="Dashboard"
              className={`flex items-center gap-1.5 p-1 sm:px-2.5 sm:py-1.5 rounded-full text-[13px] font-medium transition ${
                pathname === "/dashboard"
                  ? "bg-[#E9F1EE] text-[#124B43] font-semibold ring-1 ring-[#124B43]/25"
                  : "text-[#172522] hover:bg-[#EFF2EB]"
              }`}
            >
              <span className="w-7 h-7 rounded-full bg-[#124B43] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {user.avatarInitials}
              </span>
              <span className="hidden sm:inline max-w-[96px] truncate">
                {user.name.split(" ")[0]}
              </span>
              {user.emailVerified && (
                <MailCheck
                  className="hidden sm:block w-4 h-4 text-[#124B43] shrink-0"
                  aria-label="Email Verified"
                />
              )}
            </Link>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="text-[13px] sm:text-[14px] font-semibold text-[#172522] hover:text-[#124B43] px-2 sm:px-3 py-2 rounded-lg hover:bg-[#EFF2EB] transition whitespace-nowrap"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => openAuthModal("register")}
                className="hidden sm:inline-flex text-[14px] font-semibold text-[#124B43] border border-[#CFD6CC] hover:border-[#124B43] hover:bg-[#E9F1EE] px-3 py-1.5 rounded-lg transition whitespace-nowrap"
              >
                Register
              </button>
            </div>
          )}

          <Link
            href="/dashboard?tab=saved"
            title="Saved listings"
            aria-label="Saved listings"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-[#EFF2EB] text-[#172522] transition"
          >
            <Heart className="w-[19px] h-[19px]" strokeWidth={1.9} />
          </Link>

          <button
            type="button"
            onClick={() => openChatDrawer()}
            title="Chats & offers"
            aria-label="Open chats and offers"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-[#EFF2EB] text-[#172522] transition relative"
          >
            <MessageCircle className="w-[19px] h-[19px]" strokeWidth={1.9} />
            {user && (
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#B9EA66] ring-2 ring-white"
                aria-hidden="true"
              />
            )}
          </button>

          <Link
            href="/sell"
            className="brand-btn inline-flex items-center gap-1 px-3 sm:px-4 py-2 rounded-[10px] text-[13px] sm:text-[14px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.4} />
            <span>Sell</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-[#EFF2EB] text-[#172522] transition"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={2} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E3E7DF] bg-white px-4 py-3 space-y-1 text-[14px]"
        >
          <Link
            href="/#marketplace-feed"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] font-medium transition ${
              pathname === "/"
                ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                : "text-[#172522] hover:bg-[#EFF2EB]"
            }`}
          >
            Explore Marketplace
          </Link>

          {user ? (
            <>
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] font-medium transition ${
                  pathname === "/dashboard"
                    ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                    : "text-[#172522] hover:bg-[#EFF2EB]"
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-[#124B43]" />
                <span>Dashboard</span>
                {user.emailVerified && (
                  <MailCheck className="w-4 h-4 text-[#124B43] ml-auto" />
                )}
              </Link>
              <Link
                href="/dashboard?tab=saved"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] font-medium text-[#172522] hover:bg-[#EFF2EB] transition"
              >
                <Heart className="w-4 h-4 text-[#53615D]" />
                <span>Saved Listings</span>
              </Link>
              <Link
                href="/messages"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] font-medium transition ${
                  pathname === "/messages"
                    ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                    : "text-[#172522] hover:bg-[#EFF2EB]"
                }`}
              >
                <MessageCircle className="w-4 h-4 text-[#53615D]" />
                <span>Messages &amp; Offers</span>
              </Link>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openAuthModal("register");
              }}
              className="w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] font-semibold text-[#124B43] bg-[#E9F1EE] hover:bg-[#dce8e3] transition"
            >
              Create Account
            </button>
          )}

          <Link
            href="/verify"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] font-medium transition ${
              pathname === "/verify"
                ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                : "text-[#172522] hover:bg-[#EFF2EB]"
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-[#124B43]" />
            <span>Trust &amp; Verify</span>
          </Link>

          {user?.isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] font-semibold transition ${
                pathname === "/admin"
                  ? "bg-amber-100 text-amber-900"
                  : "text-amber-800 bg-amber-50 hover:bg-amber-100"
              }`}
            >
              Admin Mod Queue
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
