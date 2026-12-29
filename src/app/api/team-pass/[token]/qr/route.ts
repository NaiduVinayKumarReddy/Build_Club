import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getTeamPass } from "@/lib/data/team-passes";
import { siteUrl } from "@/lib/utilities/site-url";

export const dynamic = "force-dynamic";

const PRIVATE = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

/** The QR code of an approved team. It holds the address of the team's pass. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const pass = await getTeamPass(token);
  if (!pass?.valid) {
    return NextResponse.json({ error: "Pass not found." }, { status: 404, headers: PRIVATE });
  }
  const image = await QRCode.toBuffer(`${siteUrl()}/team-pass/${token}`, {
    width: 1024,
    margin: 4,
    errorCorrectionLevel: "M",
    color: { dark: "#122321", light: "#FFFFFF" },
  });
  return new NextResponse(new Uint8Array(image), {
    headers: {
      ...PRIVATE,
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="${pass.teamId}.png"`,
    },
  });
}
