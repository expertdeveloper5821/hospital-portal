import { NextRequest, NextResponse } from "next/server";
import { searchICD10 } from "@/lib/icd10";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  return NextResponse.json(searchICD10(q, 10));
}
