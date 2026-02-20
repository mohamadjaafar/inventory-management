'use client'
import { useState, useEffect } from 'react'
import { User, Save, Loader2, Shield, Settings, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import type { Profile, UserRole } from '@/types'

const roleInfo: Record<UserRole, { icon: React.ReactNode; label: string; description: string; color: string }> = {
  admin: { icon: <Shield className="h-4 w-4" />, label: 'Admin', description: 'Full access to all features including user management', color: 'text-red-600 bg-red-50' },
  manager: { icon: <Settings className="h-4 w-4" />, label: 'Manager', description: 'Can add, edit, and manage inventory and view reports', color: 'text-blue-600 bg-blue-50' },
  viewer: { icon: <Eye className="h-4 w-4" />, label: 'Viewer', description: 'Read-only access to inventory', color: 'text-gray-600 bg-gray-100' },
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setEmail(user.email || '')
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        if (prof) {
          setProfile(prof)
          setFullName(prof.full_name || '')
          setUsername(prof.username || '')
        }
      }
      setLoading(false)
    }
    load()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError(''); setSaved(false)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error: err } = await supabase.from('profiles')
      .update({ full_name: fullName || null, username: username || null })
      .eq('id', user.id)

    if (err) { setError(err.message) } else { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    setSaving(false)
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Loading profile...</div>

  const role = profile?.role || 'viewer'
  const info = roleInfo[role]

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><User className="h-6 w-6 text-blue-600" />Profile</h1>
        <p className="text-gray-500 text-sm">Manage your account information</p>
      </div>

      {/* Role Card */}
      <Card>
        <CardContent className="pt-6">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl ${info.color}`}>
            {info.icon}
            <div>
              <p className="font-semibold">{info.label}</p>
              <p className="text-sm opacity-80">{info.description}</p>
            </div>
            <Badge variant="outline" className="ml-auto">{role}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Profile Form */}
      <Card>
        <CardHeader><CardTitle className="text-base">Account Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input value={email} disabled className="mt-1 bg-gray-50 text-gray-500" />
              <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
            </div>
            <div>
              <Label>Full Name</Label>
              <Input
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="mt-1"
                placeholder="Your full name"
              />
            </div>
            <div>
              <Label>Username</Label>
              <Input
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="mt-1"
                placeholder="username"
              />
            </div>
            {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}
            {saved && <div className="bg-green-50 text-green-700 text-sm px-4 py-3 rounded-lg">Profile updated successfully!</div>}
            <Button type="submit" disabled={saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Account Info */}
      <Card>
        <CardHeader><CardTitle className="text-base">Account Info</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between py-2 border-b">
            <span className="text-gray-500">User ID</span>
            <span className="text-gray-900 font-mono text-xs">{profile?.id?.slice(0, 8)}...</span>
          </div>
          <div className="flex justify-between py-2 border-b">
            <span className="text-gray-500">Role</span>
            <span className="font-medium capitalize">{role}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-500">Member since</span>
            <span>{profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '—'}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
