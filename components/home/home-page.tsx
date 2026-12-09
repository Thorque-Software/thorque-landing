"use client"

import { CircleHelp, Facebook, Instagram, Linkedin, Mail, MapPin } from "lucide-react"
import { useLanguage } from "@/hooks/use-language"
import { clients, partners } from "@/lib/clients"
import { projects } from "@/lib/projects"
import { HeroStage } from "./hero-stage"
import { useKitScripts } from "./kit"

const FORMSPREE = "https://formspree.io/f/mvgowbgg"
const MAPS_QUERY = "Thorque Software, Mendoza 1125, Rosario, Santa Fe"
const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAPS_QUERY)}`
const MAPS_EMBED = `https://www.google.com/maps?q=${encodeURIComponent(MAPS_QUERY)}&z=16&output=embed`
const CALENDLY = "https://calendly.com/thorque/30min"
const WHATSAPP = "https://wa.me/5493416009423"
const EMAIL = "contacto@thorque.com.ar"
const WADE = "https://wade.thorque.com.ar"
const FAQ = "/preguntas-frecuentes"

const TEAM = [
  { name: "Agustín Luzzini", photo: "/team/agustin.webp" },
  { name: "Mauro Ferrari", photo: "/team/mauro.webp" },
  { name: "Pedro Garrido", photo: "/team/pedro.webp" },
  { name: "Nazareno Necchi", photo: "/team/nazareno.webp" },
  { name: "Lautaro Teta Musa", photo: "/team/lautaro.webp" },
]

// one real screen per solution; no picture appears twice on the page
const SOLUTION_SHOTS = [
  { src: "/empresas/arroyoFitness/stock.webp", w: 1600, h: 850 },
  { src: "/empresas/rbaresidents/sistema1.webp", w: 1366, h: 628 },
  { src: "/empresas/credimundo/chatwoot.webp", w: 1216, h: 689 },
  { src: "/assets/planta-tablet.webp", w: 1105, h: 1161 },
]

const CASE_SHOTS: Record<string, { src: string; w: number; h: number }> = {
  "arroyo-fitness": { src: "/empresas/arroyoFitness/ecommerce.webp", w: 1600, h: 947 },
  ocularis: { src: "/empresas/ocularis/sistema.webp", w: 1600, h: 940 },
  hopeslab: { src: "/empresas/hopeslab/app1.webp", w: 760, h: 1569 },
  brafh: { src: "/empresas/brafh/configurador-3d.webp", w: 1366, h: 560 },
  "industrias-facciano": { src: "/empresas/facciano/planta-3d.webp", w: 1318, h: 460 },
}
/** the two industrial cases lead the section, two wide cards above the other three */
const WIDE_CASES = new Set(["brafh", "industrias-facciano"])

const MENU_CASES = [
  { slug: "rba-residents", name: "RBA Residents", type: "rba", src: "/empresas/rbaresidents/sistema2.webp", w: 1366, h: 628 },
  { slug: "agribusiness", name: "Agribusiness", type: "agribusiness", src: "/empresas/agribusiness/sistema2.webp", w: 654, h: 706 },
  { slug: "wade", name: "Wade", type: "wade", src: "/empresas/wade/sistema.webp", w: 1600, h: 1027 },
]

function Arrow() {
  return (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  )
}

function Logo() {
  return (
    <>
      <img className="logo--on-light" src="/thorque-dark.svg" alt="Thorque Software" width={134} height={30} />
      <img className="logo--on-dark" src="/thorque-white.svg" alt="Thorque Software" width={134} height={30} />
    </>
  )
}

