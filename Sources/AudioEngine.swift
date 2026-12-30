import Foundation
import AVFoundation
import Accelerate

protocol AudioEngineDelegate: AnyObject {
    func audioEngineDidUpdateTime(currentTime: Double, duration: Double)
    func audioEngineDidChangeState(isPlaying: Bool)
    func audioEngineDidFinishTrack()
    func audioEngineDidUpdateSpectrum(_ bands: [Double])
    func audioEngineDidError(_ message: String)
}

final class AudioEngine {
    weak var delegate: AudioEngineDelegate?

    private let engine = AVAudioEngine()
    private let playerNode = AVAudioPlayerNode()

    private var audioFile: AVAudioFile?
    private var sampleRate: Double = 44100
    private var totalFrames: AVAudioFramePosition = 0
    private var currentDuration: Double = 0
    private var seekFrameOffset: AVAudioFramePosition = 0
    private var isPlayingState: Bool = false
    private var playbackGeneration: Int = 0
    private var volume: Float = 0.85

    private var progressTimer: Timer?
    private var tapInstalled = false
    private var lastSpectrumSent: CFAbsoluteTime = 0

    // Reusable FFT resources (1024 samples)
    private let fftSize = 1024
    private let log2n: vDSP_Length = 10
    private var fftSetup: FFTSetup?
    private var hannWindow: [Float] = []

    var isPlaying: Bool {
        return isPlayingState
    }

    init() {
        engine.attach(playerNode)
        engine.connect(playerNode, to: engine.mainMixerNode, format: nil)
        fftSetup = vDSP_create_fftsetup(log2n, FFTRadix(kFFTRadix2))
        hannWindow = [Float](repeating: 0, count: fftSize)
        vDSP_hann_window(&hannWindow, vDSP_Length(fftSize), Int32(vDSP_HANN_NORM))
    }

    deinit {
        stopProgressTimer()
        if tapInstalled {
            engine.mainMixerNode.removeTap(onBus: 0)
        }
        engine.stop()
        if let setup = fftSetup {
            vDSP_destroy_fftsetup(setup)
        }
    }

    func play(path: String, trackId: String, knownDuration: Double) {
        let url = URL(fileURLWithPath: path)
        guard FileManager.default.fileExists(atPath: url.path) else {
            delegate?.audioEngineDidError("File not found: \(url.lastPathComponent)")
            return
        }

        do {
            let file = try AVAudioFile(forReading: url)
            playbackGeneration += 1
            playerNode.stop()

            audioFile = file
            sampleRate = file.processingFormat.sampleRate
            totalFrames = file.length
            currentDuration = totalFrames > 0 ? Double(totalFrames) / sampleRate : knownDuration
            seekFrameOffset = 0

            engine.disconnectNodeOutput(playerNode)
            engine.connect(playerNode, to: engine.mainMixerNode, format: file.processingFormat)
            playerNode.volume = volume

            installSpectrumTapIfNeeded()
            if !engine.isRunning {
                try engine.start()
            }

            scheduleFrom(frame: 0, autoPlay: true)
            startProgressTimer()
        } catch {
            delegate?.audioEngineDidError("Playback failed: \(error.localizedDescription)")
        }
    }

    private func scheduleFrom(frame: AVAudioFramePosition, autoPlay: Bool) {
        guard let file = audioFile else { return }
        let clampedStart = max(0, min(frame, max(0, totalFrames - 1)))
        let remaining = totalFrames - clampedStart
        guard remaining > 0 else { return }

        playbackGeneration += 1
        let gen = playbackGeneration
        seekFrameOffset = clampedStart

        playerNode.stop()
        playerNode.scheduleSegment(
            file,
            startingFrame: clampedStart,
            frameCount: AVAudioFrameCount(remaining),
            at: nil,
            completionCallbackType: .dataPlayedBack
        ) { [weak self] _ in
            DispatchQueue.main.async {
                guard let self = self, self.playbackGeneration == gen, self.isPlayingState else { return }
                self.isPlayingState = false
                self.delegate?.audioEngineDidChangeState(isPlaying: false)
                self.delegate?.audioEngineDidUpdateSpectrum([Double](repeating: 0, count: 32))
                self.delegate?.audioEngineDidFinishTrack()
            }
        }

        if autoPlay {
            if !engine.isRunning {
                try? engine.start()
            }
            playerNode.play()
            isPlayingState = true
            delegate?.audioEngineDidChangeState(isPlaying: true)
        }
    }

    func togglePlayPause() {
        guard audioFile != nil else { return }
        if isPlayingState {
            pause()
        } else {
            resume()
        }
    }

    func pause() {
        guard isPlayingState else { return }
        let curFrame = currentPlaybackFrame()
        seekFrameOffset = curFrame
        playerNode.pause()
        isPlayingState = false
        delegate?.audioEngineDidChangeState(isPlaying: false)
        delegate?.audioEngineDidUpdateSpectrum([Double](repeating: 0, count: 32))
    }

    func resume() {
        guard audioFile != nil, !isPlayingState else { return }
        if !engine.isRunning {
            try? engine.start()
        }
        playerNode.play()
        isPlayingState = true
        delegate?.audioEngineDidChangeState(isPlaying: true)
    }

    func seek(to seconds: Double) {
        guard audioFile != nil else { return }
        let clampedSec = max(0, min(seconds, currentDuration))
        let targetFrame = AVAudioFramePosition(clampedSec * sampleRate)
        let shouldPlay = isPlayingState
        scheduleFrom(frame: targetFrame, autoPlay: shouldPlay)
        delegate?.audioEngineDidUpdateTime(currentTime: clampedSec, duration: currentDuration)
    }

