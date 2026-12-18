"use client";

import { useEffect, useState, useTransition } from "react";
import { LogOut, UserCheck } from "lucide-react";
import { getCurrentUserAction, signOutAction } from "@/app/auth/actions";
import { UserRole } from "@/types/database";

export default function UserSessionBadge() {
  const [userInfo, setUserInfo] = useState<{
    fullName: string;
    role: UserRole;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    getCurrentUserAction()
      .then((res) => {
        if (active && res.authenticated && res.fullName && res.role) {
          setUserInfo({ fullName: res.fullName, role: res.role });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = () => {
    startTransition(async () => {
      await signOutAction();
    });
  };

  return (
    <div className="flex items-center gap-1.5">
      {userInfo && (
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1c1f29] border border-[#434655]/45 text-xs">
          <UserCheck className="w-3.5 h-3.5 text-[#4edea3] shrink-0" />
          <span className="font-medium text-white max-w-[110px] truncate">
            {userInfo.fullName}
          </span>
          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-[#0a0e17] text-[#4cd7f6]">
            {userInfo.role}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleSignOut}
        disabled={isPending}
        title="Sign Out"
        aria-label="Sign Out"
        className="h-10 min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#1c1f29] border border-[#434655]/45 hover:bg-red-500/15 hover:border-red-500/40 text-[#c3c6d7] hover:text-[#ffb4ab] text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
      >
        <LogOut className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">
          {isPending ? "Signing Out..." : "Sign Out"}
        </span>
      </button>
    </div>
  );
}
