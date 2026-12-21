import { Link } from 'react-router-dom'
import logoSunuMeubleFooter from '../assets/images/logo-sunu-meuble-footer.png'

export function Footer() {
  return (
    <footer className="bg-[#4B2F13] text-[#F3E9DC]">
      <div className="mx-auto max-w-[1160px] px-5 pb-8 pt-14 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-5">
            <Link to="/" aria-label="SUNU MEUBLE">
              <img
                src={logoSunuMeubleFooter}
                alt="SUNU MEUBLE"
                width={434}
                height={144}
                className="h-11 w-auto"
              />
            </Link>
            <p className="mt-4 max-w-[260px] text-[14px] leading-relaxed text-[#E6D7C3]">
              Le meuble, le lien, le Sénégal. Valorisation des réalisations des
              menuisiers du Sénégal.
            </p>
          </div>

          {/* Clients column */}
          <div className="md:col-span-3 md:col-start-6">
            <h3 className="font-sans text-[14px] font-semibold text-[#C9822A]">
              Clients
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-[14px] text-[#F3E9DC]">
              <li>
                <Link
                  to="/realisations"
                  className="transition-colors hover:text-[#C9822A]"
                >
                  Réalisations
                </Link>
              </li>
              <li>
                <Link
                  to="/menuisiers"
                  className="transition-colors hover:text-[#C9822A]"
                >
                  Menuisiers
                </Link>
              </li>
              <li>
                <Link
                  to="/demande-sur-mesure"
                  className="transition-colors hover:text-[#C9822A]"
                >
                  Demande sur mesure
                </Link>
              </li>
            </ul>
          </div>

          {/* Menuisiers column */}
          <div className="md:col-span-3 md:col-start-10">
            <h3 className="font-sans text-[14px] font-semibold text-[#C9822A]">
              Menuisiers
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-[14px] text-[#F3E9DC]">
              <li>
                <Link
                  to="/espace-menuisier?mode=register"
                  className="transition-colors hover:text-[#C9822A]"
                >
                  Créer un compte
                </Link>
              </li>
              <li>
                <Link
                  to="/espace-menuisier?mode=login"
                  className="transition-colors hover:text-[#C9822A]"
                >
                  Se connecter
                </Link>
              </li>
              <li>
                <Link
                  to="/espace-menuisier"
                  className="transition-colors hover:text-[#C9822A]"
                >
                  Paiement sécurisé
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-[#65482A] pt-6 text-[13px] text-[#D8C7B2]">
          © SUNU MEUBLE · Tous droits réservés
        </div>
      </div>
    </footer>
  )
}
