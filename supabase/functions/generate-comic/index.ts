/*
  # Generate Comic Function

  1. Purpose
    - Handles comic generation requests using Replicate API
    - Processes user prompts and returns generated image URLs
    - Manages API authentication securely

  2. Security
    - Uses Replicate API key from environment variables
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

interface ComicRequest {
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
    let requestData: ComicRequest;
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

    // Get Replicate API key from environment
    const replicateApiKey = Deno.env.get('REPLICATE_API_TOKEN');
    if (!replicateApiKey) {
      console.error('REPLICATE_API_TOKEN environment variable not set');
      return new Response(JSON.stringify({ 
        error: 'Replicate API token not configured. Please add REPLICATE_API_TOKEN to your Supabase project environment variables in the dashboard under Edge Functions > Configuration.' 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      });
    }

    // Call Replicate API to start prediction
    let replicateResponse;
    try {
      replicateResponse = await fetch('https://api.replicate.com/v1/predictions', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${replicateApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version: 'laleeth/iitaprilcomics:43b6e324a9960e3572545623f6f170d3569d820bf1c558a0da8d6f3080bbbc8d',
          input: {
            prompt: `iitaprilcomics ${prompt.trim()}`,
            model: 'dev',
            go_fast: false,
            lora_scale: 1,
            megapixels: '1',
            num_outputs: 1,
            aspect_ratio: '1:1',
            output_format: 'webp',
            guidance_scale: 3,
            output_quality: 80,
            prompt_strength: 0.8,
            extra_lora_scale: 1,
            num_inference_steps: 28
          }
        })
      });
    } catch (error) {
      console.error('Failed to call Replicate API:', error);
      return new Response(JSON.stringify({ error: 'Failed to connect to image generation service' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 503
      });
    }

    if (!replicateResponse.ok) {
      const errorText = await replicateResponse.text();
      console.error('Replicate API error:', replicateResponse.status, errorText);
      return new Response(JSON.stringify({ error: 'Failed to generate comic' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      });
    }

    const prediction = await replicateResponse.json();
    
    // Poll for completion
    let result = prediction;
    let attempts = 0;
    const maxAttempts = 60; // 5 minutes timeout
    
    while (result.status === 'starting' || result.status === 'processing') {
      if (attempts >= maxAttempts) {
        console.error('Generation timeout after', maxAttempts, 'attempts');
        return new Response(JSON.stringify({ error: 'Generation timeout - please try again' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 408
        });
      }
      
      // Wait 5 seconds before checking again
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      try {
        const statusResponse = await fetch(`https://api.replicate.com/v1/predictions/${result.id}`, {
          headers: {
            'Authorization': `Token ${replicateApiKey}`,
          },
        });
        
        if (!statusResponse.ok) {
          console.error('Failed to check prediction status:', statusResponse.status);
          break;
        }
        
        result = await statusResponse.json();
      } catch (error) {
        console.error('Error checking prediction status:', error);
        break;
      }
      
      attempts++;
    }

    // Check final result
    if (result.status === 'succeeded' && result.output && result.output.length > 0) {
      return new Response(JSON.stringify({ 
        imageUrl: result.output[0],
        prompt: prompt.trim()
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      });
    } else if (result.status === 'failed') {
      console.error('Generation failed:', result.error);
      return new Response(JSON.stringify({ error: 'Generation failed - please try a different prompt' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      });
    } else {
      console.error('Unexpected result status:', result.status, result);
      return new Response(JSON.stringify({ error: 'Generation incomplete - please try again' }), {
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