import { createAccounts } from "./accounts";

/** Sign-in through accounts.holocaustio.org. A sign-in that doesn't finish lands on the front page, where the header says so. */
export const accounts = createAccounts({ siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000" });
