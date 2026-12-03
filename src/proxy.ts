import { NextResponse, type NextRequest } from "next/server";
// The supplier portal is paused. Customer booking history uses a different
// path segment (partner-bookings) and stays accessible.
export function proxy(request: NextRequest) {
  return NextResponse.redirect(
    new URL("/" + request.nextUrl.pathname.split("/")[1], request.url),
    303,
  );
}
export const config = {
  matcher: [
    "/:locale(th|en|zh)/partner/:path*",
    "/:locale(th|en|zh)/partner-login",
    "/:locale(th|en|zh)/partner-signup",
    "/:locale(th|en|zh)/apply/:path*",
    "/:locale(th|en|zh)/wizard/:path*",
  ],
};
