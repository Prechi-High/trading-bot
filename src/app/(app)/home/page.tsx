"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { mockWallet, mockActiveCycle, mockUser } from "@/lib/mock/data";
import { ArrowRight, Clock, Wallet, TrendingUp, Users } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  const nextReset = new Date(mockActiveCycle.nextReset);
  const hoursUntil = Math.max(0, Math.floor((nextReset.getTime() - Date.now()) / 3600000));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Good afternoon, {mockUser.name.split(" ")[0]}</h1>
        <p className="text-muted-foreground mt-1">Your automated trading cycle is active</p>
      </div>

      <Card className="overflow-hidden border-border">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-medium">AI Trading Simulation</h2>
              <p className="text-sm text-muted-foreground">Level {mockActiveCycle.level} • Active cycle</p>
            </div>
            <Badge variant="secondary" className="bg-success/10 text-success border-success/20">
              Live
            </Badge>
          </div>
          <div className="h-32 rounded-lg bg-gradient-to-br from-muted to-background border border-border flex items-center justify-center">
            <div className="text-center">
              <div className="text-4xl font-semibold tracking-tight tabular-nums">
                +${mockActiveCycle.dailyIncome.toFixed(2)}
              </div>
              <p className="text-sm text-muted-foreground mt-1">Today&apos;s projected income</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Wallet className="h-4 w-4" /> Withdrawable
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tabular-nums">${mockWallet.withdrawable.toFixed(2)}</div>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link href="/account">Withdraw <ArrowRight className="ml-1 h-3 w-3" /></Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" /> Trading Balance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tabular-nums">${mockWallet.trading.toFixed(2)}</div>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link href="/auto-trade">Activate Plan <ArrowRight className="ml-1 h-3 w-3" /></Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="rounded-full bg-muted p-3">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Next income reset</p>
              <p className="text-xl font-semibold">{hoursUntil}h remaining</p>
            </div>
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Referral Milestone</p>
                  <p className="text-sm text-muted-foreground">{mockUser.totalReferrals} of 5 for next reward</p>
                </div>
              </div>
              <Button size="sm" asChild>
                <Link href="/referral">View</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
