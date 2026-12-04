"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Award, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function VerifyIndexPage() {
  const router = useRouter();
  const [queryId, setQueryId] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const idParam = new URLSearchParams(window.location.search).get("id");
    if (idParam && idParam.trim()) {
      router.replace(`/verify/${encodeURIComponent(idParam.trim())}`);
    }
  }, [router]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryId.trim();
    if (!trimmed) return;
    router.push(`/verify/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="surface-grid flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
            Vivexa Official Verification Portal
          </h1>
          <p className="text-sm text-muted-foreground">
            Verify Vivexa Tech Internship Certificates (<code>VTX-INT-...</code>), VIT Course Certificates (<code>VIT-...</code>), or Employee IDs (<code>12701+</code>).
          </p>
        </div>

        <Card className="shadow-lift">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Award className="h-5 w-5 text-primary" />
              Verify Credential
            </CardTitle>
            <CardDescription>
              Enter a Certificate ID or Employee ID from the printed QR or document.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={queryId}
                  onChange={(e) => setQueryId(e.target.value)}
                  placeholder="e.g. VTX-INT-2026-001, VIT-2026-001, or 12701"
                  className="pl-10 font-mono"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={!queryId.trim()}>
                Verify Credential
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
