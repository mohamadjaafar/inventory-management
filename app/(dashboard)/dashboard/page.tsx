'use client'
import { useEffect, useState } from 'react'
import { Package, AlertTriangle, ShoppingCart, XCircle, TrendingUp, Brain } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { InventoryItem } from '@/types'

export default function DashboardPage() {
  const [stats, setStats] = useState({ total: 0, inStock: 0, lowStock: 0, ordered: 0, discontinued: 0 })
  const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([])
  const [recentItems, setRecentItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      const supabase = createClient()
      const { data } = await supabase.from('inventory_items').select('*').order('created_at', { ascending: false })
      if (data) {
        setStats({
          total: data.length,
          inStock: data.filter(i => i.status === 'in_stock').length,
          lowStock: data.filter(i => i.status === 'low_stock').length,
          ordered: data.filter(i => i.status === 'ordered').length,
          discontinued: data.filter(i => i.status === 'discontinued').length,
        })
        setLowStockItems(data.filter(i => i.status === 'low_stock').slice(0, 5))
        setRecentItems(data.slice(0, 5))
      }
      setLoading(false)
    }
    fetch()
  }, [])

  const statCards = [
    { label: 'Total Items', value: stats.total, icon: Package, color: 'text-blue-600 bg-blue-50' },
    { label: 'In Stock', value: stats.inStock, icon: TrendingUp, color: 'text-green-600 bg-green-50' },
    { label: 'Low Stock', value: stats.lowStock, icon: AlertTriangle, color: 'text-yellow-600 bg-yellow-50' },
    { label: 'Ordered', value: stats.ordered, icon: ShoppingCart, color: 'text-blue-600 bg-blue-50' },
    { label: 'Discontinued', value: stats.discontinued, icon: XCircle, color: 'text-red-600 bg-red-50' },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm">Inventory overview & AI insights</p>
        </div>
        <Link href="/ai-insights"><Button className="gap-2"><Brain className="h-4 w-4" />AI Insights</Button></Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-6">
              <div className={`inline-flex p-2 rounded-lg ${color} mb-2`}><Icon className="h-5 w-5" /></div>
              <p className="text-2xl font-bold text-gray-900">{loading ? '—' : value}</p>
              <p className="text-xs text-gray-500 mt-1">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alert */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-yellow-500" /> Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lowStockItems.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-6">No low stock items</p>
            ) : (
              <div className="space-y-3">
                {lowStockItems.map(item => (
                  <div key={item.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-500">{item.category} · Min: {item.min_quantity} {item.unit}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-yellow-600">{item.quantity} {item.unit}</p>
                      <Badge variant="low_stock" className="text-xs">Low Stock</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Link href="/inventory?status=low_stock">
              <Button variant="outline" size="sm" className="w-full mt-4">View All Low Stock</Button>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Items */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="h-4 w-4 text-blue-500" /> Recent Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentItems.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-6">No items yet</p>
            ) : (
              <div className="space-y-3">
                {recentItems.map(item => (
                  <div key={item.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-500">{item.category}</p>
                    </div>
                    <Badge variant={item.status} className="capitalize text-xs">{item.status.replace('_', ' ')}</Badge>
                  </div>
                ))}
              </div>
            )}
            <Link href="/inventory">
              <Button variant="outline" size="sm" className="w-full mt-4">View All Inventory</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
