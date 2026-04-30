const Groq = require('groq-sdk');
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

async function run() {
  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: 'Say hello in 3 words.' }],
      model: 'llama-3.3-70b-versatile',
    });
    console.log('GROQ SUCCESS:', completion.choices[0]?.message?.content);
  } catch (err) {
    console.error('GROQ ERROR:', err.message);
  }
}
run();
