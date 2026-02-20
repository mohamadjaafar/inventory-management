'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Package, LogOut, User, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import type { UserRole } from '@/types'

export default function Navbar({ user, role, onMenuClick }: { user: { email?: string } | null; role: UserRole; onMenuClick: () => void }) {
  const router = useRouter()
  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login'); router.refresh()
  }

  return (
    <nav className="sticky top-0 z-40 w-full border-b bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center px-4 gap-4">
        <button onClick={onMenuClick} className="lg:hidden p-2 rounded-md hover:bg-gray-100"><Menu className="h-5 w-5" /></button>
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-xl text-blue-700">
          <Package className="h-6 w-6" /><span>StockAI</span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {user && (
            <>
              <Badge variant={role as 'admin' | 'manager' | 'viewer'} className="hidden sm:flex capitalize">{role}</Badge>
              <Link href="/profile">
                <Button variant="ghost" size="sm" className="gap-2">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">{user.email?.split('@')[0]}</span>
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleSignOut}><LogOut className="h-4 w-4" /></Button>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
