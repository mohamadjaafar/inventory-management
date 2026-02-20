'use client'
import { useState, useEffect } from 'react'
import { Brain, RefreshCw, TrendingUp, AlertTriangle, CheckCircle, Info, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import type { InventoryItem } from '@/types'

interface Insight {
  type: 'anomaly' | 'trend' | 'recommendation' | 'alert'
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
}

interface InsightResult {
  insights: Insight[]
  health_score: number
  health_label: string
  summary: string
}

interface ReorderSuggestion {
  name: string
  reorder_quantity: number
  priority: 'urgent' | 'high' | 'medium'
  reason: string
}

const typeIcon = {
  anomaly: <ShieldAlert className="h-4 w-4" />,
  trend: <TrendingUp className="h-4 w-4" />,
  recommendation: <CheckCircle className="h-4 w-4" />,
  alert: <AlertTriangle className="h-4 w-4" />,
}

const priorityColor = {
  high: 'bg-red-50 border-red-200 text-red-800',
  medium: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  low: 'bg-blue-50 border-blue-200 text-blue-800',
  urgent: 'bg-red-100 border-red-300 text-red-900',
}

export default function AIInsightsPage() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [insights, setInsights] = useState<InsightResult | null>(null)
  const [reorder, setReorder] = useState<{ suggestions: ReorderSuggestion[]; summary: string } | null>(null)
  const [loadingInsights, setLoadingInsights] = useState(false)
  const [loadingReorder, setLoadingReorder] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data } = await supabase.from('inventory_items').select('*')
      setItems(data || [])
    }
    load()
  }, [])

  const generateInsights = async () => {
    setLoadingInsights(true)
    setError('')
    try {
      const supabase = createClient()
      const { data: logs } = await supabase.from('inventory_logs').select('*').order('created_at', { ascending: false }).limit(50)
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, logs }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setInsights(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate insights')
    } finally {
      setLoadingInsights(false)
    }
  }

  const generateReorder = async () => {
    setLoadingReorder(true)
    setError('')
    try {
      const res = await fetch('/api/ai/reorder-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setReorder(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate reorder suggestions')
    } finally {
      setLoadingReorder(false)
    }
  }

  const healthColor = insights
    ? insights.health_score >= 80 ? 'text-green-600' : insights.health_score >= 60 ? 'text-yellow-600' : 'text-red-600'
    : 'text-gray-400'

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Brain className="h-6 w-6 text-blue-600" />AI Insights</h1>
          <p className="text-gray-500 text-sm">AI-powered analysis of your inventory health and reorder needs</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={generateInsights} disabled={loadingInsights || items.length === 0} size="sm" className="gap-2">
            {loadingInsights ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
            {loadingInsights ? 'Analyzing...' : 'Analyze Inventory'}
          </Button>
          <Button onClick={generateReorder} disabled={loadingReorder || items.length === 0} variant="outline" size="sm" className="gap-2">
            {loadingReorder ? <RefreshCw className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
            {loadingReorder ? 'Loading...' : 'Reorder Suggestions'}
          </Button>
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}

      {!insights && !reorder && (
        <div className="text-center py-20">
          <Brain className="h-16 w-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600">No analysis yet</h3>
          <p className="text-gray-400 text-sm mt-1">Click &quot;Analyze Inventory&quot; or &quot;Reorder Suggestions&quot; to get AI insights</p>
        </div>
      )}

      {insights && (
        <div className="space-y-4">
          {/* Health Score */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Inventory Health Score</p>
                  <div className="flex items-baseline gap-2">
                    <span className={`text-4xl font-bold ${healthColor}`}>{insights.health_score}</span>
                    <span className="text-gray-400">/100</span>
                    <Badge variant="outline" className={`ml-2 ${healthColor}`}>{insights.health_label}</Badge>
                  </div>
                </div>
                <div className="w-24 h-24 relative">
                  <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15.9" fill="none"
                      stroke={insights.health_score >= 80 ? '#16a34a' : insights.health_score >= 60 ? '#ca8a04' : '#dc2626'}
                      strokeWidth="3"
                      strokeDasharray={`${insights.health_score} 100`}
                      strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              <p className="text-sm text-gray-600 mt-3 border-t pt-3">{insights.summary}</p>
            </CardContent>
          </Card>

          {/* Insights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {insights.insights.map((insight, i) => (
              <div key={i} className={`border rounded-xl p-4 ${priorityColor[insight.priority]}`}>
                <div className="flex items-center gap-2 mb-2">
                  {typeIcon[insight.type]}
                  <span className="font-semibold text-sm">{insight.title}</span>
                  <span className="ml-auto text-xs capitalize font-medium">{insight.priority}</span>
                </div>
                <p className="text-sm">{insight.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {reorder && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><TrendingUp className="h-4 w-4 text-blue-600" />Reorder Recommendations</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">{reorder.summary}</p>
            {reorder.suggestions.length === 0 ? (
              <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-3 rounded-lg">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">All items are well stocked. No reorders needed.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {reorder.suggestions.map((s, i) => (
                  <div key={i} className={`border rounded-lg p-3 ${priorityColor[s.priority]}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm">{s.name}</p>
                        <p className="text-xs mt-0.5">{s.reason}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-bold text-sm">Order {s.reorder_quantity} units</p>
                        <p className="text-xs capitalize">{s.priority} priority</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Info className="h-4 w-4" />Inventory Overview</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            {[
              { label: 'Total Items', value: items.length, color: 'text-gray-900' },
              { label: 'In Stock', value: items.filter(i => i.status === 'in_stock').length, color: 'text-green-600' },
              { label: 'Low Stock', value: items.filter(i => i.status === 'low_stock').length, color: 'text-yellow-600' },
              { label: 'Ordered', value: items.filter(i => i.status === 'ordered').length, color: 'text-blue-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3">
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
