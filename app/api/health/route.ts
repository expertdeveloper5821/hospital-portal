import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import mongoose from "mongoose";

export async function GET() {
  const start = Date.now();
  let dbStatus: "ok" | "error" = "error";
  let dbLatencyMs = 0;

  try {
    await connectDB();
    // Ping the DB with a lightweight admin command
    await mongoose.connection.db?.admin().ping();
    dbStatus = "ok";
    dbLatencyMs = Date.now() - start;
  } catch {
    dbLatencyMs = Date.now() - start;
  }

  const healthy = dbStatus === "ok";

  return NextResponse.json(
    {
      status:  healthy ? "healthy" : "degraded",
      version: process.env.npm_package_version ?? "0.1.0",
      uptime:  process.uptime(),
      checks: {
        mongodb: { status: dbStatus, latencyMs: dbLatencyMs },
      },
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 }
  );
}
