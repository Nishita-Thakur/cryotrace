// Reconstructs missing inside_temp values across a data gap using ambient
// climate, container insulation, and logistical context — Lovable AI Gateway.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const {
      gap_start_index,
      gap_end_index,
      known_before,   // [{i, inside, outside}]
      known_after,    // [{i, inside, outside}]
      outside_during, // [{i, outside}]
      safe_min,
      safe_max,
      insulation,     // "high" | "medium" | "low"
      container_note, // free-text logistical context
    } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompt = `You are a cold-chain physics engine. Given sparse sensor logs and ambient climate data, reconstruct the most likely inside-container temperature trace across a data gap. Account for: thermal mass of the payload, insulation quality (high=slow drift, low=fast drift toward ambient), container heat transfer, idle vs moving phases, and the safe range of the vaccine. Respond ONLY by calling the reconstruct_gap tool.`;

    const userPrompt = `Reconstruct inside_temp for indices ${gap_start_index} to ${gap_end_index} (inclusive).
Safe range: ${safe_min}°C to ${safe_max}°C.
Insulation: ${insulation}.
Logistical context: ${container_note || "standard refrigerated truck"}.
Known readings BEFORE gap: ${JSON.stringify(known_before)}
Known readings AFTER gap: ${JSON.stringify(known_after)}
Outside ambient DURING gap: ${JSON.stringify(outside_during)}

Produce a physically plausible inside_temp at every index in the gap, smoothly bridging the before/after readings while drifting toward ambient at a rate consistent with the insulation quality.`;

    const tool = {
      type: "function",
      function: {
        name: "reconstruct_gap",
        description: "Return reconstructed inside_temp for each index in the gap.",
        parameters: {
          type: "object",
          properties: {
            reconstructed: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  i: { type: "number" },
                  inside_temp: { type: "number" },
                  confidence: { type: "number", description: "0-1 confidence" },
                },
                required: ["i", "inside_temp", "confidence"],
                additionalProperties: false,
              },
            },
            reasoning: { type: "string", description: "One short sentence on the physics rationale." },
          },
          required: ["reconstructed", "reasoning"],
          additionalProperties: false,
        },
      },
    };

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [tool],
        tool_choice: { type: "function", function: { name: "reconstruct_gap" } },
      }),
    });

    if (!resp.ok) {
      if (resp.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit reached. Please wait." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (resp.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const text = await resp.text();
      console.error("AI gateway error", resp.status, text);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const json = await resp.json();
    const call = json.choices?.[0]?.message?.tool_calls?.[0];
    if (!call) throw new Error("No tool call in AI response");
    const args = JSON.parse(call.function.arguments);

    return new Response(JSON.stringify(args), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("reconstruct-gap error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
