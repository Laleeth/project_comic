/*
  # Enhance Prompt Function

  1. Purpose
    - Enhances user prompts for better comic generation
    - Uses OpenRouter API with Qwen model for prompt improvement
    - Adds comic-specific styling and details

  2. Security
    - Uses OpenRouter API key from environment variables
    - Implements CORS headers for frontend access
    - Validates input parameters

  3. Error Handling
    - Comprehensive error handling for API failures
    - User-friendly error messages
    - Proper HTTP status codes
*/

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface EnhanceRequest {
  prompt: string;
}

serve(async (req) => {
  try {
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
      return new Response(null, { 
        headers: corsHeaders,
        status: 200
      });
    }

    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 405
      });
    }

    // Parse request body with error handling
    let requestData: EnhanceRequest;
    try {
      requestData = await req.json();
    } catch (error) {
      return new Response(JSON.stringify({ error: 'Invalid JSON in request body' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
      });
    }

    const { prompt } = requestData;

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return new Response(JSON.stringify({ error: 'Valid prompt is required' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
      });
    }

    // Get OpenRouter API key from environment
    const openRouterApiKey = Deno.env.get('OPENROUTER_API_KEY');
    if (!openRouterApiKey) {
      console.error('OPENROUTER_API_KEY environment variable not set');
      return new Response(JSON.stringify({ error: 'API configuration missing' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      });
    }

    // Call OpenRouter API to enhance prompt
    let openRouterResponse;
    try {
      openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openRouterApiKey}`,
          'HTTP-Referer': 'https://comixai.app',
          'X-Title': 'ComixAI',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'qwen/qwen3-14b:free',
          messages: [
            {
              role: 'system',
              content: 'You are a comic book prompt enhancer. Take user prompts and enhance them with vivid comic book style descriptions, dynamic action words, and visual details that would make great comic art. Keep the core idea but make it more cinematic and visually striking. Respond with only the enhanced prompt, no explanations.'
            },
            {
              role: 'user',
              content: `Enhance this prompt for comic book generation: "${prompt.trim()}"`
            }
          ],
          max_tokens: 150,
          temperature: 0.7
        })
      });
    } catch (error) {
      console.error('Failed to call OpenRouter API:', error);
      return new Response(JSON.stringify({ error: 'Failed to connect to prompt enhancement service' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 503
      });
    }

    if (!openRouterResponse.ok) {
      const errorText = await openRouterResponse.text();
      console.error('OpenRouter API error:', openRouterResponse.status, errorText);
      return new Response(JSON.stringify({ error: 'Failed to enhance prompt' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      });
    }

    const result = await openRouterResponse.json();
    
    if (result.choices && result.choices.length > 0 && result.choices[0].message) {
      const enhancedPrompt = result.choices[0].message.content.trim();
      
      return new Response(JSON.stringify({ 
        enhancedPrompt: enhancedPrompt,
        originalPrompt: prompt.trim()
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      });
    } else {
      console.error('Unexpected OpenRouter response format:', result);
      return new Response(JSON.stringify({ error: 'Invalid response from enhancement service' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      });
    }

  } catch (error) {
    console.error('Unexpected error in Edge Function:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Internal server error - please try again' 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500
    });
  }
});