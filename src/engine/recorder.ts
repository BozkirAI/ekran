/**
 * Browser-only Screen, Microphone, and Webcam Capture Engine.
 * Zero server uploads — all MediaStreams and recorded Blobs remain strictly in client RAM.
 */

export interface RecordingStartOptions {
  includeMic: boolean;
  includeSystemAudio: boolean;
  includeWebcam: boolean;
  onStopUnexpected?: () => void;
}

export interface ActiveRecordingSession {
  screenStream: MediaStream;
  webcamStream: MediaStream | null;
  audioLevelReader: () => number;
  stop: () => Promise<{ blob: Blob; durationSec: number; mimeType: string }>;
  cleanup: () => void;
}

export async function startScreenCaptureSession(
  opts: RecordingStartOptions,
): Promise<ActiveRecordingSession> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    throw new Error(
      "Bu tarayıcı ekran kaydı (getDisplayMedia) özelliğini desteklemiyor. Masaüstü Chrome, Edge veya Firefox kullanın.",
    );
  }

  const screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: 60, max: 60 },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
    audio: opts.includeSystemAudio,
  });

  let micStream: MediaStream | null = null;
  if (opts.includeMic) {
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
    } catch {
      micStream = null;
    }
  }

  let webcamStream: MediaStream | null = null;
  if (opts.includeWebcam) {
    try {
      webcamStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 640 }, facingMode: "user" },
        audio: false,
      });
    } catch {
      webcamStream = null;
    }
  }

  // Mix available audio tracks and create AnalyserNode for live voice speaking ring
  let audioCtx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let freqData: Uint8Array<ArrayBuffer> | null = null;
  let mixedAudioTrack: MediaStreamTrack | null = null;

  const hasScreenAudio = screenStream.getAudioTracks().length > 0;
  const hasMicAudio = micStream !== null && micStream.getAudioTracks().length > 0;

  if (hasScreenAudio || hasMicAudio) {
    try {
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      if (hasMicAudio && micStream) {
        const micSrc = audioCtx.createMediaStreamSource(micStream);
        micSrc.connect(analyser);
        micSrc.connect(dest);
      }
      if (hasScreenAudio) {
        const sysSrc = audioCtx.createMediaStreamSource(
          new MediaStream(screenStream.getAudioTracks()),
        );
        sysSrc.connect(dest);
        if (!hasMicAudio) sysSrc.connect(analyser);
      }
      mixedAudioTrack = dest.stream.getAudioTracks()[0] ?? null;
    } catch {
      audioCtx = null;
    }
  }

  const recordTracks: MediaStreamTrack[] = [...screenStream.getVideoTracks()];
  if (mixedAudioTrack) {
    recordTracks.push(mixedAudioTrack);
  }
  const combinedStream = new MediaStream(recordTracks);

  const preferredMimes = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  const mimeType =
    preferredMimes.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) ??
    "video/webm";

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 8_000_000,
  });

  const chunks: Blob[] = [];
  const startedAt = performance.now();
  let stopped = false;

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const videoTrack = screenStream.getVideoTracks()[0];
  if (videoTrack) {
    videoTrack.addEventListener("ended", () => {
      if (!stopped) {
        opts.onStopUnexpected?.();
      }
    });
  }

  recorder.start(250);

  const cleanup = () => {
    screenStream.getTracks().forEach((t) => t.stop());
    micStream?.getTracks().forEach((t) => t.stop());
    webcamStream?.getTracks().forEach((t) => t.stop());
    if (audioCtx && audioCtx.state !== "closed") {
      audioCtx.close().catch(() => {});
    }
  };

  const stop = (): Promise<{ blob: Blob; durationSec: number; mimeType: string }> => {
    return new Promise((resolve) => {
      if (stopped) {
        resolve({
          blob: new Blob(chunks, { type: mimeType }),
          durationSec: Math.max(0.5, (performance.now() - startedAt) / 1000),
          mimeType,
        });
        return;
      }
      stopped = true;
      recorder.onstop = () => {
        const durationSec = Math.max(0.5, (performance.now() - startedAt) / 1000);
        const blob = new Blob(chunks, { type: mimeType });
        cleanup();
        resolve({ blob, durationSec, mimeType });
      };
      if (recorder.state !== "inactive") {
        recorder.stop();
      } else {
        cleanup();
        resolve({
          blob: new Blob(chunks, { type: mimeType }),
          durationSec: Math.max(0.5, (performance.now() - startedAt) / 1000),
          mimeType,
        });
      }
    });
  };

  const audioLevelReader = (): number => {
    if (!analyser || !freqData) return 0;
    analyser.getByteFrequencyData(freqData);
    let sum = 0;
    for (let i = 0; i < freqData.length; i++) sum += freqData[i];
    return Math.min(1, sum / (freqData.length * 140));
  };

  return {
    screenStream,
    webcamStream,
    audioLevelReader,
    stop,
    cleanup,
  };
}

/**
 * Decodes real audio waveform peaks from an imported/recorded video Blob using Web Audio API.
 * Gracefully falls back to a quiet flat line when the clip contains no audio track.
 */
export async function extractAudioWaveform(blob: Blob, barCount = 96): Promise<number[]> {
  try {
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return new Array(barCount).fill(0.08);

    const arrayBuf = await blob.arrayBuffer();
    const ctx = new AudioCtx();
    const audioBuf = await ctx.decodeAudioData(arrayBuf.slice(0));
    const channel = audioBuf.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channel.length / barCount));
    const peaks: number[] = [];

    for (let i = 0; i < barCount; i++) {
      const start = i * blockSize;
      let maxAmp = 0;
      const stride = Math.max(1, Math.floor(blockSize / 64));
      for (let j = 0; j < blockSize && start + j < channel.length; j += stride) {
        const v = Math.abs(channel[start + j]);
        if (v > maxAmp) maxAmp = v;
      }
      peaks.push(Math.round(Math.min(1, Math.max(0.05, maxAmp)) * 1000) / 1000);
    }

    await ctx.close();
    return peaks;
  } catch {
    return new Array(barCount).fill(0.08);
  }
}
