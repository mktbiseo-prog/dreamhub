"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { SignInForm } from "@dreamhub/ui";

export function SignInPageClient() {
  const searchParams = useSearchParams();
  // Validate callbackUrl is a safe relative path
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

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        if (result.error === "Configuration") {
          setError("Authentication service is not configured. Please contact support.");
        } else {
          setError("Invalid email or password.");
        }
        setIsLoading(false);
      } else {
        window.location.href = callbackUrl;
      }
    } catch (err) {
      console.error("Email sign-in error:", err);
      setError("Sign-in failed. Please try again.");
      setIsLoading(false);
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
