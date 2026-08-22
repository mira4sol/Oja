import { Toaster as Sonner } from '@/components/ui/sonner'
import { Toaster } from '@/components/ui/toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './AuthContext'
import { AuthGate } from './AuthGate'
import { PrivyContext } from './PrivyContext'

const queryClient = new QueryClient()

export const Providers = ({ children }: { children: React.ReactNode }) => {
  return (
    <PrivyContext>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AuthGate>
            <TooltipProvider>
              {children}
              <Sonner />
              <Toaster />
            </TooltipProvider>
          </AuthGate>
        </AuthProvider>
      </QueryClientProvider>
    </PrivyContext>
  )
}
