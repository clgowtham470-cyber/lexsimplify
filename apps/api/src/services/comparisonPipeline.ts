import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import Tesseract from 'tesseract.js';
import { Document, Comparison } from '../models';
import { callAI, parseJsonResponse } from './ai';
import { EventEmitter } from 'events';

export const comparisonEvents = new EventEmitter();
comparisonEvents.setMaxListeners(100);

function emitProgress(comparisonId: number, stage: string, progress: number, extra?: any) {
  comparisonEvents.emit(`comp-${comparisonId}`, { stage, progress, ...extra });
}

async function extractText(filePath: string, fileType: string): Promise<string> {
  const absolutePath = path.resolve(filePath);
  if (fileType === 'pdf') {
    const buffer = fs.readFileSync(absolutePath);
    try {
      const data = await pdfParse(buffer);
      if (data.text && data.text.trim().length > 100) return data.text;
    } catch (err) { console.error('PDF Parse fail:', err); }
    const { data } = await Tesseract.recognize(absolutePath, 'eng');
    return data.text;
  } else {
    const { data } = await Tesseract.recognize(absolutePath, 'eng');
    return data.text;
  }
}

async function extractClauses(rawText: string, label: string): Promise<any[]> {
  if (!rawText || rawText.trim().length < 50) return [];
  
  const systemPrompt = "You are a legal analyst specialising in Indian law. Extract EVERY distinct clause or section from the text.";
  const userPrompt = `Return a JSON object with a "clauses" array:
  { "clauses": [{ "index": 1, "title": "Section Title", "originalText": "Exact text of the clause" }] }
  
  Document Content (${label}):
  ${rawText.substring(0, 20000)}`;

  try {
    const response = await callAI(systemPrompt, userPrompt);
    const data = parseJsonResponse(response);
    return data.clauses || [];
  } catch (err) {
    console.error(`Clause extraction failed for ${label}:`, err);
    return [];
  }
}

export async function runComparisonPipeline(comparisonId: number) {
  try {
    const comp = await Comparison.findByPk(comparisonId);
    if (!comp) return;

    // Step 1: Text Extraction
    emitProgress(comparisonId, 'Extracting text from both documents', 10);
    let textA = '', textB = '';

    if (comp.document_a_id) {
      const docA = await Document.findByPk(comp.document_a_id);
      if (docA) {
        if (!docA.raw_text) {
          emitProgress(comparisonId, `Extracting text from ${comp.label_a}`, 15);
          textA = await extractText(docA.file_path, docA.file_type);
          await docA.update({ raw_text: textA });
        } else {
          textA = docA.raw_text;
        }
      }
    }
    if (comp.document_b_id) {
      const docB = await Document.findByPk(comp.document_b_id);
      if (docB) {
        if (!docB.raw_text) {
          emitProgress(comparisonId, `Extracting text from ${comp.label_b}`, 20);
          textB = await extractText(docB.file_path, docB.file_type);
          await docB.update({ raw_text: textB });
        } else {
          textB = docB.raw_text;
        }
      }
    }

    // Step 2 & 3: Clause Extraction
    emitProgress(comparisonId, `Analysing ${comp.label_a} clauses`, 25);
    const clausesA = await extractClauses(textA, comp.label_a);
    
    emitProgress(comparisonId, `Analysing ${comp.label_b} clauses`, 40);
    const clausesB = await extractClauses(textB, comp.label_b);

    // Step 4: Semantic Matching & Diff
    emitProgress(comparisonId, 'Comparing clauses for changes and risks', 70);
    
    if (clausesA.length === 0 && clausesB.length === 0) {
      throw new Error('No clauses could be extracted from either document.');
    }

    const diffSystemPrompt = "You are a legal analyst specialising in Indian law. Compare two versions of a document.";
    const diffUserPrompt = `Compare these two lists of clauses. Match them by topic/title.
    
    Version A (${comp.label_a}):
    ${JSON.stringify(clausesA.slice(0, 40))}
    
    Version B (${comp.label_b}):
    ${JSON.stringify(clausesB.slice(0, 40))}
    
    Return a JSON object with a "diff" array. For each entry, include:
    - clauseTitle: The name of the clause
    - status: "added", "removed", "changed", or "unchanged"
    - textA/textB: Original text (if relevant)
    - simplifiedA/simplifiedB: Plain language explanation of this version
    - riskA/riskB: "safe", "caution", or "danger"
    - changeExplanation: Why this change matters in the Indian legal context.
    
    JSON Structure:
    { "diff": [...] }`;

    const diffResponse = await callAI(diffSystemPrompt, diffUserPrompt);
    const diffData = parseJsonResponse(diffResponse);
    comp.diff_data = diffData.diff || [];

    // Step 5: Summary & Fairness
    emitProgress(comparisonId, 'Generating final fairness report', 90);
    const summaryPrompt = `Based on this comparison diff, provide a summary and fairness delta:
    ${JSON.stringify(comp.diff_data).substring(0, 8000)}
    
    Return ONLY a JSON object:
    {
      "changeSummary": "...",
      "fairnessDelta": "more_fair" | "less_fair" | "neutral",
      "newRedFlagCount": 0,
      "removedRedFlagCount": 0
    }`;

    const summaryResponse = await callAI(diffSystemPrompt, summaryPrompt);
    const summaryData = parseJsonResponse(summaryResponse);
    
    comp.change_summary = summaryData.changeSummary;
    comp.fairness_delta = summaryData.fairnessDelta;
    comp.new_red_flag_count = summaryData.newRedFlagCount;
    comp.removed_red_flag_count = summaryData.removedRedFlagCount;
    comp.status = 'done';
    
    await comp.save();
    emitProgress(comparisonId, 'Done', 100);
  } catch (err) {
    console.error('Comparison Pipeline Error:', err);
    const comp = await Comparison.findByPk(comparisonId);
    if (comp) {
      comp.status = 'error';
      await comp.save();
    }
    emitProgress(comparisonId, 'Error occurred during comparison', 100, { error: true });
  }
}
