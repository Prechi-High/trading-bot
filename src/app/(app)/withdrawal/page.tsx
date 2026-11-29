"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mockWallet } from "@/lib/mock/data";

export default function WithdrawalPage() {
  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Withdraw</h1>
        <p className="text-muted-foreground mt-1">Request a withdrawal from your available balance</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Available to Withdraw</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-semibold tabular-nums">${mockWallet.withdrawable.toFixed(2)}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Withdrawal Amount</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (USD)</Label>
            <Input id="amount" type="number" placeholder="0.00" />
          </div>
          <div className="text-sm text-muted-foreground">
            Minimum: $10.00 • Fee: 2%
          </div>
          <Button className="w-full">Continue</Button>
        </CardContent>
      </Card>
    </div>
  );
}
