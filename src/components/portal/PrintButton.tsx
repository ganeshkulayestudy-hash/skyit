"use client";

/** Opens the print window; the page title is set to the file name so "Save as PDF" suggests a sensible name. */
export function PrintButton({ fileName, label = "Print / Save as PDF" }: { fileName: string; label?: string }) {
  function go() {
    const old = document.title;
    document.title = fileName;
    const restore = () => { document.title = old; window.removeEventListener("afterprint", restore); };
    window.addEventListener("afterprint", restore);
    window.print();
  }
  return <button type="button" onClick={go} className="btn-primary">{label}</button>;
}
