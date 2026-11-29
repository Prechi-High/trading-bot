"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { mockUser } from "@/lib/mock/data";
import { Copy } from "lucide-react";

export default function ReferralPage() {
  const progress = (mockUser.totalReferrals / 5) * 100;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Referral</h1>
        <p className="text-muted-foreground mt-1">Invite others and earn milestone rewards</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Referral Link</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-lg bg-muted px-4 py-3 font-mono text-sm">
              aether.app/r/{mockUser.referralCode}
            </code>
            <Button variant="outline" size="icon">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Milestone Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between text-sm">
            <span>{mockUser.totalReferrals} referrals</span>
            <span>5 needed for $25 reward</span>
          </div>
          <Progress value={progress} className="h-2" />
          <Button disabled={progress < 100}>Claim Reward</Button>
        </CardContent>
      </Card>
    </div>
  );
}
