const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI("AIzaSyDcgP_fKjjjjQkaZRWSVMb_I5KjcMIAB1I");

async function run() {
  try {
    const models = await genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    // There is no listModels on genAI directly in the simple SDK, 
    // but we can try to hit the model and see.
    const model = genAI.getGenerativeModel({ model: "gemini-1.0-pro" });
    const result = await model.generateContent("Hello");
    console.log("Success:", (await result.response).text());
  } catch (err) {
    console.error("Error:", err.message);
  }
}

run();
