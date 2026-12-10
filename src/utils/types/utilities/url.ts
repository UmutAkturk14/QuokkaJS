export type QueryParams = {
  [key: string]: string | string[];
};

export interface URLMeta {
  tld: string | null;
  sld: string | null;
  subdomain: string | null;
  queryParamCount: number;
  hasTrailingSlash: boolean;
  fileExtension: string | null;
  isLocalhost: boolean;
  isIPAddress: boolean;
  normalized: string;
}

export interface ParsedURL {
  href: string;
  origin: string;
  protocol: string;
  username: string | null;
  password: string | null;
  host: string;
  hostname: string;
  port: string | null;
  pathname: string;
  search: string;
  searchParams: QueryParams;
  hash: string;
  file: string | null;
  pathSegments: string[];
  isSecure: boolean;
  meta: URLMeta;
}

export interface ParseURLError {
  error: string;
  details: string;
}
