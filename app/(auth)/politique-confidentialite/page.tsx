import Link from 'next/link'
import PolitiqueDonneesContenu from '@/components/legal/PolitiqueDonneesContenu'

export const metadata = {
  title: 'Politique de confidentialité — VisitPro',
  description: 'Comment VisitPro collecte, utilise et protège vos données personnelles, conformément à la loi ivoirienne n° 2013-450.',}

const LAST_UPDATED = '22 août 2025'

export default function PolitiqueConfidentialitePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* En-tête */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary font-bold text-lg">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            VisitPro
          </Link>
          <span className="text-xs text-gray-400">Mise à jour : {LAST_UPDATED}</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {/* Titre */}
          <div className="bg-primary px-8 py-10 text-white">
            <div className="flex items-center gap-3 mb-2">
              <svg className="w-8 h-8 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <h1 className="text-3xl font-bold">Politique de confidentialité</h1>
            </div>
            <p className="text-primary-100 text-sm">
              Protection des données à caractère personnel — Loi n° 2013-450 du 19 juin 2013 (Côte d&apos;Ivoire)
            </p>
            <p className="mt-4 text-xs text-primary-200">En vigueur depuis le {LAST_UPDATED}</p>
          </div>

          <div className="px-8 py-10 text-gray-700 leading-relaxed">
            <section className="space-y-3">
              <p>
                Chez <strong>VisitPro</strong>, la protection de vos données est une priorité. Cette politique
                explique quelles données nous collectons, pourquoi, combien de temps nous les conservons
                et comment exercer vos droits.
              </p>
              <p>
                <strong>Responsable du traitement :</strong> l&apos;éditeur de la plateforme VisitPro, société
                de droit ivoirien. Délégué à la protection des données :{' '}
                <a href="mailto:dpo@visitpro.ci" className="text-primary font-medium hover:underline">dpo@visitpro.ci</a>
              </p>
            </section>

            <PolitiqueDonneesContenu />

            <div className="mt-10 pt-6 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
              <p className="text-gray-500">
                Cette politique fait partie intégrante de nos{' '}
                <Link href="/cgu" className="text-primary font-medium hover:underline">Conditions Générales d&apos;Utilisation</Link>.
              </p>
              <Link href="/" className="text-primary font-medium hover:underline whitespace-nowrap">← Retour à l&apos;accueil</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
