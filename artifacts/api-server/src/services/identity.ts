import type { User as PrivyUser } from "@privy-io/node";

export function extractEmail(privyUser: PrivyUser): string | null {
  for (const account of privyUser.linked_accounts) {
    if (account.type === "email" && "address" in account && account.address) {
      return account.address;
    }

    if (
      account.type === "google_oauth" &&
      "email" in account &&
      account.email
    ) {
      return account.email;
    }
  }

  return null;
}

export function extractWalletAddress(privyUser: PrivyUser): string | null {
  for (const account of privyUser.linked_accounts) {
    if (account.type === "wallet" && "address" in account && account.address) {
      return account.address;
    }
  }

  return null;
}
