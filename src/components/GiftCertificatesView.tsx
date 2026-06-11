import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Gift, Star, Send, Shield, Clock, RefreshCw, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { sendGiftRequestReceivedEmail } from '../lib/resend';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface GiftCertificatesViewProps {
  setCurrentTab: (tab: string) => void;
}

const CERTIFICATE_VALUES = [100, 200, 500, 1000, 2000];

export default function GiftCertificatesView({ setCurrentTab }: GiftCertificatesViewProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedValue, setSelectedValue] = useState<number | null>(null);
  const [selectedOccasion, setSelectedOccasion] = useState<string | null>(null);
  const [sendToMyself, setSendToMyself] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [charCount, setCharCount] = useState(0);
  const [formData, setFormData] = useState({
    buyerEmail: '',
    recipientName: '',
    recipientEmail: '',
    senderName: '',
    message: '',
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'message' && value.length > 200) return;
    if (name === 'message') setCharCount(value.length);
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSendToMyselfToggle = () => {
    setSendToMyself(prev => {
      if (!prev) {
        // When checking send to myself — fill recipient with buyer email
        setFormData(f => ({
          ...f,
          recipientName: '',
          recipientEmail: f.buyerEmail,
        }));
      } else {
        // When unchecking — clear recipient fields
        setFormData(f => ({
          ...f,
          recipientName: '',
          recipientEmail: '',
        }));
      }
      return !prev;
    });
  };

  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Certificate value is required
    if (!selectedValue) {
      newErrors.value = 'Please select a certificate value';
    }

    // Buyer email is required and must be valid
    if (!formData.buyerEmail.trim()) {
      newErrors.buyerEmail = 'Please enter your email address';
    } else if (!/\S+@\S+\.\S+/.test(formData.buyerEmail)) {
      newErrors.buyerEmail = 'Please enter a valid email address';
    }

    // Buyer name is required
    if (!formData.senderName.trim()) {
      newErrors.senderName = 'Please enter your name';
    }

    // If NOT sending to myself, recipient email is optional BUT if provided must be valid
    if (!sendToMyself && formData.recipientEmail.trim() && !/\S+@\S+\.\S+/.test(formData.recipientEmail)) {
      newErrors.recipientEmail = 'Please enter a valid recipient email';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleStep1Continue = () => {
    if (validateStep1()) setStep(2);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await sendGiftRequestReceivedEmail({
        buyerName: formData.senderName || 'Anonymous',
        buyerEmail: formData.buyerEmail,
        recipientName: sendToMyself ? 'Myself' : (formData.recipientName || 'Not specified'),
        value: selectedValue!,
      });
      
      // Save request to Firestore for admin to see
      try {
        await addDoc(collection(db, 'gift_requests'), {
          buyerEmail: formData.buyerEmail,
          buyerName: formData.senderName || '',
          recipientName: sendToMyself ? 'Myself' : (formData.recipientName || ''),
          recipientEmail: sendToMyself ? formData.buyerEmail : (formData.recipientEmail || ''),
          senderName: formData.senderName || '',
          message: formData.message || '',
          value: selectedValue,
          sendToMyself,
          processed: false,
          paymentConfirmed: false,
          occasion: selectedOccasion || '',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Error saving gift request to Firestore:', err);
        // Don't block submission if Firestore save fails
      }

      setIsSubmitted(true);
    } catch (error) {
      console.error('Gift certificate request error:', error);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setIsSubmitted(false);
    setSelectedValue(null);
    setSelectedOccasion(null);
    setSendToMyself(false);
    setCharCount(0);
    setErrors({});
    setFormData({ buyerEmail: '', recipientName: '', recipientEmail: '', senderName: '', message: '' });
  };

  return (
    <div className="bg-cream min-h-screen">

      {/* HERO */}
      <section className="relative py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-blush-light/40 to-cream pointer-events-none" />
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex justify-center">
            <div className="w-44 h-44 flex items-center justify-center">
              <img
                src="/src/assets/images/gift-certificate-hero.png"
                alt="The Brow Manor Gift Certificate"
                className="w-full h-full object-contain drop-shadow-xl"
                referrerPolicy="no-referrer"
              />
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="space-y-3">
            <p className="text-xs uppercase tracking-[0.3em] text-rose font-semibold font-sans">The Brow Manor</p>
            <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl font-light text-charcoal leading-tight">Gift Certificates</h1>
            <p className="font-serif text-xl sm:text-2xl italic text-rose font-light">Give the gift of timeless beauty</p>
          </motion.div>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }} className="text-sm sm:text-base text-charcoal-light leading-relaxed max-w-2xl mx-auto font-light font-sans">
            Treat someone you adore to a luxury brow experience at The Brow Manor. A gift so considered, so personal, it speaks before a single word is said.
          </motion.p>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-16 px-4 bg-sage-pale/30">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <p className="text-xs uppercase tracking-[0.3em] text-rose font-semibold font-sans">The Process</p>
            <h2 className="font-serif text-3xl font-light text-charcoal">How It Works</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              { icon: Send, step: '01', title: 'Submit Your Request', desc: 'Fill in the form above and submit your gift certificate request. Leticia will be notified immediately.' },
              { icon: Shield, step: '02', title: 'Confirm Payment', desc: 'Leticia will contact you within 24 hours with payment details via bank transfer or PayID.' },
              { icon: Gift, step: '03', title: 'Receive Your Certificate', desc: 'Once payment is confirmed, a beautifully presented certificate with a unique code is emailed to you.' },
            ].map((item) => (
              <div key={item.step} className="text-center space-y-3 p-6 bg-cream-light border border-rose/10 rounded-sm">
                <div className="w-12 h-12 rounded-full bg-blush-light flex items-center justify-center mx-auto">
                  <item.icon className="w-5 h-5 text-rose" />
                </div>
                <p className="text-xs text-rose font-semibold font-sans tracking-widest">{item.step}</p>
                <h3 className="font-serif text-lg font-light text-charcoal">{item.title}</h3>
                <p className="text-xs text-charcoal-light font-sans leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Step Progress Indicator */}
      {!isSubmitted && (
        <div className="max-w-3xl mx-auto px-4 pt-8">
          <div className="flex items-center gap-0">
            {[
              { num: 1, label: 'Gift Details' },
              { num: 2, label: 'Review & Request' },
            ].map((s, i) => (
              <React.Fragment key={s.num}>
                <div className="flex flex-col items-center gap-1.5 flex-1">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold font-sans transition-all ${
                    step > s.num
                      ? 'bg-rose text-cream'
                      : step === s.num
                      ? 'bg-sage text-cream'
                      : 'bg-cream-dark/20 text-charcoal-light'
                  }`}>
                    {step > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </div>
                  <span className={`text-[10px] uppercase tracking-wider font-sans text-center leading-tight ${
                    step === s.num ? 'text-sage font-semibold' : 'text-charcoal-light'
                  }`}>{s.label}</span>
                </div>
                {i < 1 && (
                  <div className={`h-px flex-1 mb-5 transition-all ${step > s.num ? 'bg-rose' : 'bg-cream-dark/30'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      <section className="py-12 px-4">
        <div className="max-w-2xl mx-auto">

          {/* SUCCESS STATE */}
          {isSubmitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-cream-light border border-rose/20 rounded-sm p-10 text-center space-y-5 shadow-md relative overflow-hidden"
            >
              {/* Confetti dots — purely decorative, CSS animated */}
              {[...Array(12)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-2 h-2 rounded-full pointer-events-none"
                  style={{
                    backgroundColor: ['#c9a96e', '#e8c4b8', '#a8b5a2', '#f2dede', '#d4a373'][i % 5],
                    left: `${8 + (i * 8) % 88}%`,
                    top: `${5 + (i * 13) % 40}%`,
                  }}
                  initial={{ opacity: 0, y: -20, scale: 0 }}
                  animate={{ opacity: [0, 1, 1, 0], y: [0, 30, 60, 90], scale: [0, 1, 1, 0.5] }}
                  transition={{ duration: 2.5, delay: i * 0.1, ease: 'easeOut' }}
                />
              ))}

              {/* Gift icon */}
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blush-light to-rose/20 flex items-center justify-center mx-auto shadow-sm">
                <Gift className="w-7 h-7 text-rose" />
              </div>

              {/* Headline */}
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-[0.25em] text-rose font-semibold font-sans">You did something wonderful</p>
                <h2 className="font-serif text-3xl font-light text-charcoal">Your Gift is on Its Way</h2>
              </div>

              {/* Body */}
              <p className="text-sm text-charcoal-light font-sans leading-relaxed max-w-md mx-auto">
                Leticia will be in touch within <strong className="text-charcoal">24 hours</strong> with payment details. Once confirmed, a beautifully presented certificate will be emailed — ready to gift, ready to treasure.
              </p>

              {/* Divider */}
              <div className="border-t border-rose/10 pt-4 space-y-3">
                {/* Social nudge */}
                <p className="text-xs text-charcoal-light font-sans">
                  Share the love —{' '}
                  <a
                    href="https://www.instagram.com/thebrowmanorr/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-rose underline underline-offset-2 hover:text-blush-dark transition-colors"
                  >
                    tag us @thebrowmanorr
                  </a>
                </p>

                {/* Reset link */}
                <button
                  onClick={handleReset}
                  className="text-xs text-charcoal-light hover:text-rose underline cursor-pointer font-sans transition-colors"
                >
                  Submit another request
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-cream-light border border-rose/20 rounded-sm shadow-md overflow-hidden">

              {/* ── STEP 1 — SELECT VALUE + GIFT DETAILS ── */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="p-8 sm:p-10 space-y-8"
                >

                  {/* Section heading */}
                  <div className="space-y-1">
                    <h2 className="font-serif text-2xl font-light text-charcoal">Build Your Gift</h2>
                    <p className="text-xs text-charcoal-light font-sans">Choose a value, personalise the message, and fill in the details below</p>
                  </div>

                  {/* ── CERTIFICATE VALUE ── */}
                  <div className="space-y-3">
                    <p className="text-xs uppercase tracking-widest text-charcoal-light font-semibold font-sans">
                      CERTIFICATE VALUE <span className="text-rose">*</span>
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {CERTIFICATE_VALUES.map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => { setSelectedValue(value); if (errors.value) setErrors(prev => ({ ...prev, value: '' })); }}
                          className={`py-3 px-2 rounded-xs border-2 text-center transition-all cursor-pointer ${
                            selectedValue === value
                              ? 'border-rose bg-rose/10 text-rose'
                              : 'border-cream-dark/40 bg-cream hover:border-rose/50 text-charcoal'
                          }`}
                        >
                          <p className="font-serif text-base font-light">A${value}</p>
                        </button>
                      ))}
                    </div>
                    {errors.value && <p className="text-xs text-red-500 font-sans">{errors.value}</p>}
                    <p className="text-[11px] text-charcoal-light/70 font-sans leading-relaxed">
                      Valid for 1 year · Non-refundable · Cannot be redeemed online · Transferable
                    </p>
                  </div>

                  <div className="border-t border-cream-dark/20" />

                  {/* ── OCCASION ── */}
                  <div className="space-y-2.5">
                    <p className="text-xs uppercase tracking-widest text-charcoal-light font-semibold font-sans">
                      OCCASION <span className="normal-case tracking-normal font-normal text-charcoal-light/60">(optional)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { emoji: '🎂', label: 'Birthday' },
                        { emoji: '💆', label: 'Self-Care' },
                        { emoji: '💕', label: 'Anniversary' },
                        { emoji: '🎄', label: 'Christmas' },
                        { emoji: '🌸', label: 'Just Because' },
                      ].map((o) => (
                        <button
                          key={o.label}
                          type="button"
                          onClick={() => setSelectedOccasion(prev => prev === o.label ? null : o.label)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-sans transition-all cursor-pointer ${
                            selectedOccasion === o.label
                              ? 'border-rose bg-rose/10 text-rose font-semibold'
                              : 'border-cream-dark/40 bg-cream text-charcoal-light hover:border-rose/40'
                          }`}
                        >
                          <span>{o.emoji}</span>
                          <span>{o.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-cream-dark/20" />

                  {/* ── TO (RECIPIENT) ── */}
                  <div className="space-y-3">
                    <p className="text-xs uppercase tracking-widest text-charcoal-light font-semibold font-sans">TO</p>

                    {/* Send to myself toggle — shown first so it collapses the fields below when checked */}
                    <div
                      className="inline-flex items-center gap-3 cursor-pointer group"
                      onClick={handleSendToMyselfToggle}
                    >
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                        sendToMyself ? 'bg-rose border-rose' : 'border-cream-dark/50 group-hover:border-rose/50'
                      }`}>
                        {sendToMyself && <Check className="w-3 h-3 text-cream" />}
                      </div>
                      <span className="text-sm text-charcoal font-sans">This gift is for me</span>
                    </div>

                    {/* Recipient fields — hidden when sending to myself */}
                    {!sendToMyself && (
                      <div className="space-y-3">
                        <input
                          type="text"
                          name="recipientName"
                          value={formData.recipientName}
                          onChange={handleInputChange}
                          placeholder="Recipient's name (optional)"
                          className="w-full px-4 py-3 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-none focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/40"
                        />
                        <input
                          type="email"
                          name="recipientEmail"
                          value={formData.recipientEmail}
                          onChange={handleInputChange}
                          placeholder="Recipient's email (optional — we'll send the certificate here)"
                          className={`w-full px-4 py-3 text-sm border rounded-xs bg-cream focus:outline-none focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/40 ${
                            errors.recipientEmail ? 'border-red-400' : 'border-cream-dark/40'
                          }`}
                        />
                        {errors.recipientEmail && <p className="text-xs text-red-500 font-sans">{errors.recipientEmail}</p>}
                      </div>
                    )}
                  </div>

                  <div className="border-t border-cream-dark/20" />

                  {/* ── FROM (SENDER) ── */}
                  <div className="space-y-3">
                    <p className="text-xs uppercase tracking-widest text-charcoal-light font-semibold font-sans">
                      FROM <span className="text-rose">*</span>
                    </p>
                    <input
                      type="text"
                      name="senderName"
                      value={formData.senderName}
                      onChange={handleInputChange}
                      placeholder="Your name"
                      className={`w-full px-4 py-3 text-sm border rounded-xs bg-cream focus:outline-none focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/40 ${
                        errors.senderName ? 'border-red-400' : 'border-cream-dark/40'
                      }`}
                    />
                    {errors.senderName && <p className="text-xs text-red-500 font-sans">{errors.senderName}</p>}

                    <input
                      type="email"
                      name="buyerEmail"
                      value={formData.buyerEmail}
                      onChange={handleInputChange}
                      placeholder="Your email — receipts and updates will be sent here"
                      className={`w-full px-4 py-3 text-sm border rounded-xs bg-cream focus:outline-none focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/40 ${
                        errors.buyerEmail ? 'border-red-400' : 'border-cream-dark/40'
                      }`}
                    />
                    {errors.buyerEmail && <p className="text-xs text-red-500 font-sans">{errors.buyerEmail}</p>}
                  </div>

                  <div className="border-t border-cream-dark/20" />

                  {/* ── MESSAGE ── */}
                  <div className="space-y-2">
                    <p className="text-xs uppercase tracking-widest text-charcoal-light font-semibold font-sans">
                      MESSAGE <span className="normal-case tracking-normal font-normal text-charcoal-light/60">(optional)</span>
                    </p>
                    <div className="relative">
                      <textarea
                        name="message"
                        value={formData.message}
                        onChange={handleInputChange}
                        placeholder="Write a personal note to include on the certificate…"
                        rows={4}
                        maxLength={200}
                        className="w-full px-4 py-3 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-none focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/40 resize-none"
                      />
                      <span className="absolute bottom-2 right-3 text-xs text-charcoal-light/50 font-sans">{charCount}/200</span>
                    </div>
                  </div>

                  {/* ── PAYMENT NOTE ── */}
                  <p className="text-xs text-charcoal-light font-sans leading-relaxed bg-blush-light/30 border border-rose/10 rounded-xs p-4">
                    <strong className="text-charcoal">How payment works:</strong> After submitting, Leticia will contact you within 24 hours with payment details via bank transfer or PayID. Your certificate is emailed once payment is confirmed.
                  </p>

                  {/* ── CONTINUE BUTTON ── */}
                  <button
                    type="button"
                    onClick={handleStep1Continue}
                    className="w-full py-4 bg-charcoal hover:bg-charcoal/90 text-cream text-xs uppercase tracking-widest font-semibold rounded-xs shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2 font-sans"
                  >
                    Review My Gift <ChevronRight className="w-4 h-4" />
                  </button>

                </motion.div>
              )}

              {/* ── STEP 2 — REVIEW & REQUEST ── */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="p-8 sm:p-10 space-y-6"
                >
                  <h2 className="font-serif text-2xl font-light text-charcoal">Review & Request</h2>

                  {/* Gift image */}
                  <div className="w-full h-40 rounded-xs overflow-hidden">
                    <img
                      src="https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&auto=format&fit=crop&q=80"
                      alt="Gift Certificate"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Order summary card */}
                  <div className="bg-cream border border-cream-dark/30 rounded-xs p-6 space-y-3">
                    <p className="text-xs uppercase tracking-widest text-rose font-semibold font-sans">Order Summary</p>
                    <div className="space-y-2.5">
                      <div className="flex justify-between items-center border-b border-cream-dark/20 pb-2.5">
                        <span className="text-sm text-charcoal-light font-sans">Gift Certificate</span>
                        <span className="font-serif text-xl text-rose font-light">A${selectedValue}</span>
                      </div>
                      <div className="flex justify-between items-start text-xs font-sans">
                        <span className="text-charcoal-light uppercase tracking-wider pt-0.5">Certificate Sent To</span>
                        <div className="text-right">
                          <span className="text-charcoal block">
                            {sendToMyself ? formData.buyerEmail : (formData.recipientEmail.trim() ? formData.recipientEmail : 'Not provided')}
                          </span>
                          <span className="text-[10px] text-charcoal-light/60 mt-0.5 block">
                            Your receipt: {formData.buyerEmail}
                          </span>
                        </div>
                      </div>
                      {selectedOccasion && (
                        <div className="flex justify-between items-center text-xs font-sans">
                          <span className="text-charcoal-light uppercase tracking-wider">Occasion</span>
                          <span className="text-charcoal">{selectedOccasion}</span>
                        </div>
                      )}
                      {!sendToMyself && formData.recipientName && (
                        <div className="flex justify-between items-center text-xs font-sans">
                          <span className="text-charcoal-light uppercase tracking-wider">To</span>
                          <span className="text-charcoal">{formData.recipientName}</span>
                        </div>
                      )}
                      {sendToMyself && (
                        <div className="flex justify-between items-center text-xs font-sans">
                          <span className="text-charcoal-light uppercase tracking-wider">To</span>
                          <span className="text-charcoal">Myself</span>
                        </div>
                      )}
                      {formData.senderName && (
                        <div className="flex justify-between items-center text-xs font-sans">
                          <span className="text-charcoal-light uppercase tracking-wider">From</span>
                          <span className="text-charcoal">{formData.senderName}</span>
                        </div>
                      )}
                      {formData.message && (
                        <div className="pt-1 text-xs font-sans">
                          <span className="text-charcoal-light uppercase tracking-wider block mb-1">Message</span>
                          <span className="text-charcoal italic">"{formData.message}"</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Important note */}
                  <p className="text-xs text-charcoal-light font-sans leading-relaxed bg-blush-light/30 border border-rose/10 rounded-xs p-4">
                    <strong className="text-charcoal">What happens next:</strong> After submitting, Leticia will contact you within 24 hours with payment details via bank transfer or PayID. Your certificate will be emailed once payment is confirmed.
                  </p>

                  {/* Navigation buttons */}
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex items-center gap-1.5 px-5 py-3 border border-cream-dark/40 text-charcoal-light hover:border-rose hover:text-rose text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer font-sans"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Back
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="flex-1 py-3 bg-charcoal hover:bg-charcoal/90 text-cream text-xs uppercase tracking-widest font-semibold rounded-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-sans"
                    >
                      {isSubmitting ? (
                        <>
                          <span>Sending Request</span>
                          <span className="flex gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-cream animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-cream animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-cream animate-bounce" style={{ animationDelay: '300ms' }} />
                          </span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Request Gift Certificate</span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* IMPORTANT NOTES */}
      <section className="py-16 px-4">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs uppercase tracking-[0.3em] text-rose font-semibold font-sans">Please Note</p>
            <h2 className="font-serif text-2xl font-light text-charcoal">Certificate Terms</h2>
          </div>
          <div className="bg-cream-light border border-rose/15 rounded-sm p-8 space-y-3">
            {[
              { icon: Clock, text: 'Valid for 1 year from the date of purchase' },
              { icon: Shield, text: 'Cannot be used to book appointments online — present your code to Leticia at your appointment' },
              { icon: RefreshCw, text: 'May be transferred to another person' },
              { icon: Star, text: 'Non-refundable once issued' },
              { icon: Gift, text: 'Partial redemptions are permitted — your remaining balance is retained for future use' },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-blush-light flex items-center justify-center shrink-0 mt-0.5">
                  <item.icon className="w-3 h-3 text-rose" />
                </div>
                <p className="text-sm text-charcoal-light font-sans leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
          <div className="text-center">
            <button onClick={() => setCurrentTab('book')} className="inline-flex items-center gap-2 px-7 py-3.5 bg-rose hover:bg-blush-dark text-cream text-xs uppercase tracking-widest font-semibold rounded-xs shadow-md transition-colors cursor-pointer">
              Reserve Your Own Treatment
            </button>
          </div>
        </div>
      </section>

    </div>
  );
}
