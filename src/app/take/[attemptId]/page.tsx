"use client";

import { use } from "react";
import { Navigate } from "react-router-dom";
import { useSession } from "@/lib/session";
import { PageLoader } from "@/components/ui/feedback";
import { TakeExam } from "./take-exam";

export default function TakePage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = use(params);
  const { loading, user } = useSession();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "teacher") return <Navigate to="/dashboard" replace />;
  return <TakeExam attemptId={attemptId} studentName={user.full_name} />;
}
