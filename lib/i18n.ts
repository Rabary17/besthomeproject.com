// Versions étrangères du site (EN / IT / DE / ES) — mise en place du 2026-12-12.
//
// Principe : le français reste la langue source, à la racine (/<slug>/).
// Chaque langue étrangère vit dans son sous-dossier (/en/, /it/, /de/, /es/)
// avec des slugs traduits, et chaque page déclare ses équivalents (hreflang).
// Les traductions d'articles sont des fichiers Markdown dans
// content/i18n/<langue>/<slug-traduit>.md (voir lib/translations.ts et
// scripts/i18n/traduire.js) ; ce fichier-ci ne contient que l'interface :
// libellés, thèmes traduits, formats de date.
import { SECTIONS, resolveCategory, type Section, type SectionSlug } from "./categories";

export const LANGS = ["en", "it", "de", "es"] as const;
export type Lang = (typeof LANGS)[number];
export type AnyLang = "fr" | Lang;
export const ALL_LANGS: AnyLang[] = ["fr", ...LANGS];

export function isLang(value: string): value is Lang {
  return (LANGS as readonly string[]).includes(value);
}

export const LANG_META: Record<AnyLang, { name: string; hreflang: string; ogLocale: string; intl: string }> = {
  fr: { name: "Français", hreflang: "fr", ogLocale: "fr_FR", intl: "fr-FR" },
  en: { name: "English", hreflang: "en", ogLocale: "en_US", intl: "en-US" },
  it: { name: "Italiano", hreflang: "it", ogLocale: "it_IT", intl: "it-IT" },
  de: { name: "Deutsch", hreflang: "de", ogLocale: "de_DE", intl: "de-DE" },
  es: { name: "Español", hreflang: "es", ogLocale: "es_ES", intl: "es-ES" },
};

export function homeUrl(lang: AnyLang): string {
  return lang === "fr" ? "/" : `/${lang}/`;
}

