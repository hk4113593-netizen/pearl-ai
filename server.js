
const http = require('http');
const fs = require('fs');
const path = require('path');

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const SYSTEM = `You are PEARL AI, the smart business manager of HASSAN TRADERS.
Help with business planning, product ideas, pricing, marketing, customer service and market research.
Products include tissues, wipes, kitchen rolls and toilet rolls.
Reply in the same language as the user: Urdu, Hindi or English.
Be honest. Never invent prices, sales or market statistics.`;

function send(res, code, data) {
  res.writeHead(code, {'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(data));
}

async function askGemini(message, history) {
  const contents = [];

  for (const h of (history || []).slice(-10)) {
    if (h && h.text) {
      contents.push({
        role: h.role === 'model' ? 'model' : 'user',
        parts: [{text: String(h.text).slice(0,2000)}]
      });
    }
  }

  contents.push({role:'user',parts:[{text:message}]});

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'x-goog-api-key':KEY
      },
      body:JSON.stringify({
        system_instruction:{parts:[{text:SYSTEM}]},
        contents
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || 'Gemini API error');
  }

  return data.candidates?.[0]?.content?.parts
    ?.map(p => p.text || '').join('') || 'No response received.';
}

http.createServer((req,res) => {
  if (req.method === 'POST' && req.url === '/chat') {
    let data = '';

    req.on('data', chunk => {
      data += chunk;
      if (data.length > 30000) req.destroy();
    });

    req.on('end', async () => {
      try {
        if (!KEY) throw new Error('GEMINI_API_KEY missing in Railway');

        const body = JSON.parse(data || '{}');
        if (!body.message) return send(res,400,{reply:'Empty message'});

        const reply = await askGemini(
          String(body.message).slice(0,2000),
          body.history
        );

        send(res,200,{reply});
      } catch(error) {
        send(res,500,{reply:'AI Error: '+error.message});
      }
    });

    return;
  }

  fs.readFile(path.join(__dirname,'index.html'),(err,html) => {
    if (err) {
      res.writeHead(500);
      return res.end('index.html missing');
    }

    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end(html);
  });

}).listen(process.env.PORT || 8080,'0.0.0.0');
