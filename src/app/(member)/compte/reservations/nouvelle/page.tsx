import { redirect } from "next/navigation";

export default function NewBookingRedirect() {
  redirect("/reservation");
}
