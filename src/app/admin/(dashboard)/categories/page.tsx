import type { Metadata } from "next";
import { requireManager } from "@/lib/admin/auth";
import { adminListCategories } from "@/lib/admin/queries";
import { AdminPageHeader, Panel } from "@/components/admin/admin-page-header";
import { CategoryForm, CategoryList } from "@/components/admin/category-manager";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  await requireManager();
  const categories = await adminListCategories();

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description="Group products for browsing. Lower sort numbers appear first."
      />
      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <Panel title="Add category" className="h-fit">
          <CategoryForm />
        </Panel>
        <Panel title={`All categories (${categories.length})`}>
          <CategoryList categories={categories} />
        </Panel>
      </div>
    </>
  );
}
