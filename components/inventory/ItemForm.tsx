'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Brain } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { InventoryItem } from '@/types'

export default function ItemForm({ item }: { item?: InventoryItem }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState(item?.name || '')
  const [description, setDescription] = useState(item?.description || '')
  const [category, setCategory] = useState(item?.category || '')
  const [quantity, setQuantity] = useState(item?.quantity?.toString() || '0')
  const [unit, setUnit] = useState(item?.unit || 'units')
  const [minQuantity, setMinQuantity] = useState(item?.min_quantity?.toString() || '5')
  const [price, setPrice] = useState(item?.price?.toString() || '')
  const [supplier, setSupplier] = useState(item?.supplier || '')
  const [sku, setSku] = useState(item?.sku || '')
  const [status, setStatus] = useState(item?.status || 'in_stock')
  const [location, setLocation] = useState(item?.location || '')
  const [tags, setTags] = useState(item?.tags?.join(', ') || '')
  const [aiSuggestion, setAiSuggestion] = useState('')

  const suggestCategory = async () => {
    if (!name) return
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/suggest-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      })
      const data = await res.json()
      if (data.category) setCategory(data.category)
      if (data.suggestion) setAiSuggestion(data.suggestion)
    } finally { setAiLoading(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const qty = parseInt(quantity)
    const minQty = parseInt(minQuantity)
    let autoStatus = status
    if (qty <= 0) autoStatus = 'in_stock'
    else if (qty <= minQty) autoStatus = 'low_stock'

    const payload = {
      name, description: description || null, category, quantity: qty,
      unit, min_quantity: minQty, price: price ? parseFloat(price) : null,
      supplier: supplier || null, sku: sku || null, status: autoStatus,
      location: location || null, tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      updated_at: new Date().toISOString(),
    }

    if (item) {
      const { error } = await supabase.from('inventory_items').update(payload).eq('id', item.id)
      if (error) { setError(error.message); setLoading(false); return }
      // Log the update
      await supabase.from('inventory_logs').insert({ item_id: item.id, user_id: user.id, action: 'updated', old_quantity: item.quantity, new_quantity: qty })
    } else {
      const { data: newItem, error } = await supabase.from('inventory_items').insert({ ...payload, created_by: user.id }).select().single()
      if (error) { setError(error.message); setLoading(false); return }
      if (newItem) await supabase.from('inventory_logs').insert({ item_id: newItem.id, user_id: user.id, action: 'created', new_quantity: qty })
    }

    router.push('/inventory'); router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <div className="bg-white rounded-xl border p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Item Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>Item Name *</Label>
            <Input value={name} onChange={e => setName(e.target.value)} required className="mt-1" placeholder="e.g. Office Chair" />
          </div>
          <div className="sm:col-span-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} className="mt-1" rows={2} placeholder="Brief description..." />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <Label>Category *</Label>
              <button type="button" onClick={suggestCategory} disabled={aiLoading || !name} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Brain className="h-3 w-3" />} AI Suggest
              </button>
            </div>
            <Input value={category} onChange={e => setCategory(e.target.value)} required className="mt-1" placeholder="e.g. Furniture, Electronics" />
            {aiSuggestion && <p className="text-xs text-blue-600 mt-1">{aiSuggestion}</p>}
          </div>
          <div>
            <Label>SKU</Label>
            <Input value={sku} onChange={e => setSku(e.target.value)} className="mt-1" placeholder="e.g. CHR-001" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Stock Information</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <Label>Quantity *</Label>
            <Input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} required className="mt-1" min="0" />
          </div>
          <div>
            <Label>Unit</Label>
            <Input value={unit} onChange={e => setUnit(e.target.value)} className="mt-1" placeholder="units, kg, boxes" />
          </div>
          <div>
            <Label>Min Quantity</Label>
            <Input type="number" value={minQuantity} onChange={e => setMinQuantity(e.target.value)} className="mt-1" min="0" />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="in_stock">In Stock</SelectItem>
                <SelectItem value="low_stock">Low Stock</SelectItem>
                <SelectItem value="ordered">Ordered</SelectItem>
                <SelectItem value="discontinued">Discontinued</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label>Price per Unit ($)</Label>
            <Input type="number" value={price} onChange={e => setPrice(e.target.value)} className="mt-1" step="0.01" min="0" placeholder="0.00" />
          </div>
          <div>
            <Label>Supplier</Label>
            <Input value={supplier} onChange={e => setSupplier(e.target.value)} className="mt-1" placeholder="Supplier name" />
          </div>
          <div>
            <Label>Storage Location</Label>
            <Input value={location} onChange={e => setLocation(e.target.value)} className="mt-1" placeholder="e.g. Warehouse A, Shelf 3" />
          </div>
        </div>
        <div>
          <Label>Tags (comma-separated)</Label>
          <Input value={tags} onChange={e => setTags(e.target.value)} className="mt-1" placeholder="e.g. office, furniture, essential" />
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}
      <div className="flex gap-3">
        <Button type="submit" disabled={loading}>{loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : item ? 'Update Item' : 'Add Item'}</Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
      </div>
    </form>
  )
}
