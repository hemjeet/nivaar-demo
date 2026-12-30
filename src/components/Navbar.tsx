"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Heart, MessageCircle, ShieldCheck } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { useApp } from "./AppProvider";

export function Navbar() {
  const pathname = usePathname();
  const { user, openAuthModal, openChatDrawer } = useApp();

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#F0F1F1]">
      <div className="max-w-[1240px] mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-5 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center brand-btn">
              <ShieldCheck className="w-5 h-5" strokeWidth={2.4} />
            </div>
            <span className="text-[20px] font-extrabold tracking-tight text-[#141414]">
              nivaar
            </span>
            <span className="text-xs font-bold px-1.5 py-0.5 rounded brand-pill">
              NCR
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-4 text-[14px] font-medium text-[#2C2C2D]">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/?category=${cat.id}`}
                className="hover:text-[#008F6F] transition whitespace-nowrap"
              >
                {cat.shortLabel}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {user?.isAdmin && (
            <Link
              href="/admin"
              className={`hidden md:inline-flex items-center px-2.5 py-1.5 rounded-full text-xs font-bold transition ${
                pathname === "/admin"
                  ? "bg-amber-100 text-amber-900"
                  : "text-amber-800 bg-amber-50 hover:bg-amber-100"
              }`}
            >
              Mod Queue
            </Link>
          )}

          {user ? (
            <Link
              href="/dashboard"
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition ${
                pathname === "/dashboard"
                  ? "bg-[#EAF8F4] text-[#00664F]"
                  : "text-[#2C2C2D] hover:bg-[#F5F6F8]"
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-[#2C2C2D] text-white text-[11px] font-bold flex items-center justify-center">
                {user.avatarInitials}
              </span>
              <span className="max-w-[96px] truncate">{user.username}</span>
              {user.aadhaarVerified && (
                <BadgeCheck className="w-3.5 h-3.5 text-[#008F6F] shrink-0" />
              )}
            </Link>
          ) : (
            <div className="flex items-center gap-1">
              <button
                onClick={() => openAuthModal("register")}
                className="text-xs font-semibold text-[#2C2C2D] hover:text-[#008F6F] px-2.5 py-1.5 rounded-md hover:bg-[#F5F6F8] transition whitespace-nowrap"
              >
                Register
              </button>
              <button
                onClick={() => openAuthModal("login")}
                className="text-xs font-semibold text-[#2C2C2D] hover:text-[#008F6F] px-2.5 py-1.5 rounded-md hover:bg-[#F5F6F8] transition whitespace-nowrap"
              >
                Log in
              </button>
            </div>
          )}

          <Link
            href="/dashboard?tab=saved"
            title="Saved Gadgets"
            className="hidden sm:flex p-2 rounded-full hover:bg-[#F5F6F8] text-[#2C2C2D] transition"
          >
            <Heart className="w-5 h-5" strokeWidth={1.9} />
          </Link>

          <button
            onClick={() => openChatDrawer()}
            title="Chats & Offers"
            className="p-2 rounded-full hover:bg-[#F5F6F8] text-[#2C2C2D] transition relative"
          >
            <MessageCircle className="w-5 h-5" strokeWidth={1.9} />
            {user && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#008F6F]" />
            )}
          </button>

          <Link
            href="/sell"
            className="brand-btn px-4 sm:px-5 py-2 rounded-md text-[14px] font-semibold whitespace-nowrap"
          >
            Sell
          </Link>
        </div>
      </div>
    </header>
  );
}
