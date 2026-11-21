export type ContentCategory = "Personal" | "Ciencia" | "Videojuegos";
export type ContentLanguage = "es" | "en";

export type PromptStage = {
  index: number;
  startSeconds: number;
  endSeconds: number;
  prompt: string;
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
  status: "Nueva" | "En producción" | "Publicada";
  source: "demo" | "api";
};

type IdeaSeed = { title: string; hook: string; caption: string; topic: string; probability: number };

const ideas: Record<ContentLanguage, Record<ContentCategory, IdeaSeed[]>> = {
  es: {
    Personal: [
      { title: "El hábito que sí dura", hook: "¿Y si no te faltara disciplina?", caption: "El cambio pequeño que hace que un hábito sobreviva a una semana caótica. Guárdalo para probarlo mañana.", topic: "un hábito mínimo para empezar el día", probability: 72 },
      { title: "Tu móvil y los primeros 10 minutos", hook: "Tu mañana empieza antes de levantarte.", caption: "Una regla sencilla para recuperar los primeros diez minutos del día sin borrar ninguna app.", topic: "una mañana sin mirar notificaciones", probability: 68 },
      { title: "La lista de cosas que no harás", hook: "Organizarse también es quitar cosas.", caption: "Prueba una lista de tres cosas que hoy no necesitan tu energía. ¿Qué pondrías en la tuya?", topic: "prioridades personales y límites", probability: 64 },
      { title: "Un domingo de 15 minutos", hook: "No necesitas planificar toda tu vida.", caption: "Quince minutos para dejarle una pista a tu yo del lunes: prepara solo el primer paso.", topic: "preparar el lunes con una acción concreta", probability: 70 },
      { title: "Descansar sin ganárselo", hook: "El descanso no es un premio.", caption: "Una idea incómoda que puede cambiar cómo termina tu jornada: no tienes que agotarte para parar.", topic: "descanso y autoexigencia", probability: 66 },
    ],
    Ciencia: [
      { title: "Por qué el cielo no es violeta", hook: "La respuesta no es que el Sol sea amarillo.", caption: "La atmósfera dispersa la luz de forma distinta a como tus ojos la interpretan. La explicación en 60 segundos.", topic: "dispersión de Rayleigh y percepción del color", probability: 78 },
      { title: "Tu cerebro completa lo que falta", hook: "Hay un punto ciego que nunca ves.", caption: "Haz esta prueba rápida y descubre cómo el cerebro rellena información que tus ojos no captan.", topic: "el punto ciego y el procesamiento visual", probability: 74 },
      { title: "El metal que se derrite en la mano", hook: "Parece magia, pero es química térmica.", caption: "El galio puede fundirse cerca de la temperatura corporal. Esto es lo que ocurre realmente.", topic: "galio y punto de fusión", probability: 73 },
      { title: "¿Los pulpos sueñan en colores?", hook: "Su piel cambia mientras duermen.", caption: "Las fases de sueño de los pulpos plantean una pregunta fascinante sobre lo que podrían estar soñando.", topic: "sueño de cefalópodos y cromatóforos", probability: 81 },
      { title: "El sonido que viaja por tus huesos", hook: "Por eso tu voz grabada suena diferente.", caption: "Escuchas tu voz por el aire y por conducción ósea. Una demostración sencilla lo explica.", topic: "conducción ósea y percepción de la voz", probability: 69 },
    ],
    Videojuegos: [
      { title: "El detalle que cambia un mundo abierto", hook: "No es el tamaño del mapa.", caption: "Un mundo parece vivo cuando recuerda lo que haces. Tres ejemplos que hacen que una ciudad se sienta real.", topic: "reacciones sistémicas en mundos abiertos", probability: 82 },
      { title: "Cuando la misión se rompe mejor", hook: "El mejor momento quizá no estaba guionizado.", caption: "Historias emergentes: por qué un plan que sale mal puede ser más memorable que una cinemática perfecta.", topic: "historias emergentes en videojuegos", probability: 79 },
      { title: "Un mapa que enseña sin hablar", hook: "El diseño te guía sin flechas.", caption: "Cómo la luz, el color y la forma del escenario te llevan al objetivo sin llenar la pantalla de marcadores.", topic: "diseño de niveles y navegación visual", probability: 71 },
      { title: "El sonido que te hace mirar atrás", hook: "Tu cerebro ya detectó el peligro.", caption: "Un cambio sutil en el audio puede hacer que un espacio virtual parezca amenazante antes de ver nada.", topic: "diseño sonoro y anticipación", probability: 67 },
      { title: "¿Por qué volvemos al mismo juego?", hook: "La nostalgia no es toda la respuesta.", caption: "Rituales, dominio y pequeñas sorpresas: tres razones por las que un juego se convierte en lugar familiar.", topic: "retención, rituales y diseño de juego", probability: 75 },
    ],
  },
  en: {
    Personal: [
      { title: "The habit that actually sticks", hook: "What if discipline isn’t the problem?", caption: "The tiny change that helps a habit survive a chaotic week. Save this and try it tomorrow.", topic: "a tiny habit to start the day", probability: 72 },
      { title: "Your phone and the first 10 minutes", hook: "Your morning starts before you get up.", caption: "One simple rule to reclaim the first ten minutes of your day without deleting a single app.", topic: "a morning without checking notifications", probability: 68 },
      { title: "The list of things you won’t do", hook: "Getting organized can mean removing things.", caption: "Try listing three things that don’t deserve your energy today. What would make your list?", topic: "personal priorities and boundaries", probability: 64 },
      { title: "A 15-minute Sunday reset", hook: "You don’t need to plan your whole life.", caption: "Fifteen minutes to leave Monday-you a clue: prepare only the very first step.", topic: "preparing Monday with one concrete action", probability: 70 },
      { title: "Rest without earning it", hook: "Rest isn’t a reward.", caption: "One uncomfortable idea that can change how your day ends: you don’t have to burn out before you stop.", topic: "rest and self-imposed pressure", probability: 66 },
    ],
    Ciencia: [
      { title: "Why isn’t the sky violet?", hook: "The answer isn’t that the Sun is yellow.", caption: "The atmosphere scatters light differently from how your eyes perceive it. Here’s the 60-second version.", topic: "Rayleigh scattering and color perception", probability: 78 },
      { title: "Your brain fills in what’s missing", hook: "There’s a blind spot you never see.", caption: "Try this quick test and see how your brain fills in information your eyes never captured.", topic: "the blind spot and visual processing", probability: 74 },
      { title: "The metal that melts in your hand", hook: "It looks like magic, but it’s thermal chemistry.", caption: "Gallium can melt near body temperature. Here’s what is actually happening.", topic: "gallium and melting point", probability: 73 },
      { title: "Do octopuses dream in color?", hook: "Their skin changes while they sleep.", caption: "Octopus sleep cycles raise a fascinating question about what they might be dreaming.", topic: "cephalopod sleep and chromatophores", probability: 81 },
      { title: "The sound that travels through your bones", hook: "That’s why your recorded voice sounds different.", caption: "You hear your voice through air and bone conduction. A simple demo makes it click.", topic: "bone conduction and voice perception", probability: 69 },
    ],
    Videojuegos: [
      { title: "The detail that changes an open world", hook: "It isn’t the size of the map.", caption: "A world feels alive when it remembers what you do. Three details that make a city feel real.", topic: "reactive systems in open worlds", probability: 82 },
      { title: "When a mission breaks in the best way", hook: "The best moment might not be scripted.", caption: "Emergent stories: why a plan going wrong can be more memorable than a perfect cutscene.", topic: "emergent storytelling in games", probability: 79 },
      { title: "A map that teaches without talking", hook: "Level design can guide you without arrows.", caption: "How light, color and composition lead you to the goal without filling the screen with markers.", topic: "level design and visual navigation", probability: 71 },
      { title: "The sound that makes you look back", hook: "Your brain already noticed the danger.", caption: "A subtle audio shift can make a virtual space feel threatening before you see anything.", topic: "sound design and anticipation", probability: 67 },
      { title: "Why do we return to the same game?", hook: "Nostalgia isn’t the whole answer.", caption: "Ritual, mastery and little surprises: three reasons a game can start to feel like home.", topic: "retention, rituals and game design", probability: 75 },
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

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createPromptStages(topic: string, durationSeconds: number, language: ContentLanguage): PromptStage[] {
  const count = Math.max(1, Math.ceil(durationSeconds / 15));
  const beats = language === "es"
    ? ["Abre con un plano detalle inesperado y presenta la pregunta visual sin resolverla.", "Amplía el contexto con una imagen clara y un cambio de encuadre que mantenga curiosidad.", "Revela la explicación o el giro con un ejemplo visual concreto y fácil de recordar.", "Cierra el arco, deja una última imagen potente e invita a comentar o guardar el vídeo."]
    : ["Open on an unexpected close-up and pose the visual question without answering it.", "Widen the context with a clear image and a framing change that keeps curiosity alive.", "Reveal the explanation or twist with a concrete, memorable visual example.", "Complete the arc, land on a strong final image and invite a comment or save."];
  return Array.from({ length: count }, (_, index) => {
    const startSeconds = index * 15;
    const endSeconds = Math.min((index + 1) * 15, durationSeconds);
    const beatIndex = count === 1 ? 3 : Math.round((index / (count - 1)) * (beats.length - 1));
    const visualStyle = language === "es"
      ? "Vídeo vertical 9:16, montaje dinámico, estética editorial cinematográfica, contraste alto, textura analógica sutil, sin texto generado dentro de la imagen. Mantén continuidad de sujeto, luz y paleta entre etapas."
      : "Vertical 9:16 video, dynamic edit, cinematic editorial look, high contrast, subtle analog texture, no generated text inside the image. Keep subject, lighting and palette consistent across stages.";
    const lead = language === "es" ? `Idea central: ${topic}.` : `Core idea: ${topic}.`;
    return { index: index + 1, startSeconds, endSeconds, prompt: `${visualStyle} ${lead} ${beats[beatIndex]}` };
  });
}

export function createDailyOpportunities(dateKey: string): ContentOpportunity[] {
  return contentLanguages.flatMap((language) =>
    contentCategories.flatMap((category) =>
      ideas[language][category].map((idea, index) => {
        const durationSeconds = 60;
        return {
          id: `${dateKey}-${categoryStyle[category]}-${language}-${index + 1}`,
          dateKey,
          category,
          language,
          title: idea.title,
          hook: idea.hook,
          caption: idea.caption,
          durationSeconds,
          promptStages: createPromptStages(idea.topic, durationSeconds, language),
          viralityProbability: idea.probability,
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
