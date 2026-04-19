// Reconstructs temperature history between two cities using Lovable AI (Gemini)
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { origin, destination, vaccine, hours, departure_time } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    const prompt = `You are an atmospheric and cold-chain analyst. Estimate the AMBIENT temperature (Celsius) along a road shipment route.

Origin: ${origin}
Destination: ${destination}
Vaccine: ${vaccine}
Departure: ${departure_time || "unspecified, assume daytime"}
Duration: ${hours} hours

Return ${hours} hourly ambient temperature samples that reflect realistic climate, time-of-day, and route geography between these two locations. Also estimate likely INSIDE container temperature assuming a refrigerated truck attempting to hold the vaccine's safe range, but accounting for door-opening losses and ambient stress.`;

    const tools = [{
      type: "function",
      function: {
        name: "report_temperature_profile",
        description: "Hourly ambient and inside temperatures for the route",
        parameters: {
          type: "object",
          properties: {
            summary: { type: "string", description: "Brief route climate summary, 1-2 sentences" },
            hourly: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  hour: { type: "number" },
                  outside_temp: { type: "number" },
                  inside_temp: { type: "number" },
                  note: { type: "string" },
                },
                required: ["hour", "outside_temp", "inside_temp"],
                additionalProperties: false,
              },
            },
          },
          required: ["summary", "hourly"],
          additionalProperties: false,
        },
      },
    }];

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are an expert cold-chain pharmaceutical logistics analyst." },
          { role: "user", content: prompt },
        ],
        tools,
        tool_choice: { type: "function", function: { name: "report_temperature_profile" } },
      }),
    });

    if (resp.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limited. Try again shortly." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (resp.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted. Add funds in Lovable workspace." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!resp.ok) {
      const t = await resp.text();
      console.error("Gateway error:", resp.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No tool call in response");
    const args = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(args), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("reconstruct error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
