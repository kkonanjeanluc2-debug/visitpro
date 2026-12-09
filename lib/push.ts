// Envoi d'une alerte push (notification système + son) au destinataire d'une visite.
// Sans effet bloquant : une erreur réseau ne doit jamais empêcher l'enregistrement.

interface AlertePush {
  destinataireId: string
  nomVisiteur: string
  motif?: string | null
  visiteId?: string
  titre?: string
}

export function envoyerAlertePush({ destinataireId, nomVisiteur, motif, visiteId, titre }: AlertePush): void {
  if (!destinataireId || !nomVisiteur) return
  fetch('/api/push/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({
      destinataire_id: destinataireId,
      nomVisiteur,
      motif: motif ?? '',
      visiteId: visiteId ?? '',
      titre,
    }),
  }).catch(() => {})
}
