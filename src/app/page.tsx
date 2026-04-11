//app/page.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";
import Image from 'next/image';

type Language = 'en-US' | 'ur-PK';

export default function Home() {
    // Voice States
    const [name, setName] = useState('');
    const [isStarted, setIsStarted] = useState(false);
    const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
    const [language, setLanguage] = useState<Language>('en-US');
    const [transcript, setTranscript] = useState('');
    const [response, setResponse] = useState('');
    const [error, setError] = useState('');
    const [stage, setStage] = useState<'shop_welcome' | 'shop_quantity' | 'shop_anything_else' | 'shop_checkout' | 'finished'>('shop_welcome');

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
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close().catch(console.error);
            }
        };
    }, [language]);

    const startAudioAnalysis = async () => {
        try {
            // Ensure any previous context is closed
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                await audioContextRef.current.close();
            }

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

    const stopAudioAnalysis = async () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            try {
                await audioContextRef.current.close();
            } catch (e) {
                console.error('Error closing AudioContext:', e);
            }
        }
        setAudioLevel(0);
    };


    const handleVoiceInput = async (userInput: string) => {
        if (!userInput.trim()) return;

        setStatus('thinking');
        try {
            const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
            if (!apiKey) throw new Error('Gemini API Key missing in .env.local');
            
            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({ 
                model: "gemini-2.0-flash",
                systemInstruction: `You are the Talkly Product Agent for Shop 1. The user's name is ${name}.
                Current language preference: ${language === 'ur-PK' ? 'Urdu' : 'English'}.
                
                AVAILABLE PRODUCTS:
                - Smartphones ($699): 6.7" OLED, 5G, Triple-camera.
                - Laptops ($1200): 16GB RAM, 1TB SSD, 18h battery.
                - Headphones ($150): Noise-canceling, Spatial audio.
                - Tablets ($400): 11-inch with stylus support.
                - Smartwatches ($250): Health tracking, GPS, Waterproof.

                FLOW:
                1. 'shop_welcome': Greet ${name}. Ask what they need. Current stage: ${stage}.
                2. 'shop_quantity': Ask for quantity.
                3. 'shop_anything_else': Ask if they need details or are ready for checkout.
                4. 'shop_checkout': Ask for shipping address and phone number.

                BEHAVIOR:
                - Respond in ${language === 'ur-PK' ? 'Urdu' : 'English'}.
                - Keep responses short (max 2 sentences).
                - Acknowledge their input and move the conversation forward.`
            });

            const result = await model.generateContent(`User Input: "${userInput}". Current Stage: ${stage}.`);
            const botResponse = result.response.text();

            // Naive stage progression logic
            if (stage === 'shop_welcome' && (userInput.toLowerCase().includes('buy') || userInput.toLowerCase().includes('want') || userInput.toLowerCase().includes('le'))) {
                setStage('shop_quantity');
            } else if (stage === 'shop_quantity' && (/\d+/.test(userInput))) {
                setStage('shop_anything_else');
            } else if (stage === 'shop_anything_else' && (userInput.toLowerCase().includes('checkout') || userInput.toLowerCase().includes('no') || userInput.toLowerCase().includes('address'))) {
                setStage('shop_checkout');
            }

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
            
            // Voice selection logic for feminine tone
            const voices = window.speechSynthesis.getVoices();
            const preferredVoices = [
                'Samantha', 'Victoria', 'Karen', 'Moira', 'Tessa', // English Female
                'Google US English', 'Google UK English Female',
                'Zira', 'Siri', 'Google PK Urdu', 'Google Urdu' // Urdu/General names that are often female
            ];

            const selectedVoice = voices.find(voice => {
                const isMatch = voice.lang.startsWith(language.split('-')[0]);
                return isMatch && preferredVoices.some(pref => voice.name.includes(pref));
            });

            if (selectedVoice) {
                utterance.voice = selectedVoice;
            }

            // Set pitch and rate for a clearer, more feminine tone
            utterance.pitch = 1.1; 
            utterance.rate = 1.0;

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
            ? `Assalam-o-Alaikum ${name}, main Talkly Shop Agent hoon. Main aaj aapki kya madad kar sakta hoon?`
            : `Hello ${name}, I am your Talkly Shop Agent for Shop 1. What can I help you find today?`;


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
        <div className="min-h-screen bg-white text-[#202124] flex flex-col items-center p-6 font-sans antialiased">
            {/* Header / Logo */}
            <header className="w-full max-w-5xl flex flex-col items-center py-8">
                <div className="relative w-64 h-20 mb-6">
                    <Image 
                        src="/Mid-Aligned-Logo.png" 
                        alt="Talkly Logo" 
                        fill 
                        style={{ objectFit: 'contain' }}
                        priority
                    />
                </div>
            </header>

            <main className="flex-1 w-full max-w-3xl flex flex-col items-center justify-center -mt-12">
                {!isStarted ? (
                    <div className="w-full space-y-10 animate-in fade-in zoom-in duration-500">
                        <div className="text-center space-y-2">
                            <h1 className="text-4xl font-normal tracking-tight text-[#1a73e8]">
                                Talkly Voice
                            </h1>
                            <p className="text-gray-500 text-lg">Your intelligent conversational companion.</p>
                            <p className="text-[#1a73e8] text-sm font-medium pt-2">Build by Sarmad Gardezi</p>
                        </div>

                        <div className="bg-white border border-[#dadce0] p-10 rounded-2xl shadow-sm space-y-8 w-full">
                            <div className="space-y-4">
                                <label className="block text-sm font-medium text-gray-700 ml-1">What should we call you?</label>
                                <input
                                    type="text"
                                    placeholder="Enter your name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full bg-[#f8f9fa] border border-[#dadce0] rounded-xl px-5 py-4 text-lg focus:outline-none focus:border-[#1a73e8] focus:ring-1 focus:ring-[#1a73e8] transition-all placeholder:text-gray-400"
                                />
                            </div>

                            <div className="space-y-4">
                                <label className="block text-sm font-medium text-gray-700 ml-1">Select Language</label>
                                <div className="flex gap-4">
                                    <button 
                                        onClick={() => setLanguage('en-US')} 
                                        className={`flex-1 py-3 px-6 rounded-xl border transition-all font-bold ${language === 'en-US' ? 'bg-blue-50 border-blue-600 text-blue-600' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                                    >
                                        English
                                    </button>
                                    <button 
                                        onClick={() => setLanguage('ur-PK')} 
                                        className={`flex-1 py-3 px-6 rounded-xl border transition-all font-bold ${language === 'ur-PK' ? 'bg-blue-50 border-blue-600 text-blue-600' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                                    >
                                        اردو
                                    </button>
                                </div>
                            </div>

                            <button
                                onClick={handleStart}
                                className="w-full bg-[#1a73e8] hover:bg-[#1557b0] text-white py-4 rounded-xl font-bold text-lg shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
                            >
                                Start Session
                            </button>
                            {error && <p className="text-red-600 text-sm text-center font-medium bg-red-50 py-2 rounded-lg">{error}</p>}
                        </div>
                    </div>
                ) : (
                    <div className="w-full space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700 text-center">
                        <div className="flex flex-col items-center gap-12">
                            <div className="relative h-64 w-64 flex items-center justify-center bg-[#f8f9fa] rounded-full border border-[#dadce0]">
                                <div
                                    className="absolute inset-0 rounded-full bg-[#1a73e8]/5 transition-all duration-75"
                                    style={{ transform: `scale(${1 + audioLevel / 100})` }}
                                />
                                <div className={`relative h-28 w-28 rounded-full flex items-center justify-center shadow-inner transition-all duration-500 ${
                                    status === 'listening' ? 'bg-[#1a73e8]' :
                                    status === 'speaking' ? 'bg-[#34a853]' : 'bg-[#dadce0]'
                                }`}>
                                    <div className="flex gap-2 h-10 items-center">
                                        {[1, 2, 3, 4, 5].map((i) => (
                                            <div
                                                key={i}
                                                className="w-1.5 bg-white/90 rounded-full transition-all duration-75"
                                                style={{
                                                    height: status === 'idle' ? '6px' : `${Math.max(6, (audioLevel / 2) * (1 - Math.abs(i - 3) * 0.2))}px`
                                                }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-6 w-full max-w-2xl">
                                <span className={`inline-block px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase shadow-sm ${
                                    status === 'listening' ? 'bg-blue-100 text-blue-700' : 
                                    status === 'thinking' ? 'bg-amber-100 text-amber-700' : 
                                    status === 'speaking' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                                }`}>
                                    {status === 'listening' ? 'Listening...' : status === 'thinking' ? 'Thinking...' : status === 'speaking' ? 'Talking...' : 'Ready'}
                                </span>
                                <div className="min-h-[140px] bg-[#f8f9fa] border border-[#dadce0] rounded-3xl p-8 shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)]">
                                    <h2 className={`text-2xl font-normal leading-relaxed text-gray-800`}>
                                        {status === 'listening' ? (transcript || "Tell me something...") : response}
                                    </h2>
                                </div>
                            </div>

                            <button
                                onClick={handleStop}
                                className="px-10 py-3 bg-white hover:bg-red-50 text-gray-600 hover:text-red-700 border border-[#dadce0] hover:border-red-200 rounded-full font-bold transition-all active:scale-95 shadow-sm"
                            >
                                End Session
                            </button>
                        </div>
                    </div>
                )}
            </main>

            {/* Footer / Copyright */}
            <footer className="w-full max-w-5xl py-8 mt-auto border-t border-gray-100 flex flex-col items-center gap-2">
                <p className="text-[#1a73e8] font-bold text-sm">Build by Sarmad Gardezi</p>
                <p className="text-gray-400 text-[10px] tracking-widest font-bold uppercase">© 2026 Talkly AI - Powered by Gemini Flash</p>
                
                <div className="flex flex-wrap justify-center gap-5 text-xs font-bold text-gray-500 mt-4 px-4 py-2 bg-gray-50 rounded-full border border-gray-100">
                    <a href="https://sarmadgardezi.com" target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors">sarmadgardezi.com</a>
                    <span className="text-gray-200">|</span>
                    <a href="https://youtube.com/@sarmadgardezi" target="_blank" rel="noopener noreferrer" className="hover:text-red-600 transition-colors">YouTube</a>
                    <span className="text-gray-200">|</span>
                    <a href="https://x.com/sarmadgardezi" target="_blank" rel="noopener noreferrer" className="hover:text-black transition-colors">Twitter</a>
                    <span className="text-gray-200">|</span>
                    <a href="https://linkedin.com/in/sarmadgardezi" target="_blank" rel="noopener noreferrer" className="hover:text-blue-700 transition-colors">LinkedIn</a>
                    <span className="text-gray-200">|</span>
                    <a href="mailto:contribution@googleaiseekho.com" className="hover:text-green-600 transition-colors">Email</a>
                </div>
            </footer>
        </div>
    );
}


