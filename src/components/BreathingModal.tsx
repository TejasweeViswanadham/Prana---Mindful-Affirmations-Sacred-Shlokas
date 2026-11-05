import React, { useState, useEffect, useRef } from 'react';
import { useDialog } from '../hooks/useDialog';
import { X, Play, Pause, RotateCcw, Wind, Bell } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';

interface BreathingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Technique = 'box' | 'relax'; // Box: 4-4-4-4, Relax: 4-7-8

export const BreathingModal: React.FC<BreathingModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [technique, setTechnique] = useState<Technique>('box');
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');
  const [countdown, setCountdown] = useState(4);
  const [completedCycles, setCompletedCycles] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setIsActive(false);
      setPhase('Inhale');
      setCountdown(4);
      return;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev > 1) {
          return prev - 1;
        }

        // Phase transitions
        if (technique === 'box') {
          // 4s Inhale, 4s Hold, 4s Exhale, 4s Rest
          if (phase === 'Inhale') {
            setPhase('Hold');
            return 4;
          } else if (phase === 'Hold') {
            setPhase('Exhale');
            return 4;
          } else if (phase === 'Exhale') {
            setPhase('Rest');
            return 4;
          } else {
            setPhase('Inhale');
            setCompletedCycles((c) => c + 1);
            soundEngine.ringBell();
            return 4;
          }
        } else {
          // 4-7-8 Relaxing breath: 4s Inhale, 7s Hold, 8s Exhale
          if (phase === 'Inhale') {
            setPhase('Hold');
            return 7;
          } else if (phase === 'Hold') {
            setPhase('Exhale');
            return 8;
          } else {
            setPhase('Inhale');
            setCompletedCycles((c) => c + 1);
            soundEngine.ringBell();
            return 4;
          }
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, phase, technique]);

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, isOpen, onClose);

  if (!isOpen) return null;

  const isExpanding = phase === 'Inhale';
  const isContracting = phase === 'Exhale';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Guided breathing" className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 text-center max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
            <Wind className="w-4 h-4" />
            <span>Pranayama Breath Sanctuary</span>
          </div>

          <button
            onClick={onClose}
            aria-label="Close breathing guide"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Technique Segmented Controls */}
        <div className="flex items-center justify-center gap-2 p-1 bg-stone-200/60 dark:bg-stone-800 rounded-lg max-w-xs mx-auto">
          <button
            onClick={() => {
              setTechnique('box');
              setPhase('Inhale');
              setCountdown(4);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              technique === 'box'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            Box Breath (4-4-4-4)
          </button>
          <button
            onClick={() => {
              setTechnique('relax');
              setPhase('Inhale');
              setCountdown(4);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              technique === 'relax'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            Relaxing (4-7-8)
          </button>
        </div>

        {/* Breathing Animation Canvas */}
        <div className="relative w-56 h-56 mx-auto flex items-center justify-center my-6">
          {/* Subtle Outer Pulsing Wave */}
          <div
            className={`absolute inset-0 rounded-full border border-stone-300 dark:border-stone-700 transition-all duration-1000 ${
              isExpanding
                ? 'scale-110 opacity-80'
                : isContracting
                ? 'scale-90 opacity-40'
                : 'scale-100 opacity-60'
            }`}
          />

          {/* Central Breath Sphere */}
          <div
            className={`w-40 h-40 rounded-full bg-stone-200/90 dark:bg-stone-800/90 border border-stone-300 dark:border-stone-600 flex flex-col items-center justify-center transition-all duration-1000 ease-in-out ${
              isExpanding
                ? 'scale-115'
                : isContracting
                ? 'scale-85'
                : 'scale-100'
            }`}
          >
            <span className="text-sm font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-widest">
              {phase}
            </span>
            <span className="text-4xl font-serif font-bold text-stone-800 dark:text-stone-200 font-mono tabular-nums mt-1">
              {countdown}
            </span>
            <span className="text-[10px] text-stone-600 dark:text-stone-400 mt-0.5">
              seconds
            </span>
          </div>
        </div>

        {/* Cycle count and guidance */}
        <div className="text-xs text-stone-600 dark:text-stone-400">
          Completed Cycles: <span className="font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">{completedCycles}</span>
          <div className="text-[11px] mt-1">
            {phase === 'Inhale' && 'Breathe gently through the nose into the lower abdomen.'}
            {phase === 'Hold' && 'Hold gently without straining, feeling inner stillness.'}
            {phase === 'Exhale' && 'Release through the mouth slowly, letting shoulders drop.'}
            {phase === 'Rest' && 'Savor the sacred pause before the next breath.'}
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => {
              setIsActive(false);
              setPhase('Inhale');
              setCountdown(technique === 'box' ? 4 : 4);
              setCompletedCycles(0);
            }}
            className="p-2.5 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            title="Reset Counter"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              if (!isActive) {
                soundEngine.ringBell();
              }
              setIsActive(!isActive);
            }}
            className="px-6 py-2.5 rounded-lg btn-sunrise font-semibold text-xs shadow-md transition-colors cursor-pointer text-white"
          >
            {isActive ? 'Pause Breathwork' : 'Begin Breathing'}
          </button>
        </div>
      </div>
    </div>
  );
};
