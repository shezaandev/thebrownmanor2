import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Crown, Star, Gift, Calendar, Percent, Heart, Sparkles, ChevronDown, Send } from 'lucide-react';
import { sendMembershipInterestEmail } from '../lib/resend';

interface MembershipViewProps {
  setCurrentTab: (tab: string) => void;
}

export default function MembershipView({ setCurrentTab }: MembershipViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });

  const benefits = [
    { icon: Percent, text: '10% off all retail products' },
    { icon: Calendar, text: 'Priority booking and flexible rescheduling' },
    { icon: Gift, text: 'Complimentary luxury indulgences at every appointment' },
    { icon: Heart, text: 'Birthday rewards & seasonal gifts' },
    { icon: Star, text: 'Automated budget-friendly payments' },
    { icon: Sparkles, text: 'Exclusive welcome gift' },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.email) return;
    setIsSubmitting(true);
    try {
      await sendMembershipInterestEmail({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        message: formData.message,
      });
      setIsSubmitted(true);
      setFormData({ name: '', email: '', phone: '', message: '' });
    } catch (error) {
      console.error('Resend membership interest email error:', error);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-cream min-h-screen">

      {/* HERO SECTION */}
      <section className="relative py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-blush-light/40 to-cream pointer-events-none" />
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex justify-center"
          >
            <div className="w-20 h-20 rounded-full border-2 border-rose/30 flex items-center justify-center bg-cream shadow-lg">
              <Crown className="w-9 h-9 text-rose" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="space-y-2"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-rose font-semibold font-sans">The Brow Manor</p>
            <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl font-light text-charcoal leading-tight">
              Society Papers
            </h1>
            <p className="font-serif text-xl sm:text-2xl italic text-rose font-light">
              Become a Manor Member
            </p>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-sm sm:text-base text-charcoal-light leading-relaxed max-w-2xl mx-auto font-light font-sans"
          >
            The Manor does not simply offer appointments. It offers an experience — one so carefully considered, so unhurried, and so entirely devoted to you, that membership feels less like a subscription and more like a standing invitation to be your most beautiful self
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="inline-block"
          >
            <div className="border border-rose/30 rounded-sm px-8 py-3 bg-cream/80">
              <p className="text-xs uppercase tracking-[0.25em] text-charcoal-light font-sans">An Exclusive Membership Experience</p>
              <p className="font-serif text-3xl text-rose font-light mt-1">from just $20<span className="text-lg">/week</span></p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* DIVIDER */}
      <div className="max-w-xs mx-auto flex items-center gap-4 px-4">
        <div className="flex-1 h-px bg-rose/20" />
        <Sparkles className="w-4 h-4 text-rose/40" />
        <div className="flex-1 h-px bg-rose/20" />
      </div>

      {/* MEMBERSHIP CARD SECTION */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative bg-cream-light border border-rose/20 rounded-sm shadow-xl overflow-hidden"
          >
            {/* Card top accent bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-rose/40 via-rose to-rose/40" />

            <div className="p-8 sm:p-12 space-y-8">

              {/* Card heading */}
              <div className="text-center space-y-2 border-b border-rose/15 pb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-14 h-14 rounded-full border border-rose/30 bg-blush-light flex items-center justify-center">
                    <Crown className="w-6 h-6 text-rose" />
                  </div>
                </div>
                <p className="text-xs uppercase tracking-[0.3em] text-rose font-semibold font-sans">Manor Membership</p>
                <h2 className="font-serif text-3xl sm:text-4xl font-light text-charcoal">
                  Your Invitation to Timeless Beauty
                </h2>
                <p className="text-xs text-charcoal-light italic font-sans">Reserved for those who believe the details are everything.</p>
              </div>

              {/* Benefits list */}
              <div className="space-y-2">
                <h3 className="font-serif text-xl font-light text-charcoal mb-5 italic">Benefits:</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {benefits.map((benefit, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 0.1 * index }}
                      className="flex items-start gap-3 p-3 rounded-xs bg-cream border border-rose/10 hover:border-rose/25 transition-colors"
                    >
                      <div className="w-7 h-7 rounded-full bg-blush-light flex items-center justify-center shrink-0 mt-0.5">
                        <benefit.icon className="w-3.5 h-3.5 text-rose" />
                      </div>
                      <p className="text-sm text-charcoal-light font-sans leading-relaxed">{benefit.text}</p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Bottom tagline */}
              <div className="text-center pt-4 border-t border-rose/15">
                <p className="text-xs uppercase tracking-[0.3em] text-charcoal-light font-sans">Your Invitation to Timeless Beauty Awaits</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* INTEREST FORM SECTION */}
      <section className="py-16 px-4 bg-sage-pale/30">
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="text-center space-y-3">
            <p className="text-xs uppercase tracking-[0.3em] text-rose font-semibold font-sans">Take Your Place</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-light text-charcoal">Express Your Interest</h2>
            <p className="text-sm text-charcoal-light leading-relaxed font-sans max-w-lg mx-auto">
              Full membership details are being finalised. Reach out to Leticia to express your interest and secure early access — she would be delighted to welcome you into The Manor.
            </p>
          </div>

          {isSubmitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-cream-light border border-rose/20 rounded-sm p-8 text-center space-y-3 shadow-md"
            >
              <div className="w-12 h-12 rounded-full bg-blush-light flex items-center justify-center mx-auto">
                <Crown className="w-5 h-5 text-rose" />
              </div>
              <h3 className="font-serif text-2xl font-light text-charcoal">Your Interest Has Been Received</h3>
              <p className="text-sm text-charcoal-light font-sans leading-relaxed">
                Thank you for your interest in becoming a Manor Member. Leticia will be in touch personally with all the details. We look forward to welcoming you into The Manor.
              </p>
            </motion.div>
          ) : (
            <div className="bg-cream-light border border-rose/20 rounded-sm shadow-md overflow-hidden">
              <div className="p-8 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs uppercase tracking-[0.25em] text-charcoal-light font-semibold font-sans">Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g. Charlotte Thompson"
                      className="w-full px-4 py-3 text-sm border border-cream-dark/50 rounded-xs bg-cream focus:outline-hidden focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs uppercase tracking-[0.25em] text-charcoal-light font-semibold font-sans">Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="e.g. charlotte@example.com"
                      className="w-full px-4 py-3 text-sm border border-cream-dark/50 rounded-xs bg-cream focus:outline-hidden focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/50"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.25em] text-charcoal-light font-semibold font-sans">Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="e.g. +61 412 345 678"
                    className="w-full px-4 py-3 text-sm border border-cream-dark/50 rounded-xs bg-cream focus:outline-hidden focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.15em] text-charcoal-light font-semibold font-sans">Tell Leticia why you would love to be a Manor Member</label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="Share anything you'd like Leticia to know..."
                    rows={4}
                    className="w-full px-4 py-3 text-sm border border-cream-dark/50 rounded-xs bg-cream focus:outline-hidden focus:border-rose transition-colors font-sans text-charcoal placeholder:text-charcoal-light/50 resize-none"
                  />
                </div>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting || !formData.name || !formData.email}
                  className="w-full py-4 bg-rose hover:bg-blush-dark text-cream text-xs uppercase tracking-widest font-semibold rounded-xs shadow-md transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <span>Sending Your Interest</span>
                      <span className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-cream animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-cream animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-cream animate-bounce" style={{ animationDelay: '300ms' }} />
                      </span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Express My Interest</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="py-16 px-4 text-center space-y-4">
        <p className="font-serif text-2xl font-light text-charcoal italic">Not yet a member?</p>
        <p className="text-sm text-charcoal-light font-sans max-w-md mx-auto">In the meantime, reserve your place at The Manor and experience the artistry for yourself.</p>
        <button
          onClick={() => setCurrentTab('book')}
          className="inline-flex items-center gap-2 px-8 py-4 bg-rose hover:bg-blush-dark text-cream text-xs uppercase tracking-widest font-semibold rounded-xs shadow-md transition-colors cursor-pointer"
        >
          Reserve Your Place
        </button>
      </section>

    </div>
  );
}
