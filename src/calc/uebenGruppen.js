/* 🗂️ Übungs-Gruppen: Statt 15 Deutsch-Bereichen auf einen Schlag sieht
   das Kind erst 6 große Gruppen (plus „Leo wählt für dich") – weniger
   Auswahl auf einmal, klarer erster Schritt. Eine Gruppe mit nur einem
   Feld startet direkt, ohne Zwischenschritt. */
import { DEUTSCH_BEREICHE } from "./aufgaben/deutsch.js";
import { KOMPASS_DEUTSCH_BEREICHE } from "./aufgaben/kompassDeutsch.js";
import { HOEREN_BEREICH } from "./aufgaben/hoeren.js";
import { WOCHE_BEREICHE } from "./aufgaben/wochenwoerter.js";

/** Alle Deutsch-Lernbereiche in Anzeige-Reihenfolge (auch für die Suche). */
export const DEUTSCH_LISTE = [
  { key: "subj", emoji: "🔎", name: "Subjekte", typ: "tippen" },
  { key: "praed", emoji: "🧲", name: "Prädikate", typ: "tippen" },
  { key: "satzglied", emoji: "🔀", name: "Satzglieder umstellen", typ: "umstellen" },
  { key: "rede", emoji: "💬", name: "Wörtliche Rede", typ: "tippen" },
  { key: "zeit", emoji: "⏳", name: "Zeitformen" },
  { key: "wa", emoji: "🏷️", name: "Wortarten" },
  { key: "faelle", emoji: "🎯", name: "Die 4 Fälle" },
  { key: "gk", emoji: "🔠", name: "Groß & Klein", typ: "tippen" },
  { key: "gws", emoji: "📖", name: "Grundwortschatz" },
  ...DEUTSCH_BEREICHE,
  ...KOMPASS_DEUTSCH_BEREICHE, // 🧭 die Aufgabenformate aus dem Kompass-4-Test
  HOEREN_BEREICH, // 🔊 gezieltes Rechtschreib-Training nach typischen Fehlermustern
  ...WOCHE_BEREICHE, // 📝 Lernwörter der Woche: Übung + Diktat
  { key: "vorgang", emoji: "📝", name: "Vorgangsbeschreibung", typ: "modul" },
  { key: "bericht", emoji: "📰", name: "Bericht schreiben", typ: "modul" },
  { key: "aufgabenwoerter", emoji: "🗝️", name: "Aufgabenwörter", typ: "modul" },
];

export const DEUTSCH_GRUPPEN = [
  { key: "lesen", emoji: "🔍", name: "Lesen & Verstehen", felder: ["lesen"] },
  { key: "aufgaben", emoji: "🗝️", name: "Code-Knacker: Aufgaben verstehen", felder: ["aufgabenwoerter"] },
  { key: "schreiben", emoji: "✍️", name: "Richtig schreiben", felder: ["wochenwort", "wochendiktat", "gk", "gws", "dd", "doppel", "strategie", "wortfam", "hoeren"] },
  { key: "woerter", emoji: "🏷️", name: "Wörter & Wortarten", felder: ["wa", "zeit", "verbform", "steigern", "zusnomen", "faelle"] },
  { key: "saetze", emoji: "🧲", name: "Sätze & Satzglieder", felder: ["subj", "praed", "satzglied", "rede"] },
  { key: "texte", emoji: "📚", name: "Texte schreiben", felder: ["gesch", "vorgang", "bericht"] },
];

/** Zu welcher Gruppe gehört ein Lernfeld? (null = Fach ohne Gruppen) */
export function gruppeVonFeld(key) {
  return DEUTSCH_GRUPPEN.find((g) => g.felder.includes(key)) || null;
}

/** 🦁 „Leo wählt für dich": das Feld mit den wenigsten gespielten Runden
    (Gleichstand: Listen-Reihenfolge). Module ohne Stufen-Runden bleiben
    außen vor – so rotiert Leo fair durch alle Übungs-Bereiche. */
export function leoWahl(bereiche, stufen) {
  let beste = null;
  for (const b of bereiche) {
    if (b.typ === "modul") continue;
    const runden = (stufen && stufen[b.key] ? stufen[b.key].runden : 0) || 0;
    if (!beste || runden < beste.runden) beste = { bereich: b, runden };
  }
  return beste ? beste.bereich : null;
}
