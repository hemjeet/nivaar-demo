import { redirect } from "next/navigation";

export default function TrustRedirectPage() {
  redirect("/verify");
}
