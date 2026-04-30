import { Router, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { Document, Clause, ChatMessage } from '../models';
import { processDocument, processingEvents } from '../services/pipeline';
import { streamAI } from '../services/ai';
import { generatePdfReport } from '../services/export';

const router = Router();

// POST /api/documents/upload
router.post('/upload', authMiddleware, upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileType = req.file.mimetype === 'application/pdf' ? 'pdf' : 'image';

    // Normalize path for web (forward slashes) and relative to uploads
    const relativePath = req.file.path.replace(/\\/g, '/');
    
    const doc = await Document.create({
      user_id: req.user!.id,
      original_filename: req.file.originalname,
      file_type: fileType as 'pdf' | 'image',
      file_path: relativePath,
    });

    // Start processing in background
    processDocument(doc.id).catch((err) => {
      console.error('Background processing failed:', err);
    });

    return res.status(201).json({ id: doc.id, status: 'processing' });
  } catch (err: any) {
    console.error('Upload error:', err);
    return res.status(500).json({ error: 'Upload failed' });
  }
});

// GET /api/documents
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    const { count, rows } = await Document.findAndCountAll({
      where: { user_id: req.user!.id },
      order: [['created_at', 'DESC']],
      limit,
      offset,
      include: [
        {
          model: Clause,
          as: 'clauses',
          attributes: ['id', 'risk_level'],
        },
      ],
    });

    return res.json({
      documents: rows,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit),
      },
    });
  } catch (err: any) {
    console.error('List error:', err);
    return res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// GET /api/documents/:id
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const doc = await Document.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
      include: [
        {
          model: Clause,
          as: 'clauses',
          order: [['clause_index', 'ASC']],
        },
        {
          model: ChatMessage,
          as: 'chatMessages',
          order: [['created_at', 'ASC']],
          limit: 50,
        },
      ],
    });

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    return res.json(doc);
  } catch (err: any) {
    console.error('Get document error:', err);
    return res.status(500).json({ error: 'Failed to fetch document' });
  }
});

// DELETE /api/documents/:id
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const doc = await Document.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
    });

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Delete file from disk
    if (doc.file_path && fs.existsSync(doc.file_path)) {
      fs.unlinkSync(doc.file_path);
    }

    await doc.destroy();
    return res.json({ message: 'Document deleted' });
  } catch (err: any) {
    console.error('Delete error:', err);
    return res.status(500).json({ error: 'Failed to delete document' });
  }
});

// GET /api/documents/:id/progress — SSE stream
router.get('/:id/progress', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const doc = await Document.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
    });

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // If already done, send final event immediately
    if (doc.status === 'done') {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.write(`data: ${JSON.stringify({ stage: 'done', progress: 100 })}\n\n`);
      res.end();
      return;
    }

    if (doc.status === 'error') {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.write(`data: ${JSON.stringify({ stage: 'error', progress: 0 })}\n\n`);
      res.end();
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const eventKey = `doc-${doc.id}`;
    const handler = (data: any) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
      if (data.stage === 'done' || data.stage === 'error') {
        processingEvents.removeListener(eventKey, handler);
        res.end();
      }
    };

    processingEvents.on(eventKey, handler);

    req.on('close', () => {
      processingEvents.removeListener(eventKey, handler);
    });
  } catch (err: any) {
    console.error('SSE error:', err);
    return res.status(500).json({ error: 'Failed to stream progress' });
  }
});

// POST /api/documents/:id/chat — SSE streaming chat
router.post('/:id/chat', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const doc = await Document.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
      include: [{ model: Clause, as: 'clauses' }],
    });

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Save user message
    await ChatMessage.create({
      document_id: doc.id,
      user_id: req.user!.id,
      role: 'user',
      content: message,
    });

    // Fetch recent messages for context
    const recentMessages = await ChatMessage.findAll({
      where: { document_id: doc.id },
      order: [['created_at', 'DESC']],
      limit: 10,
    });

    const contextData = {
      filename: doc.original_filename,
      summary: doc.summary,
      missing_clauses: doc.missing_clauses,
      clauses: (doc as any).clauses.map((c: any) => ({
        index: c.clause_index,
        title: c.title,
        original: c.original_text,
        simplified: c.simplified_text,
        risk: c.risk_level,
      }))
    };

    const systemPrompt = `You are LexSimplify Assistant, a legal expert specializing in Indian law.
You are helping a user understand this document: "${contextData.filename}".

DOCUMENT CONTEXT:
Summary: ${contextData.summary}
Missing Protective Clauses: ${JSON.stringify(contextData.missing_clauses)}

CLAUSES LIST:
${JSON.stringify(contextData.clauses, null, 2)}

INSTRUCTIONS:
1. Answer questions based ONLY on the provided context.
2. Use plain English (Class 8 level). 
3. Cite specific Clause numbers (e.g., "According to Clause 4...").
4. If the user asks about risks, explain the "Danger" or "Caution" clauses in detail.
5. Never give formal legal advice; always include a small disclaimer if needed.
6. If asked in Hindi, respond in Hindi.`;

    const conversationHistory = recentMessages
      .reverse()
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    // Setup SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    let fullResponse = '';

    try {
      const stream = streamAI(systemPrompt, conversationHistory);

      for await (const chunk of stream) {
        fullResponse += chunk;
        res.write(`data: ${JSON.stringify({ type: 'token', content: chunk })}\n\n`);
      }

      // Save assistant message
      await ChatMessage.create({
        document_id: doc.id,
        user_id: req.user!.id,
        role: 'assistant',
        content: fullResponse,
      });

      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();
    } catch (streamErr: any) {
      console.error('Chat stream error:', streamErr);
      res.write(`data: ${JSON.stringify({ type: 'error', message: 'Stream failed' })}\n\n`);
      res.end();
    }
  } catch (err: any) {
    console.error('Chat error:', err);
    return res.status(500).json({ error: 'Chat failed' });
  }
});

// POST /api/documents/:id/reanalyze
router.post('/:id/reanalyze', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const doc = await Document.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
    });

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Reset document status
    await doc.update({
      status: 'processing',
      summary: '',
      missing_clauses: [],
      red_flag_count: 0,
    });

    // Delete existing clauses
    await Clause.destroy({ where: { document_id: doc.id } });

    // Start processing in background
    processDocument(doc.id).catch((err) => {
      console.error('Background re-processing failed:', err);
    });

    return res.json({ message: 'Re-analysis started' });
  } catch (err: any) {
    console.error('Re-analyze error:', err);
    return res.status(500).json({ error: 'Failed to start re-analysis' });
  }
});

// GET /api/documents/:id/export — PDF report
router.get('/:id/export', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const doc = await Document.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
      include: [
        {
          model: Clause,
          as: 'clauses',
          order: [['clause_index', 'ASC']],
        },
      ],
    });

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const pdfBuffer = await generatePdfReport(doc);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="LexSimplify-Report-${doc.id}.pdf"`
    );
    res.send(pdfBuffer);
  } catch (err: any) {
    console.error('Export error:', err);
    return res.status(500).json({ error: 'Export failed' });
  }
});

export default router;
