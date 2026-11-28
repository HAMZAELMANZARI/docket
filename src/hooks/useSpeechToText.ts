import { useCallback, useEffect, useRef, useState } from 'react';
import { formatVoiceRecognitionError } from '../utils/taskLogic';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstanceLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface UseSpeechToTextOptions {
  lang?: string;
  onTranscript: (transcript: string, isFinal: boolean) => void;
}

export function useSpeechToText({ lang = 'en-US', onTranscript }: UseSpeechToTextOptions) {
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState<boolean>(
    () => getSpeechRecognitionConstructor() !== null,
  );

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const manualStopRef = useRef(false);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    setIsSupported(getSpeechRecognitionConstructor() !== null);
    return () => {
      manualStopRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore teardown errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    const instance = recognitionRef.current;
    if (instance) {
      try {
        instance.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    setIsSupported(RecognitionCtor !== null);
    if (!RecognitionCtor) {
      setVoiceError('Voice recognition is not supported in this browser.');
      setIsListening(false);
      return false;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore stale instance abort errors
      }
      recognitionRef.current = null;
    }

    setVoiceError(null);
    manualStopRef.current = false;

    try {
      const recognition = new RecognitionCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceError(null);
      };

      recognition.onresult = (event) => {
        let combinedTranscript = '';
        let allFinal = true;

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const alternative = result?.[0];
          if (alternative?.transcript) {
            combinedTranscript += alternative.transcript;
          }
          if (!result?.isFinal) {
            allFinal = false;
          }
        }

        if (combinedTranscript.trim()) {
          onTranscriptRef.current(combinedTranscript, allFinal);
        }
      };

      recognition.onerror = (event) => {
        if (manualStopRef.current && event.error === 'aborted') {
          setIsListening(false);
          return;
        }
        const message = formatVoiceRecognitionError(event.error);
        if (message) {
          setVoiceError(message);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
      return true;
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceError('Unable to start microphone recording.');
      return false;
    }
  }, [lang]);

  const toggleListening = useCallback((): boolean => {
    if (isListening) {
      stopListening();
      return false;
    }
    return startListening();
  }, [isListening, startListening, stopListening]);

  const clearVoiceError = useCallback(() => {
    setVoiceError(null);
  }, []);

  return {
    isSupported,
    isListening,
    voiceError,
    startListening,
    stopListening,
    toggleListening,
    clearVoiceError,
  };
}
