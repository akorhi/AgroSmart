import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Header } from "@/components/layout/AppHeader";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { SectionHeader } from "@/components/shared/PageSectionHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  MessageSquare, 
  Send, 
  Bot, 
  User,
  Lightbulb,
  Leaf,
  Bug,
  Droplets,
  Sparkles,
  Zap,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Languages
} from "lucide-react";
import { useAnalytics, usePageTracking } from "@/hooks/useAnalytics";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useTextToSpeech } from "@/hooks/useTextToSpeech";
import { useToast } from "@/hooks/use-toast";
import { buildApiUrl } from "@/lib/api";
import { useAppLanguage } from "@/contexts/AppLanguageContext";

const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', name: 'English (India)', flag: '🇮🇳' },
  { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
  { code: 'hi-IN', name: 'Hindi', flag: '🇮🇳' },
  { code: 'te-IN', name: 'Telugu', flag: '🇮🇳' },
  { code: 'ta-IN', name: 'Tamil', flag: '🇮🇳' },
  { code: 'kn-IN', name: 'Kannada', flag: '🇮🇳' },
  { code: 'mr-IN', name: 'Marathi', flag: '🇮🇳' },
  { code: 'bn-IN', name: 'Bengali', flag: '🇮🇳' },
  { code: 'gu-IN', name: 'Gujarati', flag: '🇮🇳' },
  { code: 'pa-IN', name: 'Punjabi', flag: '🇮🇳' },
];

interface Message {
  id: string;
  type: 'user' | 'bot';
  content: string;
  timestamp: Date;
}

