//app/product-agent/page.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import hark from 'hark';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Mic, MicOff, MessageSquare, Ship, Phone, MapPin, X, RotateCcw } from 'lucide-react';

export default function ProductAgentPage() {
    // 1. State
    const [isStarted, setIsStarted] = useState(false);
    const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
    const [transcript, setTranscript] = useState('');
    const [response, setResponse] = useState('');
    const [error, setError] = useState('');
    const [stage, setStage] = useState<'shop_welcome' | 'shop_quantity' | 'shop_anything_else' | 'shop_checkout' | 'finished'>('shop_welcome');
    const [audioLevel, setAudioLevel] = useState(0);
    const [hasMounted, setHasMounted] = useState(false);

    // Constant Persona
    const persona = "ShopAgent";

    // 2. Refs
    const transcriptRef = useRef('');
    const talkDebounceRef = useRef<NodeJS.Timeout | null>(null);
    const recognitionRef = useRef<any>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const harkRef = useRef<any>(null);
    const stateRef = useRef({ stage, status, isStarted });

    useEffect(() => {
        stateRef.current = { stage, status, isStarted };
    }, [stage, status, isStarted]);

    useEffect(() => {
        setHasMounted(true);
    }, []);

    // 3. Speech Recognition Setup
    useEffect(() => {
        if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
            recognitionRef.current.lang = 'en-US';

            recognitionRef.current.onresult = (event: any) => {
                let interimTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        const finalTranscript = event.results[i][0].transcript;
                        setTranscript(finalTranscript);
                        transcriptRef.current = finalTranscript;

                        if (stateRef.current.status === 'listening' && finalTranscript.trim()) {
                            handleVoiceInput(finalTranscript);
                            setTranscript('');
                            transcriptRef.current = '';
                        }
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }
                if (interimTranscript) {
                    setTranscript(interimTranscript);
                    transcriptRef.current = interimTranscript;
                }
            };

            recognitionRef.current.onend = () => {
                if (stateRef.current.isStarted && (stateRef.current.status === 'listening' || stateRef.current.status === 'idle')) {
                    try { recognitionRef.current.start(); } catch (e) { }
                }
            };
        }
    }, []);

    const startListening = () => {
        if (recognitionRef.current) {
            try {
                recognitionRef.current.start();
                setStatus('listening');
            } catch (e) { }
        }
    };

    const stopListening = () => {
        if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch (e) { }
        }
    };

    const startAudioAnalysis = async () => {
        try {
            // HIGH-ISOLATION CONSTRAINTS
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true, // Let it balance common speech
                    channelCount: 1,
                    sampleRate: { ideal: 44100 },
                } 
            });
            streamRef.current = stream;
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            
            const source = audioContextRef.current.createMediaStreamSource(stream);
            
            // 1. DYNAMICS COMPRESSOR (To even out voice)
            const compressor = audioContextRef.current.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-50, audioContextRef.current.currentTime);
            compressor.knee.setValueAtTime(40, audioContextRef.current.currentTime);
            compressor.ratio.setValueAtTime(12, audioContextRef.current.currentTime);
            compressor.attack.setValueAtTime(0, audioContextRef.current.currentTime);
            compressor.release.setValueAtTime(0.25, audioContextRef.current.currentTime);

            // 2. NOISE GATE (Manual Implementation for High Noise Isolation)
            // This ensures we ONLY listen when someone is actually talking loud enough
            const gateNode = audioContextRef.current.createGain();
            gateNode.gain.value = 0; // Default closed
            
            analyserRef.current = audioContextRef.current.createAnalyser();
            analyserRef.current.fftSize = 256;
            const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

            // Connect Pipeline: Source -> Compressor -> Gate -> Analyser
            source.connect(compressor);
            compressor.connect(gateNode);
            gateNode.connect(analyserRef.current);
            
            // HARK VAD (Secondary confirmation for voice vs noise)
            const speechEvents = hark(stream, { 
                interval: 50, // Faster checking for noisy places
                threshold: -50 // More sensitive threshold
            });

            speechEvents.on('speaking', () => {
                // Open the gate instantly when voice is detected
                if (gateNode) gateNode.gain.setTargetAtTime(1.0, audioContextRef.current!.currentTime, 0.05);
                if (talkDebounceRef.current) clearTimeout(talkDebounceRef.current);
            });

            speechEvents.on('stopped_speaking', () => {
                // Close the gate slightly delayed to prevent clipping
                if (gateNode) gateNode.gain.setTargetAtTime(0.0, audioContextRef.current!.currentTime, 0.5);
                
                if (talkDebounceRef.current) clearTimeout(talkDebounceRef.current);
                talkDebounceRef.current = setTimeout(() => {
                    const currentText = transcriptRef.current;
                    if (currentText.trim() && stateRef.current.status === 'listening') {
                        handleVoiceInput(currentText);
                        setTranscript('');
                        transcriptRef.current = '';
                    }
                }, 1000);
            });

            harkRef.current = speechEvents;

            const updateLevel = () => {
                if (analyserRef.current) {
                    analyserRef.current.getByteFrequencyData(dataArray);
                    let sum = 0;
                    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
                    setAudioLevel(sum / dataArray.length);
                }
                animationFrameRef.current = requestAnimationFrame(updateLevel);
            };
            updateLevel();
        } catch (err) {
            console.error('Mic initialization failed:', err);
            setError('Could not connect to microphone. Please check permissions.');
        }
    };

    const [isLoading, setIsLoading] = useState(false);

    // 5. AI Logic
    const handleVoiceInput = async (userInput: string) => {
        if (!userInput.trim() || stateRef.current.status === 'thinking') return;
        setStatus('thinking');
        
        try {
            const resp = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userInput, persona, curStage: stateRef.current.stage })
            });

            const { botText } = await resp.json();
            
            if (botText.includes('[STAGE_COMPLETED]')) {
                handleStageTransition();
            }
            
            const cleanedResponse = botText.replace(/\[.*?\]/g, '').trim();
            setResponse(cleanedResponse);
            speak(cleanedResponse);
        } catch (err: any) {
            setStatus('idle');
            setResponse("I'm sorry, I encountered an error. Could you say that again?");
        }
    };

    const handleStageTransition = () => {
        setStage(current => {
            if (current === 'shop_welcome') return 'shop_quantity';
            if (current === 'shop_quantity') return 'shop_anything_else';
            if (current === 'shop_anything_else') return 'shop_checkout';
            if (current === 'shop_checkout') return 'finished';
            return current;
        });
    };

    const speak = (text: string) => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-US';

            utterance.onstart = () => { 
                setStatus('speaking'); 
                stopListening(); 
            };
            utterance.onend = () => { 
                startListening(); 
            };
            window.speechSynthesis.speak(utterance);
        }
    };

    const handleStart = async () => {
        if (isLoading) return;
        setIsLoading(true);
        setError('');
        try {
            // Pre-request mic permission
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } 
            });
            stream.getTracks().forEach(track => track.stop()); // Release temporarily

            // UI Transition
            setIsStarted(true);
            
            // Initialization
            await startAudioAnalysis();
            
            const welcome = `Welcome to Shop 1! What do you need today?`;
            setResponse(welcome);
            speak(welcome);
        } catch (e) { 
            setError('Microphone access required to start shopping.'); 
        } finally {
            setIsLoading(false);
        }
    };

    if (!hasMounted) return null;

    return (
        <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden" suppressHydrationWarning>
            {/* Background elements */}
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#0f172a_0%,#050505_100%)] pointer-events-none" />
            <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[120px] rounded-full animate-pulse" />
            <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 blur-[120px] rounded-full animate-pulse" />

            <div className="max-w-2xl w-full z-10 space-y-12 text-center">
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="space-y-4"
                >
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-[10px] font-black uppercase tracking-widest shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                        <ShoppingBag size={12} />
                        Virtual Shop 1 Agent
                    </div>
                    <h1 className="text-6xl font-black bg-gradient-to-br from-white via-white to-white/40 bg-clip-text text-transparent tracking-tighter uppercase drop-shadow-2xl">
                        AI CONCIERGE
                    </h1>
                </motion.div>

                {!isStarted ? (
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="bg-white/[0.03] border border-white/10 p-12 rounded-[50px] backdrop-blur-3xl space-y-8 relative group overflow-hidden shadow-2xl"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                        <div className="space-y-4 relative">
                            <p className="text-zinc-400 text-lg font-medium leading-relaxed">Experience a seamless shopping journey with our voice-controlled AI assistant in Shop 1.</p>
                            <div className="flex justify-center gap-6 text-[10px] items-center text-zinc-500 font-bold uppercase tracking-widest">
                                <span className="flex items-center gap-1.5"><Ship size={12} /> Global Shipping</span>
                                <div className="w-1.5 h-1.5 bg-zinc-800 rounded-full" />
                                <span className="flex items-center gap-1.5"><Phone size={12} /> 24/7 Service</span>
                            </div>
                        </div>

                        <button
                            onClick={handleStart}
                            disabled={isLoading}
                            className={`w-full ${isLoading ? 'bg-zinc-800 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500'} text-white py-6 rounded-3xl font-black text-2xl transition-all shadow-[0_20px_50px_rgba(37,99,235,0.3)] hover:shadow-[0_20px_50px_rgba(37,99,235,0.5)] transform hover:-translate-y-1 active:scale-95 group flex items-center justify-center gap-4`}
                        >
                            {isLoading ? (
                                <>
                                    <RotateCcw className="animate-spin" />
                                    INITIALIZING...
                                </>
                            ) : (
                                <>
                                    START VOICE SHOPPING
                                    <Mic className="group-hover:scale-125 transition-transform" />
                                </>
                            )}
                        </button>

                        {error && <p className="text-red-500 text-sm font-bold uppercase tracking-tighter">{error}</p>}
                    </motion.div>
                ) : (
                    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-12 duration-700">
                        {/* Siri-style Visualizer Core */}
                        <div className="relative h-72 w-72 mx-auto flex items-center justify-center">
                            <div className="absolute inset-0 rounded-full bg-blue-600/10 blur-[60px] transition-all duration-100" style={{ transform: `scale(${1 + audioLevel / 60})` }} />
                            <div className="absolute inset-10 rounded-full border border-white/5 animate-spin-slow" />

                            <motion.div
                                animate={{
                                    scale: [1, 1.05, 1],
                                    rotate: status === 'listening' ? [0, 90, 180, 270, 360] : 0
                                }}
                                transition={{
                                    scale: { repeat: Infinity, duration: 2 },
                                    rotate: { repeat: Infinity, duration: 10, ease: "linear" }
                                }}
                                className={`relative h-40 w-40 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 overflow-hidden ${status === 'listening' ? 'bg-blue-600 ring-[15px] ring-blue-500/10' :
                                        status === 'speaking' ? 'bg-indigo-600 ring-[15px] ring-indigo-500/10' :
                                            'bg-zinc-800'
                                    }`}
                            >
                                <div className="flex gap-2 h-12 items-center">
                                    {[1, 2, 3, 4, 5].map(i => (
                                        <motion.div
                                            key={i}
                                            animate={{
                                                height: status === 'idle' ? 4 : Math.max(4, audioLevel * (1 - Math.abs(i - 3) * 0.2))
                                            }}
                                            className="w-1.5 bg-white/90 rounded-full transition-all duration-75"
                                        />
                                    ))}
                                </div>
                            </motion.div>

                            {/* Orbiting indicators */}
                            {status === 'listening' && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="absolute -top-4 text-blue-400 flex items-center gap-2 bg-blue-400/10 px-4 py-1.5 rounded-full border border-blue-400/20 text-[10px] font-black tracking-widest uppercase"
                                >
                                    <Mic size={12} className="animate-pulse" />
                                    Agent Listening
                                </motion.div>
                            )}
                        </div>

                        <div className="space-y-8 relative min-h-[220px]">
                            {/* Current Stage Indicator */}
                            <div className="flex justify-center gap-3">
                                {['shop_welcome', 'shop_quantity', 'shop_anything_else', 'shop_checkout'].map((s, idx) => (
                                    <div key={s} className={`h-1.5 w-12 rounded-full transition-all duration-700 ${stage === s ? 'bg-blue-500 w-20' :
                                            ['shop_welcome', 'shop_quantity', 'shop_anything_else', 'shop_checkout'].indexOf(stage) > idx ? 'bg-green-500/50' : 'bg-white/10'
                                        }`} />
                                ))}
                            </div>

                            <div className="space-y-4">
                                <p className="text-zinc-600 text-[10px] tracking-[0.3em] font-black uppercase transition-all">
                                    {status === 'thinking' ? 'AI ANALYZING INTENT' : status === 'speaking' ? 'AGI RESPONDING' : 'READY FOR INPUT'}
                                </p>
                                <motion.h2
                                    key={response}
                                    initial={{ y: 10, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    className="text-2xl sm:text-3xl font-medium leading-relaxed px-6 text-white/90"
                                >
                                    {status === 'listening' ? (transcript || "Tell me what you need...") : response}
                                </motion.h2>
                            </div>
                        </div>

                        <div className="flex flex-col items-center gap-6 pt-8">
                            <button
                                onClick={() => window.location.reload()}
                                className="px-12 py-5 bg-white/5 hover:bg-white/10 text-white/40 hover:text-white border border-white/10 rounded-full text-[11px] font-black tracking-[0.2em] transition-all uppercase flex items-center gap-3 group"
                            >
                                <RotateCcw size={14} className="group-hover:rotate-[-45deg] transition-transform" />
                                Reset Shop 1 Session
                            </button>

                            <div className="flex items-center gap-4 text-zinc-700">
                                <MapPin size={14} />
                                <span className="text-[10px] font-bold uppercase tracking-widest">Global Dispatch Server: Active</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <style jsx global>{`
                @keyframes spin-slow {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .animate-spin-slow {
                    animation: spin-slow 20s linear infinite;
                }
            `}</style>
        </div>
    );
}
