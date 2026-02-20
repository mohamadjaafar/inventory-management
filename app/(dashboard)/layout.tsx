'use client'
import { useState, useEffect } from 'react'
import Navbar from '@/components/layout/Navbar'
import Sidebar from '@/components/layout/Sidebar'
import { createClient } from '@/lib/supabase/client'
import type { UserRole } from '@/types'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [user, setUser] = useState<{ email?: string; id: string } | null>(null)
  const [role, setRole] = useState<UserRole>('viewer')

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        setUser({ email: data.user.email, id: data.user.id })
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
        if (profile) setRole(profile.role as UserRole)
      }
    })
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} role={role} onMenuClick={() => setSidebarOpen(true)} />
      <div className="flex">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} role={role} />
        <main className="flex-1 lg:ml-64 p-6 min-h-[calc(100vh-4rem)]">{children}</main>
      </div>
    </div>
  )
}
