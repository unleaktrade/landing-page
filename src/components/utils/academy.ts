import { useEffect, useState } from "react";
import { useLocation } from "react-router";

// Keep campaign attribution without forwarding unrelated values like a
// checkout session_id or allowing query parameters to overwrite form fields.
export function campaignParams(search: string) {
  const params = new URLSearchParams(search);
  for (const key of [...params.keys()]) {
    if (!/^(utm_[a-z_]+|source|ref|src)$/.test(key)) params.delete(key);
  }
  return params;
}

export function useAcademyUrl() {
  const { search } = useLocation();
  // The prerendered links have no query string. Add it after hydration.
  const [url, setUrl] = useState("/academy");
  useEffect(() => {
    const query = campaignParams(search).toString();
    setUrl(query ? `/academy?${query}` : "/academy");
  }, [search]);
  return url;
}

declare global {
  interface Window {
    gtag?: (command: "event", name: string) => void;
  }
}
