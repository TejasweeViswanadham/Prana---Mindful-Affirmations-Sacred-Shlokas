import { SoundscapeType, VoiceStyle } from '../types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private currentSoundscape: SoundscapeType = 'none';
  private speechSynth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      if ('speechSynthesis' in window) {
        this.speechSynth = window.speechSynthesis;
      }
    }
  }

  private initAudio() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(1, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      this.ambientGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setAmbientVolume(volume: number) {
    if (this.ambientGain && this.ctx) {
      const clamped = Math.max(0, Math.min(1, volume));
      this.ambientGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }
  }

  public stopAmbient() {
    if (this.activeNodes.length > 0) {
      this.activeNodes.forEach(node => {
        try {
          if (node.stop) node.stop();
          node.disconnect();
        } catch {
          // ignore already stopped nodes
        }
      });
      this.activeNodes = [];
    }
    this.currentSoundscape = 'none';
  }

  public startSoundscape(type: SoundscapeType, volume: number = 0.5) {
    this.initAudio();
    if (!this.ctx || !this.ambientGain) return;

    if (this.currentSoundscape === type && this.activeNodes.length > 0) {
      this.setAmbientVolume(volume);
      return;
    }

    this.stopAmbient();
    this.setAmbientVolume(volume);
    this.currentSoundscape = type;

    if (type === 'none') return;

    const ctx = this.ctx;
    const dest = this.ambientGain;

    if (type === 'om-drone') {
      // 136.1 Hz Om fundamental + 272.2 Hz octave + warm harmonics with stereo detuning
      const freqs = [68.05, 136.1, 272.2, 408.3];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        const panner = ctx.createStereoPanner();

        osc.type = idx === 0 ? 'sine' : idx === 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        // Gentle stereo width and subtle detune
        panner.pan.value = (idx % 2 === 0 ? -0.3 : 0.3) * (idx + 1) * 0.25;
        const gainVal = 0.35 / (idx + 1.2);
        oscGain.gain.setValueAtTime(gainVal, ctx.currentTime);

        // Slow LFO for organic breathing modulation
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.08 + idx * 0.02, ctx.currentTime);
        lfoGain.gain.setValueAtTime(0.04, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(oscGain.gain);

        osc.connect(panner);
        panner.connect(oscGain);
        oscGain.connect(dest);

        osc.start();
        lfo.start();

        this.activeNodes.push({
          stop: () => {
            osc.stop();
            lfo.stop();
          },
          disconnect: () => {
            osc.disconnect();
            lfo.disconnect();
            oscGain.disconnect();
            panner.disconnect();
          }
        });
      });
    } else if (type === 'binaural-432') {
      // 432 Hz Solfeggio carrier with 6 Hz Theta differential (Left 432 Hz, Right 438 Hz)
      const baseFreq = 432;
      const beatFreq = 6; // Deep meditative theta

      // Left Channel
      const oscL = ctx.createOscillator();
      const pannerL = ctx.createStereoPanner();
      const gainL = ctx.createGain();
      oscL.type = 'sine';
      oscL.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      pannerL.pan.value = -1;
      gainL.gain.setValueAtTime(0.25, ctx.currentTime);
      oscL.connect(pannerL);
      pannerL.connect(gainL);
      gainL.connect(dest);
      oscL.start();

      // Right Channel
      const oscR = ctx.createOscillator();
      const pannerR = ctx.createStereoPanner();
      const gainR = ctx.createGain();
      oscR.type = 'sine';
      oscR.frequency.setValueAtTime(baseFreq + beatFreq, ctx.currentTime);
      pannerR.pan.value = 1;
      gainR.gain.setValueAtTime(0.25, ctx.currentTime);
      oscR.connect(pannerR);
      pannerR.connect(gainR);
      gainR.connect(dest);
      oscR.start();

      // Warm ground octave (108 Hz)
      const oscSub = ctx.createOscillator();
      const gainSub = ctx.createGain();
      oscSub.type = 'triangle';
      oscSub.frequency.setValueAtTime(108, ctx.currentTime);
      gainSub.gain.setValueAtTime(0.18, ctx.currentTime);
      oscSub.connect(gainSub);
      gainSub.connect(dest);
      oscSub.start();

      this.activeNodes.push({
        stop: () => {
          oscL.stop();
          oscR.stop();
          oscSub.stop();
        },
        disconnect: () => {
          oscL.disconnect();
          oscR.disconnect();
          oscSub.disconnect();
          gainL.disconnect();
          gainR.disconnect();
          gainSub.disconnect();
        }
      });
    } else if (type === 'singing-bowl') {
      // Singing bowl harmonic resonance with slow shimmering envelope
      const bowlHarmonics = [
        { freq: 216, gain: 0.35, pan: -0.2 },
        { freq: 540, gain: 0.22, pan: 0.25 },
        { freq: 864, gain: 0.12, pan: -0.15 },
        { freq: 1296, gain: 0.06, pan: 0.1 }
      ];

      bowlHarmonics.forEach(h => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(h.freq, ctx.currentTime);
        panner.pan.setValueAtTime(h.pan, ctx.currentTime);
        gain.gain.setValueAtTime(h.gain, ctx.currentTime);

        // Gentle amplitude vibrato/shimmer
        lfo.frequency.setValueAtTime(1.8, ctx.currentTime);
        lfoGain.gain.setValueAtTime(h.gain * 0.15, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);

        osc.connect(panner);
        panner.connect(gain);
        gain.connect(dest);

        osc.start();
        lfo.start();

        this.activeNodes.push({
          stop: () => {
            osc.stop();
            lfo.stop();
          },
          disconnect: () => {
            osc.disconnect();
            lfo.disconnect();
            gain.disconnect();
            panner.disconnect();
          }
        });
      });
    } else if (type === 'rainfall') {
      // Generated Pink Noise with lowpass filter
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, ctx.currentTime);
      filter.Q.setValueAtTime(1.2, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.4, ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(dest);
      whiteNoise.start();

      this.activeNodes.push({
        stop: () => whiteNoise.stop(),
        disconnect: () => {
          whiteNoise.disconnect();
          filter.disconnect();
          rainGain.disconnect();
        }
      });
    } else if (type === 'stream') {
      // Gentle bubbling mountain stream simulation
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.08;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620, ctx.currentTime);
      filter.Q.setValueAtTime(2.5, ctx.currentTime);

      // Random modulation on filter frequency for trickling water
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(1.4, ctx.currentTime);
      lfoGain.gain.setValueAtTime(180, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const streamGain = ctx.createGain();
      streamGain.gain.setValueAtTime(0.4, ctx.currentTime);

      noise.connect(filter);
      filter.connect(streamGain);
      streamGain.connect(dest);

      noise.start();
      lfo.start();

      this.activeNodes.push({
        stop: () => {
          noise.stop();
          lfo.stop();
        },
        disconnect: () => {
          noise.disconnect();
          filter.disconnect();
          lfo.disconnect();
          streamGain.disconnect();
        }
      });
    } else if (type === 'deep-pad') {
      // Ethereal meditative pad chord (F, A, C, E)
      const chord = [174.61, 220.00, 261.63, 329.63];
      chord.forEach((note, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(note, ctx.currentTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450, ctx.currentTime);
        filter.Q.setValueAtTime(1.5, ctx.currentTime);

        panner.pan.setValueAtTime((idx % 2 === 0 ? -0.4 : 0.4), ctx.currentTime);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);

        osc.connect(filter);
        filter.connect(panner);
        panner.connect(gain);
        gain.connect(dest);

        osc.start();

        this.activeNodes.push({
          stop: () => osc.stop(),
          disconnect: () => {
            osc.disconnect();
            filter.disconnect();
            panner.disconnect();
            gain.disconnect();
          }
        });
      });
    }
  }

  public ringBell() {
    this.initAudio();
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    const bellFrequencies = [2048, 4096, 6144];

    bellFrequencies.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      // Instant attack, gentle ringing exponential decay
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.2 / (idx + 1), now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now);
      osc.stop(now + 3.6);
    });
  }

  // Web Speech API Voice Intelligence
  public getVoices(): SpeechSynthesisVoice[] {
    if (!this.speechSynth) return [];
    return this.speechSynth.getVoices();
  }

  /**
   * Identifies the highest-quality, most soothing, calm and attractive female voices
   * on the user's browser/system (Apple Samantha, Victoria, Karen, Google UK/US Female, MS Jenny/Zira/Aria, etc.)
   */
  public getFemaleVoices(): SpeechSynthesisVoice[] {
    const all = this.getVoices();
    const femaleIndicators = [
      'female', 'woman', 'samantha', 'victoria', 'karen', 'moira', 'fiona', 
      'tessa', 'serena', 'zira', 'jenny', 'aria', 'ava', 'allison', 'kate', 
      'stephanie', 'susan', 'veena', 'lekha', 'neerja', 'shruti'
    ];

    const matched = all.filter(v => {
      const name = v.name.toLowerCase();
      return femaleIndicators.some(ind => name.includes(ind));
    });

    if (matched.length > 0) return matched;

    // Fallback to English voices if no explicit name match
    return all.filter(v => v.lang.startsWith('en'));
  }

  /**
   * Identifies Indian English, Sanskrit, Telugu, or Hindi voices suited for authentic mantra pronunciation
   */
  public getVedicVoices(): SpeechSynthesisVoice[] {
    const all = this.getVoices();
    return all.filter(v => 
      v.lang.startsWith('te') || // Telugu
      v.lang.startsWith('hi') || // Hindi
      v.lang.startsWith('sa') || // Sanskrit
      v.lang.includes('IN') ||   // Indian English (en-IN)
      v.name.toLowerCase().includes('india') ||
      v.name.toLowerCase().includes('hindi') ||
      v.name.toLowerCase().includes('telugu')
    );
  }

  /**
   * Selects the optimal voice based on the user's desired style
   */
  public getBestVoiceForStyle(style: 'female-soothing' | 'vedic-chant' | 'indian-authentic' | 'device-default'): SpeechSynthesisVoice | null {
    const allVoices = this.getVoices();
    if (allVoices.length === 0) return null;

    if (style === 'female-soothing') {
      const females = this.getFemaleVoices();
      // Prioritize natural / neural / premium female voices
      const premium = females.find(v => 
        v.name.includes('Natural') || 
        v.name.includes('Neural') || 
        v.name.includes('Google') || 
        v.name.includes('Samantha') || 
        v.name.includes('Victoria') ||
        v.name.includes('Jenny')
      );
      return premium || females[0] || allVoices[0];
    }

    if (style === 'vedic-chant' || style === 'indian-authentic') {
      const vedic = this.getVedicVoices();
      if (vedic.length > 0) {
        // Prioritize Telugu/Hindi or en-IN
        const local = vedic.find(v => v.lang.startsWith('te')) || 
                      vedic.find(v => v.lang.startsWith('hi')) || 
                      vedic.find(v => v.lang.includes('IN'));
        return local || vedic[0];
      }
    }

    // Default to natural English
    const fallback = allVoices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google')));
    return fallback || allVoices[0];
  }

  /**
   * Speaks daily positive manifestation with an attractive, soothing, intimate female cadence.
   */
  public speakManifestation(
    text: string,
    options: {
      voiceStyle?: VoiceStyle;
      voiceURI?: string | null;
      rate?: number;
      pitch?: number;
      volume?: number;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: unknown) => void;
    } = {}
  ): boolean {
    if (!this.speechSynth) return false;
    this.stopSpeech();

    // Soft punctuation phrasing for peaceful breathing pauses
    const formattedText = text.replace(/([.!?;])/g, '$1 ... ');

    const utterance = new SpeechSynthesisUtterance(formattedText);
    // Soothing, calm, attractive cadence: measured tempo (0.82) and soft warm pitch (1.06)
    utterance.rate = options.rate ?? 0.82;
    utterance.pitch = options.pitch ?? 1.06;
    utterance.volume = options.volume ?? 1;

    // Pick voice
    const voices = this.getVoices();
    if (options.voiceURI) {
      const match = voices.find(v => v.voiceURI === options.voiceURI);
      if (match) utterance.voice = match;
    } else {
      utterance.voice = this.getBestVoiceForStyle(options.voiceStyle || 'female-soothing');
    }

    if (options.onStart) utterance.onstart = options.onStart;
    if (options.onEnd) utterance.onend = options.onEnd;
    if (options.onError) {
      utterance.onerror = (e) => {
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
          options.onError?.(e);
        } else {
          options.onEnd?.();
        }
      };
    }

    this.currentUtterance = utterance;
    this.speechSynth.speak(utterance);
    return true;
  }

  /**
   * Chants sacred Vedic mantras and stotras with deep reverence, acoustic temple pacing,
   * rhythmic breath pauses (Chhandas), and temple bell chime.
   */
  public chantSacred(
    params: {
      title: string;
      chantText: string;
      meaningText?: string;
      scriptLanguage?: 'english' | 'telugu' | 'sanskrit';
      voiceStyle?: VoiceStyle;
      voiceURI?: string | null;
      rate?: number;
      volume?: number;
      includeMeaning?: boolean;
      ringChimeFirst?: boolean;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: unknown) => void;
    }
  ): boolean {
    if (!this.speechSynth) return false;
    this.stopSpeech();

    // 1. Ring subtle temple bell for auspicious beginning
    if (params.ringChimeFirst !== false) {
      this.ringBell();
    }

    // 2. Format chant text into poetic metric pauses instead of robotic reading
    // Replaces Sanskrit danda '|' and '||' with serene rhythmic caesuras
    let chantFormatted = params.chantText
      .replace(/॥\s*\d*\s*॥/g, ' ... ')
      .replace(/॥/g, ' ... ')
      .replace(/।/g, ' , ')
      .replace(/\|\|/g, ' ... ')
      .replace(/\|/g, ' , ')
      .replace(/;/g, ' , ');

    // Prefix with Pranava if not present
    if (!chantFormatted.trim().startsWith('Om') && !chantFormatted.trim().startsWith('Oṃ') && !chantFormatted.trim().startsWith('ఓం') && !chantFormatted.trim().startsWith('ॐ')) {
      chantFormatted = 'Om ... ' + chantFormatted;
    }

    let speechScript = chantFormatted;
    if (params.includeMeaning && params.meaningText) {
      speechScript += ` ... ... In contemplation: ... ${params.meaningText}`;
    }

    const utterance = new SpeechSynthesisUtterance(speechScript);
    // Authentic chanting cadence: deeper grounded pitch (0.94) and meditative pacing (0.78)
    utterance.rate = params.rate ?? 0.78;
    utterance.pitch = 0.94;
    utterance.volume = params.volume ?? 1;

    // Voice Selection
    const voices = this.getVoices();
    if (params.voiceURI) {
      const match = voices.find(v => v.voiceURI === params.voiceURI);
      if (match) utterance.voice = match;
    } else {
      // If Telugu script is selected, check for Telugu/Indian voice first
      if (params.scriptLanguage === 'telugu') {
        const teluguVoice = voices.find(v => v.lang.startsWith('te'));
        if (teluguVoice) {
          utterance.voice = teluguVoice;
        } else {
          utterance.voice = this.getBestVoiceForStyle(params.voiceStyle || 'vedic-chant');
        }
      } else {
        utterance.voice = this.getBestVoiceForStyle(params.voiceStyle || 'vedic-chant');
      }
    }

    if (params.onStart) utterance.onstart = params.onStart;
    if (params.onEnd) utterance.onend = params.onEnd;
    if (params.onError) {
      utterance.onerror = (e) => {
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
          params.onError?.(e);
        } else {
          params.onEnd?.();
        }
      };
    }

    this.currentUtterance = utterance;
    this.speechSynth.speak(utterance);
    return true;
  }

  /**
   * General fallback speak method
   */
  public speak(
    text: string,
    options: {
      rate?: number;
      pitch?: number;
      volume?: number;
      voiceURI?: string | null;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: unknown) => void;
    } = {}
  ): boolean {
    return this.speakManifestation(text, options);
  }

  public pauseSpeech() {
    if (this.speechSynth && this.speechSynth.speaking) {
      this.speechSynth.pause();
    }
  }

  public resumeSpeech() {
    if (this.speechSynth && this.speechSynth.paused) {
      this.speechSynth.resume();
    }
  }

  public stopSpeech() {
    if (this.speechSynth) {
      this.speechSynth.cancel();
      this.currentUtterance = null;
    }
  }

  public isSpeechActive(): boolean {
    return !!(this.speechSynth && (this.speechSynth.speaking || this.speechSynth.pending));
  }
}

export const soundEngine = new SoundEngine();
