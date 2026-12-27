import Link from "next/link";
import ConfirmAgreement from "@/components/ConfirmAgreement";

export const metadata = {
  title: "Confirm Workmate Agreement",
  robots: { index: false, follow: false }
};

export default function ConfirmAgreementPage() {
  return (
    <main className="legal-page">
      <Link className="legal-back" href="/">← Workmate home</Link>
      <ConfirmAgreement/>
    </main>
  );
}
