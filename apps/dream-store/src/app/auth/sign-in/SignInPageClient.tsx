"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { SignInForm } from "@dreamhub/ui";

function useDemoAuth(email: string, callbackUrl: string) {
  localStorage.setItem("dreamhub_access_token", "demo-token");
  localStorage.setItem("dreamhub_user_email", email);
  document.cookie =
    "dreamhub-demo-session=true; path=/; max-age=604800; SameSite=Lax";
  window.location.href = callbackUrl;
}

export function SignInPageClient() {
  const searchParams = useSearchParams();
  // Bug 8 fix: validate callbackUrl is a safe relative path
  const rawCallback = searchParams.get("callbackUrl") || "/";
  const callbackUrl = rawCallback.startsWith("/") && !rawCallback.startsWith("//") ? rawCallback : "/";
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(
    searchParams.get("error")
      ? "Invalid credentials. Please try again."
      : undefined
  );

  async function handleGoogleSignIn() {
    setIsLoading(true);
    setError(undefined);
    // Bug 14 fix: wrap in try/catch/finally so isLoading is not stuck
    try {
      await signIn("google", { callbackUrl });
    } catch (err) {
      console.error("Google sign-in error:", err);
      setError("Google sign-in failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleEmailSignIn(email: string, password: string) {
    setIsLoading(true);
    setError(undefined);

    // Bug 15 fix: wrap in try/catch
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        // If it's a configuration error, fall back to demo mode
        if (result.error === "Configuration") {
          useDemoAuth(email, callbackUrl);
          return;
        }
        setError("Invalid email or password.");
        setIsLoading(false);
      } else {
        window.location.href = callbackUrl;
      }
    } catch {
      // NextAuth not available — fall back to demo auth
      useDemoAuth(email, callbackUrl);
    }
  }

  return (
    <SignInForm
      onGoogleSignIn={handleGoogleSignIn}
      onEmailSignIn={handleEmailSignIn}
      isLoading={isLoading}
      error={error}
    />
  );
}
