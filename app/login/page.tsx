import React, { Suspense } from "react";
import { Metadata } from "next";
import { MobileLoginForm } from "@/components/auth/MobileLoginForm";

export const metadata: Metadata = {
  title: "Login - Fast Delivery Bilariyaganj",
  description: "Log in with your mobile number.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <MobileLoginForm />
    </Suspense>
  );
}
