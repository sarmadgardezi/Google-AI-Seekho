'use client';

import { useState, useRef, useEffect } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";

type Language = 'en-US' | 'ur-PK';

export default function Agent() {
    const [name, setName] = useState('');
    const [isStarted, setIsStarted] = useState(false);
    const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
    const [language, setLanguage] = useState<Language>('en-US');
    const [transcript, setTranscript] = useState('');
    const [response, setResponse] = useState('');
    const [error, setError] = useState('');

    const recognitionRef = useRef<any>(null);
    const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

    const [audioLevel, setAudioLevel] = useState(0);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    // Initialize Speech Recognition
    useEffect(() => {
        if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;

            recognitionRef.current.onresult = (event: any) => {
                let interimTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        const finalTranscript = event.results[i][0].transcript;
                        setTranscript(finalTranscript);
                        handleVoiceInput(finalTranscript);
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }
            };

            recognitionRef.current.onerror = (event: any) => {
                console.error('Speech recognition error', event.error);
                if (event.error === 'audio-capture') {
                    setError('No microphone found or access denied. Please check your browser settings.');
                } else if (event.error !== 'no-speech') {
                    setError(`Speech error: ${event.error}`);
                }

                if (event.error !== 'no-speech') {
                    setStatus('idle');
                }
            };
        }

        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            if (audioContextRef.current) audioContextRef.current.close();
        };
    }, [language]);

    const startAudioAnalysis = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            analyserRef.current = audioContextRef.current.createAnalyser();
            const source = audioContextRef.current.createMediaStreamSource(stream);
            source.connect(analyserRef.current);
            analyserRef.current.fftSize = 256;

            const bufferLength = analyserRef.current.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const updateLevel = () => {
                if (analyserRef.current) {
                    analyserRef.current.getByteFrequencyData(dataArray);
                    let sum = 0;
                    for (let i = 0; i < bufferLength; i++) {
                        sum += dataArray[i];
                    }
                    const average = sum / bufferLength;
                    setAudioLevel(average);
                }
                animationFrameRef.current = requestAnimationFrame(updateLevel);
            };
            updateLevel();
        } catch (err) {
            console.error('Mic access denied:', err);
            setError('Please allow microphone access to start.');
        }
    };

    const stopAudioAnalysis = () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        if (audioContextRef.current) audioContextRef.current.close();
        setAudioLevel(0);
    };

    const handleVoiceInput = async (userInput: string) => {
        if (!userInput.trim()) return;

        setStatus('thinking');
        try {
            const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
            if (!apiKey) throw new Error('API Key is missing');

            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({
                model: "gemini-2.5-flash",
                systemInstruction: `You are LocalTalk, a helpful AI assistant. The user's name is ${name}. 
                Current language preference: ${language === 'ur-PK' ? 'Urdu' : 'English'}.
                Respond naturally in the selected language. Keep responses short and conversational.`
            });

            const result = await model.generateContent(userInput);
            const botResponse = result.response.text();

            setResponse(botResponse);
            speak(botResponse);
        } catch (err: any) {
            setError('Failed to get response from AI');
            setStatus('idle');
        }
    };

    const speak = (text: string) => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = language;

            // Find an appropriate voice for the selected language
            const voices = window.speechSynthesis.getVoices();
            const preferredVoice = voices.find(voice =>
                voice.lang.startsWith(language.split('-')[0]) ||
                (language === 'ur-PK' && (voice.name.includes('Urdu') || voice.name.includes('Imran') || voice.name.includes('Gul')))
            );

            if (preferredVoice) {
                utterance.voice = preferredVoice;
            }

            utterance.onstart = () => {
                setStatus('speaking');
                stopListening(); // Don't listen to self
            };
            utterance.onend = () => {
                setStatus('listening');
                startListening();
            };
            window.speechSynthesis.speak(utterance);
        }
    };

    const startListening = () => {
        if (recognitionRef.current && status !== 'speaking') {
            try {
                recognitionRef.current.lang = language;
                recognitionRef.current.start();
                setStatus('listening');
            } catch (e) {
                // Ignore if already started
            }
        }
    };

    const stopListening = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
    };

    const handleStart = async () => {
        if (!name.trim()) {
            setError('Please enter your name first');
            return;
        }
        setError('');
        setIsStarted(true);
        await startAudioAnalysis();

        const greeting = language === 'ur-PK'
            ? `Assalam-o-Alaikum ${name}, main LocalTalk hoon. Main aapki kya madad kar sakta hoon?`
            : `Hello ${name}, I am LocalTalk. How can I help you today?`;

        setResponse(greeting);
        speak(greeting);
    };

    const handleStop = () => {
        setIsStarted(false);
        setStatus('idle');
        stopListening();
        stopAudioAnalysis();
        window.speechSynthesis.cancel();
    };

    return (
        <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden">
            {/* Ambient Background */}
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#1a1a2e_0%,#050505_100%)] pointer-events-none" />
            <div className="absolute top-1/4 left-1/4 w-[40%] h-[40%] bg-blue-500/5 blur-[150px] rounded-full animate-pulse" />

            <div className="max-w-xl w-full z-10 space-y-10 text-center">
                {!isStarted ? (
                    <div className="space-y-8 animate-in fade-in zoom-in duration-500">
                        <div className="space-y-4">
                            <h1 className="text-6xl font-black bg-gradient-to-br from-white to-zinc-500 bg-clip-text text-transparent tracking-tighter">
                                LOCALTALK
                            </h1>
                            <p className="text-zinc-500 text-lg font-medium tracking-wide">Enter the conversation.</p>
                        </div>

                        <div className="bg-white/[0.03] border border-white/10 p-8 rounded-[40px] backdrop-blur-3xl space-y-6 shadow-2xl">
                            <input
                                type="text"
                                placeholder="Your Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-5 text-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-zinc-700"
                            />

                            <div className="flex gap-2 p-1 bg-black/40 rounded-2xl border border-white/5">
                                <button onClick={() => setLanguage('en-US')} className={`flex-1 py-4 rounded-xl transition-all font-bold ${language === 'en-US' ? 'bg-white text-black shadow-lg' : 'text-zinc-500'}`}>English</button>
                                <button onClick={() => setLanguage('ur-PK')} className={`flex-1 py-4 rounded-xl transition-all font-bold ${language === 'ur-PK' ? 'bg-white text-black shadow-lg' : 'text-zinc-500'}`}>اردو</button>
                            </div>

                            <button
                                onClick={handleStart}
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-5 rounded-2xl font-black text-xl tracking-widest transition-all hover:scale-[1.01] active:scale-95"
                            >
                                START TALKING
                            </button>
                            {error && <p className="text-red-400 text-sm font-medium">{error}</p>}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                        <div className="flex flex-col items-center gap-16">
                            {/* Siri-style Visualizer Circles */}
                            <div className="relative h-64 w-64 flex items-center justify-center">
                                {/* Dynamic Layers */}
                                <div
                                    className="absolute inset-0 rounded-full bg-blue-500/10 blur-xl transition-all duration-75"
                                    style={{ transform: `scale(${1 + audioLevel / 100})` }}
                                />
                                <div
                                    className="absolute inset-8 rounded-full bg-blue-400/20 blur-md transition-all duration-75"
                                    style={{ transform: `scale(${1 + audioLevel / 80})` }}
                                />
                                <div
                                    className="absolute inset-16 rounded-full bg-white/10 transition-all duration-75"
                                    style={{ transform: `scale(${1 + audioLevel / 60})` }}
                                />

                                {/* Central Core */}
                                <div className={`relative h-24 w-24 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${status === 'listening' ? 'bg-blue-600' :
                                    status === 'speaking' ? 'bg-purple-600' : 'bg-zinc-800'
                                    }`}>
                                    <div className="flex gap-1.5 h-8 items-center">
                                        {[1, 2, 3, 4, 5].map((i) => (
                                            <div
                                                key={i}
                                                className="w-1 bg-white/90 rounded-full transition-all duration-75"
                                                style={{
                                                    height: status === 'idle' ? '4px' : `${Math.max(4, (audioLevel / 2) * (1 - Math.abs(i - 3) * 0.2))}px`
                                                }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-6 px-4">
                                <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-black opacity-50">
                                    {status === 'listening' ? 'SYSTEM IS LISTENING' : status === 'thinking' ? 'PROCESSING RESPONSE' : status === 'speaking' ? 'AGI RESPONDING' : 'IDLE'}
                                </p>
                                <div className="min-h-[80px] max-w-lg mx-auto">
                                    <h2 className={`text-2xl font-medium leading-relaxed transition-all duration-700 ${status === 'listening' ? 'text-blue-400' : 'text-white'}`}>
                                        {status === 'listening' ? (transcript || "I'm listening...") : response}
                                    </h2>
                                </div>
                            </div>

                            <button
                                onClick={handleStop}
                                className="px-12 py-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-white/5 rounded-full font-bold tracking-widest text-[10px] transition-all hover:scale-105 active:scale-95"
                            >
                                TERMINATE SESSION
                            </button>
                        </div>
                    </div>
                )}
            </div>
            <style jsx global>{`
                @keyframes wave {
                    0%, 100% { height: 10px; }
                    50% { height: 35px; }
                }
                .animate-wave {
                    animation: wave 1s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
}
