import { Metadata } from "next";
import { UserDashboard } from "@/components/dashboard/UserDashboard";

export const metadata: Metadata = {
  title: "My Orders - Fast Delivery Bilariyaganj",
  description: "Track your grocery orders and delivery status in Bilariyaganj.",
};

export default function DashboardPage() {
  return <UserDashboard />;
}