export function HomePage() {
  const { t, tArray, locale, messages } = useLanguage()
  useKitScripts(locale)

  const home = messages.home
  const fill = (key: string, name: string) => t(key).replace("{name}", name)
  const other = locale === "es" ? "en" : "es"
  const leadPartner = partners.find((p) => p.name === "UTN")
  const otherPartners = partners.filter((p) => p.name !== "UTN") // Streambe first, by list order
  const switchLanguage = () => {
    // each language has its own address (/ and /en/), so search engines index both
    window.localStorage.setItem("thorque-locale", other)
    window.location.assign(other === "en" ? "/en/" : "/")
  }

  const solutions = tArray("home.solutions.items")
  const cases = tArray("home.cases.items")
  const faq = tArray("home.faq.items")
  const featured = new Set(cases.map((c) => c.slug))
  const moreCases = projects.filter((p) => !featured.has(p.slug))

  return (
    <>
      <header className="nav">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">{t("home.skip")}</a>
          <a className="nav__logo" href="#top" aria-label={t("home.nav.home")}><Logo /></a>
          <nav className="nav__links" aria-label={t("home.nav.main")}>
            <div className="nav__item"><a className="nav__link" href="#clientes">{t("home.nav.clients")}</a></div>
            <div className="nav__item"><a className="nav__link" href="#soluciones">{t("home.nav.solutions")}</a></div>
            <div className="nav__item">
              <a className="nav__link" href="#casos">
                {t("home.nav.cases")}{" "}
                <svg className="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </a>
              <div className="nav__menu">
                <div className="wrap grid">
                  {MENU_CASES.map((c) => (
                    <a className="menu-card span-4" href={`/portfolio/${c.slug}/`} key={c.slug}>
                      <div className="panel"><img className="frame__img" src={c.src} alt="" width={c.w} height={c.h} loading="lazy" decoding="async" /></div>
                      <span className="t-card">{c.name}</span>
                      <span className="t-small muted">{t(`home.clients.types.${c.type}`)}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
            <div className="nav__item"><a className="nav__link" href="#wade">{t("home.nav.wade")}</a></div>
            <div className="nav__item"><a className="nav__link" href="#equipo">{t("home.nav.team")}</a></div>
            <div className="nav__item nav__item--wide"><a className="nav__link" href="#faq">{t("home.nav.faq")}</a></div>
          </nav>
          <div className="nav__actions">
            <button className="nav__lang" type="button" onClick={switchLanguage} aria-label={t("home.nav.lang_label")}>
              <span className="nav__lang-opt" aria-current={locale === "es" ? "true" : undefined}>ES</span>
              <span className="nav__lang-opt" aria-current={locale === "en" ? "true" : undefined}>EN</span>
            </button>
            <a className="btn btn--primary" href="#contact">{t("home.cta")}</a>
          </div>
          <button className="nav__toggle" type="button" aria-expanded="false" aria-label={t("home.nav.menu")}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>

      <main id="top">
        {/* HERO: the fixed h1 and the two actions over a live model of a plant */}
        <section className="hero hero--product" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text hero__in">
              <div className="hero__head">
                <div>
                  <h1 id="hero-h">{t("home.hero.title_a")} <span className="h1-accent">{t("home.hero.title_b")}</span></h1>
                  <p className="hero__lead">{t("home.hero.lead")}</p>
                  <div className="btn-row hero__cta">
                    <a className="btn btn--primary" href="#contact">{t("home.cta")}<Arrow /></a>
                    <a className="btn btn--secondary" href={CALENDLY} target="_blank" rel="noopener noreferrer">{t("home.cta_secondary")}</a>
                  </div>
                </div>
              </div>
              <HeroStage />
            </div>
          </div>
        </section>

        {/* CLIENTS: every client in one even grid, the five named in the brief first */}
        <section className="section" id="clientes" aria-labelledby="clientes-h">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">{t("home.nav.clients")}</p>
              <h2 id="clientes-h">{t("home.clients.title")}</h2>
            </div>
            <div className="grid">
              {clients.map((c) => {
                const body = (
                  <>
                    <span className={`client__plate${c.dark ? " client__plate--dark" : ""}`}>
                      <img src={c.logo} alt={fill("home.clients.logo_alt", c.name)} width={c.w} height={c.h} decoding="async" />
                    </span>
                    <span className="client__name">{c.name}</span>
                    <span className="client__type">{t(`home.clients.types.${c.type}`)}</span>
                  </>
                )
                return c.slug ? (
                  <a className="client span-2" href={`/portfolio/${c.slug}/`} key={c.name}>{body}</a>
                ) : (
                  <div className="client span-2" key={c.name}>{body}</div>
                )
              })}
              <a className="client client--more span-2" href="#casos">
                <span className="client__more">{t("home.clients.all_cases")}</span>
                <Arrow />
              </a>
            </div>
          </div>
        </section>

        {/* SOLUTIONS: four jobs, each with a real screen of a system we built */}
        <section className="section g2 ground-surface" id="soluciones" aria-labelledby="soluciones-h">
          <div className="wrap">
            <div className="group">
              <div className="section-head">
                <p className="eyebrow">{t("home.nav.solutions")}</p>
              <h2 id="soluciones-h">{t("home.solutions.title")} <span className="muted">{t("home.solutions.title_muted")}</span></h2>
              </div>
              <div className="grid">
                {solutions.slice(0, 2).map((s, i) => (
                  <SolutionCard key={s.title} item={s} shot={SOLUTION_SHOTS[i]} />
                ))}
              </div>
            </div>
            <div className="grid">
              {solutions.slice(2, 4).map((s, i) => (
                <SolutionCard key={s.title} item={s} shot={SOLUTION_SHOTS[i + 2]} />
              ))}
            </div>
          </div>
        </section>

        {/* STATEMENT: the page's type moment */}
        <section className="section statement ground-brand" id="operacion" data-moment="letters-assemble" aria-labelledby="operacion-h">
          <div className="wrap">
            <h2 className="mo-la__type" id="operacion-h">{t("home.statement.title")}</h2>
            <p className="mo-la__sub">{t("home.statement.text")}</p>
            <div className="btn-row statement__actions"><a className="btn btn--primary" href="#contact">{t("home.operation.cta")}<Arrow /></a></div>
          </div>
        </section>

        {/* CASES */}
        <section className="section" id="casos" aria-labelledby="casos-h">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">{t("home.nav.cases")}</p>
              <h2 id="casos-h">{t("home.cases.title")} <span className="muted">{t("home.cases.title_muted")}</span></h2>
            </div>
            <div className="grid">
              {cases.map((c) => {
                const shot = CASE_SHOTS[c.slug]
                return (
                  <article className={`card ${WIDE_CASES.has(c.slug) ? "span-6 card--wide" : "span-4"}`} key={c.slug}>
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                    <a className="card__link" href={`/portfolio/${c.slug}/`}>{c.link}<Arrow /></a>
                    <div className="panel panel--flush">
                      <img className="frame__img" src={shot.src} alt={c.alt} width={shot.w} height={shot.h} loading="lazy" decoding="async" />
                    </div>
                  </article>
                )
              })}
            </div>
            <ul className="case-links">
              <li>{t("home.cases.more")}</li>
              {cases.filter((c) => !WIDE_CASES.has(c.slug)).map((c) => {
                const p = projects.find((x) => x.slug === c.slug)
                return p ? <li className="case-links__alt" key={p.slug}><a href={`/portfolio/${p.slug}/`}>{p.name}</a></li> : null
              })}
              {moreCases.map((p) => (
                <li key={p.slug}><a href={`/portfolio/${p.slug}/`}>{p.name}</a></li>
              ))}
            </ul>
          </div>
        </section>

        {/* WADE: our own product, on the inverse ground */}
        <section className="section ground-inverse" id="wade" aria-labelledby="wade-h" data-moment="iris-opens" data-moment-opts='{"from": "base"}'>
          <div className="wrap grid">
            <div className="span-5 split-text">
              <p className="eyebrow">{t("home.nav.wade")}</p>
              <h2 id="wade-h">{t("home.wade.title")}</h2>
              <p>{t("home.wade.text")}</p>
              <ul className="facts">
                {home.wade.facts.map((f) => <li key={f}>{f}</li>)}
              </ul>
              <div className="btn-row">
                <a className="btn btn--secondary" href={WADE} target="_blank" rel="noopener noreferrer">{t("home.wade.button")}<Arrow /></a>
              </div>
            </div>
            <div className="frame frame--split span-6 start-7">
              <div className="stage stage--fade-br">
                <img className="at-corner shot" style={{ ["--ax" as string]: "56px", ["--ay" as string]: "56px" }} src="/empresas/wade/sistema2.webp" alt={t("home.wade.alt")} width={1600} height={1174} loading="lazy" decoding="async" />
              </div>
            </div>
          </div>
        </section>

        {/* TEAM and partner companies */}
        <section className="section" id="equipo" aria-labelledby="equipo-h">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">{t("home.nav.team")}</p>
              <h2 id="equipo-h">{t("home.team.title")} <span className="muted">{t("home.team.title_muted")}</span></h2>
              <p>{t("home.team.intro")}</p>
            </div>
            <div className="grid members">
              {TEAM.map((p) => (
                <article className="member m-zoom span-2" key={p.name}>
                  <div className="member__photo"><img src={p.photo} alt={fill("home.team.photo_alt", p.name)} width={960} height={1280} loading="lazy" decoding="async" /></div>
                  <p className="member__name">{p.name}</p>
                  <p className="member__role">{t("home.team.role")}</p>
                </article>
              ))}
              <a className="member member--more span-2" href={CALENDLY} target="_blank" rel="noopener noreferrer">
                <span className="member__more">
                  <span className="member__more-title">{t("home.team.meet_title")}</span>
                  <Arrow />
                </span>
                <span className="member__name">{t("home.team.meet_cta")}</span>
                <span className="member__role">{t("home.team.meet_note")}</span>
              </a>
            </div>
          </div>
        </section>

        {/* PARTNERS (1): UTN Rosario, a quality seal */}
        <section className="section ground-inverse" id="alianzas" aria-labelledby="alianzas-h">
          <div className="wrap">
            
            {leadPartner && (
              <div className="grid best">
                <div className="best__lead">
                  <div className="section-head best__head">
              <p className="eyebrow">{t("home.alliances.eyebrow")}</p>
              <h2 id="alianzas-h">{t("home.alliances.title")}</h2>
            </div>
                  <img className="best__logo best__logo--utn" src={leadPartner.logo} alt="UTN Facultad Regional Rosario" width={leadPartner.w} height={leadPartner.h} loading="lazy" decoding="async" />
                  <p className="best__text">{t("home.alliances.text")}</p>
                  <p><a className="card__link" href={leadPartner.url} target="_blank" rel="noopener noreferrer">{t("home.alliances.link")}<Arrow /></a></p>
                </div>
                <div className="span-6 start-7 best__photo m-zoom">
                  <img src="/fotos/utn-frro-thorque.webp" alt={t("home.alliances.photo_alt")} width={900} height={1202} loading="lazy" decoding="async" />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* PARTNERS (2): the other allied companies */}
        <section className="section" id="aliadas" aria-labelledby="aliadas-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="aliadas-h">{t("home.allies.title")} <span className="muted">{t("home.allies.title_muted")}</span></h2>
              <p>{t("home.allies.text")}</p>
            </div>
            <div className="grid allies-wall">
              {otherPartners.map((p) => {
                const body = (
                  <>
                    <span className={`allies-wall__plate${p.dark ? " allies-wall__plate--dark" : ""}`}><img src={p.logo} alt="" width={p.w} height={p.h} loading="lazy" decoding="async" /></span>
                    <span className="allies-wall__name">{p.name}</span>
                  </>
                )
                return p.url ? (
                  <a className="allies-wall__item" href={p.url} target="_blank" rel="noopener noreferrer" aria-label={fill("home.team.partner_label", p.name)} key={p.name}>{body}</a>
                ) : (
                  <div className="allies-wall__item" key={p.name}>{body}</div>
                )
              })}
            </div>
          </div>
        </section>

        {/* FAQ: six answers, open */}
        <section className="section ground-surface" id="faq" aria-labelledby="faq-h">
          <div className="wrap grid">
            <div className="span-5 split-text">
              <p className="eyebrow">{t("home.nav.faq")}</p>
              <h2 id="faq-h">{t("home.faq.title")}</h2>
              <p>{t("home.faq.text")}</p>
              <p><a className="link" href={FAQ}>{t("home.faq.link")}<Arrow /></a></p>
            </div>
            <div className="faq span-6 start-7">
              {faq.map((f) => (
                <div className="faq__item" key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT: the free diagnosis, what it includes, and the form */}
        <section className="section" id="contact" aria-labelledby="contact-h">
          <div className="wrap grid">
            <div className="span-5 split-text">
              <h2 id="contact-h">{t("home.contact.title")}</h2>
              <p>{t("home.contact.text")}</p>
              <ol className="steps">
                {home.contact.steps.map((s) => <li key={s}>{s}</li>)}
              </ol>
              <ul className="contact-links">
                <li><a className="contact-link" href={WHATSAPP} target="_blank" rel="noopener noreferrer"><img src="/assets/icons/whatsapp.svg" alt="" width={24} height={24} />{t("home.contact.whatsapp")}</a></li>
                <li><a className="contact-link" href={CALENDLY} target="_blank" rel="noopener noreferrer"><img src="/assets/icons/calendly.svg" alt="" width={24} height={24} />{t("home.contact.calendly")}</a></li>
                <li><a className="contact-link" href={`mailto:${EMAIL}`}><Mail aria-hidden="true" />{EMAIL}</a></li>
                <li><a className="contact-link contact-link--office" href={MAPS} target="_blank" rel="noopener noreferrer" aria-label={t("home.contact.office_label")}><MapPin aria-hidden="true" />{t("home.contact.office")}</a></li>
                <li><a className="contact-link" href={FAQ}><CircleHelp aria-hidden="true" />{t("home.contact.faq")}</a></li>
              </ul>
              <div className="office-map">
                <iframe src={MAPS_EMBED} title={t("home.contact.map_title")} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
              </div>
            </div>
            <div className="form-card span-6 start-7">
              <form className="form" action={FORMSPREE} method="POST" data-endpoint={FORMSPREE} data-sent={t("home.contact.sent")} noValidate>
                <div className="field">
                  <label htmlFor="f-name">{t("home.contact.name")}</label>
                  <input id="f-name" name="name" type="text" autoComplete="name" required aria-describedby="f-name-err" />
                  <p className="field__error" id="f-name-err" hidden>{t("home.contact.name_error")}</p>
                </div>
                <div className="field">
                  <label htmlFor="f-email">{t("home.contact.email_label")}</label>
                  <input id="f-email" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" required aria-describedby="f-email-err" />
                  <p className="field__error" id="f-email-err" hidden>{t("home.contact.email_error")}</p>
                </div>
                <div className="field field--full">
                  <label htmlFor="f-message">{t("home.contact.message")}</label>
                  <textarea id="f-message" name="message" rows={5} required aria-describedby="f-message-err" />
                  <p className="field__error" id="f-message-err" hidden>{t("home.contact.message_error")}</p>
                </div>
                <div className="btn-row"><button className="btn btn--primary" type="submit">{t("home.cta")}</button></div>
                <p className="form__status" role="status" data-form-status></p>
                <p className="t-small muted">{t("home.contact.reply")}</p>
              </form>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer closing" id="cierre" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--word">
            <div className="section-head--split">
              <div><h2 id="close-h">{t("home.close.title")}</h2><p className="t-lead">{t("home.close.text")}</p></div>
              <a className="btn btn--primary" href="#contact">{t("home.cta")}<Arrow /></a>
            </div>
            <p className="close__word" aria-hidden="true">Thorque</p>
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-4">
                <a className="nav__logo" href="#top" aria-label={t("home.nav.home")}><Logo /></a>
                <p className="footer__lede">{t("home.footer.lede")}</p>
                <p className="footer__where">{t("home.footer.location")}</p>
              </div>
              <div className="span-2 footer__col">
                <h3>{t("home.footer.company")}</h3>
                <ul>
                  <li><a href="#clientes">{t("home.nav.clients")}</a></li>
                  <li><a href="#equipo">{t("home.nav.team")}</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>{t("home.footer.solutions")}</h3>
                <ul>
                  <li><a href="#soluciones">{t("home.nav.solutions")}</a></li>
                  <li><a href="#casos">{t("home.nav.cases")}</a></li>
                  <li><a href="#wade">{t("home.nav.wade")}</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>{t("home.footer.help")}</h3>
                <ul>
                  <li><a href={FAQ}>{t("home.footer.faq")}</a></li>
                  <li><a href="#contact">{t("home.footer.contact")}</a></li>
                  <li><a href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>{t("home.footer.legal")}</h3>
                <ul>
                  <li><a href="/privacity.html">{t("home.footer.privacy")}</a></li>
                  <li><a href="/disclaimer.html">{t("home.footer.terms")}</a></li>
                </ul>
              </div>
            </div>
            <div className="footer__legal">
              <span>&copy; {new Date().getFullYear()} {t("home.footer.rights")} &nbsp; {t("home.footer.trademarks")}</span>
              <div className="socials">
                <a href="https://linkedin.com/company/thorque-software" target="_blank" rel="noopener noreferrer" aria-label={t("home.footer.linkedin")}><Linkedin aria-hidden="true" /></a>
                <a href="https://www.instagram.com/thorque_software/" target="_blank" rel="noopener noreferrer" aria-label={t("home.footer.instagram")}><Instagram aria-hidden="true" /></a>
                <a href="https://www.facebook.com/profile.php?id=61579726687034" target="_blank" rel="noopener noreferrer" aria-label={t("home.footer.facebook")}><Facebook aria-hidden="true" /></a>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* a phone: the main action at the foot of the screen (the bar's button would not fit beside the logo) */}
      <nav className="actionbar" aria-label={t("home.cta")}>
        <a className="btn btn--primary" href="#contact">{t("home.cta")}</a>
      </nav>
    </>
  )
}

function SolutionCard({ item, shot }: { item: Record<string, string>; shot: { src: string; w: number; h: number } }) {
  return (
    <article className="card card--row card--open span-6">
      <h3>{item.title}</h3>
      <p>{item.text}</p>
      <div className="panel">
        <img className="frame__img" src={shot.src} alt={item.alt} width={shot.w} height={shot.h} loading="lazy" decoding="async" />
      </div>
    </article>
  )
}
