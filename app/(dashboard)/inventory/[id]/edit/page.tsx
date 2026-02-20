import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import ItemForm from '@/components/inventory/ItemForm'

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role === 'viewer') redirect('/inventory')
  const { data: item } = await supabase.from('inventory_items').select('*').eq('id', id).single()
  if (!item) notFound()

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Edit Item</h1>
      </div>
      <ItemForm item={item} />
    </div>
  )
}
