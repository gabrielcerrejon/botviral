import type { ViralityFactorDetail } from "@/lib/virality";

export type ContentCategory = "Personal" | "Ciencia" | "Videojuegos";
export type ContentLanguage = "es" | "en";

export type ScienceBranch = "Física" | "Matemáticas" | "Química" | "Biología";

export type RadarRunStatus =
  | "demo"
  | "real"
  | "parcial"
  | "en_ejecucion"
  | "fallida"
  | "evidencia_insuficiente";

export type EvidenceStatus =
  | "verificada"
  | "parcial"
  | "evidencia_insuficiente"
  | "demo";

export const MADRID_TIMEZONE = "Europe/Madrid";

export const SCIENCE_SERIES_TITLE: Record<ContentLanguage, string> = {
  es: "Cosas de listos para tu primera cita",
  en: "Smart Things to Say on a First Date",
};

export type OpportunitySourceCitation = {
  id: string;
  title: string;
  url: string;
  kind: "scientific" | "institutional" | "social";
  publisher: string;
  platform: string;
  publishedAt: string | null;
  observedAt: string;
  metrics: {
    views: number | null;
    comments: number | null;
    likes: number | null;
    shares: number | null;
    followers: number | null;
  };
};

export type ScientificEvidenceBreakdown = {
  verifiedFact: string;
  editorialInterpretation: string;
  hypothesis: string;
};

export type PromptStage = {
  index: number;
  startSeconds: number;
  endSeconds: number;
  prompt: string;
  styleAnchor?: string;
  shotList?: string;
  voiceover?: string;
  subtitles?: string;
  audio?: string;
  technical?: string;
  voiceoverWordCount?: number;
  openingFrameBridge?: string;
};

export type ContentOpportunity = {
  id: string;
  dateKey: string;
  category: ContentCategory;
  language: ContentLanguage;
  title: string;
  hook: string;
  caption: string;
  durationSeconds: number;
  promptStages: PromptStage[];
  viralityProbability: number;
  viralityScore?: number | null;
  viralityCalibrated?: boolean;
  viralityFactors?: {
    a: ViralityFactorDetail;
    b: ViralityFactorDetail;
    c: ViralityFactorDetail;
    d: ViralityFactorDetail;
  };
  scienceBranch?: ScienceBranch;
  seriesTitle?: string;
  radarStatus?: RadarRunStatus;
  evidenceStatus?: EvidenceStatus;
  confidenceLabel?: string;
  coverageSummary?: string;
  scientificEvidence?: ScientificEvidenceBreakdown;
  sources?: OpportunitySourceCitation[];
  capturedAt?: string;
  updatedAt?: string;
  status: "Nueva" | "En producción" | "Publicada";
  source: "demo" | "api";
};

/**
 * Computes YYYY-MM-DD strictly in Europe/Madrid timezone (handling CET/CEST automatically).
 * Never uses the local machine or server timezone.
 */
export function madridDateKey(date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: MADRID_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/** Alias kept for existing callers; always resolves in Europe/Madrid. */
export function localDateKey(date = new Date()): string {
  return madridDateKey(date);
}

/** Returns the current hour (0-23) in Europe/Madrid timezone. */
export function madridHour(date = new Date()): number {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: MADRID_TIMEZONE,
    hour: "2-digit",
    hour12: false,
  });
  const parsed = Number(formatter.format(date));
  return Number.isFinite(parsed) ? parsed % 24 : 0;
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

/**
 * Formats a voiceover script into synchronized 4-5 word safe-zone subtitle blocks
 * with one highlighted [KEYWORD] per block.
 */
export function buildSubtitleBlocksFromVoiceover(voiceover: string): string {
  const words = voiceover.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "[CIENCIA]";
  const blocks: string[] = [];
  for (let i = 0; i < words.length; i += 4) {
    const slice = words.slice(i, i + 4);
    let bestIdx = 0;
    let bestLen = 0;
    slice.forEach((w, idx) => {
      const stripped = w.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ0-9]/g, "");
      if (stripped.length > bestLen) {
        bestLen = stripped.length;
        bestIdx = idx;
      }
    });
    const formatted = slice
      .map((w, idx) => (idx === bestIdx ? `[${w}]` : w))
      .join(" ");
    blocks.push(formatted);
  }
  return blocks
    .map((block, idx) => {
      const start = Math.min(14, idx * 3);
      const end = Math.min(15, (idx + 1) * 3);
      return `${String(start).padStart(2, "0")}s-${String(end).padStart(2, "0")}s: "${block}"`;
    })
    .join(" | ");
}

