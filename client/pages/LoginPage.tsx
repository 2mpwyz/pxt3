import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Crown } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { supabase } from "../lib/supabase";
import { getSafeReturnPath, wasOAuthAccountCreatedDuringSignIn } from "../lib/authRedirect";
import { useHotelTenant } from "../lib/hotelTenant";
import { isRegistrationProfileComplete } from "../lib/registrationProfile";

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenant } = useHotelTenant();
  const [searchParams] = useSearchParams();
  const returnTo = getSafeReturnPath(searchParams.get("returnTo"), window.location.origin);
  const registerPath = returnTo === "/profile" ? "/register" : `/register?returnTo=${encodeURIComponent(returnTo)}`;
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const googleCallbackHandled = useRef(false);

  useEffect(() => {
    if (searchParams.get("oauth") !== "google" || googleCallbackHandled.current) return;
    googleCallbackHandled.current = true;
    setIsLoading(true);
    setIsGoogleLoading(true);

    const finishGoogleLogin = async () => {
      const authFragment = new URLSearchParams(window.location.hash.slice(1));
      const oauthError = searchParams.get("error_description") || searchParams.get("error") ||
        authFragment.get("error_description") || authFragment.get("error");
      if (oauthError) throw new Error(oauthError);

      let signInStartedAt: number | null = null;
      try {
        const storedStart = sessionStorage.getItem("google-login-started-at");
        sessionStorage.removeItem("google-login-started-at");
        signInStartedAt = storedStart ? Number(storedStart) : null;
      } catch {
        signInStartedAt = null;
      }

      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) {
        throw new Error(error?.message || "Google sign-in did not complete. Please try again.");
      }

      const linkedProviders = data.session.user.app_metadata?.providers;
      const isGoogleIdentity = data.session.user.app_metadata?.provider === "google" ||
        (Array.isArray(linkedProviders) && linkedProviders.includes("google")) ||
        data.session.user.identities?.some((identity) => identity.provider === "google");
      if (!isGoogleIdentity) throw new Error("Google sign-in could not be verified. Please try again.");

      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("role, email, first_name, last_name, phone, organization_name, service_type, service_category")
        .eq("user_id", data.session.user.id)
        .maybeSingle();
      if (profileError) throw profileError;

      const profileIsComplete = isRegistrationProfileComplete(profile);
      const accountWasJustCreated = wasOAuthAccountCreatedDuringSignIn(
        data.session.user.created_at,
        signInStartedAt,
      );
      if (accountWasJustCreated && !profileIsComplete) {
        navigate(`/register?googleLogin=1&returnTo=${encodeURIComponent(returnTo)}`, { replace: true });
        return;
      }
      navigate(returnTo, { replace: true });
    };

    void finishGoogleLogin().catch((error) => {
      setErrors({ submit: error instanceof Error ? error.message : "Google sign-in could not be completed." });
      setIsLoading(false);
      setIsGoogleLoading(false);
      navigate(returnTo === "/profile" ? "/login" : `/login?returnTo=${encodeURIComponent(returnTo)}`, { replace: true });
    });
  }, [navigate, returnTo, searchParams]);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setIsGoogleLoading(true);
    setErrors({});
    try {
      sessionStorage.setItem("google-login-started-at", String(Date.now()));
      const redirectUrl = new URL("/login", window.location.origin);
      redirectUrl.searchParams.set("oauth", "google");
      redirectUrl.searchParams.set("returnTo", returnTo);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: redirectUrl.toString() },
      });
      if (error) throw error;
    } catch (error) {
      try {
        sessionStorage.removeItem("google-login-started-at");
      } catch {
        // Storage can be unavailable in restrictive browser contexts.
      }
      setErrors({ submit: error instanceof Error ? error.message : "Unable to continue with Google." });
      setIsLoading(false);
      setIsGoogleLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) {
        setErrors({
          submit: error.message || "Login failed. Please try again.",
        });
        return;
      }

      if (!data.user) {
        setErrors({
          submit: "Failed to log in. Please try again.",
        });
        return;
      }

      navigate(returnTo, { replace: true });
    } catch (error) {
      setErrors({
        submit: error instanceof Error ? error.message : "Login failed. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col items-center overflow-y-auto bg-sheraton-cream px-4 sm:px-6 lg:px-8">
      <div aria-hidden="true" className="h-0 shrink-0 [@media(max-height:640px)]:h-6" />
      <div className="mx-auto my-auto w-full max-w-md rounded-lg bg-card text-card-foreground shadow-lg p-[clamp(1rem,4dvh,2rem)]">
        {/* Header */}
        <div className="text-center mb-[clamp(1rem,4dvh,2rem)]">
          <div className="flex items-center justify-center mb-[clamp(0.5rem,2dvh,1rem)]">
            <Crown className="w-8 h-8 text-sheraton-gold" />
          </div>
          <h1 className="text-[clamp(1.5rem,4dvh,1.875rem)] font-bold text-sheraton-navy mb-[clamp(0.25rem,1dvh,0.5rem)]">
            Most Welcome!
          </h1>
          <p className="text-muted-foreground">Sign in to your {tenant?.name || "Hotel"} account</p>
        </div>

        {/* Error Messages */}
        {errors.submit && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
            <p className="text-sm text-red-700 dark:text-red-300">{errors.submit}</p>
          </div>
        )}

        <div className="mb-[clamp(1rem,3dvh,1.5rem)] space-y-4">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            onClick={handleGoogleLogin}
            disabled={isLoading}
          >
            <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
              <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.2H24v7.9h11a9.4 9.4 0 0 1-4.1 6.2l6.6 5.1c3.9-3.6 6.1-8.9 6.1-15Z" />
              <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4l-6.8 5.2C9.2 39.4 16 44 24 44Z" />
              <path fill="#FBBC05" d="M12.6 27.5a12 12 0 0 1 0-7l-6.8-5.2a20 20 0 0 0 0 17.4l6.8-5.2Z" />
              <path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3l5.9-5.9C34.1 6 29.5 4 24 4 16 4 9.2 8.6 5.8 15.3l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z" />
            </svg>
            {isGoogleLoading ? "Opening Google..." : "Continue with Google"}
          </Button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>or use email</span>
            <span className="h-px flex-1 bg-border" />
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-[clamp(1rem,3dvh,1.5rem)]">
          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-[clamp(0.25rem,1dvh,0.5rem)]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleInputChange}
                className={`pl-10 ${
                  errors.email ? "border-red-500" : ""
                }`}
              />
            </div>
            {errors.email && (
              <p className="text-red-500 text-sm mt-1">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-[clamp(0.25rem,1dvh,0.5rem)]">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleInputChange}
                className={`pl-10 pr-10 ${
                  errors.password ? "border-red-500" : ""
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">{errors.password}</p>
            )}
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between">
            <label className="flex items-center">
              <input
                type="checkbox"
                name="rememberMe"
                checked={formData.rememberMe}
                onChange={handleInputChange}
                className="rounded border-gray-300"
              />
              <span className="ml-2 text-sm text-muted-foreground">Remember me</span>
            </label>
            <Link
              to="/forgot-password"
              className="text-sm text-sheraton-gold hover:text-foreground"
            >
              Forgot password?
            </Link>
          </div>

          {/* Sign In Button */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-sheraton-gold hover:bg-sheraton-gold/90 text-white font-semibold py-3 rounded-md transition"
          >
            {isLoading && !isGoogleLoading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        {/* Sign Up Link */}
        <div className="mt-[clamp(0.75rem,3dvh,1.5rem)] text-center">
          <p className="text-muted-foreground">
            Don't have an account?{" "}
            <Link
              to={registerPath}
              className="font-semibold text-foreground hover:underline"
            >
              Create one here
            </Link>
          </p>
        </div>
      </div>
      <div aria-hidden="true" className="h-0 shrink-0 [@media(max-height:640px)]:h-6" />
    </div>
  );
};

export default LoginPage;
