'use client'

import { useState, useEffect, useRef } from 'react'
import { envoyerAlertePush } from '@/lib/push'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/Button'
import Input, { Textarea } from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import type { Utilisateur, Visiteur, RendezVous } from '@/types'
import { nomComplet } from '@/lib/utils'
import { verifierListeNoire } from '@/lib/listeNoire'

const DISPO_EMOJI: Record<string, string> = {
  disponible:      '🟢',
  en_reunion:      '🟡',
  ne_pas_deranger: '🔴',
  absent:          '⚫',
}

const DISPO_LABEL: Record<string, string> = {
  en_reunion:      'En réunion',
  ne_pas_deranger: 'Ne pas déranger',
  absent:          'Absent',
}

interface VisiteFormProps {
  entrepriseId: string
  enregistrePar: string
  siteId?: string
  onSuccess: (visiteId: string) => void
}

const PIECE_OPTIONS = [
  { value: 'cni',           label: "CNI — Carte Nationale d'Identité" },
  { value: 'passeport',     label: 'Passeport'                        },
  { value: 'permis',        label: 'Permis de conduire'               },
  { value: 'sejour',        label: 'Carte de séjour / Titre de séjour' },
  { value: 'attestation',   label: "Attestation d'identité"           },
]

const PIECE_CONFIG: Record<string, { label: string; placeholder: string; pattern?: string }> = {
  cni:         { label: "N° CNI",              placeholder: 'Ex : CI0123456789012',   pattern: '[A-Za-z0-9]{8,20}' },
  passeport:   { label: 'N° Passeport',         placeholder: 'Ex : A12345678',         pattern: '[A-Za-z0-9]{6,12}' },
  permis:      { label: 'N° Permis de conduire', placeholder: 'Ex : 12/123456789',     pattern: '.{4,20}'           },
  sejour:      { label: 'N° Carte de séjour',    placeholder: 'Ex : 0123456789',        pattern: '[0-9A-Za-z]{6,20}' },
  attestation: { label: "N° Attestation",        placeholder: 'Ex : ATT-2024-001',      pattern: '.{4,30}'           },
}

const TYPE_VISITE_OPTIONS = [
  { value: 'spontanee', label: 'Visite spontanée' },
  { value: 'rdv', label: 'Rendez-vous programmé' },
  { value: 'livraison', label: 'Livraison' },
  { value: 'autre', label: 'Autre' },
]

const URGENCE_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'vip', label: 'VIP' },
]

