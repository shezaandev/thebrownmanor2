/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Play, Sparkles, Clock, Compass, HelpCircle, ArrowRight, BookOpen, X, ChevronLeft } from 'lucide-react';
import { useFirestoreImages } from '../hooks/useFirestoreImages';

interface ServicesViewProps {
  setCurrentTab: (tab: string) => void;
}

export default function ServicesView({ setCurrentTab }: ServicesViewProps) {
  const { services } = useFirestoreImages();
  const browServices = services.filter((s) => s.category === 'core' && s.visible !== false);
  const signatureServices = services.filter((s) => s.category === 'signature' && s.visible !== false);
  const lashServices = services.filter((s) => s.category === 'lash' && s.visible !== false);
  const addonServices = services.filter((s) => s.category === 'addon' && s.visible !== false);

  const [showQuiz, setShowQuiz] = useState(false);
  const [quizStep, setQuizStep] = useState<1 | 2 | 3 | 4>(1);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizResult, setQuizResult] = useState<string | null>(null);

  const QUIZ_RESULTS: Record<string, {
    serviceId: string;
    name: string;
    price: number;
    duration: string;
    description: string;
    tip: string;
    badge: string;
  }> = {
    'classy-sculpt': {
      serviceId: 'classy-sculpt',
      name: 'Classy Sculpt',
      price: 35,
      duration: '30 min',
      description: 'A refined introduction to the Manor\'s brow artistry. Your brows are thoughtfully mapped, delicately waxed, and sculpted into a silhouette of quiet elegance — as though they were always meant to frame your face in exactly this way. Timeless. Poised. Entirely yours.',
      tip: 'Perfect for first timers — let Leticia map your natural brow shape before adding any colour or lamination.',
      badge: 'CLASSIC',
    },
    'signature-sculpt': {
      serviceId: 'signature-sculpt',
      name: 'Signature Sculpt',
      price: 55,
      duration: '50 min',
      description: 'The Manor\'s most beloved treatment. Your brows are mapped with Leticia\'s signature precision, waxed with care, and finished with a bespoke tint or dye selected to complement your natural colouring. You will leave looking as though beauty has always come this effortlessly to you.',
      tip: 'Bring a few inspo photos — Leticia will work with your ideas to create the perfect brow colour and shape for you.',
      badge: 'MOST LOVED',
    },
    'bare-lami': {
      serviceId: 'bare-lami',
      name: 'Bare Lami',
      price: 75,
      duration: '1 hr 10 min',
      description: 'For those who desire the quiet drama of beautifully lifted brows without the tint. Each hair is carefully repositioned, lifted, and set into a feathered, flowing silhouette that speaks of natural elegance. Paired with a delicate sculpt and wax. Results last 6–8 weeks.',
      tip: 'Avoid plucking or waxing for at least 4 weeks before your appointment for the best lamination results.',
      badge: 'FLUFFY & LIFTED',
    },
    'full-face-lami': {
      serviceId: 'full-face-lami',
      name: 'Full Face Lami',
      price: 95,
      duration: '1 hr 20 min',
      description: 'The Manor\'s most transformative brow experience. Each hair lifted, set, sculpted, and finished with a bespoke tint or dye. You will leave with arches so gracefully defined, so timelessly refined, that you will wonder how you ever went without. Results last 6–8 weeks.',
      tip: 'Come in with clean brows and no makeup for the best lamination and tint results.',
      badge: 'FULL TRANSFORMATION',
    },
    'divine-duo': {
      serviceId: 'divine-duo',
      name: 'Divine Duo',
      price: 105,
      duration: '1 hr 30 min',
      description: 'A most distinguished pairing — the Signature Sculpt and Luscious Lift united in one unhurried session. Leave The Manor wholly refined, every feature considered, every detail attended to with devotion.',
      tip: 'The perfect treat-yourself session — brows and lashes done together means less appointments and more beauty.',
      badge: 'SIGNATURE EXPERIENCE',
    },
    'angel-face': {
      serviceId: 'angel-face',
      name: 'Angel Face',
      price: 135,
      duration: '2 hr',
      description: 'Reserved for those who wish to be utterly transformed. The Full Face Lami paired with the Luscious Lift — a complete elevation of brow and lash in one deeply luxurious session. This is not merely a treatment. This is an experience. And you deserve every moment of it.',
      tip: 'Book at least 2 weeks before a big event to allow your brows and lashes to settle into their most beautiful form.',
      badge: 'ULTIMATE LUXURY',
    },
  };

  const getQuizRecommendation = (answers: Record<string, string>): string => {
    const { browGoal, browHistory, occasion } = answers;

    // FULL EXPERIENCE PATH — brows + lashes
    if (browGoal === 'full-experience') {
      if (occasion === 'special' || occasion === 'wedding') return 'angel-face';
      return 'divine-duo';
    }

    // FLUFFY / LAMINATION PATH
    if (browGoal === 'fluffy') {
      if (browHistory === 'lamination-before' || browHistory === 'experienced') {
        if (occasion === 'special' || occasion === 'wedding') return 'full-face-lami';
        return 'bare-lami';
      }
      // First time or just waxed before — start with Bare Lami
      return 'bare-lami';
    }

    // DEFINED + TINTED PATH
    if (browGoal === 'defined') {
      if (occasion === 'wedding') return 'full-face-lami';
      if (occasion === 'special') return 'signature-sculpt';
      if (browHistory === 'experienced' || browHistory === 'lamination-before') return 'signature-sculpt';
      return 'signature-sculpt';
    }

    // NATURAL / CLEAN SHAPE ONLY PATH
    if (browGoal === 'natural') {
      if (occasion === 'wedding') return 'signature-sculpt';
      if (occasion === 'special') return 'signature-sculpt';
      if (browHistory === 'first-time') return 'classy-sculpt';
      return 'classy-sculpt';
    }

    // Default fallback
    return 'signature-sculpt';
  };

  const handleQuizAnswer = (questionKey: string, answer: string) => {
    const newAnswers = { ...quizAnswers, [questionKey]: answer };
    setQuizAnswers(newAnswers);

    if (quizStep === 1) {
      setQuizStep(2);
    } else if (quizStep === 2) {
      setQuizStep(3);
    } else if (quizStep === 3) {
      const result = getQuizRecommendation(newAnswers);
      setQuizResult(result);
      setQuizStep(4);
    }
  };

  const resetQuiz = () => {
    setQuizStep(1);
    setQuizAnswers({});
    setQuizResult(null);
  };

  const closeQuiz = () => {
    setShowQuiz(false);
    setTimeout(resetQuiz, 300);
  };

  return (
    <div className="bg-cream py-16 px-4">
      <div className="max-w-7xl mx-auto space-y-20">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-rose-border/10 text-rose border border-rose-border/20 rounded-full text-xs font-bold tracking-widest uppercase">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Treatment Menu</span>
          </div>
          <h1 className="serif text-4xl sm:text-5xl font-light text-charcoal tracking-tight leading-tight">
            The Brow Manor <span className="text-rose italic">Treatment Menu</span>
          </h1>
          <p className="sans text-sm sm:text-base text-charcoal-light leading-relaxed max-w-2xl mx-auto font-light">
            Every treatment at The Brow Manor is an act of quiet devotion — crafted around your face, your hair, your lifestyle. Premium products. Unhurried time. Precision artistry that speaks entirely for itself.
          </p>
        </div>

        {/* 1. BROW ARTISTRY */}
        <div className="space-y-10">
          <div className="border-b border-rose-border/30 pb-3 max-w-[280px]">
            <h2 className="serif text-2xl sm:text-3xl font-light text-sage tracking-wide flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-rose shrink-0" />
              <span>Brow Artistry</span>
            </h2>
            <p className="text-[10px] font-sans text-rose uppercase tracking-[0.2em] font-bold mt-1">Sculpting, Tints & Laminations</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {browServices.map((service) => (
              <div 
                key={service.id}
                id={`service-${service.id}`}
                className="boutique-card p-8 flex flex-col justify-between group"
              >
                <div className="space-y-4 relative z-10">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="serif text-xl sm:text-2xl font-light text-charcoal group-hover:text-rose transition-colors leading-tight">
                      {service.name}
                    </h3>
                    <div className="text-right shrink-0">
                      <span className="serif text-2xl font-semibold text-sage">
                        A${service.price}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-sans text-sage font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-rose" />
                      <span>{service.duration}</span>
                    </div>
                    <span>•</span>
                    <span className="uppercase tracking-widest text-[9px] bg-rose-border/10 border border-rose-border/20 px-2.5 py-1 rounded-full text-rose">Standard Treatment</span>
                  </div>

                  <p className="text-sm text-charcoal-light leading-relaxed font-light sans">
                    {service.description}
                  </p>
                </div>

                <div className="pt-6 border-t border-rose-border/20 mt-6 flex justify-between items-center bg-transparent relative z-10">
                  <span className="text-[11px] text-charcoal-light/70 italic font-mono">Includes a full brow mapping consultation</span>
                  <button
                    id={`book-service-btn-${service.id}`}
                    onClick={() => setCurrentTab('book')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-rose hover:bg-blush-dark text-cream text-[10px] uppercase font-bold tracking-[0.2em] rounded-full transition-all cursor-pointer transform active:scale-95 shadow-xs"
                  >
                    <span>Book now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. THE SIGNATURE EXPERIENCE */}
        <div className="space-y-10">
          <div className="border-b border-rose-border/30 pb-3 max-w-[280px]">
            <h2 className="serif text-2xl sm:text-3xl font-light text-sage tracking-wide flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-rose shrink-0" />
              <span>The Signature Experience</span>
            </h2>
            <p className="text-[10px] font-sans text-rose uppercase tracking-[0.2em] font-bold mt-1">The Manor's Most Elevated Treatments</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {signatureServices.map((service) => (
              <div 
                key={service.id}
                id={`service-${service.id}`}
                className="boutique-card p-8 flex flex-col justify-between group"
              >
                <div className="space-y-4 relative z-10">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="serif text-xl sm:text-2xl font-light text-charcoal group-hover:text-rose transition-colors leading-tight">
                      {service.name}
                    </h3>
                    <div className="text-right shrink-0">
                      <span className="serif text-2xl font-semibold text-sage">
                        A${service.price}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-sans text-sage font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-rose" />
                      <span>{service.duration}</span>
                    </div>
                    <span>•</span>
                    <span className="uppercase tracking-widest text-[9px] bg-rose-border/20 border border-rose/30 px-2.5 py-1 rounded-full text-rose font-semibold bg-rose/10">SIGNATURE</span>
                  </div>

                  <p className="text-sm text-charcoal-light leading-relaxed font-light sans">
                    {service.description}
                  </p>
                </div>

                <div className="pt-6 border-t border-rose-border/20 mt-6 flex justify-between items-center bg-transparent relative z-10">
                  <span className="text-[11px] text-charcoal-light/70 italic font-mono">Includes brow + lash treatment</span>
                  <button
                    id={`book-signature-btn-${service.id}`}
                    onClick={() => setCurrentTab('book')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-rose hover:bg-blush-dark text-cream text-[10px] uppercase font-bold tracking-[0.2em] rounded-full transition-all cursor-pointer transform active:scale-95 shadow-xs"
                  >
                    <span>Book now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. LASH ENHANCEMENTS */}
        <div className="space-y-10">
          <div className="border-b border-rose-border/30 pb-3 max-w-[280px]">
            <h2 className="serif text-2xl sm:text-3xl font-light text-sage tracking-wide flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-rose shrink-0" />
              <span>Lash Enhancements</span>
            </h2>
            <p className="text-[10px] font-sans text-rose uppercase tracking-[0.2em] font-bold mt-1">Coming Soon to The Manor</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {lashServices.map((service) => (
              <div 
                key={service.id}
                id={`service-${service.id}`}
                className="boutique-card p-8 flex flex-col justify-between group opacity-85 relative"
              >
                {/* COMING SOON ribbon/badge in top right */}
                <div className="absolute top-4 right-4 bg-charcoal/5 border border-rose px-2.5 py-1 rounded-full text-rose text-[9px] font-bold uppercase tracking-widest relative z-10">
                  COMING SOON
                </div>

                <div className="space-y-4 relative z-10">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="serif text-xl sm:text-2xl font-light text-charcoal leading-tight pr-20">
                      {service.name}
                    </h3>
                    <div className="text-right shrink-0">
                      <span className="serif text-2xl font-semibold text-sage/60">
                        A${service.price}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-sans text-sage/70 font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-rose/65" />
                      <span>{service.duration}</span>
                    </div>
                    <span>•</span>
                    <span className="uppercase tracking-widest text-[9px] bg-charcoal/5 border border-charcoal/10 px-2.5 py-1 rounded-full text-charcoal/50">STANDARD TREATMENT</span>
                  </div>

                  <p className="text-sm text-charcoal-light/80 leading-relaxed font-light sans">
                    {service.description}
                  </p>
                </div>

                <div className="pt-6 border-t border-rose-border/20 mt-6 flex justify-between items-center bg-transparent relative z-10">
                  <span className="text-[11px] text-charcoal-light/60 italic font-mono">Launching at The Brow Manor soon</span>
                  <div className="inline-flex items-center gap-2 px-6 py-3 bg-charcoal/5 border border-charcoal/10 text-charcoal/40 text-[10px] uppercase font-bold tracking-[0.2em] rounded-full">
                    <span>✦ COMING SOON</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. LUXURY INDULGENCES */}
        <div className="space-y-10">
          <div className="border-b border-rose-border/30 pb-3 max-w-[280px]">
            <h2 className="serif text-2xl sm:text-3xl font-light text-sage tracking-wide flex items-center gap-2">
              <Compass className="w-5 h-5 text-rose shrink-0" />
              <span>Luxury Indulgences</span>
            </h2>
            <p className="text-[10px] font-sans text-rose uppercase tracking-[0.2em] font-bold mt-1">Indulge & Elevate Your Experience</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {addonServices.map((service) => (
              <div 
                key={service.id}
                id={`service-${service.id}`}
                className="boutique-card p-6 flex flex-col justify-between group"
              >
                <div className="space-y-4 relative z-10">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="serif text-lg font-light text-charcoal group-hover:text-rose transition-colors leading-tight min-h-[48px]">
                      {service.name}
                    </h3>
                    <span className="serif text-lg font-semibold text-sage shrink-0">
                      A${service.price}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-sage italic">
                    <Clock className="w-3.5 h-3.5 text-rose" />
                    <span>{service.duration} session</span>
                  </div>

                  <p className="text-xs text-charcoal-light leading-relaxed font-light line-clamp-4 sans">
                    {service.description}
                  </p>
                </div>

                <div className="pt-6 border-t border-rose-border/20 mt-6 flex justify-between items-center relative z-10">
                  <span className="text-[9px] font-bold text-rose uppercase tracking-widest">Add to your treatment</span>
                  <button 
                    id={`book-addon-${service.id}`}
                    onClick={() => setCurrentTab('book')}
                    className="text-xs font-bold text-rose hover:text-blush-dark hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>Book</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 5. POLICY REMINDER BANNER */}
        <div className="bg-white p-8 sm:p-12 rounded-2xl border border-rose-border/40 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <h3 className="serif text-3xl font-light text-charcoal leading-tight">
              Booking Policy <span className="text-rose italic">Notice</span>
            </h3>
            <p className="text-sm font-sans text-charcoal-light leading-relaxed font-light">
              A flat A$20 non-refundable deposit is required to secure your appointment at The Manor. This deposit is applied in full toward your treatment on the day. We kindly ask that you review our studio policies before reserving your place.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap justify-start lg:justify-end gap-3">
            <button
              id="services-policies-btn"
              onClick={() => setCurrentTab('policies')}
              className="px-6 py-3.5 bg-transparent border border-rose-border hover:border-rose text-charcoal text-xs uppercase tracking-[0.15em] font-semibold rounded-full transition-all cursor-pointer text-center transform active:scale-95"
            >
              Read Policies
            </button>
            <button
              id="services-book-now-btn"
              onClick={() => setCurrentTab('book')}
              className="px-6 py-3.5 bg-rose hover:bg-blush-dark text-cream text-xs uppercase tracking-[0.15em] font-semibold rounded-full transition-all cursor-pointer text-center transform active:scale-95 shadow-sm"
            >
              Reserve Your Treatment
            </button>
          </div>
        </div>

        {/* Quiz Trigger — Bottom Banner (after all treatments) */}
        <div
          onClick={() => setShowQuiz(true)}
          className="group relative overflow-hidden rounded-2xl border border-rose/20 bg-gradient-to-br from-[#fdf6f6] via-cream-light to-[#f9f0ee] px-8 py-10 sm:py-12 cursor-pointer shadow-sm hover:shadow-md hover:border-rose/40 transition-all duration-500 text-center"
        >
          {/* Decorative blobs */}
          <div className="pointer-events-none absolute -top-6 -left-6 w-36 h-36 rounded-full bg-rose/8 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-4 -right-4 w-28 h-28 rounded-full bg-rose/6 blur-xl" />

          {/* Pill label */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose/10 text-rose border border-rose/20 rounded-full text-[10px] font-bold tracking-[0.18em] uppercase mb-5">
            <Sparkles className="w-3 h-3" />
            <span>Still deciding?</span>
          </div>

          {/* Headline */}
          <h2 className="serif text-2xl sm:text-3xl font-light text-charcoal tracking-tight leading-snug mb-3">
            Not sure which treatment is right for you?
          </h2>

          {/* Subtext */}
          <p className="text-sm text-charcoal-light font-light leading-relaxed max-w-md mx-auto mb-7">
            Answer 3 quick questions and we'll match you to your perfect treatment — no guesswork, no overwhelm.
          </p>

          {/* CTA */}
          <div className="inline-flex items-center gap-2 px-6 py-3 bg-rose text-cream text-xs font-bold uppercase tracking-widest rounded-full shadow group-hover:bg-rose/90 group-hover:shadow-lg transition-all duration-300">
            <Sparkles className="w-3.5 h-3.5" />
            Take the Quick Quiz
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-200" />
          </div>
        </div>

        {/* 6. LOWER CONTACT PROMPT */}
        <div className="text-center bg-sage/5 py-16 px-4 rounded-2xl border border-rose-border/30">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex justify-center">
              <div className="w-10 h-10 rounded-full bg-rose-border/10 border border-rose-border/20 flex items-center justify-center text-rose">
                <HelpCircle className="w-5 h-5" />
              </div>
            </div>
            <h3 className="serif text-2xl font-light text-charcoal">
              Not certain which treatment is right for you?
            </h3>
            <p className="text-sm text-charcoal-light leading-relaxed sans font-light">
              If you have particular brow concerns, a history of scarring, previous chemical treatments, or simply wish for Leticia's personal guidance before booking — do reach out. She would be delighted to assist you in selecting the treatment most befitting of your brows.
            </p>
            <div className="pt-2">
              <button 
                id="services-contact-btn"
                onClick={() => setCurrentTab('contact')}
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-rose hover:bg-blush-dark text-cream text-[11px] uppercase tracking-[0.2em] font-semibold rounded-full shadow-md transition-all cursor-pointer transform active:scale-95"
              >
                Send Leticia a Message
              </button>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════ */}
        {/* QUIZ MODAL */}
        {/* ═══════════════════════════════════════ */}
        {showQuiz && (
          <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-12 sm:pt-16">

            {/* Backdrop — click to close */}
            <div
              className="absolute inset-0 bg-charcoal/50 backdrop-blur-sm"
              onClick={closeQuiz}
            />

            {/* Modal container */}
            <div className="relative w-full max-w-xl bg-cream rounded-sm shadow-2xl overflow-hidden max-h-[85vh] overflow-y-auto">

              {/* Close button */}
              <button
                onClick={closeQuiz}
                className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-cream-dark/20 hover:bg-cream-dark/40 flex items-center justify-center transition-colors cursor-pointer text-charcoal"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Modal header — always visible */}
              <div className="bg-blush-light/50 border-b border-rose/10 px-6 py-5 text-center space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose/10 text-rose rounded-full text-xs font-semibold tracking-wider uppercase font-sans">
                  <Sparkles className="w-3 h-3" />
                  Not Sure What to Book?
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-light text-charcoal">Find your perfect treatment.</h2>
                <p className="text-xs text-charcoal-light font-sans">Answer 3 quick questions and Leticia will know exactly what to recommend for you.</p>
              </div>

              {/* Step progress dots — only for steps 1 2 3 */}
              {quizStep <= 3 && (
                <div className="flex flex-col items-center gap-1 pt-5 pb-1">
                  <div className="flex items-center gap-2">
                    {[1, 2, 3].map((s) => (
                      <div
                        key={s}
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold font-sans transition-all ${
                          quizStep > s
                            ? 'bg-rose text-cream'
                            : quizStep === s
                            ? 'bg-sage text-cream'
                            : 'bg-cream-dark/25 text-charcoal-light'
                        }`}
                      >
                        {quizStep > s ? '✓' : s}
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-charcoal-light font-sans">Step {quizStep} of 3</p>
                </div>
              )}

              {/* ── STEP 1 — What is your brow goal? ── */}
              {quizStep === 1 && (
                <div className="px-6 pb-8 pt-3 space-y-4">
                  <h3 className="font-serif text-xl font-light text-charcoal text-center mt-2">What is your brow goal?</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        value: 'natural',
                        emoji: '🌿',
                        label: 'Natural & Clean',
                        desc: 'Just shaped and tidied — no colour or lifting',
                      },
                      {
                        value: 'defined',
                        emoji: '✨',
                        label: 'Defined & Tinted',
                        desc: 'Shaped with a bespoke tint or dye for depth',
                      },
                      {
                        value: 'fluffy',
                        emoji: '☁️',
                        label: 'Fluffy & Lifted',
                        desc: 'Laminated, brushed up and feathery',
                      },
                      {
                        value: 'full-experience',
                        emoji: '👑',
                        label: 'The Full Experience',
                        desc: 'Brows and lashes — I want to go all out',
                      },
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => handleQuizAnswer('browGoal', option.value)}
                        className="text-left p-5 rounded-sm border-2 border-cream-dark/30 hover:border-rose bg-cream hover:bg-rose/5 transition-all cursor-pointer space-y-2 group"
                      >
                        <span className="text-2xl block">{option.emoji}</span>
                        <p className="font-serif text-base text-charcoal group-hover:text-rose transition-colors leading-tight">{option.label}</p>
                        <p className="text-xs text-charcoal-light font-sans leading-relaxed">{option.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── STEP 2 — What is your brow history? ── */}
              {quizStep === 2 && (
                <div className="px-6 pb-8 pt-3 space-y-4">
                  <h3 className="font-serif text-xl font-light text-charcoal text-center mt-2">What is your brow history?</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        value: 'first-time',
                        emoji: '🌸',
                        label: 'First time ever',
                        desc: 'I have never had a professional brow treatment before',
                      },
                      {
                        value: 'waxed-before',
                        emoji: '💆',
                        label: 'Waxed or threaded before',
                        desc: 'I have had shaping done but never lamination',
                      },
                      {
                        value: 'lamination-before',
                        emoji: '🌊',
                        label: 'Had lamination before',
                        desc: 'I have experienced brow lamination previously',
                      },
                      {
                        value: 'experienced',
                        emoji: '💫',
                        label: 'Regular brow client',
                        desc: 'I get my brows done consistently and know what I like',
                      },
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => handleQuizAnswer('browHistory', option.value)}
                        className="text-left p-5 rounded-sm border-2 border-cream-dark/30 hover:border-rose bg-cream hover:bg-rose/5 transition-all cursor-pointer space-y-2 group"
                      >
                        <span className="text-2xl block">{option.emoji}</span>
                        <p className="font-serif text-base text-charcoal group-hover:text-rose transition-colors leading-tight">{option.label}</p>
                        <p className="text-xs text-charcoal-light font-sans leading-relaxed">{option.desc}</p>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => { setQuizStep(1); setQuizAnswers(prev => { const a = {...prev}; delete a.browHistory; return a; }); }}
                    className="flex items-center gap-1 text-xs text-charcoal-light hover:text-charcoal underline cursor-pointer font-sans transition-colors"
                  >
                    <ChevronLeft className="w-3 h-3" /> Back
                  </button>
                </div>
              )}

              {/* ── STEP 3 — What is bringing you in? ── */}
              {quizStep === 3 && (
                <div className="px-6 pb-8 pt-3 space-y-4">
                  <h3 className="font-serif text-xl font-light text-charcoal text-center mt-2">What is bringing you in?</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        value: 'everyday',
                        emoji: '☀️',
                        label: 'Everyday enhancement',
                        desc: 'I want brows that look polished every day',
                      },
                      {
                        value: 'special',
                        emoji: '🎉',
                        label: 'Special occasion',
                        desc: 'Birthday, event, formal occasion coming up',
                      },
                      {
                        value: 'wedding',
                        emoji: '💍',
                        label: 'Wedding or engagement',
                        desc: 'I need to look absolutely perfect on the day',
                      },
                      {
                        value: 'treat',
                        emoji: '🛁',
                        label: 'A treat for myself',
                        desc: 'Self care and a proper luxury experience',
                      },
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => handleQuizAnswer('occasion', option.value)}
                        className="text-left p-5 rounded-sm border-2 border-cream-dark/30 hover:border-rose bg-cream hover:bg-rose/5 transition-all cursor-pointer space-y-2 group"
                      >
                        <span className="text-2xl block">{option.emoji}</span>
                        <p className="font-serif text-base text-charcoal group-hover:text-rose transition-colors leading-tight">{option.label}</p>
                        <p className="text-xs text-charcoal-light font-sans leading-relaxed">{option.desc}</p>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => { setQuizStep(2); setQuizAnswers(prev => { const a = {...prev}; delete a.occasion; return a; }); }}
                    className="flex items-center gap-1 text-xs text-charcoal-light hover:text-charcoal underline cursor-pointer font-sans transition-colors"
                  >
                    <ChevronLeft className="w-3 h-3" /> Back
                  </button>
                </div>
              )}

              {/* ── STEP 4 — Result ── */}
              {quizStep === 4 && quizResult && (() => {
                const result = QUIZ_RESULTS[quizResult];
                if (!result) return null;
                return (
                  <div className="px-6 pb-8 pt-5 space-y-5">

                    {/* Result heading */}
                    <div className="text-center space-y-2">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose/10 text-rose rounded-full text-xs font-semibold tracking-wider uppercase font-sans">
                        ✦ Your Perfect Match
                      </div>
                      <h3 className="font-serif text-2xl font-light text-charcoal">We think you will love this.</h3>
                      <p className="text-xs text-charcoal-light font-sans">Based on your answers, here is what Leticia recommends:</p>
                    </div>

                    {/* Result service card */}
                    <div className="bg-cream-light border border-rose/20 rounded-sm shadow-md overflow-hidden">
                      {/* Gold top bar */}
                      <div className="h-1 w-full bg-gradient-to-r from-rose/30 via-rose to-rose/30" />
                      <div className="p-6 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="font-serif text-2xl font-light text-charcoal">{result.name}</h4>
                            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                              <span className="font-serif text-lg text-rose font-light">A${result.price}</span>
                              <span className="text-charcoal-light text-xs font-sans">·</span>
                              <span className="text-xs text-charcoal-light font-sans">🕐 {result.duration}</span>
                            </div>
                          </div>
                          <span className="text-[10px] bg-rose text-cream px-2.5 py-1 rounded-full font-bold font-sans shrink-0 uppercase tracking-wider">{result.badge}</span>
                        </div>
                        <div className="border-t border-rose/10 pt-4">
                          <p className="text-sm text-charcoal-light font-sans leading-relaxed">{result.description}</p>
                        </div>
                        {/* Leticia tip */}
                        <div className="bg-blush-light/50 border border-rose/15 rounded-xs p-4 space-y-1">
                          <p className="text-[10px] font-bold text-rose uppercase tracking-widest font-sans">✦ Leticia's Tip</p>
                          <p className="text-xs text-charcoal-light font-sans leading-relaxed">{result.tip}</p>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={() => {
                          closeQuiz();
                          setTimeout(() => {
                            const el = document.getElementById(`service-${result.serviceId}`);
                            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }, 400);
                        }}
                        className="flex-1 py-3.5 border-2 border-rose text-rose hover:bg-rose hover:text-cream text-xs uppercase tracking-widest font-semibold rounded-xs transition-all cursor-pointer font-sans"
                      >
                        View Full Details
                      </button>
                      <button
                        onClick={() => {
                          closeQuiz();
                          setTimeout(() => {
                            const bookBtn = document.getElementById('nav-item-book');
                            if (bookBtn) bookBtn.click();
                          }, 400);
                        }}
                        className="flex-1 py-3.5 bg-rose hover:bg-blush-dark text-cream text-[11px] uppercase tracking-widest font-semibold rounded-xs transition-colors cursor-pointer font-sans"
                      >
                        Reserve This Treatment
                      </button>
                    </div>

                    {/* Retake */}
                    <div className="text-center">
                      <button
                        onClick={resetQuiz}
                        className="text-xs text-charcoal-light hover:text-charcoal underline cursor-pointer font-sans transition-colors"
                      >
                        ← Start over and retake the quiz
                      </button>
                    </div>
                  </div>
                );
              })()}

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
