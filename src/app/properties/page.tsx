'use client';

import { useState, useRef, useEffect } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";
import hark from 'hark';

type Language = 'en-US' | 'ur-PK';

export default function PropertiesChat() {
    // 1. State
    const [name, setName] = useState('');
    const [location, setLocation] = useState('');
    const [isStarted, setIsStarted] = useState(false);
    const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
    const [language, setLanguage] = useState<Language>('ur-PK');
    const [transcript, setTranscript] = useState('');
    const [response, setResponse] = useState('');
    const [error, setError] = useState('');
    const [conversationStage, setConversationStage] = useState<'introduction' | 'menu_pitch' | 'pickup_delivery' | 'address_number' | 'finished'>('introduction');
    const [audioLevel, setAudioLevel] = useState(0);
    const [hasMounted, setHasMounted] = useState(false);

    // Constant Persona: Sarah
    const persona = "Sarah";

    // 2. Refs
    const transcriptRef = useRef('');
    const talkDebounceRef = useRef<NodeJS.Timeout | null>(null);
    const recognitionRef = useRef<any>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const harkRef = useRef<any>(null);
    const stateRef = useRef({ name, location, conversationStage, status, isStarted, language });

    useEffect(() => {
        stateRef.current = { name, location, conversationStage, status, isStarted, language };
    }, [name, location, conversationStage, status, isStarted, language]);

    useEffect(() => {
        setHasMounted(true);
    }, []);

    // 3. Speech Recognition Setup (Bilingual Optimized)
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
                        console.log('FINAL SPEECH:', finalTranscript);
                        setTranscript(finalTranscript);
                        transcriptRef.current = finalTranscript;
                        
                        const { status: curStat } = stateRef.current;
                        if (curStat === 'listening' && finalTranscript.trim()) {
                             if (talkDebounceRef.current) clearTimeout(talkDebounceRef.current);
                             console.log('INSTANT SEND:', finalTranscript);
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
                const { isStarted: started, status: stat } = stateRef.current;
                if (started && (stat === 'listening' || stat === 'idle')) {
                   try { recognitionRef.current.start(); } catch(e) {}
                }
            };
        }
    }, [language, audioLevel]);

    const startListening = () => {
        if (recognitionRef.current) {
            try {
                recognitionRef.current.lang = stateRef.current.language;
                recognitionRef.current.start();
                setStatus('listening');
            } catch (e) {}
        }
    };

    const stopListening = () => {
        if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch(e) {}
        }
    };

    // 4. Advanced Audio Filter Pipeline (Noise Cancellation + Gain Boost)
    const startAudioAnalysis = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    channelCount: 1
                } 
            });
            streamRef.current = stream;
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            
            const filter = audioContextRef.current.createBiquadFilter();
            filter.type = "highpass";
            filter.frequency.value = 180; // Harder cut of background rumble

            // Gain Node to boost low voices
            const gainNode = audioContextRef.current.createGain();
            gainNode.gain.value = 1.5; // 50% Volume boost for whispers

            analyserRef.current = audioContextRef.current.createAnalyser();
            const source = audioContextRef.current.createMediaStreamSource(stream);
            
            source.connect(gainNode);
            gainNode.connect(filter);
            filter.connect(analyserRef.current);
            
            analyserRef.current.fftSize = 256;
            const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
            
            // HARK VAD (Real-time human voice detection)
            const speechEvents = hark(stream, {
                interval: 100, // slower checking for slow talkers
                threshold: -55, // more forgiving threshold
            });

            speechEvents.on('speaking', () => {
                console.log('HARK: Speaking...');
                if (talkDebounceRef.current) clearTimeout(talkDebounceRef.current);
            });

            speechEvents.on('stopped_speaking', () => {
                console.log('HARK: Paused speaking...');
                // Give the user 800ms to breathe or think before cutting them off
                if (talkDebounceRef.current) clearTimeout(talkDebounceRef.current);
                talkDebounceRef.current = setTimeout(() => {
                    const currentText = transcriptRef.current;
                    const { status: curStat } = stateRef.current;
                    
                    if (currentText.trim() && curStat === 'listening') {
                        console.log('HARK: Confirmed Stop. Sending to AI:', currentText);
                        // Also trigger immediately on final if it's very short
                        handleVoiceInput(currentText);
                        setTranscript('');
                        transcriptRef.current = '';
                    }
                }, 800); 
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
        }
    };

    // 5. AI Logic (Server Redirected)
    const handleVoiceInput = async (userInput: string) => {
        if (!userInput.trim() || stateRef.current.status === 'thinking') return;
        const { name: curName, location: curLoc, conversationStage: curStage } = stateRef.current;
        setStatus('thinking');
        
        try {
            const resp = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userInput, persona, curStage, curName, curLoc, language })
            });

            const { botText } = await resp.json();
            
            const nMatch = botText.match(/\[NAME:\s*(.*?)\]/i);
            if (nMatch) setName(nMatch[1]);
            
            const lMatch = botText.match(/\[LOCATION:\s*(.*?)\]/i);
            if (lMatch) setLocation(lMatch[1]);

            if (botText.includes('[STAGE_COMPLETED]')) {
                handleStageTransition(curStage);
            }
            
            const cleanedResponse = botText.replace(/\[.*?\]/g, '').trim();
            setResponse(cleanedResponse);
            speak(cleanedResponse);
        } catch (err: any) {
            setStatus('idle');
            setResponse("Please say that again?");
        }
    };

    const handleStageTransition = (stage: string) => {
        if (stage === 'introduction') setConversationStage('menu_pitch');
        else if (stage === 'menu_pitch') setConversationStage('pickup_delivery');
        else if (stage === 'pickup_delivery') setConversationStage('address_number');
        else if (stage === 'address_number') setConversationStage('finished');
    };

    const speak = (text: string) => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'ur-PK'; // FORCE URDU
            const voices = window.speechSynthesis.getVoices();
            
            // Hardened Pakistani/Urdu Female Selection
            const preferredVoice = voices.find(v => 
                (v.lang.startsWith('ur') || v.lang.startsWith('hi')) && 
                (v.name.includes('Female') || v.name.includes('Uzma') || v.name.includes('Google') || v.name.includes('Aria'))
            ) || voices.find(v => v.lang.startsWith('ur')) || voices[0];
            
            if (preferredVoice) utterance.voice = preferredVoice;
            utterance.pitch = 1.35; // Bright, hospitable tone
            utterance.rate = 1.0; 
            
            utterance.onstart = () => { setStatus('speaking'); stopListening(); };
            utterance.onend = () => { startListening(); };
            window.speechSynthesis.speak(utterance);
        }
    };

    const handleStart = async () => {
        try {
            await navigator.mediaDevices.getUserMedia({ audio: true });
            setIsStarted(true);
            await startAudioAnalysis();
            const welcome = `Assalam-o-Alaikum! Main Sarah hoon Shikarpuri Sweets se. Hamari riwayati dunya main khush aamdeed. Kya main aap ka acha naam jaan sakti hoon?`;
            setResponse(welcome);
            speak(welcome);
        } catch (e) { setError('Microphone access required.'); }
    };

    if (!hasMounted) return null;

    return (
        <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden" suppressHydrationWarning>
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#201b10_0%,#050505_100%)] pointer-events-none" />
            <div className="max-w-xl w-full z-10 space-y-10 text-center">
                <h1 className="text-5xl font-black bg-gradient-to-tr from-[#FFD700] via-[#FDB931] to-[#FFD700] bg-clip-text text-transparent tracking-tighter uppercase drop-shadow-[0_0_20px_rgba(253,185,49,0.2)]">SHIKARPURI SWEETS</h1>
                
                {!isStarted ? (
                    <div className="bg-white/[0.02] border border-white/10 p-8 sm:p-12 rounded-[40px] backdrop-blur-3xl space-y-8 animate-in fade-in zoom-in duration-500">
                        <div className="space-y-3">
                             <p className="text-amber-500 text-sm sm:text-lg italic tracking-wide">"The Legacy of Traditional Pakistani Taste"</p>
                             <div className="flex flex-wrap justify-center gap-2 text-zinc-500 text-[10px] items-center text-center">
                                 <span>PHASE 8</span> <div className="w-1 h-1 bg-zinc-700 rounded-full" />
                                 <span>PWD</span> <div className="w-1 h-1 bg-zinc-700 rounded-full" />
                                 <span>G-10 ISLAMABAD</span>
                             </div>
                        </div>
                        <button onClick={handleStart} className="w-full bg-[#FDB931] text-black py-5 sm:py-6 rounded-2xl font-black text-xl sm:text-2xl hover:bg-[#FFD700] transition-all shadow-[0_0_50px_rgba(253,185,49,0.2)] group">
                           TALK TO SARAH
                        </button>
                    </div>
                ) : (
                    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                        <div className="relative h-64 w-64 mx-auto flex items-center justify-center">
                             <div className="absolute inset-0 rounded-full bg-[#FDB931]/10 blur-2xl transition-all duration-75" style={{ transform: `scale(${1 + audioLevel / 80})` }} />
                             <div className={`relative h-32 w-32 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 ${status === 'listening' ? 'bg-[#FDB931] ring-4 ring-amber-400/30' : status === 'speaking' ? 'bg-amber-700' : 'bg-zinc-800'}`}>
                                 <div className="flex gap-2">
                                     {[1, 2, 3].map(i => <div key={i} className={`w-1.5 bg-white/90 rounded-full transition-all ${status === 'listening' ? 'animate-pulse' : ''}`} style={{ height: status === 'idle' ? '6px' : `${10 + audioLevel/2}px` }} />)}
                                 </div>
                             </div>
                        </div>
                        <div className="space-y-6">
                            <p className="text-amber-500/50 text-[10px] tracking-widest font-black uppercase">{status}...</p>
                            <h2 className="text-xl sm:text-2xl font-medium leading-relaxed min-h-[140px] px-4">
                                {status === 'listening' ? (transcript || "I'm listening...") : response}
                            </h2>
                        </div>
                        <button onClick={() => window.location.reload()} className="px-10 py-4 border border-white/5 bg-zinc-900/50 text-zinc-500 rounded-full text-[10px] font-black tracking-widest hover:text-white transition-colors uppercase">Restart Session</button>
                    </div>
                )}
            </div>
        </div>
    );
}
