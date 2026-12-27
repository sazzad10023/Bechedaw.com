import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions — Bechedaw.com",
  description: "The terms that govern buying and selling on the Bechedaw.com community marketplace.",
};

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. Acceptance of Terms",
    body: [
      "By creating an account or using Bechedaw.com (“the Marketplace”), you agree to these Terms & Conditions. If you do not agree, please do not use the Marketplace.",
      "Bechedaw.com is a community marketplace for pre-owned goods. We provide the platform, verification, moderation and payment infrastructure; the contract of sale for each item is between the buyer and the seller.",
    ],
  },
  {
    title: "2. Accounts & Roles",
    body: [
      "You must provide accurate information when registering and keep your account credentials secure. You are responsible for all activity under your account.",
      "The Marketplace has three roles: buyers, sellers and administrators. Seller accounts require admin approval before listings can be published. Administrators may suspend or ban accounts that violate these terms.",
    ],
  },
  {
    title: "3. Listings & Moderation",
    body: [
      "Sellers must describe items honestly, including condition, defects and accurate photos. Listings are reviewed by administrators before becoming publicly visible, and we may edit, reject or remove any listing at our discretion.",
      "Prohibited items include illegal goods, counterfeit products, stolen property, weapons, hazardous materials, and anything that infringes another party's rights.",
    ],
  },
  {
    title: "4. Buying & Payments",
    body: [
      "Prices are shown in Bangladeshi Taka (BDT). When you place an order, the final amount is verified on our server against the listing price — the amount charged is the server-verified amount.",
      "Payments are processed securely through Stripe. An order is confirmed only after payment verification succeeds. If a payment fails or is cancelled, the order remains unpaid and the item may be sold to another buyer.",
    ],
  },
  {
    title: "5. Delivery & Order Completion",
    body: [
      "Sellers are responsible for dispatching items as described and buyers for providing an accurate shipping address and contact number.",
      "Buyers confirm delivery from their dashboard. Please inspect your item promptly and contact support before confirming if something is wrong.",
    ],
  },
  {
    title: "6. Reviews",
    body: [
      "Buyers may review completed purchases. Reviews must be honest and based on your actual experience. We may remove reviews that are abusive, fraudulent or unrelated to the transaction.",
    ],
  },
  {
    title: "7. Refunds & Disputes",
    body: [
      "If an item is materially different from its description, contact support within 48 hours of delivery with photos. Verified cases may be refunded to the original payment method; refunds are processed through Stripe and may take several business days to appear.",
      "We may hold or reverse payments in cases of fraud, chargebacks or policy violations.",
    ],
  },
  {
    title: "8. AI Assistant",
    body: [
      "The Bechedaw AI assistant helps you discover listings using natural language. Its recommendations are based on current marketplace data but are not a guarantee of availability, price or quality — always review the listing details before buying.",
    ],
  },
  {
    title: "9. Limitation of Liability",
    body: [
      "The Marketplace is provided “as is”. To the extent permitted by law, Bechedaw.com is not liable for indirect or consequential losses arising from transactions between buyers and sellers. Nothing in these terms limits liability that cannot be limited under applicable law.",
    ],
  },
  {
    title: "10. Changes & Contact",
    body: [
      "We may update these terms from time to time; continued use of the Marketplace after changes take effect constitutes acceptance of the updated terms.",
      "Questions about these terms? Reach us via the Contact page or at support@bechedaw.com.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
          <FileText className="h-5 w-5" />
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Terms &amp; Conditions</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: December 2026 · Please read these terms before buying or selling on
          Bechedaw.com.
        </p>
      </div>

      <article className="space-y-8 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph.slice(0, 32)} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <p className="border-t border-border pt-6 text-sm text-muted-foreground">
          Still have questions?{" "}
          <Link href="/contact" className="font-medium text-primary hover:underline">
            Contact our support team
          </Link>
          .
        </p>
      </article>
    </main>
  );
}
