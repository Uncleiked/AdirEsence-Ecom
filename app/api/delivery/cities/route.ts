import { auth } from "@clerk/nextjs/server";
import { states } from "@/lib/commerce/delivery";
import { terminalCities } from "@/lib/commerce/terminal";
import { takeRateLimit } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) return new Response(null, { status: 401 });
  const state = new URL(request.url).searchParams.get("state");
  if (!state || !states.includes(state))
    return new Response(null, { status: 400 });
  if (
    !takeRateLimit({
      key: "courier-cities-" + userId,
      limit: 40,
      windowMs: 60000,
    }).allowed
  )
    return new Response(null, { status: 429 });
  try {
    return Response.json(await terminalCities(state), {
      headers: { "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
