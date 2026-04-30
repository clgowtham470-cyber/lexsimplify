import PDFDocument from 'pdfkit';
import { Comparison } from '../models';

export async function generateComparisonPDF(comparisonId: number): Promise<Buffer> {
  const comp = await Comparison.findByPk(comparisonId);
  if (!comp) throw new Error('Comparison not found');

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.fillColor('#1a2744').fontSize(24).font('Helvetica-Bold').text('Document Comparison Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).font('Helvetica').text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown(2);

    // Summary
    doc.fontSize(16).font('Helvetica-Bold').text('Executive Summary');
    doc.rect(doc.x, doc.y + 5, 500, 1).fill('#FF9933');
    doc.moveDown(1.5);
    doc.fillColor('#333').fontSize(11).font('Helvetica').text(comp.change_summary || 'No summary available.');
    doc.moveDown(2);

    // Stats
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#1a2744').text('Key Highlights');
    doc.moveDown();
    doc.fontSize(10).fillColor('#333').text(`• Fairness Rating: ${comp.fairness_delta?.replace('_', ' ').toUpperCase() || 'NEUTRAL'}`);
    doc.text(`• New Red Flags Found: ${comp.new_red_flag_count}`);
    doc.text(`• Red Flags Resolved: ${comp.removed_red_flag_count}`);
    doc.moveDown(2);

    // Diff Data
    doc.fontSize(16).font('Helvetica-Bold').fillColor('#1a2744').text('Detailed Clause Comparison');
    doc.moveDown();

    let diff = [];
    try {
      if (typeof comp.diff_data === 'string') {
        diff = JSON.parse(comp.diff_data);
      } else if (comp.diff_data) {
        diff = comp.diff_data;
      }
    } catch (e) {
      console.error('PDF Parse diff error:', e);
    }
    if (diff && !Array.isArray(diff) && Array.isArray((diff as any).diff)) diff = (diff as any).diff;
    if (!Array.isArray(diff)) diff = [];

    diff.forEach((item: any, i: number) => {
      // Check for page break
      if (doc.y > 650) doc.addPage();

      const color = item.status === 'added' ? '#16A34A' : item.status === 'removed' ? '#DC2626' : item.status === 'changed' ? '#D97706' : '#999';
      
      doc.rect(doc.x - 10, doc.y, 3, 40).fill(color);
      doc.fillColor('#1a2744').font('Helvetica-Bold').fontSize(11).text(`${i + 1}. ${item.clauseTitle}`, doc.x + 5);
      doc.fillColor(color).fontSize(8).text(item.status.toUpperCase());
      doc.moveDown(0.5);
      
      if (item.changeExplanation) {
        doc.fillColor('#555').font('Helvetica-Oblique').fontSize(9).text(item.changeExplanation);
        doc.moveDown(1);
      }
    });

    // Footer
    const pages = (doc as any)._pageBuffer.length;
    for (let i = 0; i < pages; i++) {
      doc.switchToPage(i);
      doc.fontSize(8).fillColor('#999').text(
        'LexSimplify — AI-Powered Legal Clarity. For informational purposes only.',
        50,
        750,
        { align: 'center' }
      );
    }

    doc.end();
  });
}
