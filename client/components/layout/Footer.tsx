import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LegalLink } from "../legal/LegalNavigation";
import { useHotelTenant } from "../../lib/hotelTenant";
import { isWorkerRole } from "../../lib/roles";
import { supabase, useSupabaseAuth } from "../../lib/supabase";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import QuickFeedback from "../feedback/QuickFeedback";
import {
  Crown,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Phone,
  Mail,
  MapPin,
  Award,
  Shield,
  Heart,
  Settings,
  CircleHelp,
  MessageSquare,
} from "lucide-react";

export type LegalAudience = "guest" | "worker" | "manager";

export function useLegalAudience(): LegalAudience | null {
  const { session, initialized } = useSupabaseAuth();
  const userId = session?.user.id ?? null;
  const [audience, setAudience] = useState<LegalAudience | null>(null);

  useEffect(() => {
    if (!initialized) return;
    if (!userId) {
      setAudience("guest");
      return;
    }
    let active = true;
    supabase
      .from("user_profiles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data: profile, error }) => {
        if (!active) return;
        const role = error ? null : profile?.role;
        setAudience(role === "manager" ? "manager" : isWorkerRole(role) ? "worker" : "guest");
      });
    return () => {
      active = false;
    };
  }, [initialized, userId]);

  return audience;
}

