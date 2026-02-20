'use client'
import { useState, useEffect } from 'react'
import { BarChart3, Download, TrendingDown, TrendingUp, Package, DollarSign } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { InventoryItem, InventoryLog } from '@/types'

export default function ReportsPage() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [logs, setLogs] = useState<InventoryLog[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('30')

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: itemsData } = await supabase.from('inventory_items').select('*')
      setItems(itemsData || [])
      const since = new Date()
      since.setDate(since.getDate() - parseInt(period))
      const { data: logsData } = await supabase
        .from('inventory_logs')
        .select('*, profiles(full_name)')
        .gte('created_at', since.toISOString())
        .order('created_at', { ascending: false })
      setLogs(logsData || [])
      setLoading(false)
    }
    load()
  }, [period])

  // Category breakdown
  const categoryStats = items.reduce<Record<string, { count: number; value: number; lowStock: number }>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = { count: 0, value: 0, lowStock: 0 }
    acc[item.category].count++
    acc[item.category].value += item.quantity * (item.price || 0)
    if (item.status === 'low_stock') acc[item.category].lowStock++
    return acc
  }, {})

  const totalValue = items.reduce((sum, i) => sum + i.quantity * (i.price || 0), 0)
  const lowStockItems = items.filter(i => i.status === 'low_stock')
  const discontinuedItems = items.filter(i => i.status === 'discontinued')

  // Most adjusted items
  const itemAdjustments = logs.reduce<Record<string, { name: string; count: number }>>((acc, log) => {
    if (!acc[log.item_id]) acc[log.item_id] = { name: log.item_id, count: 0 }
    acc[log.item_id].count++
    return acc
  }, {})

  const exportCSV = () => {
    const headers = ['Name', 'Category', 'SKU', 'Status', 'Quantity', 'Unit', 'Min Quantity', 'Price', 'Supplier', 'Location']
    const rows = items.map(i => [
      i.name, i.category, i.sku || '', i.status, i.quantity, i.unit,
      i.min_quantity, i.price || '', i.supplier || '', i.location || ''
    ])
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'inventory-report.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Loading reports...</div>

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><BarChart3 className="h-6 w-6 text-blue-600" />Reports</h1>
          <p className="text-gray-500 text-sm">Inventory analytics and activity reports</p>
        </div>
        <div className="flex gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-2">
            <Download className="h-4 w-4" />Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Items', value: items.length, icon: <Package className="h-5 w-5 text-blue-600" />, bg: 'bg-blue-50' },
          { label: 'Total Value', value: `$${totalValue.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: <DollarSign className="h-5 w-5 text-green-600" />, bg: 'bg-green-50' },
          { label: 'Low Stock', value: lowStockItems.length, icon: <TrendingDown className="h-5 w-5 text-yellow-600" />, bg: 'bg-yellow-50' },
          { label: 'Activity Events', value: logs.length, icon: <TrendingUp className="h-5 w-5 text-purple-600" />, bg: 'bg-purple-50' },
        ].map(({ label, value, icon, bg }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-4">
              <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center mb-3`}>{icon}</div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <Card>
          <CardHeader><CardTitle className="text-base">Category Breakdown</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(categoryStats)
                .sort((a, b) => b[1].count - a[1].count)
                .map(([cat, stats]) => (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-800">{cat}</span>
                        {stats.lowStock > 0 && <Badge variant="low_stock" className="text-xs">{stats.lowStock} low</Badge>}
                      </div>
                      <div className="text-right">
                        <span className="text-gray-600">{stats.count} items</span>
                        {stats.value > 0 && <span className="text-gray-400 ml-2">${stats.value.toFixed(0)}</span>}
                      </div>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${(stats.count / items.length) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        {/* Low Stock Alert */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingDown className="h-4 w-4 text-yellow-600" />Low Stock Items</CardTitle></CardHeader>
          <CardContent>
            {lowStockItems.length === 0 ? (
              <p className="text-gray-400 text-sm">All items are adequately stocked</p>
            ) : (
              <div className="space-y-2">
                {lowStockItems.map(item => (
                  <div key={item.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{item.name}</p>
                      <p className="text-xs text-gray-400">{item.category}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-yellow-700">{item.quantity} {item.unit}</p>
                      <p className="text-xs text-gray-400">min: {item.min_quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Activity ({period} days)</CardTitle></CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <p className="text-gray-400 text-sm">No activity in this period</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {logs.slice(0, 20).map(log => (
                  <div key={log.id} className="flex items-start gap-3 py-1.5 border-b last:border-0">
                    <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 capitalize">{log.action}</p>
                      {log.old_quantity !== null && (
                        <p className="text-xs text-gray-400">{log.old_quantity} → {log.new_quantity}</p>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 flex-shrink-0">{new Date(log.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Discontinued Items */}
        <Card>
          <CardHeader><CardTitle className="text-base">Discontinued Items</CardTitle></CardHeader>
          <CardContent>
            {discontinuedItems.length === 0 ? (
              <p className="text-gray-400 text-sm">No discontinued items</p>
            ) : (
              <div className="space-y-2">
                {discontinuedItems.map(item => (
                  <div key={item.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{item.name}</p>
                      <p className="text-xs text-gray-400">{item.category}</p>
                    </div>
                    <Badge variant="discontinued">{item.quantity} left</Badge>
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