export const DEFAULT_FLOW_STYLE_ANCHOR =
  "Vertical 9:16 editorial macro cinematography, 35mm prime lens f/2.0, warm tungsten key light with cool slate-blue rim light, tactile natural materials (glass, brushed brass, paper, water), shallow depth of field, clean negative space in upper and lower safe zones, zero on-screen generated text, zero logos, zero celebrities, zero explosions.";

export const DEFAULT_FLOW_TECHNICAL_SPEC =
  "Aspect Ratio: Vertical 9:16 (1080x1920) | Clip Duration: Exact 15.0 seconds | Frame Rate: 24 fps | Clean output: No watermarks, no brand logos, no distorted AI text overlays, safe-zone margins preserved for subtitles.";

/**
 * Assembles the canonical 6-section Google Flow prompt string in exact required order:
 * STYLE ANCHOR -> SHOT LIST -> VOICEOVER -> ON-SCREEN SUBTITLES -> AUDIO -> TECHNICAL
 */
export function formatFlowClipPrompt(parts: {
  styleAnchor: string;
  shotList: string;
  voiceover: string;
  subtitles: string;
  audio: string;
  technical?: string;
}): string {
  const technical = parts.technical || DEFAULT_FLOW_TECHNICAL_SPEC;
  return [
    `STYLE ANCHOR: ${parts.styleAnchor.trim()}`,
    `SHOT LIST: ${parts.shotList.trim()}`,
    `VOICEOVER: ${parts.voiceover.trim()}`,
    `ON-SCREEN SUBTITLES: ${parts.subtitles.trim()}`,
    `AUDIO: ${parts.audio.trim()}`,
    `TECHNICAL: ${technical.trim()}`,
  ].join("\n\n");
}

export function createPromptStages(
  topic: string,
  durationSeconds: number,
  language: ContentLanguage,
  customVoiceovers?: string[],
  customStyleAnchor?: string,
  customShots?: string[],
): PromptStage[] {
  const count = Math.max(1, Math.ceil(durationSeconds / 15));
  const styleAnchor = customStyleAnchor?.trim() || DEFAULT_FLOW_STYLE_ANCHOR;

  const defaultVoiceoversEs = [
    `¿Sabías que ${topic} cambia por completo lo que ocurre frente a tus ojos?`,
    `Cuando observas el fenómeno de cerca, una regla física sencilla explica por qué tu intuición falla.`,
    `La próxima vez que salga en una primera cita, pregunta quién notó este detalle primero.`,
  ];

  const defaultVoiceoversEn = [
    `Did you know ${topic} completely flips what your eyes think is happening right in front of you?`,
    `When you slow the process down, one clean physical rule explains why human intuition misses it.`,
    `Drop that on a first date tonight and see if they guess why it actually works.`,
  ];

  const fallbackVoPool = language === "es" ? defaultVoiceoversEs : defaultVoiceoversEn;

  const defaultShotBeats = [
    "00:00-00:05 Extreme close-up hook establishing the core physical object on a dark slate tabletop. 00:05-00:10 Smooth dolly-in revealing the unexpected detail in crisp macro focus. 00:10-00:15 Hold on a clean geometric composition as motion settles on the center subject.",
    "00:00-00:05 Opening frame matches the exact final frame of Clip 01 on the tabletop subject, thenrack-focuses to a side-by-side visual comparison. 00:05-00:10 Overhead 45-degree angle demonstrating the cause-and-effect mechanism clearly. 00:10-00:15 Slow push-in toward the illuminated focal point.",
    "00:00-00:05 Opening frame continues seamlessly from the final illuminated focal point of Clip 02. 00:05-00:10 Pull back to reveal the complete phenomenon in a single memorable frame. 00:10-00:15 Settle on a calm, loop-ready frame that echoes the opening shot.",
  ];

  return Array.from({ length: count }, (_, index) => {
    const startSeconds = index * 15;
    const endSeconds = (index + 1) * 15;
    const rawVo =
      customVoiceovers?.[index]?.trim() ||
      fallbackVoPool[Math.min(index, fallbackVoPool.length - 1)];
    const ensuredSentenceVo = /[.!?…]$/.test(rawVo) ? rawVo : `${rawVo}.`;
    const words = ensuredSentenceVo.split(/\s+/).filter(Boolean);
    const clampedVo =
      words.length <= 40
        ? ensuredSentenceVo
        : `${words.slice(0, 39).join(" ").replace(/[.,;:!?]+$/, "")}.`;

    const openingFrameBridge =
      index === 0
        ? "Clip 01 opening frame: macro tabletop hero object centered under warm tungsten key light."
        : `Clip 0${index + 1} opening frame matches the exact final frame of Clip 0${index} to preserve seamless visual continuity.`;

    const shotList =
      customShots?.[index]?.trim() ||
      `${openingFrameBridge} ${defaultShotBeats[Math.min(index, defaultShotBeats.length - 1)]}`;

    const subtitles = buildSubtitleBlocksFromVoiceover(clampedVo);
    const audio =
      "Clean close-mic voiceover (-14 LUFS), subtle tactile foley matching the tabletop physical action, understated warm analog pulse underneath, no copyrighted music.";
    const technical = DEFAULT_FLOW_TECHNICAL_SPEC;

    const prompt = formatFlowClipPrompt({
      styleAnchor,
      shotList,
      voiceover: clampedVo,
      subtitles,
      audio,
      technical,
    });

    return {
      index: index + 1,
      startSeconds,
      endSeconds,
      prompt,
      styleAnchor,
      shotList,
      voiceover: clampedVo,
      subtitles,
      audio,
      technical,
      voiceoverWordCount: countWords(clampedVo),
      openingFrameBridge,
    };
  });
}

