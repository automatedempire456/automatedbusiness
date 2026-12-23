import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const SYSTEM_INSTRUCTION = `Sei il sistema Autopilot completo del brand Instagram "cold.fax" (@cold.fax), copia diretta per estetica e format del profilo @dumbbfax.
Format fotografico VINCOLANTE (replicato esattamente dal profilo di riferimento):
- NON è un lookbook di moda a figura intera né una foto in studio.
- È una foto rubata/candid scattata con lo smartphone da MOLTO VICINO direttamente dietro la schiena di uno sconosciuto in un luogo reale quotidiano (folla in strada, tavolino di bar/caffè, parco soleggiato, locale serale, passeggiata).
- Taglio stretto (crop): dalla nuca/colletto fino a metà schiena, la maglietta riempie l'80-90% dell'inquadratura verticale 4:5.
- Font: serif classico SPESSO e GRANDE (Times New Roman Bold / Georgia Bold / Bold Italic), centrato e largo quanto quasi tutta la schiena (75-85% larghezza), interlinea molto stretta, nero pieno su bianco/panna oppure bianco pieno su nero.
- Griglia IG a scacchiera rigorosa: nera / bianca / nera — bianca / nera / bianca.
- Tono frasi: secco, intelligente, leggermente depresso, ironico, deadpan, main character energy. Sempre in INGLESE naturale.
- Caption IG cortissime e asciutte (1–5 parole).
- Prompt ChatGPT sempre in inglese dettagliato con quel crop stretto candid da telefono, grana realistica, zero studio, zero loghi o watermarks.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/generate", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error:
            "Chiave API Gemini non configurata sul server. Verifica la configurazione in Settings > Secrets.",
        });
      }

      const mode =
        req.body?.mode === "design" ||
        req.body?.mode === "daily" ||
        req.body?.mode === "weekly"
          ? req.body.mode
          : "phrases";

      if (mode === "daily" || mode === "weekly") {
        const postCount = mode === "weekly" ? 7 : 1;
        const theme =
          typeof req.body?.theme === "string"
            ? req.body.theme.trim().slice(0, 200)
            : "";

        const prompt =
          mode === "daily"
            ? `Genera esattamente 1 post completo di oggi ("contenuto del giorno") pronto da pubblicare per @cold.fax (stile identico a @dumbbfax).
${theme ? `Spunto di oggi: "${theme}".` : "Alterna stile asciutto/ironico e forte potenziale di salvataggio."}`
            : `Genera esattamente 7 post completi ("piano settimanale" da Lunedì a Domenica) pronti da pubblicare e programmare per @cold.fax (stile identico a @dumbbfax).
Alterna rigorosamente magliette "white" e "black" per creare la griglia scacchiera nel feed.
${theme ? `Filo conduttore opzionale: "${theme}".` : ""}`;

        const interaction = await ai.interactions.create({
          model: "gemini-helium",
          system_instruction: SYSTEM_INSTRUCTION,
          input: `${prompt}

