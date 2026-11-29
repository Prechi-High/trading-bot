"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { mockLevels, mockWallet } from "@/lib/mock/data";

export default function AutoTradePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Auto Trade</h1>
        <p className="text-muted-foreground mt-1">Activate a trading plan using your deposit balance</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {mockLevels.map((level) => (
          <Card key={level.id} className={level.status === "active" ? "border-primary" : ""}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{level.name}</CardTitle>
                <Badge variant={level.status === "available" ? "default" : "secondary"}>
                  {level.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Range</p>
                  <p className="font-medium">{level.min === 0 ? "Free" : `$${level.min}${level.max ? `–$${level.max}` : "+"}`}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Daily Rate</p>
                  <p className="font-medium">{level.rate}%</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Duration</p>
                  <p className="font-medium">{level.duration} days</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Available</p>
                  <p className="font-medium">${mockWallet.trading.toFixed(0)}</p>
                </div>
              </div>
              <Button 
                className="w-full" 
                disabled={level.status === "locked"}
                variant={level.status === "active" ? "outline" : "default"}
              >
                {level.status === "active" ? "Currently Active" : level.status === "locked" ? "Locked" : "Activate Plan"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
