import { groq, MODELS } from '@/lib/groq'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { items } = await request.json()
    if (!items || !Array.isArray(items)) return NextResponse.json({ error: 'Items array required' }, { status: 400 })

    const lowItems = items.filter((i: { status: string; quantity: number; min_quantity: number }) =>
      i.status === 'low_stock' || i.quantity <= i.min_quantity
    )

    if (lowItems.length === 0) {
      return NextResponse.json({ suggestions: [], summary: 'All items are adequately stocked.' })
    }

    const itemList = lowItems.map((i: { name: string; quantity: number; min_quantity: number; unit: string; supplier?: string; category: string }) =>
      `- ${i.name} (${i.category}): current ${i.quantity} ${i.unit}, min ${i.min_quantity} ${i.unit}${i.supplier ? `, supplier: ${i.supplier}` : ''}`
    ).join('\n')

    const completion = await groq.chat.completions.create({
      model: MODELS.smart,
      messages: [
        {
          role: 'system',
          content: `You are an inventory management expert. Analyze low-stock items and provide reorder recommendations. For each item suggest a reorder quantity (typically 2-3x the minimum quantity) and priority level (urgent/high/medium).

Respond in JSON: { "suggestions": [{ "name": string, "reorder_quantity": number, "priority": "urgent"|"high"|"medium", "reason": string }], "summary": string }`,
        },
        {
          role: 'user',
          content: `The following items need reordering:\n${itemList}`,
        },
      ],
      temperature: 0.4,
      max_tokens: 800,
      response_format: { type: 'json_object' },
    })

    const content = completion.choices[0]?.message?.content || '{}'
    const parsed = JSON.parse(content)
    return NextResponse.json(parsed)
  } catch (error) {
    console.error('Reorder suggestions error:', error)
    return NextResponse.json({ error: 'Failed to generate reorder suggestions' }, { status: 500 })
  }
}
