import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { medikioskSessions } from '@/lib/db/schema'

export const runtime = 'nodejs'

export async function GET() {
  const rows = await db.select().from(medikioskSessions).orderBy(medikioskSessions.createdAt)
  return NextResponse.json(rows)
}

export async function POST(request: Request) {
  const body = await request.json()
  if (!body?.id || !body?.patient || !Array.isArray(body.answers) || !Array.isArray(body.documents)) {
    return NextResponse.json({ error: 'Invalid session payload' }, { status: 400 })
  }
  const row = {
    id: body.id,
    status: body.status ?? 'draft',
    patient: body.patient,
    answers: body.answers,
    documents: body.documents,
    summary: body.summary ?? {},
    updatedAt: new Date(),
  }
  const [saved] = await db.insert(medikioskSessions).values(row).onConflictDoUpdate({ target: medikioskSessions.id, set: row }).returning()
  return NextResponse.json(saved)
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await db.delete(medikioskSessions).where(eq(medikioskSessions.id, id))
  return NextResponse.json({ ok: true })
}
