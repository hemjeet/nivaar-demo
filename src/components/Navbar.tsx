"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeCheck,
  Heart,
  MailCheck,
  MessageCircle,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "./AppProvider";

export function Navbar() {
  const pathname = usePathname();
  const { user, openAuthModal, openChatDrawer } = useApp();

  return (
    <header className="bg-white/95 backdrop-blur-sm border-b border-[#E3E7DF]">
      <div className="max-w-[1240px] mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center shrink-0 rounded-md"
            aria-label="Nivaar home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/nivaar-logo.png"
              alt="Nivaar"
              width={740}
              height={174}
              className="h-[26px] sm:h-[30px] w-auto object-contain"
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

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {user ? (
            <Link
              href="/dashboard"
              aria-label="Open account dashboard"
              title="Account Dashboard"
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[13px] font-medium transition ${
                pathname === "/dashboard"
                  ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                  : "text-[#172522] hover:bg-[#EFF2EB]"
              }`}
            >
              <span className="w-7 h-7 rounded-full bg-[#124B43] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {user.avatarInitials}
              </span>
              <span className="max-w-[96px] truncate">{user.username}</span>
              {user.emailVerified && (
                <MailCheck
                  className="w-4 h-4 text-[#124B43] shrink-0"
                  aria-label="Email Verified"
                />
              )}
              {user.aadhaarVerified && (
                <BadgeCheck
                  className="w-4 h-4 text-[#124B43] shrink-0"
                  aria-label="ID Verified (Optional)"
                />
              )}
            </Link>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="text-[13px] sm:text-[14px] font-semibold text-[#172522] hover:text-[#124B43] px-2.5 sm:px-3 py-2 rounded-lg hover:bg-[#EFF2EB] transition whitespace-nowrap"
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
            title="Saved gadgets"
            aria-label="Saved gadgets"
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
            className="brand-btn inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-[10px] text-[13px] sm:text-[14px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.4} />
            <span>Sell</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