export function CompactFooter({ audience }: { audience: LegalAudience }) {
  const { tenant } = useHotelTenant();
  const isGuest = audience === "guest";
  const termsPath = audience === "guest" ? "/terms" : audience === "manager" ? "/terms/manager" : "/terms/staff";
  const privacyPath = audience === "guest" ? "/privacy" : audience === "manager" ? "/privacy/manager" : "/privacy/staff";
  const links = [
    { label: "Settings", to: "/profile?tab=preferences", icon: Settings },
    { label: "Help Center", to: "/concierge", icon: CircleHelp },
    { label: "Feedback", to: "/reviews", icon: MessageSquare },
  ];

  return (
    <footer className="bg-sheraton-navy text-white">
      <div className="container space-y-4 py-6">
        <nav aria-label={isGuest ? "Guest links" : "Staff support links"} className="flex w-full flex-wrap items-center justify-end gap-x-8 gap-y-2 text-sm md:pr-4">
          {links.map(({ label, to, icon: Icon }) => (
            <Link key={label} to={to} className="flex items-center gap-1.5 text-gray-200 transition-colors hover:text-sheraton-gold">
              <Icon className="h-4 w-4 text-sheraton-gold" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col items-center gap-2 border-t border-white/15 pt-3 text-center text-xs text-gray-300 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} {tenant?.name || "Hotel"}. All rights reserved.</span>
          <nav aria-label="Legal links" className="flex justify-center gap-4">
            <LegalLink to={privacyPath} className="hover:text-white">Privacy</LegalLink>
            <LegalLink to={termsPath} className="hover:text-white">Terms</LegalLink>
            {isGuest && <LegalLink to="/refunds" className="hover:text-white">Refunds</LegalLink>}
          </nav>
        </div>
      </div>
    </footer>
  );
}

const Footer = () => {
  const { tenant } = useHotelTenant();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-sheraton-navy text-white">
      <div className="container py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center space-x-2">
              {tenant?.logoUrl ? <img src={tenant.logoUrl} alt="" className="h-8 w-8 rounded object-contain" /> : <Crown className="h-8 w-8 text-sheraton-gold" />}
              <div className="flex flex-col">
                <span className="text-xl font-bold">{tenant?.name || "Hotel"}</span>
                <span className="text-xs text-sheraton-gold font-medium tracking-wide">
                  SPECIAL
                </span>
              </div>
            </Link>
            <p className="text-sm text-gray-300 leading-relaxed">
              Where every moment becomes a special memory. Experience
              unparalleled luxury, personalized service, and exclusive
              privileges that make you truly special.
            </p>
            <div className="flex space-x-4">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:text-sheraton-gold"
              >
                <Facebook className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:text-sheraton-gold"
              >
                <Instagram className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:text-sheraton-gold"
              >
                <Twitter className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:text-sheraton-gold"
              >
                <Youtube className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-sheraton-gold">
              Quick Access
            </h3>
            <nav className="flex flex-col space-y-2">
              <Link
                to="/book"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Book Your Stay
              </Link>
              <Link
                to="/menu"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Digital Menu
              </Link>
              <Link
                to="/spa"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Spa & Wellness
              </Link>
              <Link
                to="/events"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Events & Celebrations
              </Link>
              <Link
                to="/travel"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Travel Experiences
              </Link>
            </nav>
          </div>

          {/* Special Services */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-sheraton-gold">
              Special Services
            </h3>
            <nav className="flex flex-col space-y-2">
              <Link
                to="/concierge"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Personal Concierge
              </Link>
              <Link
                to="/profile"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Loyalty Rewards
              </Link>
              <Link
                to="/shop"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Exclusive Boutique
              </Link>
              <Link
                to="/blog"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Special Community
              </Link>
              <Link
                to="/reviews"
                className="text-sm text-gray-300 hover:text-sheraton-gold transition-colors"
              >
                Share Your Experience
              </Link>
            </nav>
          </div>

          {/* Contact & Newsletter */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-sheraton-gold">
              Stay Connected
            </h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-sm text-gray-300">
                <Phone className="h-4 w-4 text-sheraton-gold" />
                <span>{tenant?.contactPhone || "Coming soon"}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-300">
                <Mail className="h-4 w-4 text-sheraton-gold" />
                <span>{tenant?.contactEmail || "Coming soon"}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-300">
                <MapPin className="h-4 w-4 text-sheraton-gold" />
                <span>{tenant?.contactAddress || "Coming soon"}</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-sheraton-gold">
                Special Offers & Updates
              </p>
              <div className="flex space-x-2">
                <Input
                  type="email"
                  placeholder="Your email"
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                />
                <Button className="sheraton-gradient">Subscribe</Button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-white/10 mt-12 pt-8">
          <div className="grid gap-y-4 md:grid-cols-[1fr_auto] md:items-center">
            <div className="flex w-full items-center justify-center space-x-6 border-b border-white/15 pb-4 text-sm text-gray-300 md:w-auto md:justify-start md:border-b-0 md:border-r md:pb-0 md:pr-6 lg:border-r-0 lg:pr-0">
              {tenant?.hotelClassification && (
                <div className="flex items-start space-x-2 lg:items-center">
                  <Award className="h-6 w-6 shrink-0 text-sheraton-gold lg:h-4 lg:w-4" />
                  <span>{tenant.hotelClassification}-Star Luxury</span>
                </div>
              )}
              <div className="flex items-start space-x-2 lg:items-center">
                <Shield className="h-6 w-6 shrink-0 text-sheraton-gold lg:h-4 lg:w-4" />
                <span>Secure<br className="lg:hidden" />{" "}<span className="whitespace-nowrap">&amp; Private</span></span>
              </div>
              <div className="flex items-start space-x-2 lg:items-center">
                <Heart className="h-6 w-6 shrink-0 text-sheraton-gold lg:h-4 lg:w-4" />
                <span>Guest-Centered</span>
              </div>
            </div>

            <div className="py-2 text-center text-xs text-gray-400 md:col-span-2 md:row-start-2 md:mt-2 md:py-0">
              <p>
                Making every guest feel special through technology, hospitality,
                and personalized experiences.
                <br />
                Your journey to extraordinary begins here.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-gray-300 md:col-start-2 md:row-start-1 lg:flex-nowrap">
              <LegalLink
                to="/privacy"
                className="hover:text-sheraton-gold transition-colors"
              >
                Privacy Policy
              </LegalLink>
              <LegalLink
                to="/terms"
                className="hover:text-sheraton-gold transition-colors"
              >
                Terms of Service
              </LegalLink>
              <LegalLink
                to="/refunds"
                className="hover:text-sheraton-gold transition-colors"
              >
                Refund Policy
              </LegalLink>
              <span className="basis-full text-center lg:basis-auto">
                © {currentYear} {tenant?.name || "Hotel"}. All rights reserved.
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* Floating Feedback Button */}
      <QuickFeedback section="Overall Experience" position="bottom-right" />
    </footer>
  );
};

export default Footer;
