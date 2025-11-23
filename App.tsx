import React, { useState, useRef } from 'react';
import { DifficultyLevel, Dialect, VoiceCharacter, ScriptResponse, GenerationState } from './types';
import { generateScript, generateAudio } from './services/geminiService';
import { LoadingSpinner, WaveformLoader } from './components/Spinners';
import { BookOpen, Headphones, Play, Download, FileText, CheckCircle, AlertCircle, Ear, Mic } from 'lucide-react';

const App: React.FC = () => {
  // Form State
  const [level, setLevel] = useState<DifficultyLevel>(DifficultyLevel.B1);
  const [dialect, setDialect] = useState<Dialect>(Dialect.US);
  const [voice, setVoice] = useState<VoiceCharacter>(VoiceCharacter.Kore);
  const [topic, setTopic] = useState<string>("");
  
  // Result State
  const [scriptData, setScriptData] = useState<ScriptResponse | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  // UI/Loading State
  const [status, setStatus] = useState<GenerationState>({
    isGeneratingScript: false,
    isSynthesizingAudio: false,
    error: null,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    // Reset results
    setScriptData(null);
    setAudioUrl(null);
    setShowTranscript(false);
    setSelectedAnswers({});
    setShowResults(false);
    
    setStatus({ isGeneratingScript: true, isSynthesizingAudio: false, error: null });

    try {
      // Step 1: Generate Script
      const script = await generateScript(level, dialect, topic);
      setScriptData(script);
      
      setStatus({ isGeneratingScript: false, isSynthesizingAudio: true, error: null });

      // Step 2: Generate Audio
      const url = await generateAudio(script.content, voice);
      setAudioUrl(url);
      
      setStatus({ isGeneratingScript: false, isSynthesizingAudio: false, error: null });
    } catch (err: any) {
      console.error(err);
      setStatus({ 
        isGeneratingScript: false, 
        isSynthesizingAudio: false, 
        error: err.message || "Ocurrió un error inesperado." 
      });
    }
  };

  const handleAnswerSelect = (qIndex: number, optionIndex: number) => {
    if (showResults) return; // Prevent changing after checking
    setSelectedAnswers(prev => ({ ...prev, [qIndex]: optionIndex }));
  };

  const calculateScore = () => {
    if (!scriptData) return 0;
    let score = 0;
    scriptData.comprehensionQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) score++;
    });
    return score;
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 pb-20">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-50 shadow-lg">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Headphones className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">LinguaListen AI</h1>
            <p className="text-xs text-slate-400">Generador de Comprensión Oral</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Configuration */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <span className="text-blue-400">1.</span> Configuración
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Level Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Nivel de Competencia</label>
                <div className="relative">
                  <select 
                    value={level}
                    onChange={(e) => setLevel(e.target.value as DifficultyLevel)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg py-2.5 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none appearance-none"
                  >
                    {Object.values(DifficultyLevel).map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dialect Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Acento / Dialecto</label>
                <div className="relative">
                  <select 
                    value={dialect}
                    onChange={(e) => setDialect(e.target.value as Dialect)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg py-2.5 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none appearance-none"
                  >
                    {Object.values(Dialect).map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

               {/* Voice Selection */}
               <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Voz del Narrador</label>
                <div className="relative">
                  <select 
                    value={voice}
                    onChange={(e) => setVoice(e.target.value as VoiceCharacter)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg py-2.5 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none appearance-none"
                  >
                    {Object.values(VoiceCharacter).map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Topic Input */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Tema</label>
                <input 
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="ej. Pedir café, Entrevista de trabajo..."
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg py-2.5 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none placeholder-slate-500"
                />
              </div>

              {/* Submit Button */}
              <button 
                type="submit"
                disabled={status.isGeneratingScript || status.isSynthesizingAudio || !topic.trim()}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center shadow-lg"
              >
                {status.isGeneratingScript ? (
                  <>
                    <LoadingSpinner /> Escribiendo guion...
                  </>
                ) : status.isSynthesizingAudio ? (
                   <>
                    <LoadingSpinner /> Generando audio...
                  </>
                ) : (
                  <>Generar Ejercicio</>
                )}
              </button>

              {status.error && (
                <div className="p-3 bg-red-900/30 border border-red-800 rounded-lg flex items-start gap-2 text-sm text-red-200">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <p>{status.error}</p>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Initial Empty State */}
          {!scriptData && !status.isGeneratingScript && !status.isSynthesizingAudio && !status.error && (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-700 rounded-xl p-8">
              <Ear className="w-16 h-16 mb-4 opacity-20" />
              <h3 className="text-lg font-medium mb-2">¿Listo para practicar?</h3>
              <p className="text-center max-w-md">Selecciona un nivel, acento y tema a la izquierda para generar un ejercicio de escucha personalizado.</p>
            </div>
          )}

          {/* Generating State */}
          {(status.isGeneratingScript || status.isSynthesizingAudio) && (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-blue-400 bg-slate-800/50 rounded-xl border border-slate-700">
              <div className="mb-6 transform scale-150">
                <WaveformLoader />
              </div>
              <p className="text-lg font-medium animate-pulse">
                {status.isGeneratingScript ? "Creando una historia única..." : "Sintetizando voz humana..."}
              </p>
              <p className="text-sm text-slate-500 mt-2">Esto usa IA y puede tomar unos 30 segundos.</p>
            </div>
          )}

          {/* Content Display */}
          {scriptData && audioUrl && (
            <div className="space-y-6 animate-[fadeIn_0.5s_ease-out]">
              
              {/* Audio Player Card */}
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-6 shadow-xl border border-slate-700">
                <div className="flex items-center justify-between mb-4">
                   <div>
                     <h2 className="text-2xl font-bold text-white">{scriptData.title}</h2>
                     <div className="flex gap-3 mt-1">
                       <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-900/50 text-blue-200 border border-blue-800">
                         {level.split(' ')[0]}
                       </span>
                       <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-900/50 text-purple-200 border border-purple-800">
                         {dialect}
                       </span>
                     </div>
                   </div>
                   <a 
                    href={audioUrl} 
                    download={`${scriptData.title.replace(/\s+/g, '_')}.wav`}
                    className="p-2 hover:bg-slate-700 rounded-full transition-colors"
                    title="Descargar Audio"
                   >
                     <Download className="w-5 h-5 text-slate-400" />
                   </a>
                </div>

                <div className="bg-slate-950 rounded-lg p-4 border border-slate-800">
                  <audio 
                    controls 
                    src={audioUrl} 
                    className="w-full h-10 focus:outline-none" 
                    autoPlay={false}
                  />
                </div>
                
                <div className="mt-4 text-center">
                  <p className="text-sm text-slate-400">Escucha atentamente antes de revisar la transcripción.</p>
                </div>
              </div>

              {/* Questions Section */}
              <div className="bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700">
                 <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    Prueba de Comprensión
                 </h3>
                 
                 <div className="space-y-6">
                   {scriptData.comprehensionQuestions.map((q, qIdx) => (
                     <div key={qIdx} className="bg-slate-900/50 rounded-lg p-4 border border-slate-700/50">
                       <p className="font-medium text-slate-200 mb-3">{qIdx + 1}. {q.question}</p>
                       <div className="space-y-2">
                         {q.options.map((opt, optIdx) => {
                           const isSelected = selectedAnswers[qIdx] === optIdx;
                           const isCorrect = q.correctAnswer === optIdx;
                           
                           let btnClass = "w-full text-left p-3 rounded-md text-sm transition-all border ";
                           
                           if (showResults) {
                             if (isCorrect) btnClass += "bg-green-900/30 border-green-600 text-green-200";
                             else if (isSelected && !isCorrect) btnClass += "bg-red-900/30 border-red-600 text-red-200 opacity-60";
                             else btnClass += "bg-slate-800 border-slate-700 text-slate-400 opacity-50";
                           } else {
                             if (isSelected) btnClass += "bg-blue-600 border-blue-500 text-white shadow-md";
                             else btnClass += "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:border-slate-600";
                           }

                           return (
                             <button
                               key={optIdx}
                               onClick={() => handleAnswerSelect(qIdx, optIdx)}
                               disabled={showResults}
                               className={btnClass}
                             >
                               <div className="flex items-center">
                                 <div className={`w-4 h-4 rounded-full border mr-3 flex items-center justify-center ${
                                   isSelected ? 'border-white bg-white/20' : 'border-slate-500'
                                 }`}>
                                   {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                                 </div>
                                 {opt}
                               </div>
                             </button>
                           );
                         })}
                       </div>
                     </div>
                   ))}
                 </div>

                 <div className="mt-6 flex items-center justify-between border-t border-slate-700 pt-4">
                    {!showResults ? (
                      <button
                        onClick={() => setShowResults(true)}
                        disabled={Object.keys(selectedAnswers).length < scriptData.comprehensionQuestions.length}
                        className="bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-medium px-6 py-2 rounded-lg transition-colors"
                      >
                        Comprobar Respuestas
                      </button>
                    ) : (
                      <div className="flex items-center gap-4">
                         <span className="text-xl font-bold text-white">
                           Puntuación: <span className={calculateScore() === 3 ? "text-green-400" : "text-blue-400"}>
                             {calculateScore()} / {scriptData.comprehensionQuestions.length}
                           </span>
                         </span>
                         <button 
                           onClick={() => {
                             setShowResults(false);
                             setSelectedAnswers({});
                           }}
                           className="text-sm text-slate-400 hover:text-white underline"
                         >
                           Reintentar
                         </button>
                      </div>
                    )}
                 </div>
              </div>

              {/* Transcript Section */}
              <div className="bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700">
                 <button 
                   onClick={() => setShowTranscript(!showTranscript)}
                   className="w-full flex items-center justify-between text-slate-300 hover:text-white transition-colors"
                 >
                   <div className="flex items-center gap-2 font-semibold">
                     <FileText className="w-5 h-5" />
                     {showTranscript ? "Ocultar Transcripción" : "Ver Transcripción"}
                   </div>
                   <span className="text-xs bg-slate-700 px-2 py-1 rounded text-slate-400">
                     {showTranscript ? "Cerrar" : "Revelar"}
                   </span>
                 </button>

                 {showTranscript && (
                   <div className="mt-4 pt-4 border-t border-slate-700 animate-[slideDown_0.3s_ease-out]">
                     <div className="prose prose-invert prose-p:text-slate-300 prose-p:leading-relaxed max-w-none">
                        {scriptData.content.split('\n').map((para, idx) => (
                          <p key={idx} className="mb-4">{para}</p>
                        ))}
                     </div>
                   </div>
                 )}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
};

export default App;