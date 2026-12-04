import { redirect } from "next/navigation";

/** The dashboard opens on the orders table (D2). */
export default function Home() {
  redirect("/orders");
}
