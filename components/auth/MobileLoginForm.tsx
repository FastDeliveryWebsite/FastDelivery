"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/Logo";
import {
  Phone,
  ArrowRight,
  AlertCircle,
  Loader2,
  ChevronLeft,
  User,
} from "lucide-react";

export const MobileLoginForm: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/dashboard";
  const { loginWithMobile } = useAuth();

  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPhone(digitsOnly);
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (phone.length !== 10) {
      setErrorMsg("Please enter your 10-digit mobile number.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginWithMobile(phone);
      if (result.success) {
        router.push(redirectTarget);
        router.refresh();
      } else {
        setErrorMsg(result.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between p-4 sm:p-8 font-sans">
      {/* Top Bar */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-600 hover:text-gray-950 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Shop</span>
        </Link>
        <Link href="/">
          <Logo variant="dark" size="sm" />
        </Link>
      </div>

      {/* Main Single-Field Login Card */}
      <div className="max-w-md w-full mx-auto my-8 bg-white rounded-3xl border border-gray-200 shadow-lg p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-3xl bg-red-50 text-brand-red flex items-center justify-center mx-auto border border-red-100">
            <User className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-gray-950 tracking-tight">
            Login
          </h1>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-brand-red font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2 text-left">
            <label
              htmlFor="mobile-number-input"
              className="block text-xs font-bold text-gray-700 uppercase tracking-wider"
            >
              Mobile Number
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3 sm:left-3.5 flex items-center gap-1 sm:gap-1.5 text-gray-500 font-bold text-xs sm:text-sm pointer-events-none border-r border-gray-200 pr-2 sm:pr-2.5">
                <Phone className="w-4 h-4 text-brand-red shrink-0" />
                <span>+91</span>
              </div>
              <input
                id="mobile-number-input"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                required
                autoFocus
                value={phone}
                onChange={handlePhoneChange}
                placeholder="9876543210"
                className="w-full bg-gray-50 text-gray-950 text-base sm:text-lg font-bold tracking-wider rounded-2xl pl-20 sm:pl-24 pr-4 py-3.5 border border-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#fdd602] focus:border-transparent transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || phone.length !== 10}
            className="w-full bg-brand-red hover:bg-brand-red-hover active:scale-98 text-white font-bold text-base py-3.5 px-6 rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Logging in...</span>
              </>
            ) : (
              <>
                <span>Login</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Footer Note */}
      <div className="text-center text-xs text-gray-400 pb-2">
        Fast Delivery Bilariyaganj
      </div>
    </div>
  );
};
