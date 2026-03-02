import { NextResponse } from "next/server";
import { z } from "zod";
import { getCoachResponse } from "@/lib/ai-coach";
import { authMiddleware } from "@dreamhub/auth/middleware";
import { i18nMiddleware } from "@dreamhub/i18n/middleware";

const CoachRequestSchema = z.object({
  userMessage: z.string().min(1, "userMessage is required"),
  activityId: z.number().int().min(0),
  activityName: z.string().min(1, "activityName is required"),
  partNumber: z.number().int().min(0).max(4),
  userName: z.string().optional(),
  dreamStatement: z.string().optional(),
  context: z.record(z.unknown()).optional(),
  chatHistory: z
    .array(
      z.object({
        role: z.enum(["user", "coach"]),
        text: z.string(),
      })
    )
    .optional(),
});

export async function POST(request: Request) {
  // Parse JSON body — distinguish malformed JSON from other errors
  let rawBody: unknown;
  try {
    const i18n = i18nMiddleware(request);
    const auth = authMiddleware(request);
    if (!auth.success) {
      return NextResponse.json({ error: i18n.t(auth.status === 403 ? "error.forbidden" : "error.unauthorized"), meta: i18n.meta }, { status: auth.status });
    }
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body" },
      { status: 400 }
    );
  }

  // Validate with Zod
  const parsed = CoachRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request data",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const i18n = i18nMiddleware(request);
    const response = await getCoachResponse(parsed.data);

    return NextResponse.json({ ...response, meta: i18n.meta });
  } catch (error) {
    console.error("[Coach API] Error:", error);
    const i18n = i18nMiddleware(request);
    return NextResponse.json(
      { error: i18n.t("error.serverError"), meta: i18n.meta },
      { status: 500 }
    );
  }
}
