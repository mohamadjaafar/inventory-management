'use client'
import { useState, useEffect } from 'react'
import { Users, Shield, Eye, Settings, UserCheck } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { Profile, UserRole } from '@/types'

const roleIcon: Record<UserRole, React.ReactNode> = {
  admin: <Shield className="h-4 w-4 text-red-500" />,
  manager: <Settings className="h-4 w-4 text-blue-500" />,
  viewer: <Eye className="h-4 w-4 text-gray-400" />,
}

const roleBadgeClass: Record<UserRole, string> = {
  admin: 'bg-red-100 text-red-700',
  manager: 'bg-blue-100 text-blue-700',
  viewer: 'bg-gray-100 text-gray-600',
}

export default function UsersPage() {
  const [users, setUsers] = useState<Profile[]>([])
  const [currentUserId, setCurrentUserId] = useState('')
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) setCurrentUserId(user.id)
      const { data } = await supabase.from('profiles').select('*').order('created_at')
      setUsers(data || [])
      setLoading(false)
    }
    load()
  }, [])

  const updateRole = async (userId: string, newRole: UserRole) => {
    setUpdating(userId)
    const supabase = createClient()
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u))
    setUpdating(null)
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Loading users...</div>

  const adminCount = users.filter(u => u.role === 'admin').length
  const managerCount = users.filter(u => u.role === 'manager').length
  const viewerCount = users.filter(u => u.role === 'viewer').length

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Users className="h-6 w-6 text-blue-600" />User Management</h1>
        <p className="text-gray-500 text-sm">Manage roles and access levels for your team</p>
      </div>

      {/* Role Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Admins', count: adminCount, icon: <Shield className="h-5 w-5 text-red-500" />, bg: 'bg-red-50', desc: 'Full access' },
          { label: 'Managers', count: managerCount, icon: <Settings className="h-5 w-5 text-blue-500" />, bg: 'bg-blue-50', desc: 'Edit & reports' },
          { label: 'Viewers', count: viewerCount, icon: <Eye className="h-5 w-5 text-gray-400" />, bg: 'bg-gray-50', desc: 'Read only' },
        ].map(({ label, count, icon, bg, desc }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-4">
              <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center mb-2`}>{icon}</div>
              <p className="text-2xl font-bold text-gray-900">{count}</p>
              <p className="text-sm font-medium text-gray-700">{label}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Role Permissions Guide */}
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><UserCheck className="h-4 w-4" />Role Permissions</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            {[
              { role: 'admin', perms: ['View inventory', 'Add / edit items', 'Delete items', 'Adjust stock', 'View reports', 'Manage users', 'AI insights'] },
              { role: 'manager', perms: ['View inventory', 'Add / edit items', 'Adjust stock', 'View reports', 'AI insights'] },
              { role: 'viewer', perms: ['View inventory'] },
            ].map(({ role, perms }) => (
              <div key={role} className="border rounded-lg p-3">
                <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium mb-2 ${roleBadgeClass[role as UserRole]}`}>
                  {roleIcon[role as UserRole]}{role.charAt(0).toUpperCase() + role.slice(1)}
                </div>
                <ul className="space-y-1">
                  {perms.map(p => (
                    <li key={p} className="flex items-center gap-1.5 text-gray-600">
                      <span className="text-green-500">✓</span>{p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader><CardTitle className="text-base">All Users ({users.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {users.map(user => (
              <div key={user.id} className="flex items-center gap-4 py-3 border-b last:border-0">
                <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-700 font-semibold text-sm">
                    {(user.full_name || user.username || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{user.full_name || user.username || 'Unknown'}</p>
                  {user.username && user.full_name && <p className="text-xs text-gray-400">@{user.username}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {user.id === currentUserId && <Badge variant="outline" className="text-xs">You</Badge>}
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${roleBadgeClass[user.role]}`}>
                    {roleIcon[user.role]}{user.role}
                  </span>
                </div>
                {user.id !== currentUserId && (
                  <Select
                    value={user.role}
                    onValueChange={(v) => updateRole(user.id, v as UserRole)}
                    disabled={updating === user.id}
                  >
                    <SelectTrigger className="w-28 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="viewer">Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                {user.id === currentUserId && (
                  <Button variant="ghost" size="sm" disabled className="w-28 text-xs h-8 text-gray-400">Your account</Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
