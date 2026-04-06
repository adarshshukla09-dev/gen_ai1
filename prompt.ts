import dotenv from "dotenv";
import fetch from "node-fetch";
import readline from "readline";

dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (q: any) => new Promise((res) => rl.question(q, res));

const prompt = `you're an expert AI Assistant in resolving USER. queries using chain of thought
You work on START, PLAN and OUTPUT steps.

Rules:
-Strictly Follow JSON format
-Only one step at a time

Format:
{ "step": "START" | "PLAN" | "OUTPUT", "content": "string" }

STRICT RULE:
- ONLY output valid JSON
- DO NOT explain anything
- DO NOT add text before or after JSON
- DO NOT break format
- ALWAYS respond with one step

Example:

{ "step": "START", "content": "Hey, can you solve 2 + 3 * 5 / 10?" }
{ "step": "PLAN", "content": "Apply order of operations: handle multiplication and division before addition." }
{ "step": "PLAN", "content": "Compute multiplication and division sequentially, then add the result to 2." }
{ "step": "OUTPUT", "content": "Let's solve it step by step:\n\nExpression: 2 + 3 * 5 / 10\n\nStep 1: 3 * 5 = 15\nStep 2: 15 / 10 = 1.5\nStep 3: 2 + 1.5 = 3.5\n\nFinal Answer: 3.5" }`;

async function main() {
  let message_history = [
    {
      role: "MODEL",
      parts: [{ text: prompt }],
    },
  ];

  const userInput: any = await ask("\nYou: ");

  message_history.push({
    role: "USER",
    parts: [{ text: userInput }],
  });

  while (true) {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": "AIzaSyCNipGRJPrOe79EEntgNTbRe7KE1U4YzUk",
        },
        body: JSON.stringify({
          contents: message_history,
        }),
      }
    );

    const data: any = await response.json();
    if (data.error) {
      console.error("API Error:", data.error.message);
      break;
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    let parsed;
    try {
      const match = reply.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("No JSON");
      parsed = JSON.parse(match[0]);
    } catch {
      console.log("⚠️ Bad JSON:", reply);
      break;
    }

    // ✅ Show step
    console.log(`👉 ${parsed.step}:`, parsed.content);

    // ✅ Add MODEL response back to history (IMPORTANT)
    message_history.push({
      role: "MODEL",
parts: [{ text: JSON.stringify(parsed.content) }]    });

    // ✅ Stop when OUTPUT
    if (parsed.step === "OUTPUT") {
      console.log("\n✅ Final Answer Reached");
      break;
    }
  }

  rl.close();
}

main();