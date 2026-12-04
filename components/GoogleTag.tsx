import Script from "next/script";

/** Google Tag Manager container ID (Install Google tag). */
export const GTM_ID = "GTM-NM2B9QB9";

/**
 * Official Google tag for the GTM web container — once in the root layout only.
 * @see https://support.google.com/tagmanager/answer/14847097
 */
export default function GoogleTag() {
  return (
    <>
      <Script
        id="google-tag-gtm"
        src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
        strategy="beforeInteractive"
      />
      <Script id="google-tag-datalayer" strategy="beforeInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
        `}
      </Script>
    </>
  );
}
