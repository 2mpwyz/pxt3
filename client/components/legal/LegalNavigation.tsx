import { forwardRef } from "react";
import { Link, useLocation, useNavigate, type Location, type LinkProps } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "../ui/button";

const legalPathPrefixes = ["/privacy", "/terms"];
const legalExactPaths = ["/refunds"];

export const isLegalPath = (pathname: string) =>
  legalExactPaths.includes(pathname) ||
  legalPathPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

export const getLegalOverlayBackground = (location: Location): Location | null => {
  const background = (location.state as { background?: Location } | null)?.background;
  return background && isLegalPath(location.pathname) ? background : null;
};

export const LegalLink = forwardRef<HTMLAnchorElement, Omit<LinkProps, "state">>(function LegalLink({ to, ...props }, ref) {
  const location = useLocation();
  const background = getLegalOverlayBackground(location) ?? location;
  return <Link ref={ref} to={to} state={{ background }} {...props} />;
});

export const LegalBackButton = ({ className }: { className?: string }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const historyIndex = (window.history.state as { idx?: number } | null)?.idx ?? 0;
  const canGoBack = getLegalOverlayBackground(location) !== null || historyIndex > 0;

  return (
    <Button type="button" variant="outline" className={className} onClick={() => (canGoBack ? navigate(-1) : navigate("/"))}>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back
    </Button>
  );
};