type IdeaSeed = {
  title: string;
  hook: string;
  caption: string;
  topic: string;
  durationSeconds?: number;
  scienceBranch?: ScienceBranch;
};

const ideas: Record<ContentLanguage, Record<ContentCategory, IdeaSeed[]>> = {
  es: {
    Personal: [
      { title: "El hábito que sí dura", hook: "¿Y si no te faltara disciplina?", caption: "El cambio pequeño que hace que un hábito sobreviva a una semana caótica. Guárdalo para probarlo mañana.", topic: "un hábito mínimo para empezar el día" },
      { title: "Tu móvil y los primeros 10 minutos", hook: "Tu mañana empieza antes de levantarte.", caption: "Una regla sencilla para recuperar los primeros diez minutos del día sin borrar ninguna app.", topic: "una mañana sin mirar notificaciones" },
      { title: "La lista de cosas que no harás", hook: "Organizarse también es quitar cosas.", caption: "Prueba una lista de tres cosas que hoy no necesitan tu energía. ¿Qué pondrías en la tuya?", topic: "prioridades personales y límites" },
      { title: "Un domingo de 15 minutos", hook: "No necesitas planificar toda tu vida.", caption: "Quince minutos para dejarle una pista a tu yo del lunes: prepara solo el primer paso.", topic: "preparar el lunes con una acción concreta" },
      { title: "Descansar sin ganárselo", hook: "El descanso no es un premio.", caption: "Una idea incómoda que puede cambiar cómo termina tu jornada: no tienes que agotarte para parar.", topic: "descanso y autoexigencia" },
    ],
    Ciencia: [
      { title: "Por qué el hielo resbala aunque esté bajo cero", hook: "No es solo por la presión de tus zapatos.", caption: "Cosas de listos para tu primera cita: la capa cuasi-líquida en la superficie del hielo explica por qué resbala incluso sin fundirse por presión. #ciencia #fisica #curiosidades", topic: "la capa superficial cuasi-líquida del hielo a nivel molecular", durationSeconds: 30, scienceBranch: "Física" },
      { title: "La paradoja del cumpleaños en una mesa de 23 personas", hook: "Tu intuición matemática falla a partir de 23.", caption: "Cosas de listos para tu primera cita: con solo 23 personas en un bar, la probabilidad de que dos compartan cumpleaños supera el 50%. #matematicas #probabilidad #ciencia", topic: "combinatoria de pares en el problema del cumpleaños", durationSeconds: 30, scienceBranch: "Matemáticas" },
      { title: "El aroma a lluvia tiene fórmula química y nombre propio", hook: "Tu nariz detecta la geosmina mejor que un tiburón la sangre.", caption: "Cosas de listos para tu primera cita: el olor a tierra mojada lo provoca la geosmina a pocas partes por billón. #quimica #curiosidades #ciencia", topic: "la molécula de geosmina liberada por aerosoles en las gotas de lluvia", durationSeconds: 30, scienceBranch: "Química" },
      { title: "Tu cerebro edita el parpadeo para que no veas oscuridad", hook: "Pasas despierto minutos a oscuras y nunca lo notas.", caption: "Cosas de listos para tu primera cita: la supresión visual durante el parpadeo mantiene estable lo que ves. #biologia #neurociencia #ciencia", topic: "la supresión neuronal durante el parpadeo humano", durationSeconds: 15, scienceBranch: "Biología" },
      { title: "Por qué el café deja un anillo oscuro al secarse", hook: "No es que el borde absorba más café.", caption: "Cosas de listos para tu primera cita: el efecto anillo de café ocurre porque la evaporación rápida en el borde arrastra las partículas hacia fuera. #fisica #fluidos #ciencia", topic: "flujo capilar en el efecto anillo de café al evaporarse una gota", durationSeconds: 45, scienceBranch: "Física" },
    ],
    Videojuegos: [
      { title: "El detalle que cambia un mundo abierto", hook: "No es el tamaño del mapa.", caption: "Un mundo parece vivo cuando recuerda lo que haces. Tres ejemplos que hacen que una ciudad se sienta real.", topic: "reacciones sistémicas en mundos abiertos" },
      { title: "Cuando la misión se rompe mejor", hook: "El mejor momento quizá no estaba guionizado.", caption: "Historias emergentes: por qué un plan que sale mal puede ser más memorable que una cinemática perfecta.", topic: "historias emergentes en videojuegos" },
      { title: "Un mapa que enseña sin hablar", hook: "El diseño te guía sin flechas.", caption: "Cómo la luz, el color y la forma del escenario te llevan al objetivo sin llenar la pantalla de marcadores.", topic: "diseño de niveles y navegación visual" },
      { title: "El sonido que te hace mirar atrás", hook: "Tu cerebro ya detectó el peligro.", caption: "Un cambio sutil en el audio puede hacer que un espacio virtual parezca amenazante antes de ver nada.", topic: "diseño sonoro y anticipación" },
      { title: "¿Por qué volvemos al mismo juego?", hook: "La nostalgia no es toda la respuesta.", caption: "Rituales, dominio y pequeñas sorpresas: tres razones por las que un juego se convierte en lugar familiar.", topic: "retención, rituales y diseño de juego" },
    ],
  },
  en: {
    Personal: [
      { title: "The habit that actually sticks", hook: "What if discipline isn’t the problem?", caption: "The tiny change that helps a habit survive a chaotic week. Save this and try it tomorrow.", topic: "a tiny habit to start the day" },
      { title: "Your phone and the first 10 minutes", hook: "Your morning starts before you get up.", caption: "One simple rule to reclaim the first ten minutes of your day without deleting a single app.", topic: "a morning without checking notifications" },
      { title: "The list of things you won’t do", hook: "Getting organized can mean removing things.", caption: "Try listing three things that don’t deserve your energy today. What would make your list?", topic: "personal priorities and boundaries" },
      { title: "A 15-minute Sunday reset", hook: "You don’t need to plan your whole life.", caption: "Fifteen minutes to leave Monday-you a clue: prepare only the very first step.", topic: "preparing Monday with one concrete action" },
      { title: "Rest without earning it", hook: "Rest isn’t a reward.", caption: "One uncomfortable idea that can change how your day ends: you don’t have to burn out before you stop.", topic: "rest and self-imposed pressure" },
    ],
    Ciencia: [
      { title: "Why ice is slippery even below freezing", hook: "It’s not just the pressure from your boots.", caption: "Smart Things to Say on a First Date: ice keeps a microscopic quasi-liquid molecular layer on top even well below freezing. #science #physics #firstdate", topic: "the quasi-liquid surface layer on ice crystals", durationSeconds: 30, scienceBranch: "Física" },
      { title: "Why 23 people in a coffee shop share a birthday", hook: "Your math intuition breaks at 23 people.", caption: "Smart Things to Say on a First Date: with just 23 people in the room, there’s a 50-50 shot two of them share a birthday. #math #probability #smartthings", topic: "pair combinations in the birthday paradox", durationSeconds: 30, scienceBranch: "Matemáticas" },
      { title: "Humans can smell rain better than sharks smell blood", hook: "That fresh rain smell has a molecule name.", caption: "Smart Things to Say on a First Date: your nose detects geosmin at parts per trillion when raindrops trap air bubbles on soil. #chemistry #sciencefacts #firstdate", topic: "geosmin aerosols released by raindrops hitting soil", durationSeconds: 30, scienceBranch: "Química" },
      { title: "How your brain edits out every single blink", hook: "You go blind for minutes a day and never notice.", caption: "Smart Things to Say on a First Date: your visual cortex actively suppresses blink blackouts so the room never flickers. #biology #neuroscience #smartthings", topic: "neural blink suppression in the human visual cortex", durationSeconds: 15, scienceBranch: "Biología" },
      { title: "Why spilled coffee always dries into a dark outer ring", hook: "The edge of the drop dries fastest and pulls particles outward.", caption: "Smart Things to Say on a First Date: pinned contact lines and capillary flow create the coffee-ring effect on your napkin. #physics #fluiddynamics #science", topic: "capillary outward flow in the coffee-ring evaporation effect", durationSeconds: 45, scienceBranch: "Física" },
    ],
    Videojuegos: [
      { title: "The detail that changes an open world", hook: "It isn’t the size of the map.", caption: "A world feels alive when it remembers what you do. Three details that make a city feel real.", topic: "reactive systems in open worlds" },
      { title: "When a mission breaks in the best way", hook: "The best moment might not be scripted.", caption: "Emergent stories: why a plan going wrong can be more memorable than a perfect cutscene.", topic: "emergent storytelling in games" },
      { title: "A map that teaches without talking", hook: "Level design can guide you without arrows.", caption: "How light, color and composition lead you to the goal without filling the screen with markers.", topic: "level design and visual navigation" },
      { title: "The sound that makes you look back", hook: "Your brain already noticed the danger.", caption: "A subtle audio shift can make a virtual space feel threatening before you see anything.", topic: "sound design and anticipation" },
      { title: "Why do we return to the same game?", hook: "Nostalgia isn’t the whole answer.", caption: "Ritual, mastery and little surprises: three reasons a game can start to feel like home.", topic: "retention, rituals and game design" },
    ],
  },
};

