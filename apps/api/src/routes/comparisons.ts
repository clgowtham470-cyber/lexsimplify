import { Router, Response } from 'express';
import multer from 'multer';
import { Comparison, Document } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { runComparisonPipeline, comparisonEvents } from '../services/comparisonPipeline';
import { generateComparisonPDF } from '../services/pdfExport';
import { config } from '../config';
import path from 'path';
import fs from 'fs';
import rateLimit from 'express-rate-limit';

const router = Router();

// Rate limit: 5 comparisons per hour
const comparisonLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'Comparison limit reached. Please try again in an hour.' }
});

const upload = multer({
  dest: config.upload.dir,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.pdf', '.jpg', '.jpeg', '.png'].includes(ext)) cb(null, true);
    else cb(new Error('Invalid file type'));
  }
});

// POST /api/comparisons
router.post('/', authMiddleware, comparisonLimit, upload.fields([
  { name: 'fileA', maxCount: 1 },
  { name: 'fileB', maxCount: 1 }
]), async (req: AuthRequest, res: Response) => {
  try {
    const { labelA, labelB, documentAId, documentBId } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    let docAId = documentAId ? parseInt(documentAId) : null;
    let docBId = documentBId ? parseInt(documentBId) : null;

    // Handle new uploads
    if (files && files['fileA']) {
      const file = files['fileA'][0];
      const docA = await Document.create({
        user_id: req.user!.id,
        original_filename: file.originalname,
        file_path: file.path,
        file_type: file.mimetype.includes('pdf') ? 'pdf' : 'image',
        status: 'processing'
      });
      docAId = docA.id;
    }

    if (files && files['fileB']) {
      const file = files['fileB'][0];
      const docB = await Document.create({
        user_id: req.user!.id,
        original_filename: file.originalname,
        file_path: file.path,
        file_type: file.mimetype.includes('pdf') ? 'pdf' : 'image',
        status: 'processing'
      });
      docBId = docB.id;
    }

    const comparison = await Comparison.create({
      user_id: req.user!.id,
      document_a_id: docAId,
      document_b_id: docBId,
      label_a: labelA || 'Version A',
      label_b: labelB || 'Version B',
      status: 'processing'
    });

    // Run pipeline async
    runComparisonPipeline(comparison.id);

    res.json({ comparisonId: comparison.id, status: 'processing' });
  } catch (err: any) {
    console.error('Create comparison error:', err);
    fs.writeFileSync(path.join(__dirname, 'comp-error.log'), err.stack || err.message || String(err));
    res.status(500).json({ error: err.message || 'Failed to start comparison' });
  }
});

// GET /api/comparisons - History
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const comparisons = await Comparison.findAll({
      where: { user_id: req.user!.id },
      order: [['created_at', 'DESC']]
    });
    res.json(comparisons);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch comparisons' });
  }
});

// GET /api/comparisons/:id
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const comparison = await Comparison.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
      include: [
        { model: Document, as: 'documentA' },
        { model: Document, as: 'documentB' }
      ]
    });
    if (!comparison) return res.status(404).json({ error: 'Comparison not found' });
    res.json(comparison);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch comparison' });
  }
});

// GET /api/comparisons/:id/progress - SSE
router.get('/:id/progress', (req, res) => {
  const { id } = req.params;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const onProgress = (data: any) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
    if (data.stage === 'Done' || data.error) {
      comparisonEvents.off(`comp-${id}`, onProgress);
      res.end();
    }
  };

  comparisonEvents.on(`comp-${id}`, onProgress);
  req.on('close', () => comparisonEvents.off(`comp-${id}`, onProgress));
});

// GET /api/comparisons/:id/export
router.get('/:id/export', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const buffer = await generateComparisonPDF(parseInt(req.params.id));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Comparison_Report_${req.params.id}.pdf`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// DELETE /api/comparisons/:id
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await Comparison.destroy({ where: { id: req.params.id, user_id: req.user!.id } });
    res.json({ message: 'Comparison deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete comparison' });
  }
});

export default router;
