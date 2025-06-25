import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { AuditResult } from '../types/audit';

export const generatePDFReport = async (auditResult: AuditResult, dashboardElement: HTMLElement | null) => {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - 2 * margin;
  
  // Add title page
  pdf.setFontSize(24);
  pdf.setFont('helvetica', 'bold');
  pdf.text('SOW Audit Report', pageWidth / 2, 40, { align: 'center' });
  
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'normal');
  pdf.text(auditResult.documentName, pageWidth / 2, 60, { align: 'center' });
  
  pdf.setFontSize(12);
  pdf.text(`Generated on: ${auditResult.timestamp.toLocaleString()}`, pageWidth / 2, 80, { align: 'center' });
  
  // Add overall status
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Overall Status:', margin, 110);
  
  pdf.setFont('helvetica', 'normal');
  const statusColor = auditResult.overallStatus === 'pass' ? [0, 128, 0] : 
                     auditResult.overallStatus === 'warning' ? [255, 165, 0] : [255, 0, 0];
  pdf.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
  pdf.text(auditResult.overallStatus.toUpperCase(), margin + 40, 110);
  
  pdf.setTextColor(0, 0, 0);
  pdf.text(`Score: ${auditResult.score}%`, margin, 125);
  
  // Add summary statistics
  const passCount = auditResult.parameters.filter(p => p.status === 'pass').length;
  const warningCount = auditResult.parameters.filter(p => p.status === 'warning').length;
  const failCount = auditResult.parameters.filter(p => p.status === 'fail').length;
  
  pdf.setFont('helvetica', 'bold');
  pdf.text('Summary Statistics:', margin, 145);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`• Passed: ${passCount} parameters`, margin, 160);
  pdf.text(`• Warnings: ${warningCount} parameters`, margin, 170);
  pdf.text(`• Failed: ${failCount} parameters`, margin, 180);
  pdf.text(`• Total Parameters: ${auditResult.parameters.length}`, margin, 190);
  
  // Add new page for detailed results
  pdf.addPage();
  
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Detailed Audit Results', margin, 30);
  
  let yPosition = 50;
  const lineHeight = 8;
  const sectionSpacing = 15;
  
  auditResult.parameters.forEach((parameter, index) => {
    // Check if we need a new page
    if (yPosition > pageHeight - 60) {
      pdf.addPage();
      yPosition = 30;
    }
    
    // Parameter name
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${index + 1}. ${parameter.name}`, margin, yPosition);
    yPosition += lineHeight;
    
    // Status
    pdf.setFont('helvetica', 'normal');
    const statusColor = parameter.status === 'pass' ? [0, 128, 0] : 
                       parameter.status === 'warning' ? [255, 165, 0] : [255, 0, 0];
    pdf.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
    pdf.text(`Status: ${parameter.status.toUpperCase()}`, margin + 5, yPosition);
    pdf.setTextColor(0, 0, 0);
    yPosition += lineHeight;
    
    // Description
    pdf.setFontSize(10);
    const descriptionLines = pdf.splitTextToSize(parameter.description, contentWidth - 10);
    pdf.text(descriptionLines, margin + 5, yPosition);
    yPosition += descriptionLines.length * 5;
    
    // Details
    const detailsLines = pdf.splitTextToSize(`Details: ${parameter.details}`, contentWidth - 10);
    pdf.text(detailsLines, margin + 5, yPosition);
    yPosition += detailsLines.length * 5;
    
    // Content (if available and not too long)
    if (parameter.content && parameter.content.trim().length > 0) {
      const contentPreview = parameter.content.length > 200 ? 
        parameter.content.substring(0, 200) + '...' : parameter.content;
      const contentLines = pdf.splitTextToSize(`Content: ${contentPreview}`, contentWidth - 10);
      pdf.text(contentLines, margin + 5, yPosition);
      yPosition += contentLines.length * 5;
    }
    
    yPosition += sectionSpacing;
  });
  
  // Try to capture and add chart if dashboard element is available
  if (dashboardElement) {
    try {
      // Find chart elements
      const chartElements = dashboardElement.querySelectorAll('canvas');
      
      for (let i = 0; i < chartElements.length; i++) {
        const canvas = chartElements[i] as HTMLCanvasElement;
        if (canvas) {
          pdf.addPage();
          pdf.setFontSize(16);
          pdf.setFont('helvetica', 'bold');
          pdf.text(`Chart ${i + 1}`, margin, 30);
          
          // Convert canvas to image
          const imgData = canvas.toDataURL('image/png');
          const imgWidth = contentWidth;
          const imgHeight = (canvas.height * imgWidth) / canvas.width;
          
          if (imgHeight <= pageHeight - 60) {
            pdf.addImage(imgData, 'PNG', margin, 40, imgWidth, imgHeight);
          }
        }
      }
    } catch (error) {
      console.warn('Could not capture charts for PDF:', error);
    }
  }
  
  // Add footer to all pages
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
    pdf.text('Generated by SOW Audit Tool - Powered by Google Gemini 2.0 Flash', pageWidth / 2, pageHeight - 5, { align: 'center' });
  }
  
  // Save the PDF
  const fileName = `sow-audit-report-${auditResult.documentName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}-${Date.now()}.pdf`;
  pdf.save(fileName);
};