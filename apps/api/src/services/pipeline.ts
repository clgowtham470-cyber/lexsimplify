import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import Tesseract from 'tesseract.js';
import { Document, Clause } from '../models';
import { callAI, parseJsonResponse } from './ai';
import { EventEmitter } from 'events';

export const processingEvents = new EventEmitter();
processingEvents.setMaxListeners(100);

function emitProgress(documentId: number, stage: string, progress: number, extra?: any) {
  processingEvents.emit(`doc-${documentId}`, { stage, progress, ...extra });
}

// Step 1: Extract text from PDF or image
async function extractText(filePath: string, fileType: string): Promise<string> {
  const absolutePath = path.resolve(filePath);
  const logger = (m: any) => { if (m.status === 'recognizing text') console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`); };

  if (fileType === 'pdf') {
    try {
      const buffer = fs.readFileSync(absolutePath);
      const data = await pdfParse(buffer);
      if (data.text && data.text.trim().length > 100) return data.text;
    } catch (err) { console.error('PDF Parse fail:', err); }
    
    // OCR for scanned PDF (First 5 pages for speed)
    console.log('Using OCR (Scanned PDF)...');
    const { data } = await Tesseract.recognize(absolutePath, 'eng', { logger });
    return data.text;
  } else {
    // OCR for Image
    const { data } = await Tesseract.recognize(absolutePath, 'eng', { logger });
    return data.text;
  }
}

// Step 2: Identify clauses via AI with robust fallback
async function identifyClauses(rawText: string): Promise<Array<{ index: number; title: string; originalText: string }>> {
  const systemPrompt = 'You are a legal analyst. Extract every distinct clause from the document.';
  const userPrompt = `Return a JSON object with a "clauses" array:
{ "clauses": [{ "index": 1, "title": "Section Title", "originalText": "Exact text..." }] }

Document:
${rawText.substring(0, 15000)}`; // Cap at 15k chars for prompt stability

  try {
    const response = await callAI(systemPrompt, userPrompt);
    const data = parseJsonResponse(response);
    if (data.clauses && data.clauses.length > 0) return data.clauses;
    
    console.log('No clauses found, trying simpler extraction...');
    const simplePrompt = 'Extract the main sections of this document as a JSON list of clauses.';
    const simpleResponse = await callAI(simplePrompt, `Text: ${rawText.substring(0, 10000)}\n\nFormat: { "clauses": [...] }`);
    const simpleData = parseJsonResponse(simpleResponse);
    return simpleData.clauses || [];
  } catch (err) {
    console.error('Clause identification failed:', err);
    return [];
  }
}

// Step 3: Simplify a single clause via Claude
async function simplifyClause(title: string, originalText: string): Promise<{
  simplifiedText: string;
  riskLevel: 'safe' | 'caution' | 'danger';
  explanation: string;
}> {
  // Trim text if it's too long to prevent AI hanging
  const trimmedText = originalText.length > 3000 ? originalText.substring(0, 3000) + '...' : originalText;

  const systemPrompt = 'Legal AI. Summarize for a 12-year-old. Be brief.';
  const userPrompt = `Clause: ${title}\nText: ${trimmedText}\n\nReturn ONLY JSON:\n{\n  "simplifiedText": "one sentence summary",\n  "riskLevel": "safe"|"caution"|"danger",\n  "explanation": "why this level?"\n}`;

  // Add a 10-second timeout safety valve
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('AI Timeout')), 10000)
  );

  const response = await Promise.race([
    callAI(systemPrompt, userPrompt),
    timeoutPromise
  ]) as string;

  return parseJsonResponse(response);
}

// Step 4: Generate summary via Claude
async function generateSummary(doc: any, clauses: any[]): Promise<string> {
  const summarySystemPrompt = `You are a Senior Consumer Advocacy AI. Your mission is to strip away "legalese" to protect the user from signing something they don't understand.
Analyze the document context and the simplified clauses provided.

OUTPUT FORMAT (STRICT):
### 1. The Bottom Line
Start exactly with: "By signing this, you are agreeing to..." 
Provide a bulleted list of high-level commitments regarding:
- **Money:** (Costs, penalties, auto-renewals)
- **Time:** (Duration, cancellation notice periods)
- **Privacy:** (What data is taken, who they sell it to)

### 4. 🕳️ The "Missing" Pieces (Gap Analysis)
List 2-3 standard protective clauses that are NOT present but should be there to protect the user based on the document type.

Tone: Objective, protective, and crystal clear. Use bold text for emphasis on high-risk items. Avoid legal jargon.`;

  const summaryUserPrompt = `Document: ${doc.original_filename}
Clauses Summary: ${clauses.map(c => `Clause ${c.clause_index}: ${c.title} (${c.risk_level})`).join('\n')}`;

  return await callAI(summarySystemPrompt, summaryUserPrompt, false);
}

// Main pipeline
export async function processDocument(documentId: number): Promise<void> {
  try {
    const doc = await Document.findByPk(documentId);
    if (!doc) throw new Error('Document not found');

    // Step 1: Extract text
    emitProgress(documentId, 'extracted', 15);
    const rawText = await extractText(doc.file_path, doc.file_type);
    await doc.update({ raw_text: rawText });

    // Step 2: Identify clauses
    emitProgress(documentId, 'clauses_identifying', 25);
    const clausesRaw = await identifyClauses(rawText);
    emitProgress(documentId, 'clauses_identified', 35);

    // Insert clauses into DB
    const clauseRecords = await Promise.all(
      clausesRaw.map((c) =>
        Clause.create({
          document_id: documentId,
          clause_index: c.index,
          title: c.title,
          original_text: c.originalText,
        })
      )
    );

    // Step 3: Simplify clauses in rapid batches to avoid rate limits
    emitProgress(documentId, 'simplifying', 40);
    const batchSize = 15;
    for (let i = 0; i < clauseRecords.length; i += batchSize) {
      const batch = clauseRecords.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (clause) => {
          try {
            const result = await simplifyClause(clause.title, clause.original_text);
            await clause.update({
              simplified_text: result.simplifiedText,
              risk_level: result.riskLevel,
              explanation: result.explanation,
            });
          } catch (err) {
            console.error(`Failed to simplify clause ${clause.clause_index}:`, err);
            await clause.update({
              simplified_text: 'Analysis failed for this clause.',
              risk_level: 'caution',
              explanation: 'The AI was too busy. Try re-analyzing.',
            });
          }
        })
      );
      
      const progress = 40 + Math.round(((i + batch.length) / clauseRecords.length) * 40);
      emitProgress(documentId, 'simplifying', progress, {
        clauseIndex: Math.min(i + batchSize, clauseRecords.length),
        totalClauses: clauseRecords.length,
      });
    }

    emitProgress(documentId, 'summarizing', 85);

    // Step 4: Generate summary
    const allClauses = await Clause.findAll({
      where: { document_id: documentId },
      order: [['clause_index', 'ASC']],
    });

    const clausesForSummary = allClauses.map((c) => ({
      index: c.clause_index,
      title: c.title,
      simplifiedText: c.simplified_text,
      riskLevel: c.risk_level,
    }));

    let summary = '';
    if (clausesForSummary.length > 0) {
      summary = await generateSummary(doc, allClauses);
    } else {
      console.log('No clauses found for summary, summarizing raw text instead.');
      const quickSummaryPrompt = 'Summarize this document in 3-5 bullet points focusing on user risks.';
      summary = await callAI(quickSummaryPrompt, `Text: ${rawText.substring(0, 10000)}`, false);
    }
    const dangerCount = allClauses.filter((c) => c.risk_level === 'danger').length;

    await doc.update({
      summary: summary,
      red_flag_count: dangerCount,
      status: 'done',
    });

    emitProgress(documentId, 'done', 100);
  } catch (err: any) {
    console.error('Pipeline error:', err);
    await Document.update({ status: 'error' }, { where: { id: documentId } });
    emitProgress(documentId, 'error', 0, { message: err.message });
  }
}
