'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Pencil, Package, MapPin, Tag, History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import type { InventoryItem, InventoryLog, UserRole } from '@/types'

export default function ItemDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [item, setItem] = useState<InventoryItem | null>(null)
  const [logs, setLogs] = useState<InventoryLog[]>([])
  const [role, setRole] = useState<UserRole>('viewer')
  const [adjustQty, setAdjustQty] = useState('')
  const [adjustNote, setAdjustNote] = useState('')
  const [adjusting, setAdjusting] = useState(false)

  useEffect(() => {
    const fetch = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (profile) setRole(profile.role as UserRole)
      }
      const { data } = await supabase.from('inventory_items').select('*').eq('id', id).single()
      setItem(data)
      const { data: logData } = await supabase.from('inventory_logs').select('*, profiles(full_name)').eq('item_id', id).order('created_at', { ascending: false }).limit(10)
      setLogs(logData || [])
    }
    fetch()
  }, [id])

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!item) return
    setAdjusting(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const newQty = parseInt(adjustQty)
    const newStatus = newQty <= 0 ? 'in_stock' : newQty <= item.min_quantity ? 'low_stock' : item.status === 'low_stock' ? 'in_stock' : item.status
    await supabase.from('inventory_items').update({ quantity: newQty, status: newStatus }).eq('id', id)
    await supabase.from('inventory_logs').insert({ item_id: id, user_id: user!.id, action: 'adjusted', old_quantity: item.quantity, new_quantity: newQty, note: adjustNote || null })
    setItem(prev => prev ? { ...prev, quantity: newQty, status: newStatus } : null)
    setAdjustQty(''); setAdjustNote(''); setAdjusting(false)
    router.refresh()
  }

  if (!item) return <div className="flex items-center justify-center h-64 text-gray-400">Loading...</div>

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}><ArrowLeft className="h-4 w-4 mr-1" />Back</Button>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-gray-900">{item.name}</h1>
              <Badge variant={item.status}>{item.status.replace('_', ' ')}</Badge>
            </div>
            {item.description && <p className="text-gray-600">{item.description}</p>}
          </div>
          {(role === 'admin' || role === 'manager') && (
            <Link href={`/inventory/${id}/edit`}><Button variant="outline" size="sm" className="gap-1"><Pencil className="h-4 w-4" />Edit</Button></Link>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-4 border-t">
          {[
            { label: 'Quantity', value: `${item.quantity} ${item.unit}` },
            { label: 'Min Quantity', value: `${item.min_quantity} ${item.unit}` },
            { label: 'Price', value: item.price ? `$${item.price}` : '—' },
            { label: 'SKU', value: item.sku || '—' },
            { label: 'Category', value: item.category },
            { label: 'Supplier', value: item.supplier || '—' },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
              <p className="font-medium text-gray-900 mt-0.5">{value}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 mt-4">
          {item.location && <span className="flex items-center gap-1 text-sm text-gray-500"><MapPin className="h-4 w-4" />{item.location}</span>}
          {item.tags?.map(tag => <span key={tag} className="flex items-center gap-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full"><Tag className="h-3 w-3" />{tag}</span>)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Adjust */}
        {(role === 'admin' || role === 'manager') && (
          <Card>
            <CardHeader><CardTitle className="text-base">Quick Stock Adjustment</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleAdjust} className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">New Quantity</label>
                  <input type="number" value={adjustQty} onChange={e => setAdjustQty(e.target.value)} required min="0" className="mt-1 flex h-9 w-full rounded-md border px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder={`Current: ${item.quantity}`} />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Note (optional)</label>
                  <input type="text" value={adjustNote} onChange={e => setAdjustNote(e.target.value)} className="mt-1 flex h-9 w-full rounded-md border px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Reason for adjustment..." />
                </div>
                <Button type="submit" disabled={adjusting} size="sm">{adjusting ? 'Saving...' : 'Update Stock'}</Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Activity Log */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><History className="h-4 w-4" />Activity Log</CardTitle></CardHeader>
          <CardContent>
            {logs.length === 0 ? <p className="text-gray-400 text-sm">No activity yet</p> : (
              <div className="space-y-3">
                {logs.map(log => (
                  <div key={log.id} className="flex items-start gap-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-700 capitalize">{log.action}</p>
                      {log.old_quantity !== null && <p className="text-gray-400 text-xs">{log.old_quantity} → {log.new_quantity} {item.unit}</p>}
                      {log.note && <p className="text-gray-500 text-xs italic">{log.note}</p>}
                      <p className="text-gray-400 text-xs">{new Date(log.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
