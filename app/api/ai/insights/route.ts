import { groq, MODELS } from '@/lib/groq'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { items, logs } = await request.json()
    if (!items) return NextResponse.json({ error: 'Items required' }, { status: 400 })

    const stats = {
      total: items.length,
      inStock: items.filter((i: { status: string }) => i.status === 'in_stock').length,
      lowStock: items.filter((i: { status: string }) => i.status === 'low_stock').length,
      ordered: items.filter((i: { status: string }) => i.status === 'ordered').length,
      discontinued: items.filter((i: { status: string }) => i.status === 'discontinued').length,
      categories: [...new Set(items.map((i: { category: string }) => i.category))],
      totalValue: items.reduce((sum: number, i: { quantity: number; price?: number }) => sum + (i.quantity * (i.price || 0)), 0),
    }

    const recentActions = logs?.slice(0, 20).map((l: { action: string; old_quantity?: number; new_quantity?: number; item_id: string }) =>
      `${l.action}: qty ${l.old_quantity ?? 'N/A'} → ${l.new_quantity ?? 'N/A'}`
    ).join(', ') || 'No recent activity'

    const completion = await groq.chat.completions.create({
      model: MODELS.smart,
      messages: [
        {
          role: 'system',
          content: `You are a business intelligence analyst specializing in inventory management. Analyze the inventory data and provide actionable insights, anomaly detection, and optimization recommendations.

Respond in JSON: {
  "insights": [{ "type": "anomaly"|"trend"|"recommendation"|"alert", "title": string, "description": string, "priority": "high"|"medium"|"low" }],
  "health_score": number (0-100),
  "health_label": "Excellent"|"Good"|"Fair"|"Poor",
  "summary": string
}`,
        },
        {
          role: 'user',
          content: `Inventory snapshot:
- Total items: ${stats.total}
- In stock: ${stats.inStock}, Low stock: ${stats.lowStock}, Ordered: ${stats.ordered}, Discontinued: ${stats.discontinued}
- Categories: ${(stats.categories as string[]).join(', ')}
- Estimated total value: $${stats.totalValue.toFixed(2)}
- Recent activity: ${recentActions}`,
        },
      ],
      temperature: 0.5,
      max_tokens: 1000,
      response_format: { type: 'json_object' },
    })

    const content = completion.choices[0]?.message?.content || '{}'
    const parsed = JSON.parse(content)
    return NextResponse.json(parsed)
  } catch (error) {
    console.error('Insights error:', error)
    return NextResponse.json({ error: 'Failed to generate insights' }, { status: 500 })
  }
}
