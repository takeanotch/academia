import { forwardRef, type AnchorHTMLAttributes } from "react";
import { Link as RouterLink } from "react-router-dom";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string | { pathname?: string; query?: Record<string, string>; hash?: string };
  prefetch?: boolean;
  scroll?: boolean;
  replace?: boolean;
};

const external = /^(https?:|mailto:|tel:|sms:|blob:|data:|\/\/)/i;

function toHref(href: Props["href"]) {
  if (typeof href === "string") return href;
  const q = href.query ? "?" + new URLSearchParams(href.query).toString() : "";
  return (href.pathname || "") + q + (href.hash || "");
}

/** Remplace `next/link` (même API) au-dessus de React Router. */
const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, prefetch: _p, scroll: _s, replace, ...rest }, ref) {
  const to = toHref(href);
  if (external.test(to) || to.startsWith("#") || rest.target === "_blank" || "download" in rest) {
    return <a ref={ref} href={to} {...rest} />;
  }
  return <RouterLink ref={ref} to={to} replace={replace} {...rest} />;
});

export default Link;
