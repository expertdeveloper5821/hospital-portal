import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import BookAppointmentClient from "@/components/patient/book/BookAppointmentClient";

export default async function BookAppointmentPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <BookAppointmentClient />;
}
