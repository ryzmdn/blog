"use client";

import { usePathname } from "next/navigation";
import { SiteNav } from "@/components/site-nav";
import Footer from "@/components/footer";

export function PublicChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteNav />
      {children}
      <Footer />
    </>
  );
}
