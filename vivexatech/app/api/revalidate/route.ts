import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tag = searchParams.get("tag");
  const path = searchParams.get("path");

  try {
    if (tag) {
      try {
        revalidateTag(tag, { expire: 0 });
      } catch {
        // Fallback for revalidateTag
      }
    }

    if (path) {
      revalidatePath(path);
    } else {
      revalidatePath("/", "layout");
    }

    return NextResponse.json({
      revalidated: true,
      tag: tag || null,
      path: path || "/",
      now: Date.now(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Revalidation failed" },
      { status: 500 },
    );
  }
}
