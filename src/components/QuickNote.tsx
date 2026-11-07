import { StickyNote, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { readCookie, writeCookie } from "@/lib/alarm";

export function QuickNote() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  useEffect(() => { setText(readCookie("ntm_note", "")); }, []);
  return <aside className="fixed bottom-4 right-4 z-40">
    {open ? <div className="w-72 max-w-[calc(100vw-2rem)] rounded-md border border-note-border bg-note p-3 text-note-foreground shadow-lg">
      <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold">Anotações</span><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Fechar anotações" onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button></div>
      <textarea aria-label="Anotações rápidas" value={text} maxLength={1200} onChange={(e) => { setText(e.target.value); writeCookie("ntm_note", e.target.value); }} className="min-h-36 w-full resize-y bg-transparent text-sm outline-none" />
    </div> : <Button variant="outline" size="icon" aria-label="Anotações rápidas" title="Anotações rápidas" onClick={() => { setText(readCookie("ntm_note", "")); setOpen(true); }} className="border-note-border bg-note text-note-foreground"><StickyNote className="h-5 w-5" /></Button>}
  </aside>;
}