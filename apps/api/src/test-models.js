const { GoogleGenerativeAI } = require("@google/generative-ai");

const key = "AIzaSyDcgP_fKjjjjQkaZRWSVMb_I5KjcMIAB1I";
const genAI = new GoogleGenerativeAI(key);

const models = [
  "gemini-1.5-flash",
  "gemini-1.5-flash-latest",
  "gemini-1.5-pro",
  "gemini-pro",
  "gemini-1.0-pro"
];

async function run() {
  for (const modelName of models) {
    try {
      console.log(`Testing ${modelName}...`);
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent("Hi");
      console.log(`✅ ${modelName} works!`);
      process.exit(0);
    } catch (err) {
      console.error(`❌ ${modelName} failed: ${err.message}`);
    }
  }
}

run();
