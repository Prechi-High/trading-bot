"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockActiveCycle, mockTransactions } from "@/lib/mock/data";

export default function IncomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Income</h1>
        <p className="text-muted-foreground mt-1">Daily trading returns from your active cycle</p>
      </div>

      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-sm text-muted-foreground">Today&apos;s Income</p>
          <div className="text-5xl font-semibold tracking-tight tabular-nums mt-2">
            ${mockActiveCycle.dailyIncome.toFixed(2)}
          </div>
          <Badge className="mt-4" variant="secondary">Level {mockActiveCycle.level} • Active</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Income Events</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {mockTransactions.filter(t => t.type === "income").map((tx) => (
            <div key={tx.id} className="flex items-center justify-between border-b border-border pb-3 last:border-0">
              <div>
                <p className="font-medium">{tx.source}</p>
                <p className="text-sm text-muted-foreground">{tx.date}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-success">+${tx.amount.toFixed(2)}</p>
                <Badge variant="outline" className="text-xs">{tx.status}</Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
