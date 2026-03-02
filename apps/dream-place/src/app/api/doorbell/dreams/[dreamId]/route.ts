import { NextRequest, NextResponse } from "next/server";
import { isDbAvailable } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { emitCafeEvent } from "@/lib/cafeEvents";
import { MOCK_CAFE_ID, MOCK_DOORBELL_DREAMS } from "@/data/mockCafe";
import { i18nMiddleware } from "@dreamhub/i18n/middleware";

// DELETE /api/doorbell/dreams/[dreamId] — delete my doorbell dream
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ dreamId: string }> }
) {
  const i18n = i18nMiddleware(request);
  const { dreamId } = await params;
  const now = new Date().toISOString();

  if (!isDbAvailable()) {
    // Mock mode: verify ownership via X-User-Id header or fallback
    const requestUserId = request.headers.get("x-user-id");
    const dream = MOCK_DOORBELL_DREAMS.find((d) => d.id === dreamId);

    if (dream && requestUserId && dream.userId !== requestUserId) {
      return NextResponse.json(
        { error: "Forbidden: you can only delete your own dream" },
        { status: 403 }
      );
    }

    emitCafeEvent({
      type: "dream-deleted",
      cafeId: MOCK_CAFE_ID,
      payload: { dreamId },
      timestamp: now,
    });
    return NextResponse.json({ success: true, dreamId, meta: i18n.meta });
  }

  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: i18n.t("error.unauthorized"), meta: i18n.meta }, { status: 401 });
  }

  // TODO: Prisma delete with ownership check — for now verify against mock data
  const dream = MOCK_DOORBELL_DREAMS.find((d) => d.id === dreamId);
  if (dream && dream.userId !== userId) {
    return NextResponse.json(
      { error: "Forbidden: you can only delete your own dream" },
      { status: 403 }
    );
  }

  emitCafeEvent({
    type: "dream-deleted",
    cafeId: MOCK_CAFE_ID,
    payload: { dreamId },
    timestamp: now,
  });

  return NextResponse.json({ success: true, dreamId, meta: i18n.meta });
}