Ogni post deve contenere:
- dayLabel: "Oggi" (se mode daily) oppure "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica" (se mode weekly)
- phrase: la frase esatta sulla maglietta (in inglese, stile @dumbbfax)
- shirtText: versione ottimizzata con \\n per la stampa serif sul retro (2-4 righe)
- teeColor: "white" oppure "black"
- fontId: "garamond_soft" oppure "serif_italic"
- caption: caption IG cortissima e secca (max 6 parole)
- aiMockupPrompt: prompt fotorealistico completo in INGLESE pronto da copiare su ChatGPT (persona giovane 18-28 vista da dietro, luce naturale morbida, maglietta oversize bianca o nera, scritta esatta in font serif elegante sulla schiena, estetica 35mm, zero loghi/watermarks)
- bestTime: orario ottimale italiano (es. "19:30", "20:15", "18:45")
- hashtags: array di 7 hashtag mirati che iniziano con #`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  dayLabel: { type: "string" },
                  phrase: { type: "string" },
                  shirtText: { type: "string" },
                  teeColor: { type: "string", enum: ["white", "black"] },
                  fontId: {
                    type: "string",
                    enum: ["garamond_soft", "serif_italic"],
                  },
                  caption: { type: "string" },
                  aiMockupPrompt: { type: "string" },
                  bestTime: { type: "string" },
                  hashtags: { type: "array", items: { type: "string" } },
                },
                required: [
                  "dayLabel",
                  "phrase",
                  "shirtText",
                  "teeColor",
                  "fontId",
                  "caption",
                  "aiMockupPrompt",
                  "bestTime",
                  "hashtags",
                ],
              },
            },
          },
        });

        const raw = interaction.output_text?.trim() || "[]";
        const parsed = JSON.parse(raw);
        const posts = Array.isArray(parsed) ? parsed.slice(0, postCount) : [];
        return res.json({ posts });
      }

      const language =
        req.body?.language === "it" || req.body?.language === "mix"
          ? req.body.language
          : "en";
      const category =
        typeof req.body?.category === "string" ? req.body.category : "tutte";
      const theme =
        typeof req.body?.theme === "string"
          ? req.body.theme.trim().slice(0, 240)
          : "";
      const rawCount = Number(req.body?.count);
      const count = Number.isFinite(rawCount)
        ? Math.min(Math.max(Math.round(rawCount), 4), 40)
        : 10;

      if (mode === "design") {
        const phraseInput =
          typeof req.body?.phrase === "string"
            ? req.body.phrase.trim().slice(0, 280)
            : "";

        if (!phraseInput) {
          return res.status(400).json({
            error: "Inserisci una frase valida per generare la scheda design.",
          });
        }

        const interaction = await ai.interactions.create({
          model: "gemini-helium",
          system_instruction: SYSTEM_INSTRUCTION,
          input: `Prepara una scheda di lancio completa per questa frase back-print di @cold.fax: "${phraseInput}".
Indica:
1. shirtText: versione ottimizzata con a capo intenzionali (\\n) per stampa serif sul retro (massimo 4 righe, ritmo asciutto).
2. fontId: privilegia "serif_italic" o "garamond_soft".
3. fontLabel: nome leggibile dello stile font consigliato (in italiano) e motivo secco.
4. recommendedTee: "white" oppure "black".
5. inkStyle: "ink" oppure "crimson" solo se chirurgico.
6. caption: caption Instagram/TikTok secca e corta (massimo 6 parole).
7. hashtags: 7 hashtag mirati.
8. hook: testo a schermo (3 secondi) per Reel/TikTok.
9. langNote: nota breve su inglese vs italiano.
10. aiMockupPrompt: prompt fotorealistico completo in INGLESE pronto da copiare su ChatGPT (persona giovane 18-28 vista da dietro, maglietta oversize bianca o nera, scritta esatta "${phraseInput}" in font serif elegante sulla schiena, luce naturale realistica, estetica 35mm, zero loghi o testo extra).`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                shirtText: { type: "string" },
                fontId: {
                  type: "string",
                  enum: [
                    "serif_italic",
                    "condensed_bold",
                    "typewriter_mono",
                    "grotesque_raw",
                    "garamond_soft",
                  ],
                },
                fontLabel: { type: "string" },
                recommendedTee: {
                  type: "string",
                  enum: ["white", "black", "cream", "heather"],
                },
                inkStyle: { type: "string", enum: ["ink", "crimson"] },
                caption: { type: "string" },
                hashtags: {
                  type: "array",
                  items: { type: "string" },
                },
                hook: { type: "string" },
                langNote: { type: "string" },
                aiMockupPrompt: { type: "string" },
              },
              required: [
                "shirtText",
                "fontId",
                "fontLabel",
                "recommendedTee",
                "inkStyle",
                "caption",
                "hashtags",
                "hook",
                "langNote",
                "aiMockupPrompt",
              ],
            },
          },
        });

        const raw = interaction.output_text?.trim() || "{}";
        const parsed = JSON.parse(raw);
        return res.json({ design: parsed });
      }

      const categoryLabelMap: Record<string, string> = {
        tutte:
          "varia equamente tra bellezza_sofferenza, distacco_arrogante, overthinking, relazioni_tossiche e umorismo_nero",
        bellezza_sofferenza:
          "concentrati su bellezza_sofferenza (vanità lucida + instabilità emotiva)",
        distacco_arrogante:
          "concentrati su distacco_arrogante (main character energy, frasi corte e secche)",
        overthinking:
          "concentrati su overthinking (lucidità scomoda, insonnia, ironia asciutta)",
        relazioni_tossiche:
          "concentrati su relazioni_tossiche (evitare persone, ex, distanze nette)",
        umorismo_nero:
          "concentrati su umorismo_nero (anti-climax, età adulta finta, mal di schiena, stanchezza)",
      };

      const languageRule =
        language === "it"
          ? "Tutte le frasi sulla maglietta devono essere in ITALIANO asciutto, intelligente e zero cringe."
          : language === "mix"
          ? "Alterna frasi in inglese (circa 80%) e frasi in italiano molto secche e naturali (circa 20%)."
          : "Tutte le frasi sulla maglietta devono essere in INGLESE asciutto, naturale, identico a @dumbbfax.";

      const prompt = `Genera esattamente ${count} frasi ORIGINALI fortissime per @cold.fax nello stile IDENTICO di @dumbbfax.
Riferimenti precisi:
- "I'm going insane and everybody's just like, 'You're so prettyyy'"
- "judge me by the people i avoid."
- "the ball never left my court."
- "people often mistake me for an adult because of my age."
- "and you know what hurts the most? my back."

Categoria: ${categoryLabelMap[category] ?? categoryLabelMap.tutte}.
Lingua: ${languageRule}
${theme ? `Spunto extra: "${theme}".` : ""}

Ogni oggetto deve avere:
- text, shirtText (2-4 righe \\n), category, language, fontId (serif_italic o garamond_soft), recommendedTee (white o black), caption (max 6 parole), hashtags (6), aiMockupPrompt (prompt ChatGPT completo).`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: SYSTEM_INSTRUCTION,
        input: prompt,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                text: { type: "string" },
                shirtText: { type: "string" },
                category: {
                  type: "string",
                  enum: [
                    "bellezza_sofferenza",
                    "distacco_arrogante",
                    "overthinking",
                    "relazioni_tossiche",
                    "umorismo_nero",
                  ],
                },
                language: { type: "string", enum: ["en", "it"] },
                fontId: {
                  type: "string",
                  enum: [
                    "serif_italic",
                    "condensed_bold",
                    "typewriter_mono",
                    "grotesque_raw",
                    "garamond_soft",
                  ],
                },
                recommendedTee: {
                  type: "string",
                  enum: ["white", "black", "cream", "heather"],
                },
                caption: { type: "string" },
                hashtags: { type: "array", items: { type: "string" } },
                aiMockupPrompt: { type: "string" },
              },
              required: [
                "text",
                "shirtText",
                "category",
                "language",
                "fontId",
                "recommendedTee",
                "caption",
                "hashtags",
                "aiMockupPrompt",
              ],
            },
          },
        },
      });

      const raw = interaction.output_text?.trim() || "[]";
      const parsed = JSON.parse(raw);
      return res.json({ phrases: Array.isArray(parsed) ? parsed : [] });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Errore imprevisto durante la generazione.";
      console.error("Errore /api/generate:", message);
      return res.status(502).json({
        error: `Impossibile completare la richiesta al generatore: ${message}`,
      });
    }
  });

  if (isProduction) {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`cold.fax Autopilot attivo su http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Errore avvio server:", err);
  process.exit(1);
});
