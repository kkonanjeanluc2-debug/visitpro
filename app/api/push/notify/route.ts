export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import webpush from 'web-push'
import { createClient, createServiceClient } from '@/lib/supabase/server'

const VAPID_PUBLIC  = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY!

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails('mailto:noreply@visiteurpro.com', VAPID_PUBLIC, VAPID_PRIVATE)
}

export async function POST(req: Request) {
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    return NextResponse.json({ error: 'VAPID non configuré' }, { status: 500 })
  }

  // Seul un utilisateur connecté peut déclencher une alerte
  const supabaseUser = await createClient()
  const { data: { user } } = await supabaseUser.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  const { destinataire_id, nomVisiteur, motif, visiteId, titre } = await req.json()
  if (!destinataire_id || !nomVisiteur) {
    return NextResponse.json({ error: 'destinataire_id et nomVisiteur requis' }, { status: 400 })
  }

  const supabase = createServiceClient()

  // L'expéditeur et le destinataire doivent appartenir à la même entreprise
  const { data: membres } = await supabase
    .from('utilisateurs')
    .select('id, entreprise_id')
    .in('id', [user.id, destinataire_id])
  const expediteur   = membres?.find(m => m.id === user.id)
  const destinataire = membres?.find(m => m.id === destinataire_id)
  if (!expediteur || !destinataire || expediteur.entreprise_id !== destinataire.entreprise_id) {
    return NextResponse.json({ error: 'Destinataire invalide' }, { status: 403 })
  }

  const { data: subs, error: subsError } = await supabase
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .eq('utilisateur_id', destinataire_id)

  console.log('[push/notify] destinataire:', destinataire_id, '| subs:', subs?.length ?? 0, subsError ? `| erreur: ${subsError.message}` : '')

  if (!subs?.length) return NextResponse.json({ ok: true, sent: 0, subs: 0 })

  const motifTexte = typeof motif === 'string' && motif.trim() ? motif.trim() : 'non précisé'
  const payload = JSON.stringify({
    title:        typeof titre === 'string' && titre.trim() ? titre.trim() : `Visiteur : ${nomVisiteur}`,
    body:         `Motif : ${motifTexte}`,
    nomVisiteur,
    motif:        motifTexte,
    visiteId:     visiteId ?? '',
    url:          '/dashboard',
  })

  let sent = 0
  const expired: string[] = []

  await Promise.all(subs.map(async sub => {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload,
        { TTL: 600, urgency: 'high' },
      )
      sent++
    } catch (err: unknown) {
      const status = (err as { statusCode?: number }).statusCode
      console.warn('[push/notify] échec envoi status:', status, 'endpoint:', sub.endpoint.slice(0, 60))
      if (status === 410 || status === 404) expired.push(sub.endpoint)
    }
  }))

  // Nettoyer les subscriptions expirées
  if (expired.length) {
    await Promise.all(expired.map(ep =>
      supabase.from('push_subscriptions')
        .delete().eq('utilisateur_id', destinataire_id).eq('endpoint', ep)
    ))
  }

  console.log('[push/notify] envoyé:', sent, '| expirés supprimés:', expired.length)
  return NextResponse.json({ ok: true, sent })
}
