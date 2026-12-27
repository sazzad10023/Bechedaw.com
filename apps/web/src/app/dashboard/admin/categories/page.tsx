"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, ShieldAlert, Trash2, Edit } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface AdminCategory {
  _id: string;
  name: string;
  description?: string;
  image: string;
  isActive: boolean;
  createdAt: string;
}

function ManageCategoriesContent() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingTarget, setEditingTarget] = useState<AdminCategory | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingDescription, setEditingDescription] = useState("");
  const [editingImage, setEditingImage] = useState("");
  const [editingIsActive, setEditingIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createImage, setCreateImage] = useState("");
  const [createIsActive, setCreateIsActive] = useState(true);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiRequest<AdminCategory[]>("/api/admin/categories");
      setCategories(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: "DELETE" });
      toast.success("Category deleted");
      setDeleteTarget(null);
      void loadCategories();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete category");
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/categories/${editingTarget._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editingName.trim(),
          description: editingDescription.trim(),
          image: editingImage.trim(),
          isActive: editingIsActive,
        }),
      });
      toast.success("Category updated");
      setEditingTarget(null);
      void loadCategories();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update category");
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async () => {
    if (!createName.trim()) {
      toast.error("Category name is required");
      return;
    }
    setCreating(true);
    try {
      await apiRequest("/api/admin/categories", {
        method: "POST",
        body: JSON.stringify({
          name: createName.trim(),
          description: createDescription.trim(),
          image: createImage.trim(),
          isActive: createIsActive,
        }),
      });
      toast.success("Category created");
      setCreateName("");
      setCreateDescription("");
      setCreateImage("");
      setCreateIsActive(true);
      void loadCategories();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create category");
    } finally {
      setCreating(false);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Manage Categories"
      subtitle="Create, edit, activate/deactivate, and delete product categories."
    >
      <div className="mb-6 rounded-xl border border-border bg-card p-6 shadow-xs">
        <h3 className="mb-4 text-base font-semibold text-foreground">Create Category</h3>
        <form onSubmit={(e) => { e.preventDefault(); void handleCreate(); }} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Name</label>
              <Input
                required
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. Electronics"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Image URL</label>
              <Input
                required
                value={createImage}
                onChange={(e) => setCreateImage(e.target.value)}
                placeholder="https://example.com/category-image.jpg"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Description</label>
            <textarea
              value={createDescription}
              onChange={(e) => setCreateDescription(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Describe this category..."
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={createIsActive}
              onChange={(e) => setCreateIsActive(e.target.checked)}
              className="accent-primary"
            />
            <label className="text-sm text-foreground">Active category</label>
          </div>
          <Button type="submit" disabled={creating || !createName.trim()} className="gap-2">
            {creating && <span className="h-4 w-4 animate-spin">⟳</span>}
            Create Category
          </Button>
        </form>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">No categories yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first category above.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {categories.map((cat) => (
                <tr key={cat._id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {cat.name}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground truncate max-w-xs">
                    {cat.description ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={cat.isActive ? "default" : "secondary"}
                      className="capitalize"
                    >
                      {cat.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(cat.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {editingTarget?._id === cat._id ? (
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={handleSaveEdit}
                            disabled={saving}
                            className="gap-1"
                          >
                            {saving ? "Saving..." : "Save"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingTarget(null)}
                            className="gap-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingTarget(cat);
                              setEditingName(cat.name);
                              setEditingDescription(cat.description ?? "");
                              setEditingImage(cat.image);
                              setEditingIsActive(cat.isActive);
                            }}
                            className="gap-1"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setDeleteTarget({ id: cat._id, name: cat.name })}
                            className="gap-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setEditingTarget(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md bg-card rounded-xl border border-border shadow-xl p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Edit Category</h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Name</label>
                <Input
                  required
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Description</label>
                <textarea
                  value={editingDescription}
                  onChange={(e) => setEditingDescription(e.target.value)}
                  rows={3}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Image URL</label>
                <Input
                  required
                  value={editingImage}
                  onChange={(e) => setEditingImage(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingIsActive}
                  onChange={(e) => setEditingIsActive(e.target.checked)}
                  className="accent-primary"
                />
                <label className="text-sm text-foreground">Active category</label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingTarget(null)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="default"
                onClick={handleSaveEdit}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete Category: "${deleteTarget.name}"` : ""}
        description={
          deleteTarget
            ? "This category cannot be deleted if it has active listings attached. You will be notified if deletion is blocked."
            : ""
        }
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}

export default function ManageCategoriesPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <ManageCategoriesContent />
    </AuthGuard>
  );
}
