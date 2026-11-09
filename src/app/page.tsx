import { redirect } from "next/navigation";

// The app has no public home page: "/" always goes to log in.
export default function Home() {
  redirect("/login");
}
