import PDFDocument from 'pdfkit';
import { Document, Clause } from '../models';

const COLORS = {
  navy: '#1a2744',
  saffron: '#FF9933',
  danger: '#DC2626',
  caution: '#D97706',
  safe: '#16A34A',
  white: '#FFFFFF',
  lightGray: '#F3F4F6',
  darkGray: '#374151',
  textDark: '#111827',
  textMuted: '#6B7280',
};

function getRiskColor(risk: string): string {
  switch (risk) {
    case 'danger': return COLORS.danger;
    case 'caution': return COLORS.caution;
    case 'safe': return COLORS.safe;
    default: return COLORS.textMuted;
  }
}

function getRiskLabel(risk: string): string {
  switch (risk) {
    case 'danger': return '⚠ HIGH RISK';
    case 'caution': return '⚡ CAUTION';
    case 'safe': return '✓ SAFE';
    default: return risk.toUpperCase();
  }
}

export async function generatePdfReport(doc: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const pdf = new PDFDocument({
      size: 'A4',
      margins: { top: 60, bottom: 60, left: 50, right: 50 },
      info: {
        Title: `LexSimplify Report - ${doc.original_filename}`,
        Author: 'LexSimplify',
      },
    });

    pdf.on('data', (chunk: Buffer) => chunks.push(chunk));
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
    pdf.on('error', reject);

    const clauses = doc.clauses || [];
    const dangerCount = clauses.filter((c: any) => c.risk_level === 'danger').length;
    const cautionCount = clauses.filter((c: any) => c.risk_level === 'caution').length;
    const safeCount = clauses.filter((c: any) => c.risk_level === 'safe').length;

    // ── Cover Page ──
    pdf.rect(0, 0, pdf.page.width, 220).fill(COLORS.navy);
    pdf.fontSize(32).fillColor(COLORS.white).text('LexSimplify', 50, 60);
    pdf.fontSize(12).fillColor(COLORS.saffron).text('Legal Document Analysis Report', 50, 100);
    pdf.fontSize(11).fillColor(COLORS.white).text(`Document: ${doc.original_filename || 'Untitled'}`, 50, 140);
    pdf.text(`Date: ${new Date(doc.created_at).toLocaleDateString('en-IN')}`, 50, 158);

    // Risk Summary Badge
    const badgeY = 180;
    const badgeColor = dangerCount > 0 ? COLORS.danger : cautionCount > 0 ? COLORS.caution : COLORS.safe;
    const badgeText = dangerCount > 0 ? `${dangerCount} Red Flag(s) Found` : cautionCount > 0 ? `${cautionCount} Caution(s)` : 'All Clear';
    pdf.roundedRect(50, badgeY, 200, 26, 4).fill(badgeColor);
    pdf.fontSize(11).fillColor(COLORS.white).text(badgeText, 60, badgeY + 7, { width: 180, align: 'center' });

    // Stats Row
    pdf.fillColor(COLORS.textDark);
    const statsY = 250;
    pdf.fontSize(10).fillColor(COLORS.textMuted).text('ANALYSIS SUMMARY', 50, statsY);
    pdf.moveTo(50, statsY + 16).lineTo(545, statsY + 16).strokeColor(COLORS.lightGray).stroke();

    const statsRow = statsY + 28;
    pdf.fontSize(24).fillColor(COLORS.textDark).text(String(clauses.length), 50, statsRow);
    pdf.fontSize(9).fillColor(COLORS.textMuted).text('Total Clauses', 50, statsRow + 28);

    pdf.fontSize(24).fillColor(COLORS.danger).text(String(dangerCount), 180, statsRow);
    pdf.fontSize(9).fillColor(COLORS.textMuted).text('Red Flags', 180, statsRow + 28);

    pdf.fontSize(24).fillColor(COLORS.caution).text(String(cautionCount), 300, statsRow);
    pdf.fontSize(9).fillColor(COLORS.textMuted).text('Cautions', 300, statsRow + 28);

    pdf.fontSize(24).fillColor(COLORS.safe).text(String(safeCount), 420, statsRow);
    pdf.fontSize(9).fillColor(COLORS.textMuted).text('Safe', 420, statsRow + 28);

    // ── Section 1: Summary ──
    let y = statsRow + 70;
    pdf.fontSize(14).fillColor(COLORS.navy).text('Document Summary', 50, y);
    y += 24;
    pdf.rect(50, y, 495, 2).fill(COLORS.saffron);
    y += 14;

    if (doc.summary) {
      pdf.fontSize(10.5).fillColor(COLORS.textDark).text(doc.summary, 50, y, { width: 495, lineGap: 4 });
      y = pdf.y + 20;
    } else {
      pdf.fontSize(10.5).fillColor(COLORS.textMuted).text('Summary not yet generated.', 50, y);
      y += 30;
    }

    // ── Section 2: Clauses ──
    if (y > 650) { pdf.addPage(); y = 60; }
    pdf.fontSize(14).fillColor(COLORS.navy).text('Clause Analysis', 50, y);
    y += 24;
    pdf.rect(50, y, 495, 2).fill(COLORS.saffron);
    y += 14;

    for (const clause of clauses) {
      if (y > 650) { pdf.addPage(); y = 60; }

      const riskColor = getRiskColor(clause.risk_level);

      // Left border accent for non-safe
      if (clause.risk_level !== 'safe') {
        pdf.rect(50, y, 3, 60).fill(riskColor);
      }

      const xOffset = clause.risk_level !== 'safe' ? 60 : 50;

      // Clause title + badge
      pdf.fontSize(11).fillColor(COLORS.textDark).text(
        `Clause ${clause.clause_index}: ${clause.title || 'Untitled'}`,
        xOffset, y, { width: 380 }
      );

      // Risk badge
      const badgeW = 70;
      pdf.roundedRect(480, y - 2, badgeW, 18, 3).fill(riskColor);
      pdf.fontSize(8).fillColor(COLORS.white).text(
        getRiskLabel(clause.risk_level), 480, y + 2, { width: badgeW, align: 'center' }
      );

      y = pdf.y + 8;

      // Simplified text
      if (clause.simplified_text) {
        pdf.fontSize(10).fillColor(COLORS.darkGray).text(
          clause.simplified_text, xOffset, y, { width: 485, lineGap: 3 }
        );
        y = pdf.y + 6;
      }

      // Explanation for non-safe
      if (clause.explanation && clause.risk_level !== 'safe') {
        pdf.fontSize(9).fillColor(riskColor).text(
          `→ ${clause.explanation}`, xOffset, y, { width: 485, lineGap: 2 }
        );
        y = pdf.y + 6;
      }

      y += 10;
    }

    // ── Section 3: Missing Clauses ──
    const missingClauses = doc.missing_clauses || [];
    if (missingClauses.length > 0) {
      if (y > 650) { pdf.addPage(); y = 60; }

      pdf.fontSize(14).fillColor(COLORS.navy).text('Missing Clauses', 50, y);
      y += 24;
      pdf.rect(50, y, 495, 2).fill(COLORS.danger);
      y += 14;

      pdf.fontSize(10).fillColor(COLORS.textMuted).text(
        'The following standard protective clauses were not found in this document:',
        50, y, { width: 495 }
      );
      y = pdf.y + 12;

      for (const mc of missingClauses) {
        if (y > 720) { pdf.addPage(); y = 60; }
        pdf.fontSize(10).fillColor(COLORS.danger).text('✗ ', 55, y, { continued: true });
        pdf.fillColor(COLORS.textDark).text(mc, { width: 475 });
        y = pdf.y + 6;
      }
    }

    // Footer
    pdf.fontSize(8).fillColor(COLORS.textMuted).text(
      'Generated by LexSimplify • This is not legal advice',
      50, pdf.page.height - 40,
      { width: 495, align: 'center' }
    );

    pdf.end();
  });
}
