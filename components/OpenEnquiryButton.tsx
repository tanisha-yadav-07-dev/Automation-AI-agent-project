"use client";

export default function OpenEnquiryButton() {
  function openEnquiry() {
    window.dispatchEvent(new Event("workmate:open-enquiry"));
  }

  return (
    <button className="header-link" type="button" onClick={openEnquiry}>
      Send message <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    </button>
  );
}
