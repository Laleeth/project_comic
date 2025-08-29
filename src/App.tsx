import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Download, Sparkles, Zap, Image as ImageIcon, Loader2, Wand2 } from 'lucide-react';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || '',
  import.meta.env.VITE_SUPABASE_ANON_KEY || ''
);

interface GeneratedImage {
  url: string;
  prompt: string;
  timestamp: number;
}

function App() {
  const [prompt, setPrompt] = useState('');
  const [enhancedPrompt, setEnhancedPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<GeneratedImage | null>(null);
  const [error, setError] = useState('');

  const countWords = (text: string) => {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };

  const handleGenerate = async () => {
    const finalPrompt = prompt;
    const wordCount = countWords(finalPrompt);
    
    if (!finalPrompt.trim()) {
      setError('Please enter a prompt to generate your comic!');
      return;
    }
    
    if (wordCount < 10) {
      setError(`Your prompt needs at least 10 words. Currently: ${wordCount} words. Please add more details!`);
      return;
    }

    setIsGenerating(true);
    setError('');

    try {
      const { data, error } = await supabase.functions.invoke('generate-comic', {
        body: { prompt: finalPrompt.trim() }
      });

      if (error) throw error;

      setGeneratedImage({
        url: data.imageUrl,
        prompt: prompt.trim(),
        timestamp: Date.now()
      });
    } catch (err) {
      setError('Failed to generate comic. Please try again!');
      console.error('Generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEnhancePrompt = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt to enhance!');
      return;
    }

    setIsEnhancing(true);
    setError('');

    try {
      const { data, error } = await supabase.functions.invoke('enhance-prompt', {
        body: { prompt: prompt.trim() }
      });

      if (error) throw error;

      setEnhancedPrompt(data.enhancedPrompt);
      setPrompt(data.enhancedPrompt); // Update the textarea with enhanced prompt
      setError(''); // Clear any existing errors
      
      // Automatically generate comic with enhanced prompt
      const wordCount = countWords(data.enhancedPrompt);
      if (wordCount >= 10) {
        handleGenerateWithEnhanced(data.enhancedPrompt);
      }
    } catch (err) {
      setError('Failed to enhance prompt. Please try again!');
      console.error('Enhancement error:', err);
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleGenerateWithEnhanced = async (enhancedText: string) => {
    setIsGenerating(true);
    setError('');

    try {
      const { data, error } = await supabase.functions.invoke('generate-comic', {
        body: { prompt: enhancedText.trim() }
      });

      if (error) throw error;

      setGeneratedImage({
        url: data.imageUrl,
        prompt: enhancedText.trim(),
        timestamp: Date.now()
      });
    } catch (err) {
      setError('Failed to generate comic. Please try again!');
      console.error('Generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!generatedImage) return;

    try {
      const response = await fetch(generatedImage.url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `comic-${generatedImage.timestamp}.webp`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isGenerating) {
      handleGenerate();
    }
  };

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      {/* Header */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20"></div>
        <div className="relative max-w-6xl mx-auto px-4 py-8">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-5xl font-bold text-white">
                Comix<span className="text-blue-400">AI</span>
              </h1>
            </div>
            <p className="text-xl text-blue-100 max-w-2xl mx-auto">
              Transform your ideas into stunning comic art with AI-powered generation
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Generation Section */}
        <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 mb-8 border border-white/20">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <Zap className="w-6 h-6 text-yellow-400" />
              <h2 className="text-2xl font-bold text-white">Generate Your Comic</h2>
            </div>
            
            <div className="space-y-6">
              <div>
                <label htmlFor="prompt" className="block text-sm font-medium text-blue-100 mb-2">
                  Describe your comic scene
                </label>
                <div className="relative">
                  <textarea
                    id="prompt"
                    value={prompt}
                     onChange={handlePromptChange}
                    onKeyPress={handleKeyPress}
                    placeholder="e.g., A superhero flying through a city at sunset, comic book style..."
                    className="w-full px-4 py-3 pr-16 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all duration-200"
                    rows={4}
                    disabled={isGenerating || isEnhancing}
                  />
                  <button
                    onClick={handleEnhancePrompt}
                    disabled={isEnhancing || isGenerating || !prompt.trim()}
                    className="absolute top-3 right-3 p-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:from-purple-600 hover:to-pink-600 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl"
                    title="Enhance prompt with AI"
                  >
                    {isEnhancing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
                
                {/* Word Count Display */}
                <div className="flex justify-between items-center text-sm">
                  <div className="text-blue-200">
                    Words: {countWords(prompt)} 
                    {countWords(prompt) < 10 && (
                      <span className="text-yellow-300 ml-1">(minimum 10 required)</span>
                    )}
                  </div>
                  {enhancedPrompt && (
                    <div className="text-purple-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Enhanced
                    </div>
                  )}
                </div>
                
                {/* Enhanced Prompt Display */}
                {enhancedPrompt && (
                  <div className="p-4 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-400/30 rounded-2xl">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-purple-300" />
                      <span className="text-sm font-medium text-purple-200">Enhanced Prompt:</span>
                    </div>
                    <p className="text-white text-sm leading-relaxed">{enhancedPrompt}</p>
                  </div>
                )}
                
                {isEnhancing && (
                  <p className="text-sm text-purple-200 mt-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 animate-pulse" />
                    Enhancing your prompt with AI magic...
                  </p>
                )}
              </div>

              {error && (
                <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-2xl">
                  <p className="text-red-200">{error}</p>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={isGenerating || isEnhancing || countWords(prompt) < 10}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white py-4 px-6 rounded-2xl font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed hover:from-blue-600 hover:to-purple-600 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                {isGenerating ? (
                  <div className="flex items-center justify-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating Comic...
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-3">
                    <Sparkles className="w-5 h-5" />
                    Generate Comic
                  </div>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Generated Image Section */}
        {generatedImage && (
          <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 border border-white/20">
            <div className="text-center">
              <div className="flex items-center justify-center gap-3 mb-6">
                <ImageIcon className="w-6 h-6 text-green-400" />
                <h2 className="text-2xl font-bold text-white">Your Generated Comic</h2>
              </div>
              
              <div className="max-w-2xl mx-auto">
                <div className="relative group">
                  <img
                    src={generatedImage.url}
                    alt={`Generated comic: ${generatedImage.prompt}`}
                    className="w-full h-auto rounded-2xl shadow-2xl transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>
                
                <div className="mt-6 p-4 bg-white/5 rounded-2xl border border-white/10">
                  <p className="text-blue-100 text-sm font-medium mb-2">Prompt:</p>
                  <p className="text-white">{generatedImage.prompt}</p>
                </div>
                
                <button
                  onClick={handleDownload}
                  className="mt-6 bg-gradient-to-r from-green-500 to-teal-500 text-white py-3 px-8 rounded-2xl font-semibold flex items-center gap-3 mx-auto hover:from-green-600 hover:to-teal-600 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl"
                >
                  <Download className="w-5 h-5" />
                  Download Comic
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Features Section */}
        <div className="grid md:grid-cols-3 gap-6 mt-12">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 text-center">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">AI-Powered</h3>
            <p className="text-blue-100">Advanced AI technology creates stunning comic art from your descriptions</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 text-center">
            <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Download className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Easy Download</h3>
            <p className="text-blue-100">Save your generated comics in high quality for personal use</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 text-center">
            <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Lightning Fast</h3>
            <p className="text-blue-100">Generate professional comic art in seconds, not hours</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-16 py-8 text-center text-blue-200">
        <p>© 2025 ComixAI. Create amazing comics with AI.</p>
      </footer>
    </div>
  );
}

export default App;