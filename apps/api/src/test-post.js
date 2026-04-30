const fs = require('fs');
const path = require('path');

async function testPost() {
  const FormData = require('form-data');
  const form = new FormData();
  form.append('labelA', 'Test A');
  form.append('labelB', 'Test B');
  
  const dummyFile = Buffer.from('hello world');
  form.append('fileA', dummyFile, { filename: 'testA.png', contentType: 'image/png' });
  form.append('fileB', dummyFile, { filename: 'testB.png', contentType: 'image/png' });

  try {
    const fetch = (await import('node-fetch')).default;
    const res = await fetch('http://localhost:3001/api/comparisons', {
      method: 'POST',
      body: form,
    });
    
    const text = await res.text();
    console.log('Status:', res.status);
    console.log('Response:', text);
  } catch (err) {
    console.error('Fetch error:', err);
  }
}

testPost();
