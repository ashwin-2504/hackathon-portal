"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { createCommittee } from "@/app/actions/committee";
import { toast } from "sonner";
import { Users, ArrowRight, ArrowLeft, ShieldCheck, Building2 } from "lucide-react";

export default function CreateCommitteePage() {
  const router = useRouter();
  const { data: session } = useSession();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [department, setDepartment] = useState("Computer Engineering");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  if (session?.user?.studentType === "EXTERNAL") {
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border bg-card p-8 space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Building2 className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">PREC Internal Portal</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Department committee registration is restricted to Pravara Rural Engineering College faculty and enrolled students. External participants can explore open events and manage teams from the Student Dashboard.
          </p>
          <div className="pt-2">
            <Button asChild size="sm" className="font-bold text-xs">
              <Link href="/dashboard">Go to Student Dashboard</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isSlugManuallyEdited) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "")
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await createCommittee({
        name,
        slug,
        department,
        description,
        contactEmail,
        logoUrl,
      });

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Committee created successfully.");
        router.push("/organizer/dashboard");
      }
    } catch {
      toast.error("Failed to create committee.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container max-w-2xl py-12 px-4 sm:px-8 space-y-6">
      <Button asChild variant="ghost" size="sm" className="gap-1.5 text-xs font-semibold">
        <Link href="/organizer/dashboard">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Department Hub
        </Link>
      </Button>

      <div>
        <span className="text-xs font-bold text-primary uppercase tracking-wider">
          Pravara Rural Engineering College, Loni
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
          Create Department Committee
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Register a departmental organizing body or student association to host college and state-level hackathons.
        </p>
      </div>

      <Card className="border bg-card shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Committee Details
          </CardTitle>
          <CardDescription className="text-xs">
            Specify committee identity, department affiliation, and official contact details
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-semibold">Committee / Association Name *</Label>
              <Input
                id="name"
                placeholder="e.g. CESA (Computer Engineering Students Association)"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
                disabled={isSubmitting}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="department" className="text-xs font-semibold">Engineering Branch</Label>
                <select
                  id="department"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-primary"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  disabled={isSubmitting}
                >
                  <option value="Computer Engineering">Computer Engineering</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="AI & Data Science">AI & Data Science</option>
                  <option value="Automation & Robotics">Automation & Robotics</option>
                  <option value="Electronics & Telecommunication">E & TC</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                  <option value="Civil Engineering">Civil Engineering</option>
                  <option value="Chemical Engineering">Chemical Engineering</option>
                  <option value="Inter-Departmental">Inter-Departmental / Central</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="slug" className="text-xs font-semibold">Identifier Slug *</Label>
                <Input
                  id="slug"
                  placeholder="cesa-computer"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setIsSlugManuallyEdited(true);
                  }}
                  required
                  disabled={isSubmitting}
                  className="text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold">Official Contact / Notice Email *</Label>
              <Input
                id="email"
                type="email"
                placeholder="cesa.computer@pravaraengg.org.in"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
                disabled={isSubmitting}
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="desc" className="text-xs font-semibold">Description & Objective</Label>
              <Textarea
                id="desc"
                rows={3}
                placeholder="Describe the student association, executive members, faculty coordinators, and annual sprint goals..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSubmitting}
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="logo" className="text-xs font-semibold">Logo or Emblem Image URL</Label>
              <Input
                id="logo"
                type="url"
                placeholder="https://..."
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                disabled={isSubmitting}
                className="text-xs"
              />
            </div>

            <div className="pt-2">
              <Button type="submit" className="w-full gap-2 font-bold text-xs" disabled={isSubmitting}>
                {isSubmitting ? "Creating Committee..." : "Create Committee"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
