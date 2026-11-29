"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function DepositPage() {
  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Deposit</h1>
        <p className="text-muted-foreground mt-1">Fund your trading balance</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select Network</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="h-16">TRC20</Button>
            <Button variant="outline" className="h-16">BEP20</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Deposit Address</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg bg-muted p-4 font-mono text-sm break-all">
            TXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
          </div>
          <Button variant="outline" className="w-full">Copy Address</Button>
          <div className="text-sm text-muted-foreground">
            Send USDT to this address. Credits are applied after verification.
          </div>
          <Badge>Pending Verification</Badge>
        </CardContent>
      </Card>
    </div>
  );
}
