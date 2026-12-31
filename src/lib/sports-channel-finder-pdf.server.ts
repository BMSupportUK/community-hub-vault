import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { finderGroups, type FinderChannel } from "./sports-channel-finder";

export function createFinderPdf(channels: readonly FinderChannel[], checkedAt: string, generic = false): Uint8Array {
  const title = generic ? "Sports Channel Finder" : "BM Sports Channel Finder";
  const date = new Date(checkedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  doc.setProperties({ title, subject: "Sports channels, passes and category locations", author: generic ? "" : "BM Support", creator: generic ? "Sports Channel Finder" : "BM Support" });
  doc.setFillColor(24, 32, 58); doc.rect(0, 0, 297, 35, "F");
  doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(23); doc.text(title, 14, 17);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(`Channel directory | Catalogue checked ${date}`, 14, 26);
  doc.setTextColor(35); doc.setFontSize(10);
  const intro = generic
    ? "Choose Live TV in your player, open the category shown, then select the channel or numbered feed. Category names and availability can differ between services; confirm them with your own provider."
    : "In BM Player, choose Live TV, open the category shown, then select the channel or numbered feed. Use the Sports Guide for the exact match, feed number and UK start time.";
  doc.text(doc.splitTextToSize(intro, 267), 14, 43);
  doc.setFontSize(9); doc.text(doc.splitTextToSize("This is a channel-location directory, not a fixture list or a guarantee of competition rights. Numbered feeds can be inactive between events. Quality variants are grouped; gaps in feed numbering are retained.", 267), 14, 56);
  const groups = finderGroups(channels);
  autoTable(doc, {
    startY: 70, margin: { top: 18, bottom: 16, left: 14, right: 14 },
    head: [["Sport / coverage", "Channel or pass to look for", generic ? "Live TV category" : "BM Player Live TV category"]],
    body: groups.map((group) => [group.coverage, group.labels, group.category]),
    styles: { font: "helvetica", fontSize: 9, cellPadding: 3, overflow: "linebreak", lineColor: [218, 223, 233], lineWidth: 0.15, valign: "top" },
    headStyles: { fillColor: [38, 52, 85], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [244, 246, 250] },
    columnStyles: { 0: { cellWidth: 39 }, 1: { cellWidth: 153 }, 2: { cellWidth: 77 } },
    rowPageBreak: "avoid",
    didDrawPage: () => {
      doc.setFontSize(8); doc.setTextColor(90);
      if (doc.getCurrentPageInfo().pageNumber > 1) doc.text(title, 14, 11);
      doc.text(`${date} | Page ${doc.getCurrentPageInfo().pageNumber}`, 283, 202, { align: "right" });
    },
  });
  return new Uint8Array(doc.output("arraybuffer"));
}