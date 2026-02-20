import { groq, MODELS } from '@/lib/groq'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { query, items } = await request.json()
    if (!query || !items) return NextResponse.json({ error: 'Query and items required' }, { status: 400 })

    const itemSummaries = items.map((i: { id: string; name: string; category: string; status: string; quantity: number; unit: string; supplier?: string; location?: string; tags?: string[] }) =>
      `ID:${i.id} | ${i.name} | ${i.category} | ${i.status} | qty:${i.quantity} ${i.unit}${i.supplier ? ` | ${i.supplier}` : ''}${i.location ? ` | ${i.location}` : ''}${i.tags?.length ? ` | tags:${i.tags.join(',')}` : ''}`
    ).join('\n')

    const completion = await groq.chat.completions.create({
      model: MODELS.fast,
      messages: [
        {
          role: 'system',
          content: `You are an inventory search assistant. Given a natural language query and a list of inventory items, return the IDs of matching items. Interpret the query intelligently — e.g. "running low" means low_stock items, "need to reorder" means low stock or ordered, "expensive items" means high price, etc.

Respond in JSON: { "matching_ids": string[], "explanation": string }`,
        },
        {
          role: 'user',
          content: `Query: "${query}"\n\nInventory:\n${itemSummaries}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 400,
      response_format: { type: 'json_object' },
    })

    const content = completion.choices[0]?.message?.content || '{}'
    const parsed = JSON.parse(content)
    return NextResponse.json(parsed)
  } catch (error) {
    console.error('AI search error:', error)
    return NextResponse.json({ error: 'Failed to process search' }, { status: 500 })
  }
}
