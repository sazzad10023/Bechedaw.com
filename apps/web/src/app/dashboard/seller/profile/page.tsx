"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface SellerProfileData {
  name: string;
  email: string;
  profileImage?: string;
  phone?: string;
  address?: string;
  businessName?: string;
  businessDescription?: string;
}

function SellerProfileContent() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiRequest<SellerProfileData>("/api/users/me");
        if (res.data) {
          setName(res.data.name || "");
          setEmail(res.data.email || "");
          setProfileImage(res.data.profileImage || "");
          setPhone(res.data.phone || "");
          setAddress(res.data.address || "");
          setBusinessName(res.data.businessName || "");
          setBusinessDescription(res.data.businessDescription || "");
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          name,
          profileImage,
          phone,
          address,
          businessName,
          businessDescription,
        }),
      });
      toast.success("Seller profile updated!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      role="seller"
      title="Seller Profile"
      subtitle="Manage your business details and personal contact information."
    >
      {loading ? (
        <div className="space-y-4"><Skeleton className="h-8 w-56" /><Skeleton className="h-40 w-full" /></div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-6 shadow-xs"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Email</label>
              <Input value={email} disabled />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Full Name</label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Business Name</label>
            <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Business Description</label>
            <textarea
              rows={3}
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Phone Number</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Address</label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Profile Image URL</label>
            <Input value={profileImage} onChange={(e) => setProfileImage(e.target.value)} />
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </form>
      )}
    </DashboardShell>
  );
}

export default function SellerProfilePage() {
  return (
    <AuthGuard allowedRoles={["seller"]} requireApprovedSeller>
      <SellerProfileContent />
    </AuthGuard>
  );
}
