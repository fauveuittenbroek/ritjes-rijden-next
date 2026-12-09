"use client";

import { useEffect } from "react";
import { clearStaleAuthCookies } from "@/lib/auth-cookies";

export function AuthCookieCleanup() {
  useEffect(() => {
    clearStaleAuthCookies();
  }, []);
  return null;
}
