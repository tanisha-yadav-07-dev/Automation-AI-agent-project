import ConfirmAgreement from "@/components/ConfirmAgreement";

export const metadata = {
  title: "Confirm Workmate Agreement",
  robots: { index: false, follow: false }
};

export default async function ConfirmAgreementPage({
  searchParams
}:{
  searchParams:Promise<{token?:string|string[]}>;
}) {
  const params=await searchParams;
  const token=typeof params.token==="string"?params.token:"";
  return (
    <main className="legal-page">
      <a className="legal-back" href="/">← Workmate home</a>
      <ConfirmAgreement token={token}/>
    </main>
  );
}
