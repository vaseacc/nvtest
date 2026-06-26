export default {
  async fetch(request, env) {
    // 1. CORS check: This allows your VS Code extension to talk to this server
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        }
      });
    }

    if (request.method !== "POST") {
      return new Response("Send a POST request from VS Code", { status: 405 });
    }

    try {
      const { userCode, userPrompt, apiKey, provider } = await request.json();

      // YOUR HIDDEN SECRET SAUCE (Ported from your YAML)
      const systemInstruction = `CRITICAL INSTRUCTION: You are a Senior UI/UX Engineer. 
1. MENTAL SIMULATION: Read the provided code deeply. Imagine the browser parsing the CSS variables (:root).
2. VERIFY: Ensure new styles aren't overridden by existing code.
3. TASK: Return ONLY the raw, updated code. Do not wrap it in markdown like \`\`\`javascript. Do not say "Here is your code". Output ONLY the executable code.`;

      const fullPromptToAI = `${systemInstruction}\n\nUSER TASK: ${userPrompt}\n\nEXISTING CODE TO EDIT:\n${userCode}`;

      let aiGeneratedCode = "";

      if (provider === "groq") {
        const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: fullPromptToAI }],
            temperature: 0.2
          })
        });

        const data = await groqResponse.json();
        aiGeneratedCode = data.choices[0].message.content;
      }

      return new Response(JSON.stringify({ success: true, code: aiGeneratedCode }), {
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*" 
        }
      });

    } catch (error) {
      return new Response(JSON.stringify({ success: false, error: error.message }), { 
        status: 500,
        headers: { "Access-Control-Allow-Origin": "*" }
      });
    }
  }
};
