import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export const exportToExcel = (data: any[], fileName: string) => {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  XLSX.writeFile(wb, `${fileName}.xlsx`);
};

export const exportToPDF = (title: string, headers: string[][], body: any[][], fileName: string) => {
  const doc = new jsPDF();
  
  doc.setFontSize(18);
  doc.text(title, 14, 22);
  doc.setFontSize(11);
  doc.setTextColor(100);
  
  autoTable(doc, {
    startY: 30,
    head: headers,
    body: body,
    theme: 'striped',
    headStyles: { fillColor: '#1A3263', textColor: 255 },
    alternateRowStyles: { fillColor: [240, 240, 240] },
    margin: { top: 30 },
  });
  
  doc.save(`${fileName}.pdf`);
};
