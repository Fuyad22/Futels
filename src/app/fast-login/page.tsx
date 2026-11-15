import { redirect } from "next/navigation";

// The test address from before /login became the faster form.
export default function FastLoginPage() {
  redirect("/login");
}
