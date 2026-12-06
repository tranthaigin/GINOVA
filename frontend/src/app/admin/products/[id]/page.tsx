import { AdminProductForm } from "@/components/AdminProductForm";

export default async function EditAdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminProductForm productId={Number(id)} />;
}
