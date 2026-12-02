// Contenu de la politique de protection des données personnelles.
// Partagé entre /cgu (Article 8) et /politique-confidentialite.

export default function PolitiqueDonneesContenu({ prefixe = '' }: { prefixe?: string }) {
  const n = (i: number) => `${prefixe}${i}${prefixe ? '' : '.'}`
  return (
    <div className="space-y-6 mt-5">
      <section>
        <h3 className="font-semibold text-gray-900 mb-2">{n(1)} Données collectées</h3>
        <p className="text-sm text-gray-700 mb-2">VisitPro collecte les catégories de données suivantes :</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
            <thead className="bg-blue-100">
              <tr>
                <th className="text-left px-3 py-2 font-semibold text-blue-900">Catégorie</th>
                <th className="text-left px-3 py-2 font-semibold text-blue-900">Données</th>
                <th className="text-left px-3 py-2 font-semibold text-blue-900">Personnes concernées</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {[
                ['Identification', 'Nom, prénom, email, téléphone', 'Utilisateurs, visiteurs'],
                ['Connexion', 'Adresse IP, horodatage, navigateur', 'Utilisateurs'],
                ['Activité', 'Historique des visites, statuts, notes', 'Visiteurs'],
                ['Organisation', 'Nom entreprise, adresse, secteur', 'Clients'],
                ['Documents', 'Comptes rendus, signatures numériques', 'Utilisateurs'],
                ['Données sensibles', 'Aucune donnée sensible (santé, opinion, etc.) ne doit être enregistrée sur la plateforme', '—'],
              ].map(([cat, data, persons]) => (
                <tr key={cat}>
                  <td className="px-3 py-2 font-medium text-gray-800">{cat}</td>
                  <td className="px-3 py-2 text-gray-600">{data}</td>
                  <td className="px-3 py-2 text-gray-600">{persons}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
  
      <section>
        <h3 className="font-semibold text-gray-900 mb-2">{n(2)} Finalités du traitement</h3>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li>Fourniture et amélioration du service contractuellement convenu</li>
          <li>Gestion des accès aux locaux et sécurité des sites</li>
          <li>Communication relative au compte (alertes, notifications)</li>
          <li>Facturation et gestion comptable</li>
          <li>Sécurité informatique et prévention des fraudes</li>
          <li>Obligations légales (en réponse à une réquisition judiciaire)</li>
        </ul>
      </section>
  
      <section>
        <h3 className="font-semibold text-gray-900 mb-2">{n(3)} Base légale</h3>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li><strong>Exécution du contrat</strong> (art. 1er, Loi 2013-450) : traitement nécessaire à la fourniture du service souscrit.</li>
          <li><strong>Consentement</strong> : collecte des données visiteurs avec information préalable affichée à l&apos;accueil.</li>
          <li><strong>Intérêt légitime</strong> : sécurité informatique, prévention de la fraude, amélioration du service.</li>
          <li><strong>Obligation légale</strong> : conservation des journaux d&apos;accès sur réquisition des autorités compétentes.</li>
        </ul>
      </section>
  
      <section>
        <h3 className="font-semibold text-gray-900 mb-2">{n(4)} Durée de conservation</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
            <thead className="bg-blue-100">
              <tr>
                <th className="text-left px-3 py-2 font-semibold text-blue-900">Données</th>
                <th className="text-left px-3 py-2 font-semibold text-blue-900">Durée</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {[
                ['Données de compte actif', 'Durée du contrat + 3 ans (prescription commerciale OHADA)'],
                ['Historique des visites', '5 ans à compter de la date de visite'],
                ['Journaux de connexion', '12 mois glissants'],
                ['Comptes rendus de réunion', '10 ans (valeur probante)'],
                ['Données de facturation', '10 ans (obligation comptable)'],
                ['Données après résiliation', 'Suppression sous 90 jours sauf obligation légale'],
              ].map(([data, duree]) => (
                <tr key={data}>
                  <td className="px-3 py-2 font-medium text-gray-800">{data}</td>
                  <td className="px-3 py-2 text-gray-600">{duree}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
  
      <section>
        <h3 className="font-semibold text-gray-900 mb-2">{n(5)} Droits des personnes concernées</h3>
        <p className="text-sm text-gray-700 mb-2">
          Conformément aux articles 31 à 40 de la Loi n° 2013-450, toute personne concernée dispose des droits suivants :
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {[
            ['Droit d\'accès', 'Obtenir la confirmation du traitement de vos données et en recevoir une copie.'],
            ['Droit de rectification', 'Faire corriger toute donnée inexacte ou incomplète.'],
            ['Droit d\'effacement', 'Demander la suppression de vos données lorsque leur traitement n\'est plus nécessaire.'],
            ['Droit d\'opposition', 'Vous opposer au traitement fondé sur l\'intérêt légitime de l\'Éditeur.'],
            ['Droit à la portabilité', 'Recevoir vos données dans un format structuré et lisible par machine.'],
            ['Droit de limitation', 'Demander la suspension temporaire du traitement de vos données.'],
          ].map(([droit, desc]) => (
            <div key={droit} className="bg-white rounded-lg p-3 border border-gray-200">
              <p className="font-medium text-gray-900 text-sm">{droit}</p>
              <p className="text-xs text-gray-600 mt-0.5">{desc}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-700 mt-3">
          Pour exercer ces droits, contactez-nous à <strong>dpo@visitpro.ci</strong> en joignant une copie de votre pièce d&apos;identité. Nous répondons sous <strong>30 jours ouvrables</strong>. En cas de réponse insatisfaisante, vous pouvez introduire une réclamation auprès de l&apos;{' '}
          <strong>APDP (Autorité de Protection des Données à caractère Personnel)</strong> — Côte d&apos;Ivoire.
        </p>
      </section>
  
      <section>
        <h3 className="font-semibold text-gray-900 mb-2">{n(6)} Hébergement et transferts</h3>
        <p className="text-sm text-gray-700">
          Les données sont hébergées sur les serveurs de <strong>Supabase Inc.</strong> (prestataire de cloud basé en Allemagne / région UE) bénéficiant de certifications de sécurité (SOC 2 Type II, ISO 27001). Ce transfert hors Côte d&apos;Ivoire est encadré par des clauses contractuelles garantissant un niveau de protection équivalent à la Loi n° 2013-450, conformément à l&apos;article 36 de cette loi. Aucun transfert à des tiers non autorisés n&apos;est effectué.
        </p>
      </section>
  
      <section>
        <h3 className="font-semibold text-gray-900 mb-2">{n(7)} Sécurité</h3>
        <p className="text-sm text-gray-700">
          L&apos;Éditeur met en œuvre les mesures techniques suivantes : chiffrement des communications (TLS 1.3), chiffrement des mots de passe (bcrypt), contrôle d&apos;accès par rôle (RLS), journalisation des accès, sauvegardes quotidiennes. En cas de violation de données présentant un risque élevé, le Client concerné sera notifié dans les <strong>72 heures</strong>.
        </p>
      </section>
    </div>
  )
}
