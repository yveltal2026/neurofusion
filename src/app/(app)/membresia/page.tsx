import { redirect } from "next/navigation";

export const metadata = { title: "Plan y Membresía" };

export default async function MembresiaPage({
  searchParams,
}: {
  searchParams: Promise<{ limit?: string }>;
}) {
  const params = await searchParams;
  const query = params.limit ? `?limit=${encodeURIComponent(params.limit)}` : "";
  redirect(`/settings${query}#membresia`);
}