const categoryStyle: Record<ContentCategory, string> = {
  Personal: "personal-growth",
  Ciencia: "science",
  Videojuegos: "gaming",
};

export const contentCategories: ContentCategory[] = ["Personal", "Ciencia", "Videojuegos"];
export const contentLanguages: ContentLanguage[] = ["es", "en"];

export function createDailyOpportunities(dateKey: string): ContentOpportunity[] {
  const nowIso = new Date().toISOString();
  return contentLanguages.flatMap((language) =>
    contentCategories.flatMap((category) =>
      ideas[language][category].map((idea, index) => {
        const isScience = category === "Ciencia";
        const durationSeconds = idea.durationSeconds ?? (isScience ? 30 : 60);
        const id = isScience
          ? `science-${language}-${String(index + 1).padStart(2, "0")}`
          : `${dateKey}-${categoryStyle[category]}-${language}-${index + 1}`;
        return {
          id,
          dateKey,
          category,
          language,
          title: idea.title,
          hook: idea.hook,
          caption: idea.caption,
          durationSeconds,
          promptStages: createPromptStages(idea.topic, durationSeconds, language),
          viralityProbability: 0,
          viralityScore: null,
          viralityCalibrated: false,
          scienceBranch: idea.scienceBranch,
          seriesTitle: isScience ? SCIENCE_SERIES_TITLE[language] : undefined,
          radarStatus: "demo" as const,
          evidenceStatus: "demo" as const,
          confidenceLabel: "Semilla local de demostración (ejecuta el radar para cargar fuentes verificables)",
          coverageSummary: "Sin consulta social activa en semilla demo",
          capturedAt: nowIso,
          updatedAt: nowIso,
          status: "Nueva" as const,
          source: "demo" as const,
        };
      }),
    ),
  );
}

export function opportunitiesStorageKey(dateKey: string): string {
  return `content-maxxer:opportunities:${dateKey}`;
}
