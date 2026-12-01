import { StickyNote, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { readCookie, writeCookie } from "@/lib/alarm";

/** Shared sticky note; text and open/closed state persist across screens in this browser. */
export function QuickNote() {
  const [open, setOpenState] = useState(false);
  const [text, setText] = useState("");
  useEffect(() => { setText(readCookie("ntm_note", "")); setOpenState(readCookie("ntm_note_open", false)); }, []);
  const setOpen = (v: boolean) => { setOpenState(v); writeCookie("ntm_note_open", v); if (v) setText(readCookie("ntm_note", "")); };
  return <aside className="fixed bottom-16 right-4 z-40">
    {open ? <div className="w-80 max-w-[calc(100vw-2rem)] rounded-lg border-2 border-note-border bg-note p-3 text-note-foreground shadow-2xl">
      <div className="mb-2 flex items-center justify-between"><span className="flex items-center gap-2 text-base font-bold"><StickyNote className="h-5 w-5" />Anotações</span><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Fechar anotações" onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button></div>
      <textarea aria-label="Anotações rápidas" value={text} maxLength={1200} onChange={(e) => { setText(e.target.value); writeCookie("ntm_note", e.target.value); }} className="min-h-44 w-full resize-y bg-transparent text-sm outline-none" />
    </div> : <Button variant="outline" aria-label="Anotações rápidas" title="Anotações rápidas" onClick={() => setOpen(true)} className="h-12 gap-2 rounded-full border-2 border-note-border bg-note px-5 text-base font-semibold text-note-foreground shadow-lg hover:bg-note"><StickyNote className="h-5 w-5" />Anotações</Button>}
  </aside>;
}
