import { ENV } from '@/lib/constants'
import { monadTestnet } from '@/lib/chains'
import { PrivyProvider } from '@privy-io/react-auth'

export const PrivyContext = ({ children }: { children: React.ReactNode }) => {
  if (!ENV.PRIVY_APP_ID) {
    throw new Error('VITE_PRIVY_APP_ID is missing. Add it to .env and restart Vite.')
  }

  return (
    <PrivyProvider
      appId={ENV.PRIVY_APP_ID}
      config={{
        // Embedded wallets and gas sponsorship are scoped to Monad testnet only.
        defaultChain: monadTestnet,
        supportedChains: [monadTestnet],
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'users-without-wallets',
          },
        },
        loginMethods: ['email'],
        appearance: {
          theme: 'dark',
          accentColor: '#D4A843',
        },
      }}
    >
      {children}
    </PrivyProvider>
  )
}
