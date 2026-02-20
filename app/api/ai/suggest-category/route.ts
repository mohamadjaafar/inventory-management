import { groq, MODELS } from '@/lib/groq'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { name, description } = await request.json()
    if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 })

    const completion = await groq.chat.completions.create({
      model: MODELS.fast,
      messages: [
        {
          role: 'system',
          content: `You are an inventory categorization assistant. Given an item name and optional description, suggest the most appropriate category and briefly explain why. Common categories include: Electronics, Furniture, Office Supplies, Clothing, Food & Beverages, Tools & Hardware, Medical Supplies, Cleaning Supplies, Safety Equipment, Raw Materials, Packaging, Automotive, Sporting Goods, Books & Media.

Respond in JSON format: { "category": "Category Name", "suggestion": "Brief explanation (1 sentence)" }`,
        },
        {
          role: 'user',
          content: `Item: ${name}${description ? `\nDescription: ${description}` : ''}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 150,
      response_format: { type: 'json_object' },
    })

    const content = completion.choices[0]?.message?.content || '{}'
    const parsed = JSON.parse(content)
    return NextResponse.json(parsed)
  } catch (error) {
    console.error('Suggest category error:', error)
    return NextResponse.json({ error: 'Failed to suggest category' }, { status: 500 })
  }
}