    func setVolume(_ value: Float) {
        volume = min(1.0, max(0.0, value))
        playerNode.volume = volume
    }

    private func currentPlaybackFrame() -> AVAudioFramePosition {
        guard let nodeTime = playerNode.lastRenderTime,
              let playerTime = playerNode.playerTime(forNodeTime: nodeTime) else {
            return seekFrameOffset
        }
        return max(0, min(totalFrames, seekFrameOffset + playerTime.sampleTime))
    }

    private func startProgressTimer() {
        stopProgressTimer()
        progressTimer = Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in
            guard let self = self, self.isPlayingState else { return }
            let frame = self.currentPlaybackFrame()
            let cur = Double(frame) / self.sampleRate
            self.delegate?.audioEngineDidUpdateTime(currentTime: cur, duration: self.currentDuration)
        }
    }

    private func stopProgressTimer() {
        progressTimer?.invalidate()
        progressTimer = nil
    }

    // MARK: - Real-Time FFT Audio Spectrum (22 Logarithmic Bands)
    private func installSpectrumTapIfNeeded() {
        guard !tapInstalled else { return }
        let mixer = engine.mainMixerNode
        let format = mixer.outputFormat(forBus: 0)
        mixer.installTap(onBus: 0, bufferSize: AVAudioFrameCount(fftSize), format: format) { [weak self] buffer, _ in
            guard let self = self, self.isPlayingState else { return }
            let now = CFAbsoluteTimeGetCurrent()
            if now - self.lastSpectrumSent < 0.032 { return } // ~30 fps
            self.lastSpectrumSent = now

            let bands = self.computeSpectrumBands(buffer: buffer, bandCount: 32)
            DispatchQueue.main.async {
                if self.isPlayingState {
                    self.delegate?.audioEngineDidUpdateSpectrum(bands)
                }
            }
        }
        tapInstalled = true
    }

    private func computeSpectrumBands(buffer: AVAudioPCMBuffer, bandCount: Int) -> [Double] {
        guard let channelData = buffer.floatChannelData,
              let setup = fftSetup else {
            return [Double](repeating: 0, count: bandCount)
        }

        let frameCount = min(Int(buffer.frameLength), fftSize)
        if frameCount < 64 {
            return [Double](repeating: 0, count: bandCount)
        }

        let channels = Int(buffer.format.channelCount)
        var mono = [Float](repeating: 0, count: fftSize)
        if channels >= 2 {
            let ch0 = channelData[0]
            let ch1 = channelData[1]
            for i in 0..<frameCount {
                mono[i] = (ch0[i] + ch1[i]) * 0.5
            }
        } else {
            let ch0 = channelData[0]
            for i in 0..<frameCount {
                mono[i] = ch0[i]
            }
        }

        // Apply Hann window
        vDSP_vmul(mono, 1, hannWindow, 1, &mono, 1, vDSP_Length(fftSize))

        let halfN = fftSize / 2
        var realp = [Float](repeating: 0, count: halfN)
        var imagp = [Float](repeating: 0, count: halfN)
        var magnitudes = [Float](repeating: 0, count: halfN)

        realp.withUnsafeMutableBufferPointer { rBuf in
            imagp.withUnsafeMutableBufferPointer { iBuf in
                var split = DSPSplitComplex(realp: rBuf.baseAddress!, imagp: iBuf.baseAddress!)
                mono.withUnsafeBufferPointer { mBuf in
                    mBuf.baseAddress!.withMemoryRebound(to: DSPComplex.self, capacity: halfN) { cPtr in
                        vDSP_ctoz(cPtr, 2, &split, 1, vDSP_Length(halfN))
                    }
                }
                vDSP_fft_zrip(setup, &split, 1, log2n, FFTDirection(FFT_FORWARD))
                vDSP_zvmags(&split, 1, &magnitudes, 1, vDSP_Length(halfN))
            }
        }

        // Normalize FFT power to true dBFS (vDSP_fft_zrip scales by 2, so divide magnitude^2 by (fftSize^2))
        let normScale = 1.0 / Double(fftSize * fftSize)

        // Group FFT bins into logarithmic frequency bands (40 Hz -> 16 kHz)
        let sr = buffer.format.sampleRate
        let minFreq = 40.0
        let maxFreq = min(16000.0, sr * 0.46)
        let binHz = sr / Double(fftSize)

        var result = [Double](repeating: 0, count: bandCount)
        for b in 0..<bandCount {
            let f0 = minFreq * pow(maxFreq / minFreq, Double(b) / Double(bandCount))
            let f1 = minFreq * pow(maxFreq / minFreq, Double(b + 1) / Double(bandCount))
            let startBin = max(1, Int(floor(f0 / binHz)))
            let endBin = min(halfN - 1, max(startBin, Int(ceil(f1 / binHz))))

            var sum: Double = 0
            var peak: Double = 0
            let count = Double(endBin - startBin + 1)
            for k in startBin...endBin {
                let p = Double(magnitudes[k]) * normScale
                sum += p
                if p > peak { peak = p }
            }
            // Blend RMS and peak for crisp yet balanced TTPlayer response
            let power = (sum / count) * 0.55 + peak * 0.45

            // True dBFS + gentle pink-noise tilt (tame excessive sub-bass, lift crisp highs)
            let tiltDb = -7.0 + 13.0 * (Double(b) / Double(max(1, bandCount - 1)))
            let db = 10.0 * log10(power + 1e-12) + tiltDb

            // Dynamic window: -54 dBFS (floor) to -4 dBFS (peak ceiling)
            let norm = (db + 54.0) / 50.0
            let clamped = max(0.0, min(1.0, norm))
            result[b] = pow(clamped, 1.55)
        }

        return result
    }
}
