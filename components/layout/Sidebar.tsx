'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Package, BarChart3, Users, Brain, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'viewer'] },
  { href: '/inventory', label: 'Inventory', icon: Package, roles: ['admin', 'manager', 'viewer'] },
  { href: '/ai-insights', label: 'AI Insights', icon: Brain, roles: ['admin', 'manager', 'viewer'] },
  { href: '/reports', label: 'Reports', icon: BarChart3, roles: ['admin', 'manager'] },
  { href: '/users', label: 'User Management', icon: Users, roles: ['admin'] },
]

export default function Sidebar({ open, onClose, role }: { open: boolean; onClose: () => void; role: UserRole }) {
  const pathname = usePathname()
  const allowed = navItems.filter(i => i.roles.includes(role))

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}
      <aside className={cn('fixed top-16 left-0 z-40 h-[calc(100vh-4rem)] w-64 bg-white border-r transition-transform duration-200 lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex items-center justify-between p-4 lg:hidden">
          <span className="font-semibold text-gray-700">Menu</span>
          <button onClick={onClose}><X className="h-4 w-4" /></button>
        </div>
        <nav className="p-4 space-y-1">
          {allowed.map(item => {
            const Icon = item.icon
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link key={item.href} href={item.href} onClick={onClose}
                className={cn('flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900')}>
                <Icon className="h-5 w-5 flex-shrink-0" />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="absolute bottom-4 left-4 right-4 rounded-lg bg-blue-50 p-3 text-sm">
          <p className="font-medium text-blue-700 flex items-center gap-1"><Brain className="h-4 w-4" /> AI-Powered</p>
          <p className="text-blue-600 text-xs mt-1">Smart reorder suggestions, demand forecasting & anomaly detection</p>
        </div>
      </aside>
    </>
  )
}
