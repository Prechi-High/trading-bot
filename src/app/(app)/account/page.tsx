"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { mockUser, mockWallet } from "@/lib/mock/data";
import { Copy, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function AccountPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
        <p className="text-muted-foreground mt-1">Manage your profile and wallets</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center text-xl font-semibold">
              {mockUser.name[0]}
            </div>
            <div>
              <h2 className="text-xl font-semibold">{mockUser.name}</h2>
              <p className="text-muted-foreground">{mockUser.email}</p>
              <p className="text-sm mt-1">Level {mockUser.level}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Withdrawable Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tabular-nums">${mockWallet.withdrawable.toFixed(2)}</div>
            <Button className="mt-4" asChild>
              <Link href="/withdrawal">Withdraw <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Trading Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tabular-nums">${mockWallet.trading.toFixed(2)}</div>
            <Button className="mt-4" variant="outline" asChild>
              <Link href="/deposit">Deposit <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Referral Code</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <code className="text-lg font-mono">{mockUser.referralCode}</code>
          <Button variant="outline" size="sm">
            <Copy className="h-4 w-4 mr-2" /> Copy
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
