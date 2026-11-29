import React, { useEffect, useRef, useState } from 'react';
import { PROCESS_STEPS, PROCESS_STATS } from '../constants';
import { ProcessStep } from '../types';
import { ChevronDown } from 'lucide-react';
import AnimatedText from './ui/AnimatedText';
import Reveal from './ui/Reveal';
import { StepTrack } from './ui/ImportedControls';
import { StepConnectorSvg, StepIllustrationCluster, StepId } from './ui/HowItWorksIllustrations';
import { prefersReducedMotion } from '../motion/scrollEngine';

export default function Process() {
  const [isSectionOpen, setIsSectionOpen] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [gridShown, setGridShown] = useState<boolean>(() => prefersReducedMotion());

  const trackSteps = PROCESS_STEPS.map((s) => ({
    number: s.id,
    title: s.title,
  }));

  useEffect(() => {
    if (gridShown || prefersReducedMotion()) {
      setGridShown(true);
      return;
    }
    const el = gridRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setGridShown(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setGridShown(true);
          obs.disconnect();
        }
      },
      { rootMargin: '-6% 0px', threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [gridShown]);

  return (
    <section id="process" className="px-4 sm:px-6 md:px-12 py-20 max-w-7xl mx-auto">
      <Reveal variant="rise">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-6">
          <div>
            <span className="inline-block text-[11px] font-mono uppercase tracking-[0.22em] text-[var(--accent)] font-bold mb-2">
              Procurement Architecture
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal leading-tight text-[var(--ink)]">
              <AnimatedText text="How it works" variant="mask-rise" />
            </h2>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsSectionOpen(!isSectionOpen)}
              aria-expanded={isSectionOpen}
              className="lx-pill-btn border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] text-xs font-mono uppercase tracking-wider"
            >
              <span>{isSectionOpen ? 'Collapse Section' : 'Expand Section'}</span>
              <ChevronDown
                size={16}
                className={`transition-transform duration-300 ${isSectionOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>
      </Reveal>

      <div className="lx-accordion-body" data-open={isSectionOpen ? 'true' : 'false'}>
        <div className="lx-accordion-inner pt-4">
          <div className="mb-10">
            <StepTrack steps={trackSteps} activeStep={activeStep} onSelect={setActiveStep} />
          </div>

          <div
            ref={gridRef}
            className="lx-perspective relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            <StepConnectorSvg
              containerRef={gridRef}
              anchorRefs={cardRefs}
              stepCount={PROCESS_STEPS.length}
              shown={gridShown}
            />
            {PROCESS_STEPS.map((step, index) => (
              <ProcessStepCard
                key={step.id}
                step={step}
                index={index}
                active={activeStep === index}
                shown={gridShown}
                cardRef={(el) => {
                  cardRefs.current[index] = el;
                }}
                onSelect={() => setActiveStep(index)}
              />
            ))}
          </div>

          <div className="mt-16 border-t border-[var(--line)] pt-12 grid grid-cols-2 md:grid-cols-4 gap-8">
            {PROCESS_STATS.map((stat) => (
              <div key={stat.label}>
                <div className="font-serif text-4xl sm:text-5xl font-normal text-[var(--accent)] tabular-nums">
                  <AnimatedText text={stat.value} variant="counter" />
                </div>
                <div className="text-xs font-mono text-[var(--ink-2)] mt-2 tracking-wide">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

interface ProcessStepCardProps {
  step: ProcessStep;
  index: number;
  active: boolean;
  shown: boolean;
  cardRef: (el: HTMLDivElement | null) => void;
  onSelect: () => void;
}

const ProcessStepCard: React.FC<ProcessStepCardProps> = ({
  step,
  index,
  active,
  shown,
  cardRef,
  onSelect,
}) => {
  const stepId = (['01', '02', '03', '04'].includes(step.id) ? step.id : '01') as StepId;
  const textDelay = index * 70 + 180;

  return (
    <Reveal variant="isometric" col={index} className="relative z-10 h-full">
      <div
        ref={cardRef}
        onClick={onSelect}
        className={`lx-card p-6 h-full flex flex-col gap-4 cursor-pointer transition-all ${
          active ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30' : ''
        }`}
      >
        <span className="font-mono text-xs tracking-[0.25em] text-[var(--accent)] font-bold">
          <AnimatedText text={step.id} variant="tracking-expanding" delay={textDelay} className="!inline" />
        </span>
        <h3 className="font-serif text-2xl font-normal text-[var(--ink)]">
          <AnimatedText text={step.title} variant="word-stagger" delay={textDelay + 40} className="!inline" />
        </h3>
        <StepIllustrationCluster stepId={stepId} stepIndex={index} size="card" shown={shown} />
      </div>
    </Reveal>
  );
};
