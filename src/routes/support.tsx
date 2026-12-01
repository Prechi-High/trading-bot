import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BrandButton, Field, Mark } from "@/components/tradebot/chrome";
import { getSessionEmail } from "@/lib/tradebot/accounts";
import { submitSupportTicketFn } from "@/lib/tradebot/storage";

export const Route = createFileRoute("/support")({
  component: SupportPage,
});

function SupportPage() {
  const [email, setEmail] = useState(() => getSessionEmail() ?? "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      const res = await submitSupportTicketFn({ data: { email, subject, message } });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setTicketId(res.ticketId);
      setSubject("");
      setMessage("");
      toast.success(`Support request ${res.ticketId} saved.`);
    } catch {
      toast.error("Could not send support request.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-brand-mist px-4 py-6 text-ink sm:px-5 sm:py-8">
      <div className="mx-auto max-w-xl">
        <Mark />
        <section id="support" className="mt-6 rounded-3xl border border-line bg-surface p-5 sm:mt-8 sm:p-6">
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Support</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate">
            Need help with your Ally Invest account, deposits, or withdrawals? Send a message below and our team will review it.
          </p>
          {ticketId ? (
            <div className="mt-5 rounded-2xl border border-success/30 bg-success/10 p-4 text-sm">
              <p className="font-semibold text-success">Request received ({ticketId})</p>
              <p className="mt-1 text-slate">Your message has been saved to the database.</p>
              <button
                type="button"
                onClick={() => setTicketId(null)}
                className="mt-3 text-sm font-semibold text-brand"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <Field
                label="Email Address"
                icon="mail"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <Field
                label="Subject"
                type="text"
                required
                placeholder="What do you need help with?"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              />
              <label className="block">
                <span className="text-sm font-semibold">Message</span>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Describe your question or issue..."
                  className="mt-2 w-full rounded-xl border border-line bg-surface p-3 text-base outline-none focus:border-brand sm:text-sm"
                />
              </label>
              <BrandButton type="submit" disabled={sending}>
                {sending ? "Sending..." : "Send Support Request"}
              </BrandButton>
            </form>
          )}
          <div className="mt-6 border-t border-line pt-4">
            <Link to="/login" className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-line px-4 text-sm font-semibold text-ink sm:w-auto">
              Back to Log In
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