const AIChat = () => {
  usePageTracking();
  const { trackQuery, incrementQueryCount } = useAnalytics();
  const { toast } = useToast();
  const { language } = useAppLanguage();
  const appToSpeechLang: Record<string, string> = {
    en: "en-IN",
    hi: "hi-IN",
    te: "te-IN",
    ta: "ta-IN",
    kn: "kn-IN",
    mr: "mr-IN",
    bn: "bn-IN",
    gu: "gu-IN",
    pa: "pa-IN",
  };
  const [selectedLanguage, setSelectedLanguage] = useState(appToSpeechLang[language] || 'en-IN');
  const { 
    isListening, 
    transcript, 
    isSupported, 
    startListening, 
    stopListening, 
    resetTranscript,
    setLanguage: setSpeechLanguage
  } = useSpeechRecognition();
  const { 
    isSpeaking, 
    isSupported: ttsSupported, 
    voices,
    speak, 
    stop: stopSpeaking 
  } = useTextToSpeech();
  const [currentSpeakingId, setCurrentSpeakingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'bot',
      content: 'Hello! I\'m your AI Agricultural Assistant. I can help you in multiple languages - just type in your preferred language! I can assist with crop diseases, pest control, farming techniques, weather advice, and much more. What would you like to know?\n\nनमस्ते! मैं आपका कृषि सहायक हूं। मैं कई भाषाओं में मदद कर सकता हूं!\n\nవందనములు! నేను మీ వ్యవసాయ సహాయకుడిని. నేను అనేక భాషలలో సహాయం చేయగలను!',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Update input when transcript changes
  useEffect(() => {
    if (transcript) {
      setInputMessage(transcript);
    }
  }, [transcript]);

  useEffect(() => {
    const mapped = appToSpeechLang[language] || "en-IN";
    setSelectedLanguage(mapped);
    setSpeechLanguage(mapped);
  }, [language]);

  const quickQuestions = [
    {
      icon: Bug,
      text: "How to identify pest attacks?",
      category: "Pest Control"
    },
    {
      icon: Droplets,
      text: "Best irrigation practices",
      category: "Water Management"
    },
    {
      icon: Leaf,
      text: "Organic farming methods",
      category: "Sustainable Farming"
    },
    {
      icon: Lightbulb,
      text: "Crop rotation benefits",
      category: "Best Practices"
    }
  ];

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    // Track the query
    await trackQuery();
    await incrementQueryCount();

    try {
      const response = await fetch(buildApiUrl('/ai-chat'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.type === 'user' ? 'user' : 'assistant',
            content: m.content
          }))
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Failed to get AI response');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let streamDone = false;
      let assistantContent = '';

      // Add empty assistant message that we'll update
      const assistantId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, {
        id: assistantId,
        type: 'bot',
        content: '',
        timestamp: new Date()
      }]);

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantContent += content;
              setMessages(prev => prev.map(m => 
                m.id === assistantId 
                  ? { ...m, content: assistantContent }
                  : m
              ));
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      setIsLoading(false);
    } catch (error) {
      console.error('Error sending message:', error);
      setIsLoading(false);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: `Backend AI is currently unavailable. Please start backend with \`npm run dev:full\` and try again.`,
        timestamp: new Date()
      }]);
    }
  };

  const handleQuickQuestion = (question: string) => {
    setInputMessage(question);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleVoiceInput = () => {
    if (!isSupported) {
      toast({
        title: "Not Supported",
        description: "Voice input is not supported in your browser. Try Chrome or Edge.",
        variant: "destructive",
      });
      return;
    }

    if (isListening) {
      stopListening();
      toast({
        title: "Stopped Listening",
        description: "Voice input stopped. Your message is ready to send.",
      });
    } else {
      resetTranscript();
      startListening();
      toast({
        title: "Listening...",
        description: "Speak now. Click the mic again to stop.",
      });
    }
  };

  const handleTextToSpeech = (messageId: string, content: string) => {
    if (!ttsSupported) {
      toast({
        title: "Not Supported",
        description: "Text-to-speech is not supported in your browser.",
        variant: "destructive",
      });
      return;
    }

    if (isSpeaking && currentSpeakingId === messageId) {
      stopSpeaking();
      setCurrentSpeakingId(null);
    } else {
      // Clean markdown from content for better speech
      const cleanText = content
        .replace(/#{1,6}\s/g, '')
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/`{1,3}/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\n+/g, '. ');
      
      // Find a voice matching the selected language
      const matchingVoice = voices.find(v => v.lang.startsWith(selectedLanguage.split('-')[0]));
      
      setCurrentSpeakingId(messageId);
      speak(cleanText, { voice: matchingVoice });
      toast({
        title: "Reading aloud",
        description: "Click the speaker again to stop.",
      });
    }
  };

  const handleLanguageChange = (langCode: string) => {
    setSelectedLanguage(langCode);
    setSpeechLanguage(langCode);
    const langName = SUPPORTED_LANGUAGES.find(l => l.code === langCode)?.name || langCode;
    toast({
      title: "Language Changed",
      description: `Voice input/output set to ${langName}`,
    });
  };

  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="app-page">
      <Header />
      
      <div className="app-main">
        <div className="max-w-4xl mx-auto">
          <SectionHeader
            icon={MessageSquare}
            badge="AI Assistant"
            title="AI Chat Assistant"
            description="Get practical guidance on farming, crops, pests, and field decisions."
            className="animate-fade-in-up"
          />

          {/* Language Selector */}
          <div className="mb-6 flex items-center justify-center gap-3 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-2 bg-muted/50 rounded-xl border border-border">
              <Languages className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium text-foreground">Voice Language:</span>
              <Select value={selectedLanguage} onValueChange={handleLanguageChange}>
                <SelectTrigger className="w-[170px] h-9 border-0 bg-background shadow-sm">
                  <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent className="bg-popover border border-border shadow-lg">
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code} className="cursor-pointer">
                      <span className="flex items-center gap-2">
                        <span>{lang.flag}</span>
                        <span>{lang.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Quick Questions */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-5 h-5 text-accent" />
              <h3 className="text-lg font-semibold text-foreground">Quick Questions</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quickQuestions.map((question, index) => {
                const IconComponent = question.icon;
                const colors = [
                  "from-primary/20 to-primary/5 hover:from-primary/25 hover:to-primary/10 border-primary/20",
                  "from-primary/20 to-primary/5 hover:from-primary/25 hover:to-primary/10 border-primary/20",
                  "from-primary/20 to-primary/5 hover:from-primary/25 hover:to-primary/10 border-primary/20",
                  "from-primary/20 to-primary/5 hover:from-primary/25 hover:to-primary/10 border-primary/20",
                ];
                const iconColors = ["text-primary", "text-primary", "text-primary", "text-primary"];
                return (
                  <Card 
                    key={index}
                    className={`p-4 cursor-pointer bg-gradient-to-br ${colors[index]} border transition-all duration-300 hover:scale-[1.02] hover:shadow-lg animate-fade-in-up`}
                    style={{ animationDelay: `${index * 100}ms` }}
                    onClick={() => handleQuickQuestion(question.text)}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl bg-background/80 flex items-center justify-center shadow-sm`}>
                        <IconComponent className={`w-5 h-5 ${iconColors[index]}`} />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{question.text}</p>
                        <p className="text-xs text-muted-foreground">{question.category}</p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <Card className="mb-6 border border-primary/20 bg-primary/5">
            <div className="p-4 text-sm text-foreground">
              <p className="font-semibold mb-1">How to get better answers</p>
              <p className="text-muted-foreground">
                Include crop name, crop age, location, recent weather, and visible symptoms. This gives more accurate and actionable guidance.
              </p>
            </div>
          </Card>

          {/* Chat Interface */}
          <Card className="h-[68vh] min-h-[500px] md:h-[600px] flex flex-col shadow-xl border-2 border-border/50 overflow-hidden backdrop-blur-sm bg-card/95">
            {/* Messages */}
            <ScrollArea className="flex-1 p-3 sm:p-6">
              <div className="space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {message.type === 'bot' && (
                      <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                        <Bot className="w-5 h-5 text-primary-foreground" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] p-3 sm:p-4 rounded-2xl shadow-sm ${
                        message.type === 'user'
                          ? 'bg-gradient-to-br from-primary to-primary/90 text-primary-foreground rounded-br-md'
                          : 'bg-muted text-foreground rounded-bl-md border border-border'
                      }`}
                    >
                      <div className={`text-sm leading-relaxed prose prose-sm max-w-none ${
                        message.type === 'user' 
                          ? 'prose-invert prose-headings:text-primary-foreground prose-p:text-primary-foreground prose-strong:text-primary-foreground prose-ul:text-primary-foreground prose-ol:text-primary-foreground prose-li:text-primary-foreground' 
                          : 'prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-ul:text-foreground prose-ol:text-foreground prose-li:text-foreground'
                      }`}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <p className={`text-xs ${
                          message.type === 'user' ? 'text-primary-foreground/70' : 'text-muted-foreground'
                        }`}>
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        {message.type === 'bot' && message.content && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleTextToSpeech(message.id, message.content)}
                            className={`h-7 w-7 p-0 rounded-full transition-all ${
                              isSpeaking && currentSpeakingId === message.id 
                                ? 'bg-primary/20 text-primary animate-pulse' 
                                : 'text-muted-foreground hover:text-primary hover:bg-primary/10'
                            }`}
                            title={isSpeaking && currentSpeakingId === message.id ? "Stop reading" : "Read aloud"}
                          >
                            {isSpeaking && currentSpeakingId === message.id ? (
                              <VolumeX className="w-4 h-4" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                    {message.type === 'user' && (
                      <div className="w-10 h-10 bg-gradient-to-br from-accent to-accent/80 rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                        <User className="w-5 h-5 text-accent-foreground" />
                      </div>
                    )}
                  </div>
                ))}
                
                {isLoading && (
                  <div className="flex gap-3 justify-start">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center shadow-md">
                      <Bot className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <div className="bg-muted border border-border p-4 rounded-2xl rounded-bl-md shadow-sm">
                      <div className="flex gap-1.5">
                        <div className="w-2.5 h-2.5 bg-primary/60 rounded-full animate-bounce"></div>
                        <div className="w-2.5 h-2.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }}></div>
                        <div className="w-2.5 h-2.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Input */}
            <div className="border-t border-border p-4 bg-background/50 backdrop-blur-sm">
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant={isListening ? "destructive" : "outline"}
                  size="icon"
                  onClick={handleVoiceInput}
                  disabled={isLoading}
                  className={`h-12 w-12 rounded-xl flex-shrink-0 transition-all ${
                    isListening ? 'animate-pulse shadow-lg' : ''
                  }`}
                  title={isListening ? "Stop listening" : "Start voice input"}
                >
                  {isListening ? (
                    <MicOff className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </Button>
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={isListening ? "Listening... speak now" : "Ask me anything about agriculture..."}
                  className={`flex-1 h-12 text-base rounded-xl border-2 transition-colors ${
                    isListening ? 'border-destructive bg-destructive/5' : 'focus:border-primary'
                  }`}
                  disabled={isLoading}
                />
                <Button 
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || isLoading}
                  className="h-12 px-4 sm:px-6 rounded-xl gap-2 shadow-md hover:shadow-lg transition-all"
                >
                  <Send className="w-5 h-5" />
                  <span className="hidden sm:inline">Send</span>
                </Button>
              </div>
              {isListening && (
                <p className="text-xs text-destructive mt-2 flex items-center gap-1 animate-pulse">
                  <span className="w-2 h-2 bg-destructive rounded-full"></span>
                  Recording... Click mic to stop
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
      
      <MobileNav />
    </div>
  );
};

export default AIChat;