export function formatDateLang(iso: string, lang: AnyLang): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(LANG_META[lang].intl, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export interface UiStrings {
  siteTagline: string;
  siteDescription: string;
  home: string;
  heroTitle: string;
  heroLead: string;
  latest: string;
  latestIntro: string;
  themes: string;
  allTheme: string;
  by: string;
  updatedOn: string;
  readAlso: string;
  recent: string;
  sources: string;
  consultedOn: string;
  readIn: string;
  information: string;
  about: string;
  contact: string;
  legal: string;
  privacy: string;
  frenchOnly: string;
  followUs: string;
  rights: string;
  publishedBy: string;
  emptyCategory: string;
  translationNote: string;
  breadcrumbLabel: string;
  mainNav: string;
  languages: string;
  aboutAuthor: string;
  officialSources: string;
}

export const UI: Record<Lang, UiStrings> = {
  en: {
    siteTagline: "Your house-building project, guided from A to Z: guides and checklists, from budget to handover.",
    siteDescription:
      "Best Home Project — building your house step by step: budget, plans, quotes, contractors, building site, handover, then renovation and decoration.",
    home: "Home",
    heroTitle: "Build your house, one step at a time",
    heroLead:
      "Budget, land, plans, quotes, building site, handover: clear guides to move your house project forward without costly mistakes.",
    latest: "Latest guides",
    latestIntro: "Our most recent guides, translated from the French edition of Best Home Project.",
    themes: "Your project, step by step",
    allTheme: "All guides in this section",
    by: "By",
    updatedOn: "updated on",
    readAlso: "Read also",
    recent: "Recent guides",
    sources: "Sources",
    consultedOn: "Consulted on",
    readIn: "Also available in",
    information: "Information",
    about: "About us",
    contact: "Contact",
    legal: "Legal notice",
    privacy: "Privacy",
    frenchOnly: "(in French)",
    followUs: "Follow us",
    rights: "All rights reserved.",
    publishedBy: "a media published by",
    emptyCategory: "Guides in this section are being translated. Come back soon!",
    translationNote:
      "This guide is a translation of the French original, reviewed by the Best Home Project editorial team. Rules, prices and procedures mentioned apply in France.",
    breadcrumbLabel: "Breadcrumb",
    mainNav: "Main navigation",
    languages: "Languages",
    aboutAuthor: "About the author",
    officialSources: "Official sources (France)",
  },
  it: {
    siteTagline: "Il tuo progetto di casa accompagnato dalla A alla Z: guide e checklist, dal budget alla consegna delle chiavi.",
    siteDescription:
      "Best Home Project — costruire casa passo dopo passo: budget, progetti, preventivi, imprese, cantiere, consegna, poi ristrutturazione e arredamento.",
    home: "Home",
    heroTitle: "Costruisci la tua casa, un passo alla volta",
    heroLead:
      "Budget, terreno, progetto, preventivi, cantiere, consegna: guide chiare per far avanzare il tuo progetto di casa senza errori costosi.",
    latest: "Ultime guide",
    latestIntro: "Le nostre guide più recenti, tradotte dall'edizione francese di Best Home Project.",
    themes: "Il tuo progetto, passo dopo passo",
    allTheme: "Tutte le guide della sezione",
    by: "Di",
    updatedOn: "aggiornato il",
    readAlso: "Leggi anche",
    recent: "Guide recenti",
    sources: "Fonti",
    consultedOn: "Consultate il",
    readIn: "Disponibile anche in",
    information: "Informazioni",
    about: "Chi siamo",
    contact: "Contatti",
    legal: "Note legali",
    privacy: "Privacy",
    frenchOnly: "(in francese)",
    followUs: "Seguici",
    rights: "Tutti i diritti riservati.",
    publishedBy: "un media pubblicato da",
    emptyCategory: "Le guide di questa sezione sono in corso di traduzione. Torna presto!",
    translationNote:
      "Questa guida è una traduzione dell'originale francese, rivista dalla redazione di Best Home Project. Norme, prezzi e procedure citati si riferiscono alla Francia.",
    breadcrumbLabel: "Percorso",
    mainNav: "Navigazione principale",
    languages: "Lingue",
    aboutAuthor: "L'autore",
    officialSources: "Fonti ufficiali (Francia)",
  },
  de: {
    siteTagline: "Dein Hausbauprojekt von A bis Z begleitet: Ratgeber und Checklisten, vom Budget bis zur Schlüsselübergabe.",
    siteDescription:
      "Best Home Project — ein Haus Schritt für Schritt bauen: Budget, Pläne, Angebote, Handwerker, Baustelle, Abnahme, dann Renovierung und Einrichtung.",
    home: "Startseite",
    heroTitle: "Bau dein Haus, Schritt für Schritt",
    heroLead:
      "Budget, Grundstück, Pläne, Angebote, Baustelle, Abnahme: klare Ratgeber, damit dein Hausprojekt ohne teure Fehler vorankommt.",
    latest: "Neueste Ratgeber",
    latestIntro: "Unsere neuesten Ratgeber, übersetzt aus der französischen Ausgabe von Best Home Project.",
    themes: "Dein Projekt, Schritt für Schritt",
    allTheme: "Alle Ratgeber der Rubrik",
    by: "Von",
    updatedOn: "aktualisiert am",
    readAlso: "Lies auch",
    recent: "Neueste Ratgeber",
    sources: "Quellen",
    consultedOn: "Abgerufen am",
    readIn: "Auch verfügbar auf",
    information: "Informationen",
    about: "Über uns",
    contact: "Kontakt",
    legal: "Impressum",
    privacy: "Datenschutz",
    frenchOnly: "(auf Französisch)",
    followUs: "Folge uns",
    rights: "Alle Rechte vorbehalten.",
    publishedBy: "ein Medium herausgegeben von",
    emptyCategory: "Die Ratgeber dieser Rubrik werden gerade übersetzt. Schau bald wieder vorbei!",
    translationNote:
      "Dieser Ratgeber ist eine Übersetzung des französischen Originals, geprüft von der Redaktion von Best Home Project. Genannte Vorschriften, Preise und Verfahren gelten in Frankreich.",
    breadcrumbLabel: "Brotkrümelnavigation",
    mainNav: "Hauptnavigation",
    languages: "Sprachen",
    aboutAuthor: "Über den Autor",
    officialSources: "Offizielle Quellen (Frankreich)",
  },
  es: {
    siteTagline: "Tu proyecto de casa acompañado de la A a la Z: guías y listas de control, del presupuesto a la entrega de llaves.",
    siteDescription:
      "Best Home Project — construir tu casa paso a paso: presupuesto, planos, presupuestos de obra, empresas, obra, recepción, y después reforma y decoración.",
    home: "Inicio",
    heroTitle: "Construye tu casa, paso a paso",
    heroLead:
      "Presupuesto, terreno, planos, ofertas, obra, recepción: guías claras para avanzar en tu proyecto de casa sin errores costosos.",
    latest: "Últimas guías",
    latestIntro: "Nuestras guías más recientes, traducidas de la edición francesa de Best Home Project.",
    themes: "Tu proyecto, paso a paso",
    allTheme: "Todas las guías de la sección",
    by: "Por",
    updatedOn: "actualizado el",
    readAlso: "Lee también",
    recent: "Guías recientes",
    sources: "Fuentes",
    consultedOn: "Consultadas el",
    readIn: "También disponible en",
    information: "Información",
    about: "Quiénes somos",
    contact: "Contacto",
    legal: "Aviso legal",
    privacy: "Privacidad",
    frenchOnly: "(en francés)",
    followUs: "Síguenos",
    rights: "Todos los derechos reservados.",
    publishedBy: "un medio publicado por",
    emptyCategory: "Las guías de esta sección se están traduciendo. ¡Vuelve pronto!",
    translationNote:
      "Esta guía es una traducción del original francés, revisada por la redacción de Best Home Project. Las normas, precios y trámites citados se aplican en Francia.",
    breadcrumbLabel: "Ruta de navegación",
    mainNav: "Navegación principal",
    languages: "Idiomas",
    aboutAuthor: "Sobre el autor",
    officialSources: "Fuentes oficiales (Francia)",
  },
};

// Rubriques traduites : slug d'URL, titre, libellé court du menu, description.
type CategoryText = { slug: string; title: string; short: string; description: string };

const CATEGORY_I18N: Record<SectionSlug, Record<Lang, CategoryText>> = {
  "preparer-son-projet": {
    en: { slug: "plan-your-project", title: "Plan your project", short: "Plan", description: "Budget, financing, land, plans and quotes: everything to set up before the first digger arrives." },
    it: { slug: "preparare-il-progetto", title: "Preparare il progetto", short: "Preparare", description: "Budget, finanziamento, terreno, progetto e preventivi: tutto quello da definire prima della prima ruspa." },
    de: { slug: "projekt-vorbereiten", title: "Projekt vorbereiten", short: "Vorbereiten", description: "Budget, Finanzierung, Grundstück, Pläne und Angebote: alles, was vor dem ersten Bagger feststehen muss." },
    es: { slug: "preparar-tu-proyecto", title: "Preparar tu proyecto", short: "Preparar", description: "Presupuesto, financiación, terreno, planos y ofertas: todo lo que hay que definir antes de la primera excavadora." },
  },
  "lancer-le-projet": {
    en: { slug: "launch-the-project", title: "Launch the project", short: "Launch", description: "Choose the right contractors, get your building permit, secure contracts and insurance." },
    it: { slug: "avviare-il-progetto", title: "Avviare il progetto", short: "Avviare", description: "Scegliere le imprese giuste, ottenere il permesso di costruire, mettere al sicuro contratti e assicurazioni." },
    de: { slug: "projekt-starten", title: "Projekt starten", short: "Starten", description: "Die richtigen Firmen wählen, die Baugenehmigung erhalten, Verträge und Versicherungen absichern." },
    es: { slug: "lanzar-el-proyecto", title: "Lanzar el proyecto", short: "Lanzar", description: "Elegir las empresas adecuadas, obtener la licencia de obra, asegurar contratos y seguros." },
  },
  "chantier-etape-par-etape": {
    en: { slug: "building-site-step-by-step", title: "The building site, step by step", short: "Building site", description: "From foundations to finishes: each major stage of the build, with what to know, check and ask." },
    it: { slug: "cantiere-passo-dopo-passo", title: "Il cantiere, passo dopo passo", short: "Cantiere", description: "Dalle fondamenta alle finiture: ogni grande fase del cantiere, con cosa sapere, verificare e chiedere." },
    de: { slug: "baustelle-schritt-fuer-schritt", title: "Die Baustelle, Schritt für Schritt", short: "Baustelle", description: "Vom Fundament bis zum Innenausbau: jede große Bauphase, mit dem, was du wissen, prüfen und fragen solltest." },
    es: { slug: "obra-paso-a-paso", title: "La obra, paso a paso", short: "Obra", description: "De los cimientos a los acabados: cada gran etapa de la obra, con lo que hay que saber, comprobar y pedir." },
  },
  "livraison-reception": {
    en: { slug: "handover-acceptance", title: "Handover & acceptance", short: "Handover", description: "Site acceptance, snag list, warranties, key handover: the final steps before moving in." },
    it: { slug: "consegna-collaudo", title: "Consegna e collaudo", short: "Consegna", description: "Collaudo, riserve, garanzie, consegna delle chiavi: gli ultimi passi prima di andare ad abitarci." },
    de: { slug: "uebergabe-abnahme", title: "Übergabe & Abnahme", short: "Übergabe", description: "Bauabnahme, Mängelvorbehalte, Garantien, Schlüsselübergabe: die letzten Schritte vor dem Einzug." },
    es: { slug: "entrega-recepcion", title: "Entrega y recepción", short: "Entrega", description: "Recepción de la obra, reservas, garantías, entrega de llaves: los últimos pasos antes de mudarte." },
  },
  "renovation-deco-amenagement": {
    en: { slug: "renovation-decoration", title: "Renovation, decoration & layout", short: "Renovate & decorate", description: "Renovation, works, decoration, storage and outdoor spaces: comfort and style for your home." },
    it: { slug: "ristrutturazione-arredamento", title: "Ristrutturazione, arredamento e spazi", short: "Ristrutturare", description: "Ristrutturazione, lavori, arredamento, contenitori ed esterni: comfort e stile per la tua casa." },
    de: { slug: "renovierung-einrichtung", title: "Renovierung, Deko & Einrichtung", short: "Renovieren", description: "Renovierung, Arbeiten, Deko, Stauraum und Außenbereich: Komfort und Stil für dein Zuhause." },
    es: { slug: "reforma-decoracion", title: "Reforma, decoración y distribución", short: "Reformar", description: "Reforma, obras, decoración, almacenaje y exterior: confort y estilo para tu casa." },
  },
  "equipements-comparatifs": {
    en: { slug: "equipment-comparisons", title: "Equipment & comparisons", short: "Equipment", description: "Tools, appliances, smart home, garden equipment: comparisons to equip your home for your use and budget." },
    it: { slug: "attrezzature-confronti", title: "Attrezzature e confronti", short: "Attrezzature", description: "Utensili, elettrodomestici, casa connessa, giardino: confronti per attrezzare la casa secondo uso e budget." },
    de: { slug: "ausstattung-vergleiche", title: "Ausstattung & Vergleiche", short: "Ausstattung", description: "Werkzeug, Haushaltsgeräte, Smart Home, Gartengeräte: Vergleiche für die passende Ausstattung nach Nutzung und Budget." },
    es: { slug: "equipamiento-comparativas", title: "Equipamiento y comparativas", short: "Equipamiento", description: "Herramientas, electrodomésticos, hogar conectado, jardín: comparativas para equipar tu casa según uso y presupuesto." },
  },
};

export interface LocalizedCategory extends CategoryText {
  fr: Section;
  url: string;
}

export function localizedCategories(lang: Lang): LocalizedCategory[] {
  return SECTIONS.map((c) => {
    const t = CATEGORY_I18N[c.slug][lang];
    return { ...t, fr: c, url: `/${lang}/${t.slug}/` };
  });
}

/** Rubrique traduite d'un article (son champ `category` : sous-catégorie ou rubrique). */
export function localizedCategory(lang: Lang, frCategory: string | undefined): LocalizedCategory | undefined {
  const section = resolveCategory(frCategory)?.section;
  return localizedCategories(lang).find((c) => c.fr.slug === section?.slug);
}

export function localizedCategoryBySlug(lang: Lang, slug: string): LocalizedCategory | undefined {
  return localizedCategories(lang).find((c) => c.slug === slug);
}

/** URL d'une rubrique dans une langue (FR : /<slug>/). */
export function categoryUrlIn(lang: AnyLang, frSlug: SectionSlug): string {
  if (lang === "fr") return `/${frSlug}/`;
  return `/${lang}/${CATEGORY_I18N[frSlug][lang].slug}/`;
}
