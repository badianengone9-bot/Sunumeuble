import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-[600px] px-5 py-24 text-center">
      <p className="text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
        Erreur 404
      </p>
      <h1 className="mt-2 font-display text-[36px] font-bold leading-tight text-[#4B2F13]">
        Page introuvable
      </h1>
      <p className="mt-3 text-[15px] text-[#6B543E]">
        Le lien que vous avez suivi n’existe pas ou n’est plus disponible.
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          to="/"
          className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
        >
          Retour à l’accueil
        </Link>
        <Link
          to="/realisations"
          className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-6 text-[14px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
        >
          Voir les réalisations
        </Link>
      </div>
    </section>
  )
}
