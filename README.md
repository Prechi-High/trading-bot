# Aether Trading Platform

Premium automated trading platform built with Next.js, TypeScript, and Tailwind CSS.

## Design System

- Palette: Ink `#111111`, Paper `#F7F7F5`, Surface `#FFFFFF`, Accent `#5B5CE2`
- Typography: Inter
- Navigation: Desktop sidebar + mobile bottom nav
- Philosophy: Restrained, engineered, calm — closer to Apple product design than generic crypto dashboards

## Screens Implemented

- Home Dashboard (AI simulation, wallets, reset countdown, referral milestone)
- Income
- Referral Hub
- Auto Trade Plans
- Account
- Deposit
- Withdrawal

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

- Next.js 16 + TypeScript
- Tailwind CSS + shadcn/ui
- Zustand (ready for state)
- Mock data layer (ready to connect Supabase)

## Next Steps

Connect Supabase for auth, database, and real-time state. Then implement the income engine with Upstash QStash.
