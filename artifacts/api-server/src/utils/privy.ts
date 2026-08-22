import { PrivyClient, type User as PrivyUser } from "@privy-io/node";
import { env } from "./env";

export const privy = new PrivyClient({
  appId: env.PRIVY_APP_ID,
  appSecret: env.PRIVY_APP_SECRET,
});

type PrivyInternal = {
  privyApiClient: {
    users: {
      _get: (userId: string) => Promise<PrivyUser>;
    };
  };
};

export async function resolvePrivyUser(token: string): Promise<PrivyUser> {
  try {
    return await privy.utils().auth().verifyIdentityToken(token);
  } catch {
    const { user_id } = await privy.utils().auth().verifyAccessToken(token);
    return (privy as unknown as PrivyInternal).privyApiClient.users._get(
      user_id,
    );
  }
}
