import dotenv from 'dotenv';
dotenv.config();
import { processDocument, processingEvents } from './services/pipeline';
import { Document } from './models';

async function debug() {
  const doc = await Document.findOne({ order: [['id', 'DESC']] });
  if (!doc) {
    console.log('No documents found');
    return;
  }

  console.log(`Debugging Document ID: ${doc.id} (${doc.original_filename})`);
  
  processingEvents.on(`doc-${doc.id}`, (data) => {
    console.log('PROGRESS EVENT:', data);
  });

  try {
    await processDocument(doc.id);
    console.log('PIPELINE SUCCESS');
  } catch (err: any) {
    console.error('PIPELINE FAILED:', err.message);
  }
}

debug();
