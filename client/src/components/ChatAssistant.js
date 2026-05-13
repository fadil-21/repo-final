import React, { useEffect, useMemo, useRef, useState } from 'react';
import API from '../utils/api';
import Icon from './Icon';

const starters = [
  'How do I book an appointment?',
  'Show hospital information',
  'Find top-rated doctors',
  'What can the admin manage?'
];

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello, I am your care assistant. I can help with doctor search, hospital details, booking steps, and website navigation.'
    }
  ]);
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [language, setLanguage] = useState('en-IN');
  const bodyRef = useRef(null);
  const recognitionRef = useRef(null);

  const languageOptions = useMemo(() => ([
    { value: 'en-IN', label: 'English' },
    { value: 'hi-IN', label: 'Hindi' },
    { value: 'ta-IN', label: 'Tamil' }
  ]), []);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  const speak = (text) => {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.rate = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (messageText) => {
    const trimmed = messageText.trim();
    if (!trimmed) return;

    setMessages((current) => [...current, { id: `user-${Date.now()}`, role: 'user', text: trimmed }]);
    setInput('');
    setTyping(true);

    try {
      const { data } = await API.post('/assistant/chat', { message: trimmed });
      const reply = data.reply || 'I could not find a useful answer right now.';
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: reply,
          suggestions: data.suggestions || []
        }
      ]);
      speak(reply);
    } catch (err) {
      setMessages((current) => [
        ...current,
        {
          id: `assistant-error-${Date.now()}`,
          role: 'assistant',
          text: err.response?.data?.message || 'The assistant is unavailable right now. Please try again.'
        }
      ]);
    } finally {
      setTyping(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!SpeechRecognition) {
      setMessages((current) => [
        ...current,
        {
          id: `assistant-speech-${Date.now()}`,
          role: 'assistant',
          text: 'Voice input is not supported in this browser. You can still type your question in the chat box.'
        }
      ]);
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setInput(transcript);
      sendMessage(transcript);
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <div className={`chat-shell ${open ? 'open' : ''}`}>
      <button className="chat-toggle" onClick={() => setOpen((current) => !current)} aria-label="Open care assistant">
        <Icon name={open ? 'x' : 'message'} size={22} />
      </button>

      {open && (
        <div className="chat-panel card">
          <div className="chat-header">
            <div>
              <h3>AI Care Assistant</h3>
              <p>Booking guidance, hospital help, and healthcare FAQs</p>
            </div>
            <select className="chat-language" value={language} onChange={(event) => setLanguage(event.target.value)}>
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="chat-body" ref={bodyRef}>
            {messages.map((message) => (
              <div key={message.id} className={`chat-bubble ${message.role}`}>
                <p>{message.text}</p>
                {message.suggestions?.length > 0 && (
                  <div className="chat-suggestions">
                    {message.suggestions.map((suggestion) => (
                      <button key={suggestion} type="button" className="chat-chip" onClick={() => sendMessage(suggestion)}>
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {typing && (
              <div className="chat-bubble assistant">
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
          </div>

          <div className="chat-starters">
            {starters.map((starter) => (
              <button key={starter} type="button" className="chat-chip" onClick={() => sendMessage(starter)}>
                {starter}
              </button>
            ))}
          </div>

          <form className="chat-input-row" onSubmit={(event) => {
            event.preventDefault();
            sendMessage(input);
          }}>
            <input
              className="form-control"
              placeholder="Ask about bookings, doctors, hospitals, or navigation..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <button type="button" className={`btn btn-secondary btn-sm ${listening ? 'is-listening' : ''}`} onClick={toggleVoiceInput}>
              <Icon name="mic" size={18} />
            </button>
            <button type="submit" className="btn btn-primary btn-sm">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}
