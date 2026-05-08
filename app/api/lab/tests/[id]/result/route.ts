import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import LabTest from "@/models/LabTest";
import Notification from "@/models/Notification";
import User from "@/models/User";
import mongoose from "mongoose";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { id } = await params;
  let testId: mongoose.Types.ObjectId;
  try { testId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const { resultValues, resultFlag, reportUrl, notes } = await req.json();

  if (!resultFlag || !["NORMAL","ABNORMAL","CRITICAL"].includes(resultFlag)) {
    return NextResponse.json({ error: "resultFlag must be NORMAL, ABNORMAL, or CRITICAL" }, { status: 400 });
  }

  const test = await LabTest.findById(testId);
  if (!test) return NextResponse.json({ error: "Not found" }, { status: 404 });

  test.resultValues = resultValues ?? [];
  test.resultFlag   = resultFlag;
  test.reportUrl    = reportUrl?.trim() || undefined;
  test.notes        = notes?.trim() || undefined;
  test.status       = "COMPLETED";
  await test.save();

  // Notify doctor if CRITICAL
  if (resultFlag === "CRITICAL") {
    try {
      const [patientUser, labAssistant] = await Promise.all([
        User.findById(test.patientId).select("name").lean(),
        User.findById(session.user.userId).select("name").lean(),
      ]);
      await Notification.create({
        userId:  test.doctorId,
        type:    "LAB_CRITICAL",
        message: `CRITICAL result for ${patientUser?.name ?? "patient"}: ${test.testName}. Immediate review required.`,
        link:    `/doctor/patients/${String(test.patientId)}`,
      });
    } catch { /* best effort */ }
  }

  await logAudit(session.user.userId, "LAB_RESULT_RECORDED", "LabTest", String(test._id), {
    testName: test.testName, resultFlag, patientId: String(test.patientId),
  });

  return NextResponse.json({
    _id:          String(test._id),
    status:       test.status,
    resultFlag:   test.resultFlag,
    resultValues: test.resultValues,
    reportUrl:    test.reportUrl ?? null,
    notes:        test.notes    ?? "",
  });
}
