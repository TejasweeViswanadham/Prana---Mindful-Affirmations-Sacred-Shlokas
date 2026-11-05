import React, { useRef, useState } from 'react';
import { useDialog } from '../hooks/useDialog';
import { X, Sparkles, Volume2, Plus, Check } from 'lucide-react';
import { Affirmation, Category } from '../types';
import { soundEngine } from '../services/soundEngine';

interface CustomAffirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCustomAffirmation: (item: Affirmation) => void;
}

export const CustomAffirmationModal: React.FC<CustomAffirmationModalProps> = ({
  isOpen,
  onClose,
  onAddCustomAffirmation,
}) => {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<Category>('manifestation');
  const [intention, setIntention] = useState('');
  const [focusArea, setFocusArea] = useState('');
  const [isTestingSpeech, setIsTestingSpeech] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, isOpen, onClose);

  if (!isOpen) return null;

  const handleTestListen = () => {
    if (!text.trim()) return;
    setIsTestingSpeech(true);
    soundEngine.speak(text, {
      onEnd: () => setIsTestingSpeech(false),
      onError: () => setIsTestingSpeech(false),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const newAffirmation: Affirmation = {
      id: 'aff_custom_' + Date.now(),
      text: text.trim(),
      category: category === 'all' ? 'manifestation' : category,
      intention: intention.trim() || 'Conscious personal manifestation',
      focusArea: focusArea.trim() || 'Personal Growth',
      isFavorite: true,
      playCount: 0,
      isCustom: true,
      createdAt: new Date().toISOString()
    };

    onAddCustomAffirmation(newAffirmation);
    setText('');
    setIntention('');
    setFocusArea('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Create your own affirmation" className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-stone-700 dark:text-stone-300" />
            <h3 className="text-base font-serif font-medium text-stone-900 dark:text-stone-100">
              Craft Personal Affirmation
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
              Affirmation Phrase
            </label>
            <textarea
              rows={3}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g., I am confident, resilient, and blessed with boundless inner harmony."
              className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg text-stone-900 dark:text-stone-100 focus:outline-none"
              >
                <option value="beauty">Beauty &amp; Radiant Glow</option>
                <option value="abundance">Abundance &amp; Flow</option>
                <option value="peace">Inner Peace</option>
                <option value="self-love">Self-Love</option>
                <option value="health">Health &amp; Vitality</option>
                <option value="morning">Morning Awakening</option>
                <option value="manifestation">Manifestation</option>
                <option value="gratitude">Gratitude</option>
                <option value="evening">Evening Surrender</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Focus Area
              </label>
              <input
                type="text"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                placeholder="e.g., Confidence, Wealth"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg text-stone-900 dark:text-stone-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
              Underlying Intention (Optional)
            </label>
            <input
              type="text"
              value={intention}
              onChange={(e) => setIntention(e.target.value)}
              placeholder="e.g., Grounding heart energy before important presentations"
              className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg text-stone-900 dark:text-stone-100 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={handleTestListen}
              disabled={!text.trim() || isTestingSpeech}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-800 rounded-md transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{isTestingSpeech ? 'Speaking...' : 'Test Audio'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!text.trim()}
                className="px-4 py-2 text-xs font-semibold text-stone-900 bg-stone-200 dark:bg-stone-100 dark:text-stone-900 hover:bg-stone-300 dark:hover:bg-white rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Save to Sanctuary
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