export default function VisiteForm({ entrepriseId, enregistrePar, siteId, onSuccess }: VisiteFormProps) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [collaborateurs, setCollaborateurs] = useState<Utilisateur[]>([])
  const [rdvDuJour, setRdvDuJour] = useState<RendezVous[]>([])
  const [suggestions, setSuggestions] = useState<Visiteur[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const suggRef = useRef<HTMLDivElement>(null)

  // Champs
  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [organisation, setOrganisation] = useState('')
  const [telephone, setTelephone] = useState('')
  const [destinataireId, setDestinataireId] = useState('')
  const [motif, setMotif] = useState('')
  const [typeVisite, setTypeVisite] = useState('spontanee')
  const [urgence, setUrgence] = useState('normal')
  const [rdvId, setRdvId] = useState('')
  const [typePiece, setTypePiece] = useState('')
  const [numeroPiece, setNumeroPiece] = useState('')
  const [loadingCollab, setLoadingCollab] = useState(true)
  const [blocageListeNoire, setBlocageListeNoire] = useState(false)
  const [blocageIgnore, setBlocageIgnore] = useState(false)
  const [showConfirmBlocage, setShowConfirmBlocage] = useState(false)
  const [responsableBlocage, setResponsableBlocage] = useState<{ nom: string; prenom: string; telephone?: string } | null>(null)
  const [dispoIgnoree, setDispoIgnoree] = useState(false)

  useEffect(() => {
    if (!entrepriseId) return
    let cancelled = false

    chargerCollaborateurs()
    chargerRdvDuJour()

    // Mise à jour instantanée quand un collaborateur change son statut_dispo
    const channel = supabase
      .channel(`collab-dispo-${entrepriseId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'utilisateurs', filter: `entreprise_id=eq.${entrepriseId}` },
        (payload) => {
          if (cancelled) return
          setCollaborateurs((prev) =>
            prev.map((c) =>
              c.id === payload.new.id
                ? { ...c, statut_dispo: payload.new.statut_dispo, dispo_message: payload.new.dispo_message }
                : c
            )
          )
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [entrepriseId])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (suggRef.current && !suggRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const chargerCollaborateurs = async () => {
    setLoadingCollab(true)
    let q = supabase
      .from('utilisateurs')
      .select('*, statut_dispo, dispo_message')
      .eq('entreprise_id', entrepriseId)
      .eq('actif', true)
      .in('role', ['collaborateur', 'patron', 'admin'])
      .order('statut_dispo')
      .order('nom')
    // admin et patron visibles quel que soit le site ; filtre site uniquement pour les collaborateurs
    if (siteId) q = q.or(`site_id.eq.${siteId},role.in.(admin,patron)`)

    const { data, error } = await q
    if (error) console.error('Chargement collaborateurs:', error.message)
    setCollaborateurs(data ?? [])
    setLoadingCollab(false)
  }

  const chargerRdvDuJour = async () => {
    const today = new Date().toISOString().split('T')[0]
    let q = supabase
      .from('rendez_vous')
      .select('*, destinataire:utilisateurs!destinataire_id(id, nom, prenom)')
      .eq('entreprise_id', entrepriseId)
      .eq('date_rdv', today)
      .eq('statut', 'confirme')
      .order('heure_debut')
    if (siteId) q = q.eq('site_id', siteId)

    const { data } = await q
    setRdvDuJour(data ?? [])
  }

  const rechercherVisiteurs = async (recherche: string) => {
    if (recherche.length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    const { data } = await supabase
      .from('visiteurs')
      .select('*')
      .eq('entreprise_id', entrepriseId)
      .or(`nom.ilike.%${recherche}%,prenom.ilike.%${recherche}%,organisation.ilike.%${recherche}%`)
      .limit(5)

    setSuggestions(data ?? [])
    setShowSuggestions((data ?? []).length > 0)
  }

  const selectionnerVisiteur = (v: Visiteur) => {
    setNom(v.nom)
    setPrenom(v.prenom ?? '')
    setOrganisation(v.organisation ?? '')
    setTelephone(v.telephone ?? '')
    setTypePiece(v.type_piece_identite ?? '')
    setNumeroPiece(v.numero_piece_identite ?? '')
    setShowSuggestions(false)
    checkListeNoire(v.nom, v.prenom ?? '', v.telephone ?? '', v.id)
  }

  const checkListeNoire = async (nomVal: string, prenomVal: string, telephoneVal: string, visiteurId?: string) => {
    if (nomVal.length < 2) { setBlocageListeNoire(false); setResponsableBlocage(null); return }
    try {
      const res = await fetch('/api/check-liste-noire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entreprise_id: entrepriseId,
          visiteur_id: visiteurId || undefined,
          nom: nomVal,
          prenom: prenomVal || undefined,
          telephone: telephoneVal || undefined,
        }),
      })
      const data = await res.json()
      const estBloque = data.interdit === true
      setBlocageListeNoire(estBloque)
      setBlocageIgnore(false)
      setShowConfirmBlocage(false)
      // Charger le patron pour le bouton "Contacter le responsable"
      if (estBloque) {
        const { data: patron } = await supabase
          .from('utilisateurs')
          .select('nom, prenom, telephone')
          .eq('entreprise_id', entrepriseId)
          .eq('role', 'patron')
          .eq('actif', true)
          .limit(1)
          .maybeSingle()
        setResponsableBlocage(patron ?? null)
      } else {
        setResponsableBlocage(null)
      }
    } catch {
      setBlocageListeNoire(false)
    }
  }

  const lierRdv = (rdvIdSelectionne: string) => {
    setRdvId(rdvIdSelectionne)
    if (rdvIdSelectionne) {
      const rdv = rdvDuJour.find((r) => r.id === rdvIdSelectionne)
      if (rdv) {
        setDestinataireId(rdv.destinataire_id)
        setNom(rdv.nom_visiteur_externe ?? nom)
        setTelephone(rdv.telephone_visiteur_externe ?? telephone)
        setOrganisation(rdv.organisation_externe ?? organisation)
        setTypeVisite('rdv')
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nom.trim() || !destinataireId || !motif.trim()) {
      setErreur('Nom du visiteur, destinataire et motif sont obligatoires')
      return
    }

    // Blocage liste noire non confirmé → forcer la confirmation
    if (blocageListeNoire && !blocageIgnore) {
      setShowConfirmBlocage(true)
      return
    }

    setLoading(true)
    setErreur(null)

    try {
      // Chercher ou créer le visiteur dans le répertoire
      let visiteurId: string | null = null

      const { data: visiteurExistant } = await supabase
        .from('visiteurs')
        .select('id')
        .eq('entreprise_id', entrepriseId)
        .eq('nom', nom.trim())
        .eq('prenom', prenom.trim() || '')
        .maybeSingle()

      if (visiteurExistant) {
        visiteurId = visiteurExistant.id
        await supabase.rpc('incrementer_visites', { visiteur_id: visiteurId })
        await supabase
          .from('visiteurs')
          .update({
            derniere_visite: new Date().toISOString(),
            ...(typePiece ? { type_piece_identite: typePiece, numero_piece_identite: numeroPiece.trim() || null } : {}),
          })
          .eq('id', visiteurId)
      } else {
        const { data: nouveauVisiteur, error: errVisiteur } = await supabase
          .from('visiteurs')
          .insert({
            entreprise_id: entrepriseId,
            nom: nom.trim(),
            prenom: prenom.trim() || null,
            organisation: organisation.trim() || null,
            telephone: telephone.trim() || null,
            nombre_visites: 1,
            derniere_visite: new Date().toISOString(),
            ...(typePiece ? { type_piece_identite: typePiece, numero_piece_identite: numeroPiece.trim() || null } : {}),
          })
          .select('id')
          .single()

        if (errVisiteur) throw new Error('Visiteur : ' + errVisiteur.message)
        visiteurId = nouveauVisiteur?.id ?? null
      }

      // Créer la visite
      const { data: visite, error: errVisite } = await supabase
        .from('visites')
        .insert({
          entreprise_id: entrepriseId,
          visiteur_id: visiteurId,
          nom_visiteur: nom.trim(),
          prenom_visiteur: prenom.trim() || null,
          organisation_visiteur: organisation.trim() || null,
          telephone_visiteur: telephone.trim() || null,
          destinataire_id: destinataireId,
          enregistre_par: enregistrePar,
          motif: motif.trim(),
          type_visite: typeVisite,
          rendez_vous_id: rdvId || null,
          niveau_urgence: urgence,
          statut: 'en_attente',
          site_id: siteId ?? null,
          heure_arrivee: new Date().toISOString(),
        })
        .select()
        .single()

      if (errVisite) throw new Error('Visite : ' + errVisite.message)

      // Créer une notification pour le destinataire
      await supabase.from('notifications').insert({
        entreprise_id: entrepriseId,
        destinataire_id: destinataireId,
        type: 'nouvelle_visite',
        visite_id: visite.id,
        titre: `Nouveau visiteur : ${nomComplet(nom, prenom || undefined)}`,
        corps: `Motif : ${motif}${organisation ? ` — ${organisation}` : ''}`,
      })

      // Alerte push immédiate (son + notification système, même app fermée)
      envoyerAlertePush({
        destinataireId: destinataireId,
        nomVisiteur: [nom.trim(), prenom.trim()].filter(Boolean).join(' '),
        motif: motif.trim(),
        visiteId: visite.id,
      })

      // Reset formulaire
      setNom('')
      setPrenom('')
      setOrganisation('')
      setTelephone('')
      setDestinataireId('')
      setMotif('')
      setTypeVisite('spontanee')
      setUrgence('normal')
      setRdvId('')
      setTypePiece('')
      setNumeroPiece('')

      onSuccess(visite.id)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur inconnue'
      setErreur(msg)
      console.error('VisiteForm error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Alerte discrète restriction d'accès — ne révèle PAS le motif */}
      {blocageListeNoire && !blocageIgnore && !showConfirmBlocage && (
        <div className="p-3 bg-amber-50 border-2 border-amber-500 rounded-xl">
          <div className="flex items-start gap-2 mb-3">
            <span className="text-lg flex-shrink-0">⚠️</span>
            <div className="flex-1">
              <p className="text-sm font-bold text-amber-900">Attention — Restriction d&apos;accès</p>
              <p className="text-xs text-amber-800 mt-1">
                Ce visiteur fait l&apos;objet d&apos;une restriction d&apos;accès.
                Veuillez contacter discrètement votre responsable avant de procéder.
              </p>
              {responsableBlocage && (
                <p className="text-xs text-amber-700 mt-1 font-medium">
                  → {nomComplet(responsableBlocage.nom, responsableBlocage.prenom)}
                  {responsableBlocage.telephone && ` — ${responsableBlocage.telephone}`}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowConfirmBlocage(true)}
              className="flex-1 py-1.5 bg-amber-600 text-white text-xs font-medium rounded-lg hover:bg-amber-700 transition-colors"
            >
              Enregistrer quand même
            </button>
            <button
              type="button"
              onClick={() => { setBlocageListeNoire(false); setBlocageIgnore(false) }}
              className="flex-1 py-1.5 border border-amber-400 text-amber-800 text-xs font-medium rounded-lg hover:bg-amber-100 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Confirmation avant enregistrement malgré la restriction */}
      {showConfirmBlocage && (
        <div className="p-3 bg-red-50 border-2 border-red-400 rounded-xl">
          <div className="flex items-start gap-2 mb-3">
            <span className="text-lg flex-shrink-0">🔴</span>
            <div>
              <p className="text-sm font-bold text-red-900">Confirmer l&apos;enregistrement ?</p>
              <p className="text-xs text-red-800 mt-1">
                Vous êtes sur le point d&apos;enregistrer la visite d&apos;un visiteur sous restriction d&apos;accès.
                Êtes-vous certain de vouloir continuer ?
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setBlocageIgnore(true); setShowConfirmBlocage(false) }}
              className="flex-1 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 transition-colors"
            >
              Oui, enregistrer
            </button>
            <button
              type="button"
              onClick={() => setShowConfirmBlocage(false)}
              className="flex-1 py-1.5 border border-red-300 text-red-700 text-xs font-medium rounded-lg hover:bg-red-50 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {erreur && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{erreur}</p>
        </div>
      )}

      {/* Visiteur */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Visiteur</h3>

        <div ref={suggRef} className="relative">
          <Input
            label="Nom *"
            value={nom}
            onChange={(e) => {
              setNom(e.target.value)
              rechercherVisiteurs(e.target.value)
              checkListeNoire(e.target.value, prenom, telephone)
              setBlocageIgnore(false)
            }}
            onFocus={() => nom.length >= 2 && setShowSuggestions(suggestions.length > 0)}
            placeholder="Kouamé"
            required
          />
          {showSuggestions && (
            <div className="absolute z-10 w-full top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
              {suggestions.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => selectionnerVisiteur(v)}
                  className="w-full text-left px-3 py-2.5 hover:bg-gray-50 border-b border-gray-100 last:border-0"
                >
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-medium text-gray-900">{nomComplet(v.nom, v.prenom ?? undefined)}</p>
                    {v.est_vip && <span className="text-sm" title="Visiteur VIP">⭐</span>}
                  </div>
                  {v.organisation && <p className="text-xs text-gray-500">{v.organisation}</p>}
                  {v.preferences && (
                    <p className="text-xs text-amber-700 mt-0.5">💛 {v.preferences}</p>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <Input
          label="Prénom"
          value={prenom}
          onChange={(e) => setPrenom(e.target.value)}
          placeholder="Jean-Pierre"
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Organisation"
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
            placeholder="Société ABC"
          />
          <Input
            label="Téléphone"
            type="tel"
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            placeholder="+225 07..."
          />
        </div>

        {/* Pièce d'identité */}
        <Select
          label="Type de pièce d'identité"
          value={typePiece}
          onChange={(e) => { setTypePiece(e.target.value); setNumeroPiece('') }}
          options={PIECE_OPTIONS}
          placeholder="Sélectionner une pièce (optionnel)"
        />
        {typePiece && PIECE_CONFIG[typePiece] && (
          <div className="relative">
            <Input
              label={PIECE_CONFIG[typePiece].label}
              value={numeroPiece}
              onChange={(e) => setNumeroPiece(e.target.value.toUpperCase())}
              placeholder={PIECE_CONFIG[typePiece].placeholder}
              pattern={PIECE_CONFIG[typePiece].pattern}
            />
            <span className="absolute right-3 top-8 text-lg pointer-events-none">
              {typePiece === 'cni'         && '🪪'}
              {typePiece === 'passeport'   && '📘'}
              {typePiece === 'permis'      && '🚗'}
              {typePiece === 'sejour'      && '📋'}
              {typePiece === 'attestation' && '📄'}
            </span>
          </div>
        )}
      </div>

      {/* Visite */}
      <div className="space-y-3 pt-2">
        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Visite</h3>

        {loadingCollab ? (
          <div className="h-10 bg-gray-100 rounded-lg animate-pulse" />
        ) : collaborateurs.length === 0 ? (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-700 font-medium">Aucun collaborateur disponible</p>
            <p className="text-xs text-amber-600 mt-0.5">Demandez à l&apos;administrateur de créer des comptes collaborateurs.</p>
          </div>
        ) : (
          <>
            <Select
              label="Personne à voir *"
              value={destinataireId}
              onChange={(e) => { setDestinataireId(e.target.value); setDispoIgnoree(false) }}
              options={collaborateurs.map((c) => {
                const dispo = (c as any).statut_dispo as string | undefined
                const emoji = dispo ? (DISPO_EMOJI[dispo] ?? '') : ''
                const label = `${emoji} ${nomComplet(c.nom, c.prenom)}${c.poste ? ` — ${c.poste}` : ''}`
                return { value: c.id, label }
              })}
              placeholder="Sélectionner un collaborateur"
              required
            />
            {destinataireId && (() => {
              const collab = collaborateurs.find((c) => c.id === destinataireId)
              const dispo = (collab as any)?.statut_dispo as string | undefined
              if (!dispo || dispo === 'disponible') return null

              const msg = (collab as any)?.dispo_message as string | undefined
              const prenom = collab?.prenom ?? ''
              const nom = collab?.nom ?? ''

              // En réunion → simple info
              if (dispo === 'en_reunion') {
                return (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                    <span className="text-base">🟡</span>
                    <div>
                      <p className="text-xs font-semibold text-amber-800">En réunion</p>
                      {msg && <p className="text-xs text-amber-700 mt-0.5">{msg}</p>}
                    </div>
                  </div>
                )
              }

              // Ne pas déranger / Absent → alerte avec 2 boutons (sauf si déjà ignorée)
              if (!dispoIgnoree) {
                return (
                  <div className="p-3 bg-amber-50 border-2 border-amber-400 rounded-xl">
                    <div className="flex items-start gap-2 mb-3">
                      <span className="text-lg flex-shrink-0">⚠️</span>
                      <div>
                        <p className="text-sm font-semibold text-amber-900">
                          {prenom} {nom} est actuellement indisponible
                        </p>
                        <p className="text-xs text-amber-800 mt-0.5">
                          {DISPO_LABEL[dispo] ?? dispo}{msg ? ` — ${msg}` : ''}
                        </p>
                        <p className="text-xs text-amber-700 mt-1">
                          Souhaitez-vous quand même enregistrer cette visite ?
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setDispoIgnoree(true)}
                        className="flex-1 py-1.5 bg-amber-600 text-white text-xs font-medium rounded-lg hover:bg-amber-700 transition-colors"
                      >
                        Enregistrer quand même
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDestinataireId(''); setDispoIgnoree(false) }}
                        className="flex-1 py-1.5 border border-amber-400 text-amber-800 text-xs font-medium rounded-lg hover:bg-amber-100 transition-colors"
                      >
                        Choisir un autre collaborateur
                      </button>
                    </div>
                  </div>
                )
              }
              return null
            })()}
          </>
        )}

        <Textarea
          label="Motif de la visite *"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
          placeholder="Réunion de travail, dépôt de dossier..."
          rows={2}
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Type de visite"
            value={typeVisite}
            onChange={(e) => setTypeVisite(e.target.value)}
            options={TYPE_VISITE_OPTIONS}
          />
          <Select
            label="Urgence"
            value={urgence}
            onChange={(e) => setUrgence(e.target.value)}
            options={URGENCE_OPTIONS}
          />
        </div>

        {typeVisite === 'rdv' && rdvDuJour.length > 0 && (
          <Select
            label="Lier à un RDV du jour"
            value={rdvId}
            onChange={(e) => lierRdv(e.target.value)}
            options={rdvDuJour.map((r) => ({
              value: r.id,
              label: `${r.heure_debut} — ${r.titre} (${r.destinataire ? nomComplet(r.destinataire.nom, r.destinataire.prenom) : ''})`,
            }))}
            placeholder="Sélectionner un RDV (optionnel)"
          />
        )}
      </div>

      <Button type="submit" fullWidth size="lg" loading={loading} variant="accent">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Enregistrer la visite
      </Button>
    </form>
  )
}
