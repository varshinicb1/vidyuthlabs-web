import React, { useEffect, useId, useState } from 'react';
import { motion } from 'motion/react';
import { GOOGLE_SCRIPT_URL } from '../../config';

/** The "Register interest" dialog. */
export function WaitlistModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');

    try {
      const finalUrl = `${GOOGLE_SCRIPT_URL}?name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}&phone=${encodeURIComponent(phone)}&message=${encodeURIComponent(message)}`;
      await fetch(finalUrl, { method: 'GET', mode: 'no-cors' });
      setStatus('success');
      setStatusMessage('Interest registered. We will write to you when a kit is ready.');
      setTimeout(() => { onClose(); setStatus('idle'); setName(''); setEmail(''); setPhone(''); setMessage(''); }, 3000);
    } catch (err) {
      setStatus('error');
      setStatusMessage('Connection error.');
    }
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 overflow-y-auto bg-black/60 backdrop-blur-md" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass glass-strong relative m-auto w-full max-w-md rounded-[2rem] p-7 sm:p-8"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="mb-2 text-3xl font-semibold tracking-tight">Register your interest</h2>
        <p className="mb-6 text-[0.9375rem] leading-relaxed text-muted">
          AnalyteX and its sensor kits are in development. No payment. We will write to you when a kit is ready.
        </p>

        {status === 'success' ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gold-400/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-gold-400/50">
               <span className="text-2xl font-semibold text-gold-400">✓</span>
            </div>
            <h3 className="mb-2 text-xl font-semibold">Thank you</h3>
            <p className="text-sm text-muted">{statusMessage}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <input 
              type="text" 
              placeholder="Your name" 
              value={name}
              onChange={e => setName(e.target.value)}
              required
              autoFocus
              autoComplete="name"
              aria-label="Your name"
              className="field"
            />
            <input 
              type="email" 
              placeholder="Your email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
              aria-label="Your email"
              className="field"
            />
            <input 
              type="tel" 
              placeholder="Mobile number" 
              value={phone}
              onChange={e => setPhone(e.target.value)}
              required
              autoComplete="tel"
              aria-label="Mobile number"
              className="field"
            />
            <textarea 
              placeholder="How can VidyuthLabs help you?" 
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={3}
              aria-label="Message"
              className="field resize-none"
            />
            {status === 'error' && <p className="text-red-400 text-sm mt-1">{statusMessage}</p>}
            <button 
              type="submit" 
              disabled={status === 'loading'}
              className="button button-gold mt-2 w-full disabled:opacity-50"
            >
              {status === 'loading' ? 'Sending…' : 'Register interest'}
            </button>
            <p className="text-xs leading-relaxed text-dim">
              We use these details only to record your interest and contact you about it. See our{' '}
              <a href="/privacy/" target="_blank" className="text-gray-300 underline underline-offset-2 hover:text-gold-400">Privacy Policy</a>.
            </p>
            <button 
              type="button"
              onClick={onClose}
              className="cursor-pointer py-2 text-sm text-muted transition-colors hover:text-white"
            >
              Cancel
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
