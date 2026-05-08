import { redirect } from "next/navigation";

export default function PrescriptionsPage() {
  redirect("/patient/records");
}
