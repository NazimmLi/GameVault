import { Link, useParams } from 'react-router-dom';

const CONTENT: Record<string, { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }> = {
  about: {
    title: 'About GameVault',
    subtitle: 'A full-stack digital gaming marketplace built for Software Engineering evaluation.',
    sections: [
      {
        heading: 'Multi-Seller Price Transparency',
        body: 'GameVault models a real digital key marketplace where multiple independent verified sellers compete on price, region availability, and fulfillment speed for every catalog title.',
      },
      {
        heading: 'Simulated Transactions & Demo Keys',
        body: 'No real money is ever processed and no real credit card information is collected. Every checkout runs through a server-side mock payment service and generates clearly labeled DEMO-XXXX-XXXX-XXXX codes for demonstration.',
      },
    ],
  },
  contact: {
    title: 'Contact Support',
    subtitle: 'Academic project support & marketplace inquiries.',
    sections: [
      {
        heading: 'Customer Order Help',
        body: 'For simulated order history, demo key lookups, or account assistance, sign in to your Account Dashboard to view itemized receipts and generated DEMO codes.',
      },
      {
        heading: 'Course Evaluation Contact',
        body: 'See the project README.md and API_DOCUMENTATION.md in the repository root for complete setup, MySQL schema instructions, and PHP 8.2+ REST API reference.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Educational marketplace simulation policy.',
    sections: [
      {
        heading: 'Simulated Commerce Notice',
        body: 'All prices, seller listings, payment authorizations, and generated activation codes on GameVault are strictly simulated for software engineering coursework. Generated keys are prefixed with DEMO- and are not genuine third-party software licenses.',
      },
      {
        heading: 'Account & Role Governance',
        body: 'Registered users receive customer access for shopping, checkout, and viewing their own order history. Administrative catalog and banner controls require server-verified administrator authorization.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How GameVault handles account and order records.',
    sections: [
      {
        heading: 'Password & Session Protection',
        body: 'User passwords are never stored in plaintext. The PHP backend hashes passwords with bcrypt via password_hash() and verifies them with password_verify(). Authentication tokens are hashed with SHA-256 before database persistence.',
      },
      {
        heading: 'Zero Payment Card Retention',
        body: 'Because checkout uses a simulated mock payment service, GameVault does not ask for, transmit, or store real payment card numbers or CVV codes.',
      },
    ],
  },
};

export function InfoPage() {
  const { slug = 'about' } = useParams();
  const page = CONTENT[slug] || CONTENT.about;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2 pb-6 border-b border-white/8">
        <h1 className="font-display text-3xl font-bold text-white">{page.title}</h1>
        <p className="text-sm text-[#a69fc6]">{page.subtitle}</p>
      </div>

      <div className="space-y-6">
        {page.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">{sec.heading}</h2>
            <p className="text-sm text-[#cfc9e8] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>

      <div className="pt-4">
        <Link
          to="/store"
          className="inline-flex px-5 py-2.5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white transition-colors"
        >
          Return to Store
        </Link>
      </div>
    </div>
  );
}
