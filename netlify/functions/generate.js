exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const { provider, apiKey, csvText, focus } = body;

  if (!provider || !apiKey || !csvText || !focus) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing required fields' }) };
  }

  const systemPrompt = `You are an SEO content specialist. You will be given AI Overview opportunity data from a CSV and a focus directive. Generate 5–8 high-quality FAQ entries based on what users are searching for. Return ONLY a valid JSON array, no markdown fences, no extra text:
[{"question":"...","answer":"..."}]`;

  const userPrompt = `CSV DATA:\n${csvText.slice(0, 6000)}\n\nFOCUS DIRECTIVE:\n${focus}\n\nGenerate 5-8 FAQs as a JSON array only.`;

  try {
    let faqs;

    if (provider === 'claude') {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-opus-4-5',
          max_tokens: 2000,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error?.message || `Claude API error ${resp.status}`);
      }
      const data = await resp.json();
      const text = data.content?.map(b => b.text || '').join('');
      faqs = JSON.parse(text.replace(/```json|```/g, '').trim());

    } else if (provider === 'openai') {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 2000,
          response_format: { type: 'json_object' },
        }),
      });
      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error?.message || `OpenAI API error ${resp.status}`);
      }
      const data = await resp.json();
      const text = data.choices[0]?.message?.content || '';
      // gpt-4o with json_object returns an object, extract array
      const parsed = JSON.parse(text);
      faqs = Array.isArray(parsed) ? parsed : (parsed.faqs || parsed.questions || Object.values(parsed)[0]);

    } else if (provider === 'gemini') {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt + '\n\n' + userPrompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error?.message || `Gemini API error ${resp.status}`);
      }
      const data = await resp.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
      faqs = Array.isArray(parsed) ? parsed : (parsed.faqs || Object.values(parsed)[0]);

    } else {
      throw new Error('Unknown provider');
    }

    if (!Array.isArray(faqs)) throw new Error('Response was not a valid FAQ array');

    return { statusCode: 200, headers, body: JSON.stringify({ faqs }) };

  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message || 'Generation failed' }),
    };
  }
};
