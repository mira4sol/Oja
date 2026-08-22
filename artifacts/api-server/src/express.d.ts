import type { User as PrivyUser } from "@privy-io/node";
import type { DbUser } from "./db/schema/users";

declare global {
  namespace Express {
    interface Request {
      /** Privy identity — set by privyAuth middleware */
      privyUser?: PrivyUser;
      /** Local account with role — set by privyAuth middleware */
      user?: DbUser;
    }
  }
}

export {};
